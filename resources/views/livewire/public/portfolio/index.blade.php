<div>
    <header class="lead">
        <div class="label">{{ __('Portfolio') }}</div><h1>{{ __('Selected Work') }}</h1>
        <p>{{ __('Explore the projects, my role, and the engineering behind each one.') }}</p>
    </header>
    <div class="switches mb-8" role="group" aria-label="{{ __('Project type') }}">
        @foreach(['all'=>'All projects','web'=>'Web Dev','consulting'=>'Consulting','ai_agent'=>'AI Lab'] as $key=>$label)
            <button type="button" wire:click="$set('filter', '{{ $key }}')" aria-pressed="{{ $filter === $key ? 'true' : 'false' }}">{{ __($label) }}</button>
        @endforeach
    </div>
    <div aria-live="polite" class="mb-12">
        @if($portfolios->isNotEmpty())
            <h2 class="sr-only">{{ __('Selected projects') }}</h2>
            <div class="work-grid mb-10">
                @foreach($portfolios as $project)<x-project-card :project="$project" />@endforeach
            </div>
            {{ $portfolios->links() }}
        @elseif($lab->isEmpty())
            <p>{{ __('No projects published yet.') }}</p>
        @endif
        @if($lab->isNotEmpty())
            <h2 class="my-8">{{ __('AI Lab') }}</h2>
            <x-lab-cards :projects="$lab" />
        @endif
    </div>
    <x-contact-cta />
</div>
