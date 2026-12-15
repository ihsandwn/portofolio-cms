@props(['images'])

@php
    $slides = collect($images)->filter(fn ($image) => is_string($image) && $image !== ''
        && !str_contains($image, '..') && Storage::disk('public')->exists($image))->values();
@endphp
@if($slides->isNotEmpty())
    <figure class="gallery" x-data="{ active: 0 }">
        @foreach($slides as $index=>$file)
            <img x-show="active === {{ $index }}" @if($index) x-cloak @endif
                 loading="lazy" src="{{ asset('storage/'.$file) }}"
                 alt="{{ __('Article image :number', ['number'=>$index + 1]) }}">
        @endforeach
        @if($slides->count() > 1)
            <figcaption class="actions">
                <button type="button" class="square" aria-label="{{ __('Previous image') }}"
                        x-on:click="active=(active+{{ $slides->count() - 1 }})%{{ $slides->count() }}"><x-icon name="ArrowLeft" /></button>
                <span aria-live="polite"><span x-text="active+1">1</span> / {{ $slides->count() }}</span>
                <button type="button" class="square" aria-label="{{ __('Next image') }}"
                        x-on:click="active=(active+1)%{{ $slides->count() }}"><x-icon name="ArrowRight" /></button>
            </figcaption>
        @endif
    </figure>
@endif
