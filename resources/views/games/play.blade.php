<x-layouts.app :title="$name" :description="__('Games Description')">
    <nav class="tool-nav" aria-label="{{ __('Games') }}">
        <a href="{{ route('games.index') }}" class="back"><x-icon name="ArrowLeft" /> {{ __('Games') }}</a>
    </nav>
    <header class="tool-heading !my-5">
        <div class="flex flex-wrap items-center gap-3">
            <div>
                <h1 class="!mt-0">{{ $name }}</h1>
                @if(isset($meaning) && app()->getLocale() === 'id')<p class="!mt-1">{{ $meaning }}</p>@endif
            </div>
            <x-game-audience :audience="$audience" />
        </div>
        {{-- Opens the game file itself, which also works on iPhones, where pages cannot go fullscreen. --}}
        <div class="flex flex-wrap items-center gap-3">
            <x-saweria-button />
            <a href="{{ asset('games/'.$slug.'.html') }}" class="action ghost">{{ __('Play Full Screen') }} <x-icon name="ArrowUpRight" /></a>
        </div>
    </header>

    {{-- Sized to the visible screen so the whole game fits on a phone, upright or sideways. The strip left over is for scrolling past it. --}}
    <iframe
        src="{{ asset('games/'.$slug.'.html') }}"
        title="{{ $name }}"
        allow="camera; fullscreen; autoplay"
        class="block w-full h-[calc(100svh-4rem)] [@media(min-width:768px)_and_(min-height:600px)]:h-[75vh] border border-outline-variant/40 [border-radius:var(--round)]"
    ></iframe>
</x-layouts.app>
