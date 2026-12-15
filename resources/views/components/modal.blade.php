@props(['name', 'show' => false, 'maxWidth' => '2xl'])
@php
    $width = [
        'sm' => 'sm:max-w-sm', 'md' => 'sm:max-w-md', 'lg' => 'sm:max-w-lg',
        'xl' => 'sm:max-w-xl', '2xl' => 'sm:max-w-2xl',
    ][$maxWidth];
@endphp
<dialog
    wire:ignore.self
    @if($show) x-init="$el.showModal()" @endif
    x-on:open-modal.window="if ($event.detail === @js($name)) $el.showModal()"
    x-on:close-modal.window="if ($event.detail === @js($name)) $el.close()"
    {{ $attributes->merge(['x-data' => '{}', 'class' => 'studio-panel '.$width]) }}
>
    {{ $slot }}
</dialog>
