@props(['name','size' => 19])
<svg aria-hidden="true" width="{{ $size }}" height="{{ $size }}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" {{ $attributes }}>
    <use href="{{ asset('editorial/icons.svg') }}#{{ $name }}"></use>
</svg>
