<div>
    <div class="reading">
        <nav class="flex gap-3 items-center mt-8" aria-label="{{ __('Breadcrumb') }}">
            <a class="text-link" href="{{ url('/') }}">{{ __('Home') }}</a> /
            <a class="text-link" href="{{ route('blog.index') }}">{{ __('Blog') }}</a>
        </nav>
        <header class="lead">
            <div class="label">{{ $post->published_at?->locale(app()->getLocale())->translatedFormat('j M Y') }}</div>
            <h1>{{ $post->title }}</h1>
            <p>{{ $post->excerpt }}</p>
        </header>
        <article class="space-y-8">
        @foreach($post->blocks as $block)
            @if($block['type'] === 'text')
                <x-blog.text :data="$block['data']" />
            @endif

            @if($block['type'] === 'image' || $block['type'] === 'gallery')
                <x-blog.carousel :images="$block['images'] ?? []" />
            @endif

            @if($block['type'] === 'video')
                <x-blog.video :url="$block['url'] ?? ''" />
            @endif

            @if($block['type'] === 'pdf')
                <x-blog.pdf :file="$block['file'] ?? ''" :title="$block['title'] ?? ''" />
            @endif
        @endforeach
        </article>
        @if($related_posts->isNotEmpty())
            <h2 class="my-8">{{ __('More articles') }}</h2>
            @foreach($related_posts as $related)
                <a class="link-row" href="{{ route('blog.show', $related->slug) }}">{{ $related->title }} <x-icon name="ArrowRight" /></a>
            @endforeach
        @endif
    </div>
    <x-contact-cta />
</div>
