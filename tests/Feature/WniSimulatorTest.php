<?php

namespace Tests\Feature;

use App\Livewire\Admin\Setting\Index;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Livewire\Livewire;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class WniSimulatorTest extends TestCase
{
    use RefreshDatabase;

    private const URL = '/wni-simulator/';

    private const JOIN = self::URL.'_queue/join';

    private const HEARTBEAT = self::URL.'_queue/heartbeat';

    private const CLIENT = self::URL.'_queue/client.js';

    private const CLIENT_ASSET = '/wni-queue.js?v=';

    private const COOKIE = 'wni_ticket';

    private const QUEUE_HEADER = ['X-WNI-Queue' => '1'];

    private const INDEX = '<!doctype html><html><head><title>WNI Simulator fixture</title></head><body></body></html>';

    private const WASM = "\0asm\x01\0\0\0";

    private ?string $bundlePath = null;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
        $this->bundlePath = sys_get_temp_dir().'/cms-wni-test-'.Str::uuid();
        File::makeDirectory($this->bundlePath.'/assets', 0755, true);
        File::put($this->bundlePath.'/index.html', self::INDEX);
        File::put($this->bundlePath.'/assets/game.wasm', self::WASM);

        config(['wni-simulator.path' => $this->bundlePath]);
    }

    protected function tearDown(): void
    {
        if ($this->bundlePath !== null) {
            File::delete([
                $this->bundlePath.'/assets/game.wasm',
                $this->bundlePath.'/index.html',
                $this->bundlePath.'/index.pck',
                $this->bundlePath.'/.build-info.json',
                $this->bundlePath.'/build.php',
            ]);
            rmdir($this->bundlePath.'/assets');
            rmdir($this->bundlePath);
        }

        parent::tearDown();
    }

    protected function prepareUrlForRequest($uri)
    {
        // The default feature-test helper trims the slash that distinguishes the game entry URL.
        return $uri === self::URL ? url('/').self::URL : parent::prepareUrlForRequest($uri);
    }

    public function test_wni_is_hidden_and_direct_urls_redirect_by_default(): void
    {
        $this->assertDatabaseMissing('settings', ['key' => 'route_wni-simulator']);
        if (env('WNI_ACTIVE_LIMIT') === null) {
            $this->assertSame(70, config('wni-simulator.active_limit'));
        }

        $this->get('/games')->assertOk()
            ->assertSee('Bubble Garden')
            ->assertDontSee('WNI Simulator')
            ->assertDontSee(self::URL, false);

        foreach (['/wni-simulator', self::URL, self::URL.'index.html', self::URL.'assets/game.wasm', self::CLIENT] as $url) {
            $this->assertRedirectToPortfolio($this->get($url));
        }

        $this->assertRedirectToPortfolio($this->post(self::JOIN));
        $this->assertRedirectToPortfolio($this->post(self::HEARTBEAT));
        $this->assertRedirectToPortfolio($this->head(self::URL.'assets/game.wasm'));
        $this->get('/wni-simulator-extra')->assertNotFound();
    }

    public function test_the_list_uses_one_plain_link_to_wni_without_prefetching(): void
    {
        Setting::setRouteEnabled('wni-simulator', true);

        $html = $this->get('/games')->assertOk()->assertSee('WNI Simulator')->getContent();

        $this->assertSame(1, substr_count($html, self::URL));
        $this->assertSame(1, preg_match('/<a\b[^>]*\shref="\/wni-simulator\/"[^>]*>/', $html, $matches));
        $this->assertStringNotContainsString('wire:navigate', $matches[0]);
        $this->assertStringNotContainsString('<iframe', $html);

        $this->get('/games/wni-simulator')->assertNotFound();
        $this->get('/games/wni-simulator.html')->assertNotFound();
    }

    public function test_wni_serves_game_files_only_after_a_visitor_joins_and_receives_a_slot(): void
    {
        Setting::setRouteEnabled('wni-simulator', true);

        $this->get('/wni-simulator')->assertStatus(302)->assertHeader('Location', self::URL);
        $this->get('/wni-simulator?lang=id')->assertStatus(302)->assertHeader('Location', self::URL.'?lang=id');

        foreach ([self::URL, self::URL.'index.html'] as $url) {
            $waiting = $this->get($url)->assertOk()
                ->assertSee('data-wni-mode="waiting"', false)
                ->assertSee(self::CLIENT_ASSET, false)
                ->assertDontSee('WNI Simulator fixture')
                ->assertDontSee('assets/game.wasm');
            $this->assertPrivateNoStore($waiting);
        }
        $this->assertFileExists(public_path('wni-queue.js'));
        $this->get(self::CLIENT)->assertOk();
        $this->get(self::URL.'assets/game.wasm')->assertForbidden();
        $this->head(self::URL.'assets/game.wasm')->assertForbidden();

        $ticket = $this->newVisitor();
        $this->post(self::JOIN, [], self::QUEUE_HEADER)->assertForbidden();
        $this->withUnencryptedCookie(self::COOKIE, $ticket)->post(self::JOIN)->assertForbidden();
        $this->get(self::URL.'assets/game.wasm')->assertForbidden();
        $this->join($ticket)->assertOk()->assertExactJson(['state' => 'active', 'position' => null]);

        foreach ([self::URL, self::URL.'index.html'] as $url) {
            $index = $this->get($url)->assertOk()->assertSeeInOrder([
                '<head>',
                'src="'.self::CLIENT_ASSET,
                '</head>',
            ], false)->assertSee('WNI Simulator fixture')->assertSee('data-wni-mode="active"', false);
            $this->assertStringStartsWith('text/html', $index->headers->get('Content-Type'));
            $this->assertPrivateNoStore($index);
        }

        $asset = $this->get(self::URL.'assets/game.wasm')->assertOk()->assertHeader('Content-Type', 'application/wasm');
        $this->assertSame(self::WASM, $asset->getFile()->getContent());
        $this->assertPrivateNoStore($asset);

        $this->get(self::URL.'assets/game.wasm', ['Range' => 'bytes=0-3'])
            ->assertStatus(206)
            ->assertHeader('Content-Range', 'bytes 0-3/8');

        Setting::setRouteEnabled('wni-simulator', false);

        $this->get('/games')->assertOk()->assertDontSee('WNI Simulator');
        $this->assertRedirectToPortfolio($this->get(self::URL));
        $this->assertRedirectToPortfolio($this->get(self::URL.'assets/game.wasm', ['Range' => 'bytes=0-3']));
        $this->assertRedirectToPortfolio($this->join($ticket));
        $this->assertRedirectToPortfolio($this->heartbeat($ticket));
    }

    public function test_godot_pack_is_served_as_binary_only_to_admitted_visitors(): void
    {
        $packContents = "GDPC\x01\0\0\0";
        $packUrl = self::URL.'index.pck';
        File::put($this->bundlePath.'/index.pck', $packContents);

        $this->assertRedirectToPortfolio($this->get($packUrl));

        Setting::setRouteEnabled('wni-simulator', true);
        $this->get($packUrl)->assertForbidden();
        $this->join($this->newVisitor())->assertExactJson(['state' => 'active', 'position' => null]);

        $pack = $this->get($packUrl)->assertOk()->assertHeader('Content-Type', 'application/octet-stream');
        $this->assertSame($packContents, $pack->getFile()->getContent());
        $this->assertPrivateNoStore($pack);

        $this->get($packUrl, ['Range' => 'bytes=0-3'])
            ->assertStatus(206)
            ->assertHeader('Content-Range', 'bytes 0-3/8');
    }

    public function test_game_document_provides_the_remaining_lease_for_heartbeat_scheduling(): void
    {
        Setting::setRouteEnabled('wni-simulator', true);
        config(['wni-simulator.active_ttl' => 90]);
        $this->freezeSecond();

        $ticket = $this->newVisitor();
        $this->join($ticket)->assertOk();
        $this->get(self::URL)->assertOk()->assertSee('data-wni-lease-ms="90000"', false);

        $this->travel(82)->seconds();
        $this->get(self::URL)->assertOk()->assertSee('data-wni-lease-ms="8000"', false);
        $this->heartbeat($ticket)->assertNoContent();
        $this->get(self::URL)->assertOk()->assertSee('data-wni-lease-ms="90000"', false);
    }

    public function test_waiting_visitors_are_admitted_in_fifo_order_after_the_active_heartbeat_expires(): void
    {
        Setting::setRouteEnabled('wni-simulator', true);
        config(['wni-simulator.active_limit' => 1, 'wni-simulator.active_ttl' => 30, 'wni-simulator.waiting_ttl' => 120]);
        $this->freezeSecond();

        $first = $this->newVisitor();
        $second = $this->newVisitor();
        $third = $this->newVisitor();

        $this->join($first)->assertExactJson(['state' => 'active', 'position' => null]);
        $this->join($second)->assertExactJson(['state' => 'waiting', 'position' => 1]);
        $this->join($third)->assertExactJson(['state' => 'waiting', 'position' => 2]);
        $this->get(self::URL)->assertOk()->assertSee('data-wni-mode="waiting"', false);
        $this->get(self::URL.'assets/game.wasm')->assertForbidden();
        $this->heartbeat($third)->assertStatus(409);

        $this->travel(20)->seconds();
        $this->heartbeat($first)->assertNoContent();
        $this->travel(15)->seconds();
        $this->join($second)->assertExactJson(['state' => 'waiting', 'position' => 1]);

        $this->travel(16)->seconds();
        $this->join($third)->assertExactJson(['state' => 'waiting', 'position' => 1]);
        $this->join($second)->assertExactJson(['state' => 'active', 'position' => null]);
        $this->get(self::URL)->assertOk()->assertSee('WNI Simulator fixture');
        $this->get(self::URL.'assets/game.wasm')->assertOk();

        $this->heartbeat($first)->assertStatus(409);
        $this->get(self::URL.'assets/game.wasm')->assertForbidden();
        $this->join($first)->assertExactJson(['state' => 'waiting', 'position' => 2]);
    }

    public function test_a_new_arrival_does_not_claim_a_free_slot_ahead_of_a_waiting_ticket(): void
    {
        Setting::setRouteEnabled('wni-simulator', true);
        config(['wni-simulator.active_limit' => 1, 'wni-simulator.active_ttl' => 30]);
        $this->freezeSecond();

        $this->join($this->newVisitor())->assertExactJson(['state' => 'active', 'position' => null]);
        $waiting = $this->newVisitor();
        $this->join($waiting)->assertExactJson(['state' => 'waiting', 'position' => 1]);

        $this->travel(31)->seconds();
        $this->join($this->newVisitor())->assertExactJson(['state' => 'waiting', 'position' => 1]);
        $this->join($waiting)->assertExactJson(['state' => 'active', 'position' => null]);
    }

    public function test_waiting_tickets_survive_refresh_but_expire_without_polling(): void
    {
        Setting::setRouteEnabled('wni-simulator', true);
        config(['wni-simulator.active_limit' => 1, 'wni-simulator.active_ttl' => 60, 'wni-simulator.waiting_ttl' => 20]);
        $this->freezeSecond();

        $this->join($this->newVisitor())->assertExactJson(['state' => 'active', 'position' => null]);
        $waiting = $this->newVisitor();
        $this->join($waiting)->assertExactJson(['state' => 'waiting', 'position' => 1]);

        $refresh = $this->get(self::URL)->assertOk()->assertSee('data-wni-mode="waiting"', false);
        $refreshedCookie = $refresh->getCookie(self::COOKIE, decrypt: false);
        $this->assertSame($waiting, $refreshedCookie?->getValue() ?? $waiting);
        $this->join($waiting)->assertExactJson(['state' => 'waiting', 'position' => 1]);

        $this->travel(21)->seconds();
        $this->join($this->newVisitor())->assertExactJson(['state' => 'waiting', 'position' => 1]);
        $this->join($waiting)->assertExactJson(['state' => 'waiting', 'position' => 2]);
    }

    public function test_wni_returns_not_found_for_missing_or_private_files(): void
    {
        Setting::setRouteEnabled('wni-simulator', true);
        File::put($this->bundlePath.'/.build-info.json', '{}');
        File::put($this->bundlePath.'/build.php', 'internal build metadata');
        $this->join($this->newVisitor())->assertExactJson(['state' => 'active', 'position' => null]);

        $this->get(self::URL.'assets/missing.js')->assertNotFound();
        $this->get(self::URL.'assets/%2e%2e/index.html')->assertNotFound();
        $this->get(self::URL.'.build-info.json')->assertNotFound();
        $this->get(self::URL.'build.php')->assertNotFound();
    }

    public function test_the_games_switch_does_not_disable_the_direct_wni_url(): void
    {
        Setting::setRouteEnabled('wni-simulator', true);
        Setting::setRouteEnabled('games', false);

        $this->get('/games')->assertStatus(503);
        $this->get('/games/bubble-garden')->assertStatus(503);
        $this->get('/games/bubble-garden.html')->assertStatus(503);
        $this->get(self::URL)->assertOk();
    }

    public function test_a_super_admin_can_set_the_wni_state_explicitly(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole(Role::firstOrCreate(['name' => 'super-admin', 'guard_name' => 'web']));

        $component = Livewire::actingAs($admin)->test(Index::class)->assertSee(self::URL);

        $component->call('toggleRoute', 'wni-simulator', true)->assertSuccessful();
        $this->get(self::URL)->assertOk();

        $component->call('toggleRoute', 'wni-simulator', false)->assertSuccessful();
        $component->call('toggleRoute', 'wni-simulator', false)->assertSuccessful();
        $component->call('toggleRoute', 'wni-simulator')->assertStatus(422);
        $this->assertRedirectToPortfolio($this->get(self::URL));
    }

    public function test_wni_cannot_be_enabled_after_the_admin_role_is_revoked(): void
    {
        $admin = User::factory()->create();
        $role = Role::firstOrCreate(['name' => 'super-admin', 'guard_name' => 'web']);
        $admin->assignRole($role);

        $component = Livewire::actingAs($admin)->test(Index::class);
        $admin->removeRole($role);

        $component->call('toggleRoute', 'wni-simulator', true)->assertForbidden();
        $this->assertDatabaseMissing('settings', ['key' => 'route_wni-simulator']);
    }

    private function assertRedirectToPortfolio(TestResponse $response): void
    {
        $response->assertStatus(302)->assertRedirect(route('portfolio.index'));
        $this->assertPrivateNoStore($response);
    }

    private function newVisitor(): string
    {
        $response = $this->call('GET', self::URL)->assertOk();
        $cookie = $response->getCookie(self::COOKIE, decrypt: false);
        $this->assertNotNull($cookie);
        $this->assertTrue($cookie->isHttpOnly());
        $this->assertSame(self::URL, $cookie->getPath());
        $this->assertMatchesRegularExpression('/^[0-9a-f]{64}$/', $cookie->getValue());

        return $cookie->getValue();
    }

    private function join(string $ticket): TestResponse
    {
        return $this->withUnencryptedCookie(self::COOKIE, $ticket)->post(self::JOIN, [], self::QUEUE_HEADER);
    }

    private function heartbeat(string $ticket): TestResponse
    {
        return $this->withUnencryptedCookie(self::COOKIE, $ticket)->post(self::HEARTBEAT, [], self::QUEUE_HEADER);
    }

    private function assertPrivateNoStore(TestResponse $response): void
    {
        $this->assertTrue($response->headers->hasCacheControlDirective('private'));
        $this->assertTrue($response->headers->hasCacheControlDirective('no-store'));
    }
}
