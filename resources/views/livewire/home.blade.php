<div>
    @php
        $work = $portfolios->where('type', '!=', 'ai_agent');
        $lab = $portfolios->where('type', 'ai_agent');
        $interactive = config('app.template_type') === 'interactive';
        $listing = $interactive ? $lab->first(fn ($p) => $p->labTool() === 'image-caption') : null;
        // Keep edited CMS text when changing the starter copy for a different template.
        $copy = function ($key, $editorial, $alternate) use ($hero, $interactive) {
            $text = (string) ($hero[$key] ?? __($editorial));
            return $interactive && $text === __($editorial) ? __($alternate) : $text;
        };
    @endphp
    <section class="hero {{ config('app.template_type') }}">
        <div class="intro">
            <!-- <div class="label">{{ $hero['hero_badge'] ?? __('Senior full-stack engineer') }}</div> -->
            <h1>{{ $copy('hero_title_prefix', 'Hi, I’m Ichsan', 'Web systems.') }}<br><em>{{ $copy('hero_title_highlight', 'Dwi Nugraha.', 'Practical AI.') }}</em> {{ $hero['hero_title_suffix'] ?? '' }}</h1>
            @if(isset($hero['hero_subline']))<p class="mb-3">{{ $hero['hero_subline'] }}</p>@endif
            <p>{{ $copy('hero_description', 'I build web platforms for public data, hiring and logistics. Try my AI tools for everyday retail work.', 'I’m Ichsan. Try four AI tools for a growing retailer, from checking supplier terms to writing product listings.') }}</p>
            <div class="actions">
                @if($interactive)
                    <a href="{{ route('ai-lab.index') }}" class="action primary"><x-icon name="FlaskConical" /> {{ __('Explore AI Lab') }} <x-icon name="ArrowRight" /></a>
                    <a href="#portfolio" class="action ghost">{{ $copy('hero_cta_projects','Explore my work','View work') }} <x-icon name="ArrowDownRight" /></a>
                @else
                    <a href="#portfolio" class="action primary">{{ $hero['hero_cta_projects'] ?? __('Explore my work') }} <x-icon name="ArrowDownRight" /></a>
                    <a href="{{ route('ai-lab.index') }}" class="action ghost"><x-icon name="FlaskConical" /> {{ __('Try AI Lab') }}</a>
                @endif
            </div>
        </div>
        @if($listing)
            <div class="scan-card" x-data="{ view: 1 }">
                <div class="scan-head"><x-icon name="ScanLine" /> AI Lab <span>/</span> {{ __('Product listing') }} <small>{{ __('Sample') }}</small></div>
                <div class="scanner">
                    <i></i><i></i><i></i><i></i>
                    <img class="mug" width="1000" height="900" alt="{{ __('Sea-green mug') }}" src="{{ asset('editorial/mug1.webp') }}"
                         x-bind:src="@js(asset('editorial')) + '/mug' + view + '.webp'">
                    <span class="target first">{{ __('Glaze') }}</span><span class="target second">{{ __('Handle') }}</span>
                    <div class="views">
                        @foreach([1,0,2] as $camera)
                            <button type="button" x-on:click="view={{ $camera }}" x-bind:aria-pressed="view === {{ $camera }}"
                                    aria-label="{{ __('Product view :number', ['number' => $loop->iteration]) }}"></button>
                        @endforeach
                    </div>
                </div>
                <div class="scan-foot">
                    <div><small>Lagoon / 01</small><strong>{{ __('Sea-green mug') }}</strong></div>
                    <a href="{{ route('ai-lab.show', $listing->slug) }}" class="action mini">{{ __('Try sample') }} <x-icon name="ArrowUpRight" /></a>
                </div>
            </div>
        @else
            <figure class="desk"><img src="{{ asset('editorial/desk.svg') }}" width="640" height="524" alt="{{ __('Ink drawing of a vintage computer, keyboard, plant and coffee mug.') }}"></figure>
        @endif
    </section>
    @foreach($interactive ? ['ai-lab','portfolio'] : ['portfolio','ai-lab'] as $section)
        @continue($section === 'ai-lab' && $lab->isEmpty())
        <section class="band" id="{{ $section }}">
            <div class="section-head">
                <h2>{{ $section === 'portfolio' ? __('Selected projects') : __('Inside AI Lab') }}</h2>
                <a href="{{ route($section.'.index') }}" class="text-link">{{ $section === 'portfolio' ? __('All projects') : __('Explore all tools') }} <x-icon name="ArrowRight" /></a>
            </div>
            @if($section === 'portfolio')
                <div class="work-grid">
                    @forelse($work as $project)
                        <x-project-card :project="$project" />
                    @empty
                        <p>{{ __('No projects published yet.') }}</p>
                    @endforelse
                </div>
            @else
                <x-lab-cards :projects="$lab" />
            @endif
        </section>
    @endforeach
    @if($services->isNotEmpty())
        <section class="band split" id="services">
            <h2>{{ __('Core Expertise') }}</h2>
            <div>
                @foreach($services->take(4) as $service)
                    <a href="{{ route('services.index') }}#service-{{ $service->id }}" class="link-row">
                        <span class="service-icon" aria-hidden="true">@safeSvg($service->icon ?? '')</span>
                        <strong>{{ $service->title }}</strong><x-icon name="ArrowUpRight" />
                    </a>
                @endforeach
            </div>
        </section>
    @endif
    @if($aboutPage)
        <section class="band split" id="about">
            <h2>{{ $aboutPage->title }}</h2>
            <div>
                <p>{{ $hero['hero_philosophy'] ?? Str::limit(trim(preg_replace('/\s+/', ' ', strip_tags((string)$aboutPage->content))), 240) }}</p>
                @if(isset($hero['profile_location']))<p>{{ $hero['profile_location'] }} · {{ $hero['profile_availability'] ?? '' }}</p>@endif
                <a data-contact class="text-link mr-4" href="https://www.linkedin.com/in/ichsan-dwi-nugraha-694a6a114" rel="noopener noreferrer" target="_blank">{{ $hero['hero_cta_linkedin'] ?? 'LinkedIn' }} <x-icon name="ArrowUpRight" /></a>
                <a href="{{ route('about') }}" class="text-link">{{ __('More about me') }} <x-icon name="ArrowRight" /></a>
            </div>
        </section>
    @endif
    <x-contact-cta />
</div>
