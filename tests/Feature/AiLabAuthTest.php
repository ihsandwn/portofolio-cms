<?php

namespace Tests\Feature;

use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class AiLabAuthTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => ':memory:', 'cache.default' => 'array']);
        DB::purge('sqlite');
        (require database_path('migrations/2026_12_14_000001_create_engagement_counts_table.php'))->up();
        Schema::create('portfolios', function (Blueprint $table) {
            $table->id(); $table->string('slug'); $table->string('url');
        });
        Schema::create('access_requests', function (Blueprint $table) {
            $table->id(); $table->unsignedBigInteger('portfolio_id'); $table->string('email');
            $table->string('token')->nullable(); $table->string('status'); $table->timestamp('expires_at')->nullable();
            $table->string('ip_address')->nullable(); $table->timestamps();
        });
        config(['services.ai_lab.cache_store' => 'array', 'services.ai_lab.apps' => [
            'sentiment-analyzer' => ['url' => 'https://sentiment.example', 'secret' => str_repeat('s', 48)],
            'hr-screening' => ['url' => 'https://hr.example', 'secret' => str_repeat('h', 48)],
        ]]);
        DB::table('portfolios')->insert(['id' => 1, 'slug' => 'sentiment-analyzer', 'url' => 'https://sentiment.example']);
        DB::table('access_requests')->insert(['portfolio_id' => 1, 'email' => 'test@example.org', 'token' => hash('sha256', str_repeat('a', 64)), 'status' => 'approved', 'expires_at' => now()->addMinutes(10)]);
    }

    public function test_engagement_and_api_calls_do_not_consume_the_browser_handoff_limit(): void
    {
        $this->post('/engagement/contact/site')->assertNoContent()->assertHeader('X-RateLimit-Remaining', '29');
        $this->postJson('/api/mvp/auth/verify', ['audience' => 'sentiment-analyzer'])
            ->assertUnauthorized()->assertHeader('X-RateLimit-Remaining', '59');
        $this->post(route('ai-lab.auth'), ['token' => str_repeat('a', 64)])
            ->assertRedirect()->assertHeader('X-RateLimit-Remaining', '19');
    }

    public function test_exchange_is_audience_bound_single_use_and_session_verified(): void
    {
        $grant = str_repeat('a', 64);
        $body = ['token' => $grant, 'audience' => 'sentiment-analyzer'];
        $headers = ['Authorization' => 'Bearer '.str_repeat('s', 48)];
        $response = $this->postJson('/api/mvp/auth/exchange', $body, $headers)->assertOk();
        $session = $response->json('token');
        $this->assertMatchesRegularExpression('/^[A-Za-z0-9]{64}$/', $session);
        $this->postJson('/api/mvp/auth/exchange', $body, $headers)->assertStatus(401);
        $this->postJson('/api/mvp/auth/verify', ['token' => $session, 'audience' => 'sentiment-analyzer'], $headers)->assertOk();
        $this->postJson('/api/mvp/auth/verify', ['token' => str_repeat('x', 64), 'audience' => 'sentiment-analyzer'], $headers)->assertStatus(401);
        $this->postJson('/api/mvp/auth/verify', ['token' => $session, 'audience' => 'hr-screening'], ['Authorization' => 'Bearer '.str_repeat('h', 48)])->assertStatus(401);
        $this->travel(11)->minutes();
        $this->postJson('/api/mvp/auth/verify', ['token' => $session, 'audience' => 'sentiment-analyzer'], $headers)->assertStatus(401);
    }

    public function test_unknown_audience_bad_secret_and_missing_config_fail_closed(): void
    {
        $headers = ['Authorization' => 'Bearer '.str_repeat('s', 48)];
        $body = ['token' => str_repeat('a', 64), 'audience' => 'sentiment-analyzer'];
        $this->postJson('/api/mvp/auth/exchange', $body, ['Authorization' => 'Bearer wrong'])->assertStatus(401);
        $this->postJson('/api/mvp/auth/exchange', ['audience' => 'unknown-app'] + $body, $headers)->assertStatus(503);
        config(['services.ai_lab.apps.sentiment-analyzer.secret' => null]);
        $this->postJson('/api/mvp/auth/exchange', $body, $headers)->assertStatus(503);
    }

    public function test_all_apps_can_exchange_one_code_and_lose_access_on_revocation(): void
    {
        foreach (['sentiment-analyzer', 'hr-screening', 'image-caption', 'pdf-rag-chatbot'] as $audience) {
            $url = "https://{$audience}.example";
            $secret = hash('sha256', $url);
            config(["services.ai_lab.apps.{$audience}" => compact('url', 'secret')]);
            DB::table('portfolios')->where('id', 1)->update(['slug' => $audience, 'url' => $url]);
            $token = hash('sha256', $audience);
            DB::table('access_requests')->where('id', 1)->update(['token' => hash('sha256', $token), 'status' => 'approved']);
            $redirect = $this->post(route('ai-lab.auth'), compact('token'))->assertRedirect();
            $location = $redirect->headers->get('Location');
            $this->assertStringStartsWith($url.'/auth/callback?code=', $location);
            $this->assertTrue($redirect->headers->hasCacheControlDirective('no-store'));
            parse_str(parse_url($location, PHP_URL_QUERY), $query);
            $this->assertSame(app()->getLocale(), $query['lang']);
            $code = $query['code'];
            $this->assertMatchesRegularExpression('/^[a-zA-Z0-9]{48}$/', $code);
            $headers = ['Authorization' => 'Bearer '.$secret];
            $result = $this->postJson('/api/mvp/auth/exchange', compact('audience', 'code'), $headers)
                ->assertOk()->assertJsonPath('audience', $audience);
            $this->assertTrue($result->headers->hasCacheControlDirective('no-store'));
            $this->postJson('/api/mvp/auth/exchange', compact('audience', 'code'), $headers)->assertUnauthorized();
            $this->assertDatabaseHas('engagement_counts', ['event'=>'live', 'tool'=>$audience, 'total'=>1]);
            $session = ['audience' => $audience, 'token' => $result->json('token')];
            foreach (['editorial', 'interactive'] as $template) {
                config(['app.template_type' => $template]);
                $this->postJson('/api/mvp/auth/verify', $session, $headers)
                    ->assertExactJson(['audience' => $audience, 'valid' => true, 'expires_at' => $result->json('expires_at'), 'template_type' => $template]);
            }
            DB::table('access_requests')->where('id', 1)->update(['status' => 'declined']);
            $this->postJson('/api/mvp/auth/verify', $session, $headers)->assertUnauthorized();
        }
    }

    public function test_expired_or_already_claimed_codes_cannot_open_a_session(): void
    {
        $code = str_repeat('q', 48);
        $key = 'ai-lab:code:'.hash('sha256', $code);
        $audience = 'sentiment-analyzer';
        $headers = ['Authorization' => 'Bearer '.str_repeat('s', 48)];
        cache()->put($key, ['audience' => $audience, 'grant_id' => 1, 'expires_at' => now()->addMinute()->timestamp], 60);
        cache()->add($key.':claimed', true, 60);
        $this->postJson('/api/mvp/auth/exchange', compact('audience', 'code'), $headers)->assertUnauthorized();
        $this->travel(61)->seconds();
        $this->postJson('/api/mvp/auth/exchange', compact('audience', 'code'), $headers)->assertUnauthorized();
    }
}
