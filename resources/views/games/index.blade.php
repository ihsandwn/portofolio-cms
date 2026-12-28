<x-layouts.app :title="__('Games')" :description="__('Games Description')">
    <header class="lead">
        <div class="label">{{ __('Play') }}</div><h1>{{ __('Games') }}</h1>
        <p>{{ __('Games Description') }} {{ __('Games Camera Note') }}</p>
    </header>
    <div class="mb-12">
        @foreach($games as $slug => $name)
            {{-- No wire:navigate: the play page needs a real page load for its camera Permissions-Policy to apply. --}}
            <a class="link-row" href="{{ route('games.play', $slug) }}">
                <h2>{{ $name }}</h2>
                <x-icon name="Play" size="30" />
            </a>
        @endforeach
    </div>
    @if($saweria = \App\Models\Setting::saweriaUrl())
        <section class="mb-16 flex flex-wrap items-center justify-between gap-6" aria-labelledby="donate">
            <div>
                <h2 id="donate">{{ __('Donate Title') }}</h2>
                <p class="mt-2 max-w-[56ch]">{{ __('Donate Text') }}</p>
            </div>
            <x-saweria-button :url="$saweria" />
        </section>
    @endif
</x-layouts.app>
