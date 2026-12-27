<x-layouts.app :title="__('Page Unavailable')">
    {{-- Livewire only auto-injects its assets into 200 responses, and this page is a 503. --}}
    @livewireStyles

    <header class="lead">
        <h1>{{ __('Page Unavailable') }}</h1>
        <p><a href="/" class="action primary">{{ __('Back to Home') }} <x-icon name="ArrowRight" /></a></p>
    </header>

    @livewireScripts
</x-layouts.app>
