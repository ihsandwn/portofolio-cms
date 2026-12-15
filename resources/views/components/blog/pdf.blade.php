@props(['file', 'title'])
@if(is_string($file) && $file && !str_contains($file, '..'))
    @php($url = asset('storage/'.$file))
    <div x-data class="panel article-pdf">
        <strong><x-icon name="FileText" /> {{ $title ?: __('PDF File') }}</strong>
        @if(Storage::disk('public')->exists($file))
            <div class="actions">
                <button type="button" class="action primary" x-on:click="$refs.book.showModal()">{{ __('Read Now') }}</button>
                <a class="text-link" href="{{ $url }}" download><x-icon name="Download" /> {{ __('Download PDF') }}</a>
            </div>
            <dialog x-ref="book" aria-label="{{ $title ?: __('PDF File') }}" class="book">
                <div class="section-head">
                    <a class="text-link" href="{{ $url }}" target="_blank" rel="noopener noreferrer">{{ __('Open PDF in new tab') }} <x-icon name="ArrowUpRight" /></a>
                    <form method="dialog"><button class="square" aria-label="{{ __('Close') }}"><x-icon name="X" /></button></form>
                </div>
                <iframe loading="lazy" title="{{ $title ?: __('PDF File') }}" src="{{ $url }}"></iframe>
            </dialog>
        @else
            <p>{{ __('File unavailable') }} · {{ basename($file) }}</p>
        @endif
    </div>
@endif
