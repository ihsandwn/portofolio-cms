@php
    $fin = 'w-full bg-surface-container-lowest border border-outline-variant/20 px-3 py-2 text-on-background focus:ring-2 focus:ring-primary focus:border-primary';
@endphp
<div class="space-y-6">
    <div class="flex justify-between items-center">
        <h1 class="text-2xl font-headline font-bold text-on-background">{{ __('Site Settings') }}</h1>
    </div>

    <div class="bg-surface-container-lowest p-6 border border-outline-variant/20">
        <h2 class="text-lg font-headline font-semibold text-on-background mb-1">{{ __('Page Access') }}</h2>
        <p class="text-sm text-secondary mb-4 border-b border-outline-variant/20 pb-4">{{ __('Page Access Help') }}</p>

        @foreach($routes as $name => $route)
            <div wire:key="route-{{ $name }}" class="flex items-center justify-between gap-4">
                <div class="flex items-center flex-wrap gap-2 font-medium text-on-background">
                    {{ $route['path'] }}
                    <span class="font-label text-[10px] uppercase tracking-wider border px-1.5 py-0.5 {{ $route['enabled'] ? 'bg-primary-container/30 text-on-primary-container border-outline-variant/20' : 'bg-error-container/20 text-on-error-container border-outline-variant/20' }}">
                        {{ $route['enabled'] ? __('Active') : __('Inactive') }}
                    </span>
                </div>
                <button type="button" wire:click="toggleRoute('{{ $name }}', {{ $route['enabled'] ? 'false' : 'true' }})" wire:loading.attr="disabled" aria-label="{{ ($route['enabled'] ? __('Turn off') : __('Turn on')).' '.$route['path'] }}" class="px-4 py-2 bg-primary text-on-primary font-label text-[10px] tracking-widest uppercase hover:bg-primary-dim transition-colors duration-blueprint disabled:opacity-50">
                    {{ $route['enabled'] ? __('Turn off') : __('Turn on') }}
                </button>
            </div>
        @endforeach
    </div>

    <form wire:submit="saveSaweria" class="bg-surface-container-lowest p-6 border border-outline-variant/20">
        <h2 class="text-lg font-headline font-semibold text-on-background mb-1">{{ __('Saweria Donations') }}</h2>
        <p id="saweria-help" class="text-sm text-secondary mb-4 border-b border-outline-variant/20 pb-4">{{ __('Saweria Help') }}</p>

        <label for="saweria" class="block font-label text-[10px] font-semibold uppercase tracking-wider text-secondary mb-1">{{ __('Saweria Username') }}</label>
        <div class="flex flex-wrap items-center gap-3">
            <input type="text" id="saweria" wire:model="saweria" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="saweria.co/username" aria-describedby="saweria-help @error('saweria') saweria-error @enderror" @error('saweria') aria-invalid="true" @enderror class="{{ $fin }} sm:max-w-md">
            <button type="submit" wire:loading.attr="disabled" class="px-4 py-2 bg-primary text-on-primary font-label text-[10px] tracking-widest uppercase hover:bg-primary-dim transition-colors duration-blueprint disabled:opacity-50">{{ __('Save') }}</button>
            <span role="status" class="text-xs text-primary font-label uppercase" x-data="{ show: false }" x-init="@this.on('saweria-saved', () => { show = true; setTimeout(() => show = false, 2000) })" x-show="show" x-transition>{{ __('Saved!') }}</span>
        </div>
        @error('saweria')<p id="saweria-error" class="mt-2 text-sm text-error">{{ $message }}</p>@enderror
    </form>

    @foreach($settings_group as $group => $settings)
        <div class="bg-surface-container-lowest p-6 border border-outline-variant/20">
            <h2 class="text-lg font-headline font-semibold text-on-background capitalize mb-4 border-b border-outline-variant/20 pb-2">{{ $group === 'home' ? __('Home') : ucfirst($group) }}</h2>

            <div class="space-y-4">
                @foreach($settings as $setting)
                    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 items-start" x-data="{ lang: 'en' }">
                        <div class="md:col-span-1">
                            <label x-bind:for="'setting-{{ $setting->id }}-' + lang" class="block font-label text-[10px] font-semibold uppercase tracking-wider text-secondary mb-1 capitalize">
                                {{ __(ucfirst(str_replace('_', ' ', $setting->key))) }}
                            </label>
                        </div>

                        <div class="md:col-span-3">
                            <div class="flex items-center justify-between mb-1">
                                <div class="flex gap-2 items-center">
                                    <button type="button" @click="lang = 'en'" x-bind:aria-pressed="lang === 'en'" :class="lang === 'en' ? 'text-primary font-bold' : 'text-secondary hover:text-on-background'" class="font-label text-[10px] uppercase tracking-wider transition-colors duration-blueprint">EN</button>
                                    <span class="text-outline-variant">|</span>
                                    <button type="button" @click="lang = 'id'" x-bind:aria-pressed="lang === 'id'" :class="lang === 'id' ? 'text-primary font-bold' : 'text-secondary hover:text-on-background'" class="font-label text-[10px] uppercase tracking-wider transition-colors duration-blueprint">ID</button>
                                </div>
                                <span class="text-xs text-primary font-label uppercase" x-data="{ show: false }" x-init="@this.on('saved', () => { show = true; setTimeout(() => show = false, 2000) })" x-show="show" x-transition>{{ __('Saved!') }}</span>
                            </div>

                            <div x-show="lang === 'en'">
                                @if($setting->type === 'text' && $setting->key !== 'hero_description')
                                    <input type="text"
                                           id="setting-{{ $setting->id }}-en" wire:change="update({{ $setting->id }}, 'value.en', $event.target.value)"
                                           value="{{ $setting->value['en'] ?? '' }}"
                                           class="{{ $fin }}">
                                @elseif($setting->type === 'textarea' || $setting->key === 'hero_description')
                                    <textarea id="setting-{{ $setting->id }}-en" wire:change="update({{ $setting->id }}, 'value.en', $event.target.value)"
                                              class="{{ $fin }}" rows="5">{{ $setting->value['en'] ?? '' }}</textarea>
                                @endif
                            </div>

                             <div x-show="lang === 'id'">
                                @if($setting->type === 'text' && $setting->key !== 'hero_description')
                                    <input type="text"
                                           id="setting-{{ $setting->id }}-id" wire:change="update({{ $setting->id }}, 'value.id', $event.target.value)"
                                           value="{{ $setting->value['id'] ?? '' }}"
                                           class="{{ $fin }}">
                                @elseif($setting->type === 'textarea' || $setting->key === 'hero_description')
                                    <textarea id="setting-{{ $setting->id }}-id" wire:change="update({{ $setting->id }}, 'value.id', $event.target.value)"
                                              class="{{ $fin }}" rows="5">{{ $setting->value['id'] ?? '' }}</textarea>
                                @endif
                            </div>
                        </div>
                    </div>
                @endforeach
            </div>
        </div>
    @endforeach
</div>
