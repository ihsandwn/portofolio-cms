<div>
    @php
        $audience = $project->labTool();
        $live = $project->liveAudience();
        $tool = \App\Models\Portfolio::LAB_TOOLS[$audience] ?? null;
        $samples = collect($projects ?? [])->filter(fn ($item) => $item->labTool())->values();
        $position = $samples->search(fn ($item) => $item->labTool() === $audience);
        $next = $position !== false && $samples->count() > 1 ? $samples[($position + 1) % $samples->count()] : null;
        $notes = [
            'photo' => 'Use a public product photo. Check capacity, materials and safety claims with your supplier.',
            'pdf' => 'Extracted PDF text and embeddings expire after 30 minutes by default. Cleanup runs on later uploads. Verify each deadline against the original agreement.',
            'reviews' => 'Remove names and order numbers. Review each reply before sending it.',
            'hr' => 'Use a fictional or anonymized résumé. Interviewers verify evidence and make every hiring decision.',
        ];
    @endphp
    <nav class="tool-nav" aria-label="{{ __('AI Lab') }}">
        <a href="{{ route('ai-lab.index').($tool && config('app.template_type') === 'interactive' ? '#'.$tool[0] : '') }}" class="back"><x-icon name="ArrowLeft" /> {{ __('AI Lab') }}</a>
        <div>
            @foreach($projects ?? [] as $item)
                @if($other = \App\Models\Portfolio::LAB_TOOLS[$item->labTool()] ?? null)
                    <a href="{{ route('ai-lab.show', $item->slug) }}" @if($item->labTool() === $audience) class="active" aria-current="page" @endif>
                        <x-icon :name="$other[2]" size="17" /> {{ __(['photo'=>'Listing','pdf'=>'Contracts','reviews'=>'Feedback','hr'=>'Hiring'][$other[0]]) }}
                    </a>
                @endif
            @endforeach
        </div>
    </nav>
    <header class="tool-heading">
        <div>
            <div class="label">{{ $tool ? __('Retail sample · Lagoon') : __('AI Laboratory') }}</div>
            <h1>{{ $tool ? __($tool[4]) : $project->title }}</h1>
        </div>
        @if($live)<a class="action ghost" href="#live">{{ __('Try with your data') }} <x-icon name="ArrowDownRight" /></a>@endif
    </header>
    @if($tool)
        <div wire:ignore data-sample="{{ $tool[0] }}" data-tool="{{ $audience }}" data-assets="{{ asset('editorial') }}">
            <p>{{ __($tool[3]) }}</p>
            <noscript>{{ __('Enable JavaScript to run the sample.') }}</noscript>
        </div>
    @else
        <p>{{ $project->description }}</p>
    @endif
    <div class="section-head next">
        <a href="{{ route('contact') }}" data-contact class="text-link">{{ __('Discuss a similar tool') }} <x-icon name="ArrowUpRight" /></a>
        @if($next)
            <a href="{{ route('ai-lab.show', $next->slug) }}" class="text-link">{{ __('Next sample') }} · {{ __(\App\Models\Portfolio::LAB_TOOLS[$next->labTool()][1]) }} <x-icon name="ArrowRight" /></a>
        @else
            <a href="{{ route('ai-lab.index') }}" class="text-link">{{ __('Explore all tools') }} <x-icon name="ArrowRight" /></a>
        @endif
    </div>

    <section id="live" class="lab-access">
        <div class="label">{{ __('Demonstration / Case Study') }}</div>
        <h2 class="my-4">{{ $tool ? __($tool[1]) : $project->title }}</h2>
        @if($tool)<p>{{ __($notes[$tool[0]]) }}</p>
        @elseif($project->case_study)<article class="prose-blueprint">@safeHtml(Str::markdown($project->case_study))</article>@endif
        <details>
            <summary>{{ __('Demo notes') }} · {{ __('Privacy & retention') }}</summary>
            <dl>
                @foreach(['Intended use'=>'AI Lab Intended Use', 'Input handling'=>'AI Lab Input Handling', 'Output handling'=>'AI Lab Output Handling', 'Limitations'=>'AI Lab Limitations', 'Privacy & retention'=>'AI Lab Retention'] as $label=>$copy)
                    <div><dt>{{ __($label) }}</dt><dd>{{ __($copy) }}</dd></div>
                @endforeach
                <div><dt>{{ __('Tech Stack') }}</dt><dd>{{ $tool ? 'Next.js · Gemini'.($tool[0] === 'pdf' ? ' · PostgreSQL' : '') : implode(' · ', $project->tech_stack ?? []) }}</dd></div>
            </dl>
        </details>
        @if($live)
            @if($accessRequested)
                <div class="panel" role="status" x-data="{ sent: false, expired: false }"
                     x-init="setTimeout(() => expired = true, Math.max(0, {{ $expiresAt }} * 1000 - Date.now()))">
                    <h3 x-show="!expired">{{ __('Access Granted!') }}</h3>
                    <p x-show="!sent && !expired">{{ __('Your secure session is ready.') }} {{ __('Access expires after 10 minutes.') }}</p>
                    <p x-cloak x-show="sent && !expired">{{ __('Continue in the new tab. This link can only be used once.') }}</p>
                    <p x-cloak x-show="expired">{{ __('Session expired. Your sample is still available.') }}</p>
                    @include('livewire.public.ai-lab.partials.handoff-form')
                    <button class="text-link" type="button" wire:click="resetAccess">{{ __('Request another session') }}</button>
                </div>
            @else
                <form class="panel" wire:submit="requestAccess">
                    <h3>{{ __('Live AI access') }}</h3>
                    <p>{{ __('Two 10-minute sessions per tool, per email, each calendar month. Gemini processes live inputs.') }}</p>
                    <label>{{ __('Email address') }}
                        <input id="demo-email" type="email" autocomplete="email" maxlength="254" wire:model="email" required
                               aria-describedby="privacy @error('email') email-error @enderror" placeholder="{{ __('Enter your email to access...') }}">
                    </label>
                    @error('email')<div role="alert" id="email-error">{{ $message }}</div>@enderror
                    <p id="privacy" class="text-sm">{{ __('AI Lab Privacy Notice') }}</p>
                    <button type="submit" class="action primary" wire:loading.attr="disabled">
                        <span wire:loading.remove wire:target="requestAccess">{{ __('Request Access') }}</span>
                        <span wire:loading wire:target="requestAccess">{{ __('Verifying...') }}</span>
                        <x-icon name="ArrowRight" />
                    </button>
                </form>
            @endif
        @elseif($project->url || $tool)
            <p role="status">{{ __('Live AI is unavailable right now.') }}</p>
        @endif
        @if(preg_match('~^https?://~i', (string)$project->repo_url))
            <a href="{{ $project->repo_url }}" class="text-link" target="_blank" rel="noopener noreferrer">{{ __('View Code') }} <x-icon name="ArrowUpRight" /></a>
        @endif
    </section>
</div>
