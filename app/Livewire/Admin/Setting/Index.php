<?php

namespace App\Livewire\Admin\Setting;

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

    public function update($id, $key, $value)
    {
        $setting = Setting::find($id);
        
        // Handle nested array updates for JSON fields
        // $key might be 'value.en' or 'value.id'
        if (str_contains($key, 'value.')) {
            $lang = explode('.', $key)[1];
            $currentValue = $setting->value instanceof \App\Casts\TranslatableContent 
                ? $setting->value->getArrayCopy() 
                : (is_array($setting->value) ? $setting->value : []);
            
            $currentValue[$lang] = $value;
            $setting->value = $currentValue;
        } else {
            $setting->$key = $value;
        }

        $setting->save();
        
        $this->dispatch('saved');
    }

    public function toggleRoute(string $name)
    {
        abort_unless(isset(Setting::TOGGLEABLE_ROUTES[$name]), 404);

        Setting::setRouteEnabled($name, ! Setting::routeEnabled($name));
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
