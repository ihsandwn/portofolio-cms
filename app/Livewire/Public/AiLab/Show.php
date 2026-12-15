<?php

namespace App\Livewire\Public\AiLab;

use Livewire\Component;
use App\Models\Portfolio;

use App\Models\AccessRequest;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;
use Livewire\Attributes\Locked;
use Carbon\Carbon;

class Show extends Component
{
    #[Locked]
    public $project;
    public $email;
    #[Locked]
    public $accessRequested = false;
    #[Locked]
    public $token = null;
    #[Locked]
    public ?int $expiresAt = null;

    protected $rules = [
        'email' => 'required|string|email|max:254',
    ];

    protected function messages(): array
    {
        return [
            'email.required' => __('A valid email address is required.'),
            'email.email' => __('Enter an email address in a valid format.'),
        ];
    }

    public function mount($slug)
    {
        $this->project = Portfolio::where('slug', $slug)
            ->where('type', 'ai_agent')
            ->firstOrFail();
    }

    public function requestAccess()
    {
        if ($this->accessRequested) {
            return;
        }
        $this->validate();
        if (!$this->project->liveAudience()) {
            $this->addError('email', __('Live AI is unavailable right now.'));
            return;
        }
        $this->email = strtolower(trim($this->email));
        $tool = $this->project->labTool();

        DB::transaction(function () use ($tool) {
            // Lock all aliases in the same order so simultaneous requests share one budget.
            $ids = Portfolio::where('type', 'ai_agent')->orderBy('id')->lockForUpdate()->get()
                ->filter(fn ($p) => $tool ? $p->labTool() === $tool : $p->is($this->project))
                ->modelKeys();
            abort_unless(in_array($this->project->id, $ids, true), 404);

            $used = AccessRequest::whereIn('portfolio_id', $ids)
                ->whereRaw('lower(email) = ?', [$this->email])
                ->where('created_at', '>=', Carbon::now()->startOfMonth())->count();
            if ($used >= 2) {
                $this->addError('email', __('Monthly access limit reached (2 sessions per month). Please try again next month.'));
                return;
            }

            $token = Str::random(64);
            $grant = AccessRequest::create([
                'portfolio_id' => $this->project->id,
                'email' => $this->email,
                'token' => hash('sha256', $token),
                'status' => 'approved',
                'expires_at' => Carbon::now()->addMinutes(10),
                'ip_address' => request()->ip(),
            ]);
            $this->token = $token;
            $this->expiresAt = $grant->expires_at->timestamp;
            $this->accessRequested = true;
        });
    }

    public function resetAccess(): void
    {
        $this->reset('token', 'accessRequested', 'expiresAt');
    }

    public function render()
    {
        $tool = Portfolio::LAB_TOOLS[$this->project->labTool()] ?? null;
        return view('livewire.public.ai-lab.show', ['projects' => Portfolio::labProjects()])
            ->layout('components.layouts.app', [
                'title' => $tool ? __($tool[1]) : $this->project->title,
                'description' => $tool ? __($tool[3]) : $this->project->description
            ]);
    }
}
