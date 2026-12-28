<?php

namespace App\Http\Middleware;

use App\Models\Setting;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Pipeline;
use Symfony\Component\HttpFoundation\Response;

/**
 * Shows the "unavailable" page while an admin has this part of the site switched off
 * in Admin > Settings. Usage: ->middleware('route.enabled:games').
 */
class EnsureRouteEnabled
{
    public function handle(Request $request, Closure $next, string $name): Response
    {
        if (! Setting::routeEnabled($name)) {
            // Game files run without a session, but this page needs it for the visitor's language.
            return Pipeline::send($request)
                ->through($request->hasSession() ? [] : SessionStack::ALL)
                ->then(fn () => response()->view('unavailable', status: 503));
        }

        return $next($request);
    }
}
