{{-- Donate button. Shows only when an admin has set a Saweria username under Site Settings. --}}
@props(['url' => \App\Models\Setting::saweriaUrl()])
@if($url)
    <a href="{{ $url }}" target="_blank" rel="noopener noreferrer" {{ $attributes->class('action ghost') }}><x-icon name="Heart" /> {{ __('Donate with Saweria') }}<span class="sr-only"> ({{ __('opens in a new tab') }})</span></a>
@endif
