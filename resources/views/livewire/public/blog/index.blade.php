<div>
    <header class="lead">
        <div class="label">{{ __('Blog') }}</div><h1>{{ __('Engineering notes') }}</h1>
        <p>{{ __('Notes on web platforms, working with data, and practical uses of AI.') }}</p>
    </header>
    <div class="mb-12">
        @forelse($posts as $post)
            <a class="link-row" href="{{ route('blog.show', $post->slug) }}">
                <div>
                    <small>{{ $post->published_at->locale(app()->getLocale())->translatedFormat('j M Y') }} · {{ $post->author?->name }}</small>
                    <h2>{{ $post->title }}</h2><p>{{ $post->excerpt }}</p>
                </div>
                <x-icon name="ArrowUpRight" size="30" />
            </a>
        @empty
            <p>{{ __('No posts found.') }}</p>
        @endforelse
        {{ $posts->links() }}
    </div>
    <x-contact-cta />
</div>
