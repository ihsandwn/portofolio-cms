<?php

namespace App\Http\Middleware;

use App\Models\Setting;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureWniSimulatorEnabled
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! Setting::routeEnabled('wni-simulator')) {
            return to_route('portfolio.index', status: 302, headers: ['Cache-Control' => 'private, no-store']);
        }

        return $next($request);
    }
}
