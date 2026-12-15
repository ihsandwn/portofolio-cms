@props(['project'])
@if($project->image)
    <img loading="lazy" class="project-art" src="{{ Storage::url($project->image) }}" alt="" width="720" height="432">
@elseif(str_contains($project->slug, 'bkpm'))
    <img loading="lazy" class="project-art" src="{{ asset('editorial/portal.svg') }}" alt="" width="720" height="432">
@else
    @php
        $team = str_contains($project->slug, 'hris');
        $color = $team ? '#bb4e2d' : (str_contains($project->slug,'shipping') ? '#243748' : ($project->type === 'consulting' ? '#72513c' : '#304f46'));
    @endphp
    <svg viewBox="0 0 720 432" aria-hidden="true" class="project-art">
        <rect width="720" height="432" fill="{{ $color }}"/>
        @for ($i=0; $i<24; $i++)
            @if($team)
                <circle cx="{{ 202+$i*13 }}" cy="216" r="158" fill="none" stroke="#ffd29c" stroke-width="1.4"/>
            @else
                <path d="M-10 {{ $i*20-100 }}L370 {{ $i*20+40 }}L735 {{ $i*20-190 }}" fill="none" stroke="#f4e4be" stroke-width="2"/>
            @endif
        @endfor
        @if($team)
            <g fill="#ffecd4" stroke="#8c301a" stroke-width="4"><circle cx="356" cy="150" r="54"/><path d="M245 319a111 94 0 0 1 222 0Z"/><circle cx="451" cy="204" r="35"/><path d="M384 319a67 65 0 0 1 134 0Z"/></g>
        @else
            <rect x="268" y="124" width="184" height="184" rx="12" fill="{{ $color }}" stroke="#f4e4be" stroke-width="3"/>
            <g transform="translate(305,161)" color="#f4e4be"><x-icon :name="$project->type === 'consulting' ? 'Layers' : (str_contains($project->slug, 'shipping') ? 'Boxes' : 'PanelTop')" size="110" /></g>
        @endif
    </svg>
@endif
