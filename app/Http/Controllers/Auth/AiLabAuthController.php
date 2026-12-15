<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\AccessRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class AiLabAuthController extends Controller
{
    private function app(Request $request): array
    {
        $request->validate(['audience' => 'required|string|max:80']);
        $app = config('services.ai_lab.apps.'.$request->string('audience'));
        abort_unless(is_array($app) && strlen($app['secret'] ?? '') >= 32 && !empty($app['url']) && config('services.ai_lab.cache_store'), 503);
        abort_unless(hash_equals($app['secret'], $request->bearerToken() ?? ''), 401);
        return $app;
    }

    public function exchange(Request $request)
    {
        $app = $this->app($request);
        $request->validate(['token' => ['nullable', 'regex:/^[A-Za-z0-9]{64}$/'], 'code' => ['nullable', 'regex:/^[A-Za-z0-9]{48}$/']]);
        $code = $request->input('code');
        $grantToken = $request->input('token');
        abort_unless((bool) $code xor (bool) $grantToken, 400);

        if ($code) {
            $key = 'ai-lab:code:'.hash('sha256', $code);
            $cache = Cache::store(config('services.ai_lab.cache_store'));
            $session = $cache->get($key);
            abort_unless(is_array($session) && $session['audience'] === $request->input('audience') && $session['expires_at'] > now()->timestamp, 401);
            // Claim once across workers. Cache::pull() reads and deletes separately.
            abort_unless($cache->add($key.':claimed', true, 60), 401);
            $cache->forget($key);
            $expiresAt = AccessRequest::whereKey($session['grant_id'])->where('status', 'approved')->where('expires_at', '>', now())->value('expires_at');
            abort_unless($expiresAt, 401);
            $session['expires_at'] = $expiresAt->timestamp;
        } else {
            $hash = hash('sha256', $grantToken);
            $grant = AccessRequest::where('token', $hash)->where('status', 'approved')->where('expires_at', '>', now())->first();
            abort_unless($grant && $grant->portfolio && rtrim($grant->portfolio->url, '/') === rtrim($app['url'], '/'), 401);
            abort_unless(AccessRequest::whereKey($grant->id)->where('token', $hash)->update(['token' => null]) === 1, 401);
            $session = ['audience' => $request->input('audience'), 'grant_id' => $grant->id, 'expires_at' => $grant->expires_at->timestamp];
        }

        $token = Str::random(64);
        abort_unless(Cache::store(config('services.ai_lab.cache_store'))->put('ai-lab:session:'.hash('sha256', $token), $session, $session['expires_at'] - now()->timestamp), 503);
        \App\Models\Engagement::count('live', $session['audience']);
        return response()->json(['token' => $token, 'audience' => $session['audience'], 'expires_at' => $session['expires_at']])->header('Cache-Control', 'no-store');
    }

    public function verify(Request $request)
    {
        $this->app($request);
        $request->validate(['token' => ['required', 'regex:/^[A-Za-z0-9]{64}$/']]);
        $session = Cache::store(config('services.ai_lab.cache_store'))->get('ai-lab:session:'.hash('sha256', $request->input('token')));
        abort_unless(is_array($session) && $session['audience'] === $request->input('audience') && $session['expires_at'] > now()->timestamp, 401);
        abort_unless(AccessRequest::whereKey($session['grant_id'])->where('status', 'approved')->where('expires_at', '>', now())->exists(), 401);
        return response()->json([
            'valid' => true,
            'audience' => $session['audience'],
            'expires_at' => $session['expires_at'],
            'template_type' => config('app.template_type'),
        ])->header('Cache-Control', 'no-store');
    }

    public function handoff(Request $request)
    {
        $request->validate(['token' => ['required', 'regex:/^[A-Za-z0-9]{64}$/']]);
        $hash = hash('sha256', $request->input('token'));
        $grant = AccessRequest::where('token', $hash)->where('status', 'approved')->where('expires_at', '>', now())->first();
        abort_unless($grant && $grant->portfolio, 401);
        $audience = $grant->portfolio->liveAudience();
        abort_unless($audience, 503);
        $app = config('services.ai_lab.apps.'.$audience);
        $code = Str::random(48);
        $cache = Cache::store(config('services.ai_lab.cache_store'));
        $key = 'ai-lab:code:'.hash('sha256', $code);
        abort_unless($cache->put($key, [
            'audience' => $audience, 'grant_id' => $grant->id, 'expires_at' => now()->addSeconds(60)->timestamp,
        ], 60), 503);
        // Keep the grant usable if the cache write fails. Only the winner receives a code.
        if (AccessRequest::whereKey($grant->id)->where('token', $hash)->update(['token' => null]) !== 1) {
            $cache->forget($key);
            abort(401);
        }
        return redirect()->away(rtrim($app['url'], '/').'/auth/callback?code='.$code.'&lang='.app()->getLocale())
            ->header('Cache-Control', 'no-store');
    }
}
