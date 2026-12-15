<div>
    <div class="studio-heading">
        <h1>{{ __('Engagement') }}</h1>
        <div role="group" aria-label="{{ __('Time period') }}" class="studio-tabs">
            @foreach([30,7] as $range)
                <button type="button" aria-pressed="{{ $days === $range ? 'true' : 'false' }}" wire:click="$set('days', {{ $range }})">{{ __(':count days', ['count'=>$range]) }}</button>
            @endforeach
        </div>
    </div>
    <p class="text-secondary mb-6">{{ __('Anonymous totals for this period. Counts include repeat visits.') }}</p>
    <div class="studio-totals" aria-live="polite">
        @foreach(['sample'=>'Samples completed','live'=>'Live starts','contact'=>'Contact clicks'] as $event=>$name)
            <div><span>{{ __($name) }}</span><strong>{{ number_format($counts->where('event', $event)->sum('total')) }}</strong></div>
        @endforeach
    </div>
    <section class="studio-panel my-7">
        <h2>{{ __('AI Lab usage') }}</h2>
        @foreach(\App\Models\Portfolio::LAB_TOOLS as $tool=>$info)
            @php($activity = $counts->where('tool', $tool)->pluck('total', 'event'))
            <div class="usage-row">
                <span>{{ __($info[1]) }}</span>
                <meter min="0" max="{{ max(1, $counts->where('event','sample')->sum('total')) }}" value="{{ $activity['sample'] ?? 0 }}" aria-label="{{ __($info[1]).' · '.__('Samples completed') }}"></meter>
                <span>{{ trans_choice(':count sample|:count samples', $activity['sample'] ?? 0) }}</span>
                <span>{{ trans_choice(':count live start|:count live starts', $activity['live'] ?? 0) }}</span>
            </div>
        @endforeach
    </section>
    <div class="studio-heading">
        <h2>{{ __('Recent content') }}</h2>
        <div class="flex flex-wrap gap-3">
            @can('view_portfolios')<a class="studio-ghost" href="{{ route('admin.portfolios.create') }}" wire:navigate>{{ __('New Portfolio') }}</a>@endcan
            @can('view_blogs')<a class="studio-button" href="{{ route('admin.blog.create') }}" wire:navigate>{{ __('Write Blog') }}</a>@endcan
        </div>
    </div>
    @can('view_blogs')
        @foreach($posts as $post)
            <a class="studio-row" href="{{ route('admin.blog.edit', $post->id) }}" wire:navigate>
                <x-icon name="FileText" /> {{ $post->title }} <x-icon name="FilePenLine" />
            </a>
        @endforeach
    @endcan
    <p class="text-secondary mt-5">{{ __('Total Portfolios') }} · {{ $projects }} &nbsp; / &nbsp; {{ __('Published Blogs') }} · {{ $published }}</p>
</div>
