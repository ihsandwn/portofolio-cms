<x-app-layout>
    <x-slot name="header">
        <span class="kicker">{{ __('Account') }}</span><h1>{{ __('Profile') }}</h1>
    </x-slot>
    <div class="profile-grid">
        <div class="studio-panel"><livewire:profile.update-profile-information-form /></div>
        <div class="studio-panel"><livewire:profile.update-password-form /></div>
    </div>
    <div class="studio-panel mt-6"><livewire:profile.delete-user-form /></div>
</x-app-layout>
