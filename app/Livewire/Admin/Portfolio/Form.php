<?php

namespace App\Livewire\Admin\Portfolio;

use App\Models\Portfolio;
use Illuminate\Support\Str;
use Livewire\Component;

class Form extends Component
{
    public Portfolio $portfolio;
    public $tech_stack_input = ''; 
    public $is_edit = false;

    // Form Fields
    public $title = [];       // Changed to array
    public $slug;
    public $description = []; // Changed to array
    public $type = 'web';
    public $client;
    public ?string $completed_at = null;
    public ?string $role = null;
    public $url;
    public $repo_url;
    public $case_study;
    public $is_featured = false;

    protected function rules()
    {
        return [
            'title.en' => 'required|string|min:3',
            'title.id' => 'nullable|string',
            'slug' => 'required|string|alpha_dash|max:255|unique:portfolios,slug,' . ($this->portfolio->id ?? 'NULL'),
            'description.en' => 'nullable|string|max:255',
            'description.id' => 'nullable|string|max:255',
            'type' => 'required|in:web,ai_agent,consulting',
            'client' => 'nullable|string|max:255',
            'role' => 'nullable|string|max:255',
            'completed_at' => 'nullable|date_format:Y-m-d',
            'url' => 'nullable|url:http,https|max:255',
            'repo_url' => 'nullable|url:http,https|max:255',
            'tech_stack_input' => 'nullable|string', // "Laravel, Vue, AI"
            'case_study' => 'nullable|string',
            'is_featured' => 'boolean',
        ];
    }

    public function mount(?Portfolio $portfolio = null)
    {
        if ($portfolio && $portfolio->exists) {
            $this->portfolio = $portfolio;
            $this->is_edit = true;
            $this->fill($portfolio->only([
                'slug', 'type', 'client', 'url', 'repo_url', 'case_study', 'is_featured'
            ]));
            // Manually fill translatable arrays
            $this->title = $portfolio->title->getArrayCopy();
            $this->description = $portfolio->description->getArrayCopy();
            $this->tech_stack_input = implode(', ', $portfolio->tech_stack ?? []);
            $this->completed_at = $portfolio->completed_at?->toDateString();
            $this->role = $portfolio->meta_data['role'] ?? null;
        } else {
            $this->portfolio = new Portfolio();
        }
    }

    public function updatedTitle($value)
    {
        if (!$this->is_edit && isset($this->title['en'])) {
            $this->slug = Str::slug($this->title['en']);
        }
    }

    public function save()
    {
        $this->validate();
        $tech_stack = array_values(array_filter(array_map('trim', explode(',', (string) $this->tech_stack_input))));
        $metadata = $this->portfolio->meta_data ?? [];
        if ($this->role !== null || isset($metadata['role'])) {
            $metadata['role'] = trim((string) $this->role) ?: null;
        }

        $data = [
            'title' => $this->title,
            'slug' => $this->slug,
            'description' => $this->description,
            'type' => $this->type,
            'client' => $this->client,
            'url' => $this->url,
            'repo_url' => $this->repo_url,
            'tech_stack' => $tech_stack,
            'case_study' => $this->case_study,
            'is_featured' => $this->is_featured,
            'completed_at' => $this->completed_at ?: null,
            'meta_data' => $metadata ?: null,
        ];

        if ($this->is_edit) {
            $this->portfolio->update($data);
            session()->flash('notify', 'Portfolio updated successfully!');
        } else {
            Portfolio::create($data);
            session()->flash('notify', 'Portfolio created successfully!');
        }

        return redirect()->route('admin.portfolios.index');
    }

    public function render()
    {
        return view('livewire.admin.portfolio.form')
            ->layout('components.layouts.admin', [
                'title' => $this->is_edit ? 'Edit Portfolio' : 'New Portfolio'
            ]);
    }
}
