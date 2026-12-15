@props([
    'title' => null,
    'description' => null,
    'image' => null,
])
@php
    $siteName = 'Ichsan Dwi Nugraha';
    $siteTitle = $title ? $title . ' — ' . $siteName : __('Senior Full-Stack Developer') . ' — ' . $siteName;
    $siteDescription = $description ?? __('Site Description');
    $siteImage = $image ?: asset('editorial/social-'.config('app.template_type').'.jpg');
    $canonicalUrl = url()->current();
    $jsonLd = [
        '@context' => 'https://schema.org',
        '@type' => 'Person',
        'name' => $siteName,
        'jobTitle' => __('Senior full-stack engineer'),
        'url' => url('/'),
        'sameAs' => ['https://www.linkedin.com/in/ichsan-dwi-nugraha-694a6a114'],
        'description' => $siteDescription,
    ];
    $navItems = \App\Models\Menu::navigation();

    $navUrl = function (string $url): string {
        if (str_starts_with($url, '#') && ! request()->is('/')) {
            return url('/') . $url;
        }

        return $url;
    };
@endphp
<!DOCTYPE html>
<html data-template="{{ config('app.template_type') }}" lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="scroll-smooth">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="{{ $siteDescription }}">
    <meta name="author" content="{{ $siteName }}">
    <meta name="robots" content="index, follow">

    {{-- Canonical & alternate languages for SEO --}}
    <link rel="canonical" href="{{ $canonicalUrl }}">
    <link rel="alternate" hreflang="en" href="{{ url('/') }}">
    <link rel="alternate" hreflang="id" href="{{ url('/') }}">
    <link rel="alternate" hreflang="x-default" href="{{ url('/') }}">

    {{-- Open Graph / Social --}}
    <meta property="og:type" content="website">
    <meta property="og:url" content="{{ $canonicalUrl }}">
    <meta property="og:title" content="{{ $siteTitle }}">
    <meta property="og:description" content="{{ $siteDescription }}">
    <meta property="og:image" content="{{ $siteImage }}">
    <meta property="og:locale" content="{{ app()->getLocale() === 'id' ? 'id_ID' : 'en_US' }}">
    <meta property="og:site_name" content="{{ $siteName }}">

    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="{{ $siteTitle }}">
    <meta name="twitter:description" content="{{ $siteDescription }}">
    <meta name="twitter:image" content="{{ $siteImage }}">

    <title>{{ $siteTitle }}</title>

    <link rel="icon" type="image/svg+xml" href="{{ asset('editorial/mark-'.config('app.template_type').'.svg') }}">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="engagement" content="{{ url('/engagement') }}">
    @vite(['resources/css/app.css', 'resources/js/app.js'])

    {{-- JSON-LD Structured Data --}}
    <script type="application/ld+json">{!! json_encode($jsonLd, JSON_HEX_TAG | JSON_HEX_AMP) !!}</script>
</head>
<body class="paper-site">
    <a id="skip" href="#main">{{ __('Skip to content') }}</a>
    <header class="top" x-data="{open:false}" x-on:keydown.escape.window="if(open){ open=false; $refs.menu.focus() }" x-on:click.outside="open=false" x-on:focusout="if ($event.relatedTarget && !$el.contains($event.relatedTarget)) open=false" x-on:resize.window="if (innerWidth > 975) open=false">
        <div class="wrap top-inner">
            <x-brand />
            <nav id="navigation" x-bind:class="{open}" aria-label="{{ __('Navigation') }}" x-on:click="open=false">
                @foreach($navItems as $item)
                    @php($url = $navUrl($item->url))
                    @if(preg_match('~^(?:/(?!/)|#|https?://|mailto:|tel:)~i', $url))
                        <a href="{{ $url }}" @if(request()->is(trim($url, '/'), trim($url, '/').'/*')) aria-current="page" @endif>{{ $item->title }}</a>
                    @endif
                @endforeach
                <a href="{{ route('contact') }}" class="small-only" data-contact>{{ __('Contact') }}</a>
                <a href="{{ auth()->check() ? route('profile') : route('login') }}" class="small-only">{{ auth()->check() ? __('Profile') : __('Sign in') }}</a>
            </nav>
            <div class="top-actions">
                <livewire:language-switch />
                <a href="{{ route('contact') }}" data-contact class="action head-cta">{{ __('Let’s talk') }} <x-icon name="ArrowUpRight" /></a>
                <button type="button" class="menu" x-ref="menu" aria-controls="navigation" x-bind:aria-expanded="open" aria-label="{{ __('Toggle menu') }}"
                        x-on:click="open=!open; if(open) $nextTick(() => document.querySelector('#navigation a').focus())">
                    <span x-show="!open"><x-icon name="Menu" size="24" /></span>
                    <span x-show="open" x-cloak><x-icon name="X" size="24" /></span>
                </button>
            </div>
        </div>
    </header>
    <main id="main" class="wrap" tabindex="-1">{{ $slot }}</main>
    <footer class="wrap">
        <div><x-brand /><span>© {{ date('Y') }}</span></div>
        <div>
            <a href="{{ route('contact') }}" data-contact>{{ __('Contact') }} <x-icon name="ArrowUpRight" /></a>
            <a data-contact href="https://www.linkedin.com/in/ichsan-dwi-nugraha-694a6a114" rel="noopener noreferrer" target="_blank">LinkedIn</a>
            @auth
                <a href="{{ route('profile') }}">{{ __('Profile') }}</a>
                @role('super-admin')<a href="{{ route('admin.dashboard') }}">{{ __('Dashboard') }}</a>@endrole
            @else
                <a href="{{ route('login') }}">{{ __('Sign in') }}</a>
            @endauth
        </div>
    </footer>
</body>
</html>
