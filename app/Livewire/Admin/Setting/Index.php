<?php

namespace App\Livewire\Admin\Setting;

use App\Casts\TranslatableContent;
use App\Models\Setting;
use Livewire\Component;

class Index extends Component
{
    // public $settings_group = []; // Removed to avoid hydration issues with grouped collections


    public string $saweria = '';

    public function mount(): void
    {
        $this->saweria = Setting::saweriaUsername() ?? '';
    }

    public function saveSaweria(): void
    {
        $this->resetErrorBag('saweria');
        $username = Setting::parseSaweria($this->saweria);

        if ($username === null && trim($this->saweria) !== '') {
            $this->addError('saweria', __('Saweria Invalid'));

            return;
        }

        Setting::setSaweriaUsername($username);
        $this->saweria = $username ?? '';
        $this->dispatch('saweria-saved');
    }

    public function update($id, $key, $value): void
    {
        abort_unless(auth()->user()?->hasRole('super-admin'), 403);
        abort_unless(in_array($key, ['value.en', 'value.id'], true), 422);

        $setting = Setting::whereNotIn('group', ['routes', 'donation'])->findOrFail($id);
        $currentValue = $setting->value instanceof TranslatableContent
            ? $setting->value->getArrayCopy()
            : (array) $setting->value;

        $currentValue[substr($key, strlen('value.'))] = $value;
        $setting->value = $currentValue;
        $setting->save();

        $this->dispatch('saved');
    }

    public function toggleRoute(string $name, ?bool $enabled = null): void
    {
        abort_unless(isset(Setting::TOGGLEABLE_ROUTES[$name]), 404);
        abort_unless(auth()->user()?->hasRole('super-admin'), 403);
        abort_if($name === 'wni-simulator' && $enabled === null, 422);

        Setting::setRouteEnabled($name, $enabled ?? ! Setting::routeEnabled($name));
    }

    public function render()
    {
        $settings_group = Setting::whereNotIn('group', ['routes', 'donation'])->get()->groupBy('group');
        return view('livewire.admin.setting.index', [
            'settings_group' => $settings_group,
            'routes' => collect(Setting::TOGGLEABLE_ROUTES)->map(fn ($path, $name) => [
                'path' => $path,
                'enabled' => Setting::routeEnabled($name),
            ]),
        ])->layout('components.layouts.admin');
    }
}
