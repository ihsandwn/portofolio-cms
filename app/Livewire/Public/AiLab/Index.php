<?php

namespace App\Livewire\Public\AiLab;

use Livewire\Component;
use App\Models\Portfolio;

class Index extends Component
{
    public function render()
    {
        $projects = Portfolio::labProjects();

        return view('livewire.public.ai-lab.index', [
            'projects' => $projects
        ])->layout('components.layouts.app', [
            'title' => __('AI Lab'),
            'description' => __('AI Lab Description'),
        ]);
    }
}
