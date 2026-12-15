<?php

namespace App\Livewire\Public\Portfolio;

use App\Models\Portfolio;
use Livewire\Component;
use Livewire\WithPagination;

class Index extends Component
{
    use WithPagination;

    public string $filter = 'all';

    public function updatedFilter(): void
    {
        $this->resetPage();
    }

    public function render()
    {
        $work = Portfolio::where('type', '!=', 'ai_agent')
            ->when($this->filter !== 'all', fn ($query) => $query->where('type', $this->filter))
            ->orderByDesc('is_featured')->latest('completed_at')->paginate(8);

        return view('livewire.public.portfolio.index', [
            'portfolios' => $work,
            'lab' => in_array($this->filter, ['all', 'ai_agent'], true) ? Portfolio::labProjects() : collect(),
        ])->layout('components.layouts.app', [
            'title' => __('Portfolio'),
            'description' => __('Portfolio Description'),
        ]);
    }
}
