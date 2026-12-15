<div>
    <article class="reading">
        <header class="lead"><h1>{{ $page->title }}</h1></header>
        <div class="prose-blueprint"><h2 class="sr-only">{{ __('Content') }}</h2>@safeHtml($page->content ?? '')</div>
    </article>
    <x-contact-cta />
</div>
