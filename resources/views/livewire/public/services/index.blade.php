<div>
    <header class="lead">
        <div class="label">{{ __('Expertise & Services') }}</div><h1>{{ __('How I can help') }}</h1>
        <p>{{ __('Explore my work or bring a specific problem to discuss.') }}</p>
    </header>
    @foreach($services as $service)
        <a class="link-row" id="service-{{ $service->id }}" href="{{ route('contact') }}" data-contact>
            <span class="service-icon" aria-hidden="true">@safeSvg($service->icon ?? '')</span>
            <div><h2>{{ $service->title }}</h2><p>{{ $service->description }}</p></div>
            <x-icon name="ArrowUpRight" size="30" />
        </a>
    @endforeach
    <x-contact-cta />
</div>
