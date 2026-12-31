<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * OWASP-oriented security headers (non-CSP).
 *
 * Game files set their own CSP in GameFileController. For the rest of the site
 * Content-Security-Policy is intentionally not set here: Vite dev (separate origin), Livewire,
 * CDNs, and reverse proxies make an app-wide CSP easy to get wrong. Add CSP at your edge
 * (nginx, Cloudflare “CSP”, etc.) once your real script/style/connect origins are known, or
 * use a package such as spatie/laravel-csp with environment-specific rules.
 *
 * @see docs/CSP-TROUBLESHOOTING.md
 */
class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('X-Frame-Options', 'SAMEORIGIN');
        // OWASP: the old XSS filter can itself be abused, so it is switched off.
        $response->headers->set('X-XSS-Protection', '0');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        // Games run in a same-origin iframe; its allow="camera" only works if this page may use the camera.
        $camera = $request->routeIs('games.play', 'games.file') ? '(self)' : '()';
        $response->headers->set('Permissions-Policy', "geolocation=(), microphone=(), camera={$camera}");
        // Do not advertise the PHP version.
        $response->headers->remove('X-Powered-By');
        if (! headers_sent()) {
            header_remove('X-Powered-By');
        }
        // Runtime evidence: only game files get a CSP from Laravel. If DevTools shows CSP elsewhere,
        // it comes from a proxy, host panel, CDN, extension, or <meta> — see docs/CSP-TROUBLESHOOTING.md
        $response->headers->set('X-CSP-Source', $response->headers->has('Content-Security-Policy') ? 'laravel:games' : 'laravel:none');

        return $response;
    }
}
