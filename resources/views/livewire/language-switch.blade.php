<button type="button" class="lang" wire:loading.attr="disabled"
        wire:click="switch('{{ app()->getLocale() === 'en' ? 'id' : 'en' }}')"
        aria-label="{{ app()->getLocale() === 'en' ? 'EN · Switch to Indonesian' : 'ID · Ganti ke bahasa Inggris' }}">
    <x-icon name="Globe" size="17" /> {{ strtoupper(app()->getLocale()) }}
</button>
