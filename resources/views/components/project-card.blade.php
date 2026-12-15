@props(['project'])
<a href="{{ route('portfolio.show', $project->slug) }}" class="project">
    <figure><x-project-art :project="$project" /></figure>
    <div class="project-copy">
        <small>{{ $project->client ?: __('Development') }} &nbsp; / &nbsp; {{ $project->completed_at?->year ?? __('Ongoing') }}</small>
        <h3>{{ $project->title }} <x-icon name="ArrowUpRight" size="27" /></h3>
        <p>{{ $project->description }}</p>
        <div class="tags">
            @foreach(array_slice($project->tech_stack ?? [], 0, 5) as $tech)<span>{{ $tech }}</span>@endforeach
        </div>
        <span class="sr-only">{{ __('View Case Study') }}</span>
    </div>
</a>
