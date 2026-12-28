<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Serves the HTML files in public/games. The web server hands them to Laravel (see
 * public/.htaccess) so that switching games off also blocks direct links to them.
 */
class GameFileController extends Controller
{
    public function __invoke(Request $request, string $slug): Response
    {
        $file = public_path("games/{$slug}.html");
        abort_unless(isset(config('games')[$slug]) && is_file($file), 404);

        $response = response()->file($file, [
            'Content-Type' => 'text/html',
            'Content-Security-Policy' => $this->policy(file_get_contents($file)),
        ]);

        // Shared caches must not keep these: the admin switch has to work at once.
        $response->setPrivate();
        $response->headers->addCacheControlDirective('no-cache');
        $response->isNotModified($request);

        return $response;
    }

    /**
     * Everything a game needs is in public/games. Its inline scripts are allowed by hash,
     * so an injected script does not run. MediaPipe needs wasm-unsafe-eval.
     */
    private function policy(string $html): string
    {
        // Browsers hash the script after turning CRLF into LF.
        preg_match_all('#<script>(.*?)</script>#s', str_replace("\r\n", "\n", $html), $scripts);
        $hashes = array_map(
            fn (string $script) => "'sha256-".base64_encode(hash('sha256', $script, true))."'",
            $scripts[1]
        );

        return implode('; ', [
            "default-src 'none'",
            "script-src 'self' 'wasm-unsafe-eval' ".implode(' ', $hashes),
            "style-src 'self' 'unsafe-inline'",
            "font-src 'self'",
            "img-src 'self' data: blob:",
            "media-src 'self' blob: mediastream:",
            "connect-src 'self'",
            "object-src 'none'",
            "base-uri 'none'",
            "form-action 'none'",
            "frame-ancestors 'self'",
        ]);
    }
}
