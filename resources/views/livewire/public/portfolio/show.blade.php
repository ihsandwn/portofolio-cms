<div>
    <a href="{{ route('portfolio.index') }}" class="back"><x-icon name="ArrowLeft" /> {{ __('All projects') }}</a>
    <section class="split case">
        <div>
            <div class="lead">
                <div class="label">{{ $portfolio->type === 'consulting' ? __('Consulting') : __('Web Dev') }} · {{ $portfolio->completed_at?->year ?? __('Ongoing') }}</div>
                <h1>{{ $portfolio->title }}</h1>
                <p>{{ trim((string) $portfolio->description) ?: __('Summary not available.') }}</p>
            </div>
            <h2 class="sr-only">{{ __('Tech Stack') }}</h2>
            <div class="tags">@foreach($portfolio->tech_stack ?? [] as $tech)<span>{{ $tech }}</span>@endforeach</div>
            <div class="actions">
                @foreach(['url'=>'Visit Site','repo_url'=>'View Code'] as $key=>$label)
                    @if(preg_match('~^https?://~i', (string)$portfolio->$key))
                        <a href="{{ $portfolio->$key }}" class="action {{ $key === 'url' ? 'primary' : 'ghost' }}" target="_blank" rel="noopener noreferrer">{{ __($label) }} <x-icon name="ArrowUpRight" /></a>
                    @endif
                @endforeach
                <a href="{{ route('contact') }}" data-contact class="action ghost">{{ __('Discuss a project') }} <x-icon name="Mail" /></a>
            </div>
        </div>
        <figure>
            <x-project-art :project="$portfolio" />
            <figcaption>{{ $portfolio->image ? __('Project image') : __('Project illustration') }} &nbsp;/&nbsp; {{ $portfolio->client ?: __('Confidential') }}</figcaption>
        </figure>
    </section>
    <section class="band split items-start">
        <div>
            <h2>{{ __('Context') }}</h2>
            <dl class="mt-6 space-y-4">
                <div><dt class="label">{{ __('Role') }}</dt><dd>{{ data_get($portfolio->meta_data, 'role') ?? __('Contribution details in case study') }}</dd></div>
                <div><dt class="label">{{ __('Status') }}</dt><dd>{{ $portfolio->completed_at?->locale(app()->getLocale())->translatedFormat('F Y') ?? __('Ongoing') }}</dd></div>
            </dl>
        </div>
        <div>
            <h2>{{ __('Approach and evidence') }}</h2>
            @if($portfolio->case_study)
                <article class="prose-blueprint mt-6">@safeHtml(Str::markdown($portfolio->case_study))</article>
            @else
                <p class="mt-6">{{ __('Case study not documented yet. Measured outcomes are listed only when documented.') }}</p>
            @endif
        </div>
    </section>
    <x-contact-cta />
</div>
