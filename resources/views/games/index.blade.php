<x-layouts.app :title="__('Games')" :description="__('Games Description')">
    <header class="lead">
        <div class="label">{{ __('Play') }}</div><h1>{{ __('Games') }}</h1>
        <p>{{ __('Games Description') }} {{ __('Games Camera Note') }}</p>
    </header>
    @foreach(['kids' => 'Games for Kids', 'adults' => 'Games for Adults'] as $audience => $title)
        <section class="mb-16" aria-labelledby="games-{{ $audience }}">
            <h2 id="games-{{ $audience }}">{{ __($title) }}</h2>
            <p class="mt-2 mb-6 max-w-[56ch]">{{ __($title.' Text') }}</p>
            @foreach(collect($games)->where('audience', $audience) as $slug => $game)
                {{-- No wire:navigate: the play page needs a real page load for its camera Permissions-Policy to apply. --}}
                <a class="link-row" href="{{ route('games.play', $slug) }}">
                    <div>
                        <h3>{{ $game['name'] }}</h3>
                        @if(isset($game['meaning']) && app()->getLocale() === 'id')<p class="!mt-1">{{ $game['meaning'] }}</p>@endif
                    </div>
                    <x-game-audience :audience="$audience" />
                    <x-icon name="Play" size="30" />
                </a>
            @endforeach
        </section>
    @endforeach
    @if($wniSimulatorEnabled)
        <a class="link-row mb-16" href="/wni-simulator/">
            <div><h2>WNI Simulator</h2></div>
            <x-icon name="Play" size="30" />
        </a>
    @endif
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
