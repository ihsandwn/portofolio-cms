<?php

namespace App\Http\Controllers;

use App\Services\WniQueue;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Cookie;
use Symfony\Component\HttpFoundation\Response;

class WniSimulatorController extends Controller
{
    private const NO_STORE = ['Cache-Control' => 'private, no-store'];

    private const TICKET = 'wni_ticket';

    private const CLIENT_FILE = 'wni-queue.js';

    private const CONTENT_TYPES = [
        'html' => 'text/html; charset=UTF-8',
        'css' => 'text/css; charset=UTF-8',
        'js' => 'text/javascript; charset=UTF-8',
        'mjs' => 'text/javascript; charset=UTF-8',
        'json' => 'application/json',
        'wasm' => 'application/wasm',
        'pck' => 'application/octet-stream',
        'bin' => 'application/octet-stream',
        'data' => 'application/octet-stream',
        'glb' => 'model/gltf-binary',
        'gltf' => 'model/gltf+json',
        'avif' => 'image/avif',
        'gif' => 'image/gif',
        'ico' => 'image/x-icon',
        'jpeg' => 'image/jpeg',
        'jpg' => 'image/jpeg',
        'png' => 'image/png',
        'svg' => 'image/svg+xml',
        'webp' => 'image/webp',
        'mp3' => 'audio/mpeg',
        'ogg' => 'audio/ogg',
        'wav' => 'audio/wav',
        'mp4' => 'video/mp4',
        'webm' => 'video/webm',
        'ttf' => 'font/ttf',
        'woff' => 'font/woff',
        'woff2' => 'font/woff2',
    ];

    public function __construct(private WniQueue $queue) {}

    public function __invoke(Request $request, ?string $path = null): Response
    {
        if ($request->getPathInfo() === '/wni-simulator') {
            $query = $request->getQueryString();
            $location = $query === null ? '/wni-simulator/' : '/wni-simulator/?'.$query;

            return new RedirectResponse($location, 302, self::NO_STORE);
        }

        $path ??= 'index.html';
        $extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));
        $contentType = self::CONTENT_TYPES[$extension] ?? null;
        abort_if($contentType === null || preg_match('~(?:^|/)\.|[[:cntrl:]:\\\\]~', $path), 404);

        $ticket = $this->ticket($request);
        $activeUntil = $ticket === null ? null : $this->queue->activeUntil($ticket);
        if ($activeUntil === null) {
            if ($path !== 'index.html') {
                return response('', 403, self::NO_STORE);
            }

            $this->bundleFile($path);
            $response = response()->view('games.wni-queue', [
                'locale' => $request->getPreferredLanguage(['id', 'en']),
                'clientUrl' => $this->clientUrl(),
            ], headers: self::NO_STORE);
            if ($ticket === null) {
                $response->headers->setCookie(new Cookie(
                    self::TICKET,
                    bin2hex(random_bytes(32)),
                    path: '/wni-simulator/',
                    secure: $request->isSecure(),
                    httpOnly: true,
                    sameSite: Cookie::SAMESITE_LAX,
                ));
            }

            return $response;
        }

        $file = $this->bundleFile($path);

        return $extension === 'html' ? $this->gamePage($file, $activeUntil) : $this->privateFile($file, $contentType);
    }

    public function join(Request $request): Response
    {
        $ticket = $this->queueTicket($request);
        $this->bundleFile('index.html');

        return response()->json($this->queue->admit($ticket), headers: self::NO_STORE);
    }

    public function heartbeat(Request $request): Response
    {
        $renewed = $this->queue->heartbeat($this->queueTicket($request));

        return response('', $renewed ? 204 : 409, self::NO_STORE);
    }

    public function client(): Response
    {
        return $this->privateFile(public_path(self::CLIENT_FILE), self::CONTENT_TYPES['js']);
    }

    private function ticket(Request $request): ?string
    {
        $ticket = $request->cookies->get(self::TICKET);

        return is_string($ticket) && preg_match('/\A[0-9a-f]{64}\z/', $ticket) ? $ticket : null;
    }

    private function queueTicket(Request $request): string
    {
        $ticket = $this->ticket($request);
        // The browser's same-origin script sends this header. Plain cross-origin forms cannot join.
        abort_unless($ticket !== null && $request->header('X-WNI-Queue') === '1', 403);

        return $ticket;
    }

    private function bundleFile(string $path): string
    {
        $root = realpath(config()->string('wni-simulator.path'));
        abort_unless($root !== false && is_dir($root), 404);

        // Only serve canonical files in the bundle, without following symlinks.
        $file = $root.DIRECTORY_SEPARATOR.str_replace('/', DIRECTORY_SEPARATOR, $path);
        abort_unless(realpath($file) === $file && is_file($file) && is_readable($file), 404);

        return $file;
    }

    private function gamePage(string $file, int $activeUntil): Response
    {
        $html = file_get_contents($file);
        abort_unless($html !== false, 404);

        // Start the heartbeat client before the document's larger game scripts can delay it.
        $offset = strlen($html);
        if (preg_match('~<head(?:\s[^>]*)?>~i', $html, $head, PREG_OFFSET_CAPTURE)) {
            $offset = $head[0][1] + strlen($head[0][0]);
        }
        $leaseMs = max(0, $activeUntil - now()->timestamp) * 1000;
        $client = '<script async src="'.$this->clientUrl().'" data-wni-mode="active" data-wni-lease-ms="'.$leaseMs.'"></script>';
        $html = substr_replace($html, $client, $offset, 0);

        return response($html, 200, self::NO_STORE + ['Content-Type' => self::CONTENT_TYPES['html']]);
    }

    private function privateFile(string $file, string $contentType): Response
    {
        $response = response()->file($file, ['Content-Type' => $contentType]);
        $response->setPrivate();
        $response->headers->addCacheControlDirective('no-store');

        return $response;
    }

    private function clientUrl(): string
    {
        return '/'.self::CLIENT_FILE.'?v='.filemtime(public_path(self::CLIENT_FILE));
    }
}
