<div>
    <section class="split">
        <div class="lead">
            <div class="label">{{ $page->title }}</div><h1>Ichsan Dwi Nugraha</h1>
            <p>{{ __('I build web platforms for public data, hiring and logistics. Try my AI tools for everyday retail work.') }}</p>
            <div class="actions mt-8"><a class="action primary" href="{{ route('portfolio.index') }}">{{ __('Explore my work') }} <x-icon name="ArrowRight" /></a></div>
        </div>
        <img width="640" height="524" alt="" src="{{ asset('editorial/desk.svg') }}">
    </section>
    <article class="band prose-blueprint reading"><h2 class="sr-only">{{ __('About Me') }}</h2>@safeHtml($page->content ?? '')</article>
    <x-contact-cta />
</div>
