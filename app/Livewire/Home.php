<?php

namespace App\Livewire;

use App\Models\Page;
use App\Models\Portfolio;
use App\Models\Service;
use App\Models\Setting;
use Livewire\Component;

class Home extends Component
{
    public function render()
    {
        $work = Portfolio::where('type', '!=', 'ai_agent')
            ->orderByDesc('is_featured')->latest('completed_at')->limit(2)->get();
        $lab = Portfolio::labProjects();

        return view('livewire.home', [
            'portfolios' => $work->concat($lab),
            'services' => Service::all(),
            'hero' => Setting::where('group', 'home')->get()->pluck('value', 'key'),
            'aboutPage' => Page::where('slug', 'about')->where('is_active', true)->first(),
        ])->layout('components.layouts.app');
    }
}
