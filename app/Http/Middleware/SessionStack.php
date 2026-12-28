<?php

namespace App\Http\Middleware;

/**
 * The part of the "web" group that needs a session. Public files leave it out: without it
 * they set no cookie that a shared cache could store and hand to another visitor, and
 * they create no session for every visitor.
 */
final class SessionStack
{
    public const ALL = [
        \Illuminate\Cookie\Middleware\EncryptCookies::class,
        \Illuminate\Cookie\Middleware\AddQueuedCookiesToResponse::class,
        \Illuminate\Session\Middleware\StartSession::class,
        \Illuminate\View\Middleware\ShareErrorsFromSession::class,
        \Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class,
        SetLocale::class,
    ];
}
