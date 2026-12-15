@if($accessRequested && $token)
    <form method="POST" action="{{ route('ai-lab.auth') }}" target="_blank" rel="noopener" class="w-full"
          x-show="!sent && !expired" x-on:submit="sent = true">
        @csrf
        <input type="hidden" name="token" value="{{ $token }}">
        <button type="submit" class="action primary wide">{{ __('Continue to App') }} <x-icon name="ArrowUpRight" /></button>
    </form>
@endif
