@props(['projects', 'catalog' => false])
<div class="{{ $catalog ? 'catalog' : 'tiles' }}">
    @foreach($projects as $project)
        @php
            $tool = \App\Models\Portfolio::LAB_TOOLS[$project->labTool()] ?? null;
            [$key, $title, $icon, $description] = $tool ?? ['pdf', (string)$project->title, 'FlaskConical', (string)$project->description];
        @endphp
        <a href="{{ route('ai-lab.show', $project->slug) }}" class="{{ $catalog ? 'catalog-card' : 'tile '.$key }}">
            @if($catalog)
                <figure class="{{ $key }}">
                    @if($key === 'photo')
                        <img class="mug" src="{{ asset('editorial/mug1.webp') }}" width="1000" height="900" alt="">
                    @else
                        <div class="paper" aria-hidden="true"><x-icon :name="$icon" size="36" /><hr><hr><hr></div>
                    @endif
                </figure>
                <div>
                    <small>{{ str_pad($loop->iteration, 2, '0', STR_PAD_LEFT) }} &nbsp;/&nbsp; {{ $tool ? __($title) : $title }}</small>
                    <h2>{{ $tool ? __($tool[4]) : $title }}</h2>
                    <p>{{ $tool ? __($description) : $description }}</p>
                    <span class="text-link">{{ $tool ? __('Try sample') : __('See Demonstration') }} <x-icon name="ArrowRight" /></span>
                </div>
            @else
                <div class="tile-title"><span class="tool-icon"><x-icon :name="$icon" size="24" /></span><x-icon name="ArrowUpRight" size="21" /></div>
                <h3>{{ $tool ? __($title) : $title }}</h3>
                <p>{{ $tool ? __($description) : $description }}</p>
            @endif
        </a>
    @endforeach
</div>
