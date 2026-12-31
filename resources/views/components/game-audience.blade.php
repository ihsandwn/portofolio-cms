{{-- Tells visitors whether a game is for kids or for adults. --}}
@props(['audience'])
<span class="tags"><span>{{ __($audience === 'kids' ? 'Kids' : 'Adults') }}</span></span>
