<?php

namespace App\Livewire\Admin;

use App\Models\BlogPost;
use App\Models\Portfolio;
use Illuminate\Support\Facades\DB;
use Livewire\Component;

class Dashboard extends Component
{
    public int $days = 30;

    public function render()
    {
        $days = $this->days === 7 ? 7 : 30;
        $counts = DB::table('engagement_counts')
            ->whereBetween('day', [today()->subDays($days - 1)->toDateString(), today()->toDateString()])
            ->selectRaw('event, tool, SUM(total) as total')->groupBy('event', 'tool')->get();

        return view('livewire.admin.dashboard', [
            'counts' => $counts,
            'projects' => Portfolio::count(),
            'published' => BlogPost::published()->count(),
            'posts' => BlogPost::latest('updated_at')->limit(4)->get(),
        ])->layout('components.layouts.admin', ['title' => 'Dashboard']);
    }
}
