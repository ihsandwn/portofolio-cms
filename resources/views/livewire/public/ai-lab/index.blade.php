<div>
    @php
        $interactive = config('app.template_type') === 'interactive';
        $samples = $projects->filter(fn ($project) => $project->labTool());
        $other = $interactive ? $projects->diff($samples) : $projects;
    @endphp
    <header class="lead">
        @if($interactive)
            <div class="label">{{ __('AI Lab') }} / Lagoon</div>
            <h1>{{ __('Run a retail workflow') }}</h1>
            <p>{{ __('Help a fictional shop launch a mug collection. No email or upload needed.') }}</p>
        @else
            <div class="label">{{ __('AI Laboratory') }} / {{ __('Experimental Zone') }}</div>
            <h1>{{ __('Launch a mug collection.') }}</h1>
            <p>{{ __('Lagoon is a fictional shop expanding its online store. Try four tasks with sample data. No email or upload needed.') }}</p>
        @endif
    </header>
    @if($interactive && $samples->isNotEmpty())
        <div class="workspace" data-workspace x-data="{ choice: 0 }">
            <div class="tools" role="group" aria-label="{{ __('Choose a tool') }}">
                @foreach($samples as $project)
                    @php([$key, $title, $icon] = \App\Models\Portfolio::LAB_TOOLS[$project->labTool()])
                    <button type="button" class="{{ $key }}" aria-controls="stage-{{ $key }}"
                            x-init="if (location.hash === '#{{ $key }}') choice={{ $loop->index }}"
                            x-on:click="choice={{ $loop->index }}; history.replaceState(history.state, '', '#{{ $key }}')"
                            x-bind:aria-pressed="choice === {{ $loop->index }}">
                        <span class="tool-icon"><x-icon :name="$icon" size="23" /></span>
                        {{ __($title) }} <x-icon name="ChevronRight" />
                    </button>
                @endforeach
            </div>
            <div aria-live="polite">
                @foreach($samples as $project)
                    @php([$key, $title, $icon, $description, $task] = \App\Models\Portfolio::LAB_TOOLS[$project->labTool()])
                    <section class="panel stage" id="stage-{{ $key }}" x-show="choice === {{ $loop->index }}" @unless($loop->first) x-cloak @endunless>
                        <div>
                            <small>0{{ $loop->iteration }} / 0{{ $loop->count }}</small>
                            <h2>{{ __($task) }}</h2>
                            <p>{{ __($description) }}</p>
                        </div>
                        <div class="example" data-preview="{{ $key }}">
                            @if($key === 'photo')
                                <div class="stage-image"><img src="{{ asset('editorial/mug1.webp') }}" width="1000" height="900" alt="{{ __('Sea-green mug') }}"></div>
                            @endif
                        </div>
                        <div class="actions">
                            <a href="{{ route('ai-lab.show', $project->slug) }}" class="action primary">
                                <span>{{ __('Try sample') }}</span> <x-icon name="ArrowRight" />
                            </a>
                            <small></small>
                        </div>
                    </section>
                @endforeach
            </div>
        </div>
    @endif
    @if($other->isNotEmpty())
        <x-lab-cards :projects="$other" catalog />
    @elseif($projects->isEmpty())
        <p>{{ __('No projects published yet.') }}</p>
    @endif
    <aside class="lab-notice" role="note"><x-icon name="Info" /><p>{{ __('AI Lab Privacy Intro') }}</p></aside>
    <x-contact-cta />
</div>
