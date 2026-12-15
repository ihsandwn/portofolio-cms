@php
    $heading = match (request()->route()->getName()) {
        'login' => 'Welcome back',
        'register' => 'Create account',
        'password.request' => 'Forgot password?',
        'password.reset' => 'Reset password',
        'verification.notice' => 'Verify email',
        default => 'Confirm password',
    };
@endphp
<!DOCTYPE html>
<html data-template="{{ config('app.template_type') }}" lang="{{ app()->getLocale() }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>{{ __($heading) }} · Ichsan Dwi Nugraha</title>
    <link rel="icon" type="image/svg+xml" href="{{ asset('editorial/mark-'.config('app.template_type').'.svg') }}">
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="account">
    <header class="studio-bar"><x-brand /><livewire:language-switch /></header>
    <main class="entry">
        <section class="studio-panel">
            <span class="kicker">{{ __('Account') }}</span>
            <h1>{{ __($heading) }}</h1>
            {{ $slot }}
            @if(request()->routeIs('login'))
                <a class="studio-link" href="{{ route('register') }}">{{ __('Create account') }} <x-icon name="ArrowRight" /></a>
            @endif
        </section>
        <a class="studio-link" href="{{ route('home') }}"><x-icon name="ArrowLeft" /> {{ __('Back to site') }}</a>
    </main>
</body>
</html>
