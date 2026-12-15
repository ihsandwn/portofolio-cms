<?php

use App\Livewire\Actions\Logout;
use Livewire\Volt\Component;

new class extends Component
{
    /**
     * Log the current user out of the application.
     */
    public function logout(Logout $logout): void
    {
        $logout();

        $this->redirect('/', navigate: true);
    }
}; ?>

<nav class="studio-bar" aria-label="{{ __('Account') }}">
    <x-brand />
    <livewire:language-switch />
    @role('super-admin')
        <a href="{{ route('admin.dashboard') }}" aria-label="{{ __('Dashboard') }}"><x-icon name="LayoutDashboard" /><span class="hidden sm:inline">{{ __('Dashboard') }}</span></a>
    @endrole
    <button wire:click="logout" aria-label="{{ __('Sign Out') }}"><x-icon name="LogOut" /><span class="hidden sm:inline">{{ __('Sign Out') }}</span></button>
</nav>
