<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Casts\Translatable;

class Portfolio extends Model
{
    use HasFactory;

    public const LAB_TOOLS = [
        'image-caption' => ['photo', 'Product listing', 'ScanLine', 'Write product copy and alt text. Flag details the photo can’t confirm.', 'Turn a photo into a listing'],
        'pdf-rag-chatbot' => ['pdf', 'Supplier terms', 'FileSearch', 'Find claim deadlines, payment terms and supporting paragraphs.', 'Check a supplier agreement'],
        'sentiment-analyzer' => ['reviews', 'Customer feedback', 'MessagesSquare', 'Spot recurring issues in customer reviews and prepare a reply.', 'Find out what went wrong'],
        'hr-screening' => ['hr', 'Interview prep', 'UserRoundSearch', 'Compare job criteria with résumé evidence and choose interview questions.', 'Prepare a structured interview'],
    ];

    private function configuredAudience(): ?string
    {
        $apps = config('services.ai_lab.apps', []);
        if (isset($apps[$this->slug])) {
            return $this->slug;
        }
        $matches = array_filter($apps, fn ($app) => !empty($app['url'])
            && rtrim($app['url'], '/') === rtrim((string) $this->url, '/'));
        return count($matches) === 1 ? array_key_first($matches) : null;
    }

    // Keep live handoff and the access form on the same configured app.
    public function liveAudience(): ?string
    {
        $audience = $this->configuredAudience();
        $app = config('services.ai_lab.apps')[$audience] ?? [];
        return $this->url && !empty($app['url']) && strlen($app['secret'] ?? '') >= 32 && config('services.ai_lab.cache_store')
            ? $audience : null;
    }

    public function labTool(): ?string
    {
        if ($this->type !== 'ai_agent') {
            return null;
        }
        if (isset(self::LAB_TOOLS[$this->slug])) {
            return $this->slug;
        }
        $audience = $this->configuredAudience();
        if (isset(self::LAB_TOOLS[$audience])) {
            return $audience;
        }
        return match ($this->slug) {
            'rag-knowledge-retrieval-system', 'pdf-rag-chatbot-beta' => 'pdf-rag-chatbot',
            'sentiment-analysis-agent-alpha' => 'sentiment-analyzer',
            'automated-hr-screening-agent' => 'hr-screening',
            default => null,
        };
    }

    public static function labProjects()
    {
        return static::where('type', 'ai_agent')->orderByDesc('is_featured')->orderByDesc('id')->get()
            ->sortByDesc(fn ($p) => isset(self::LAB_TOOLS[$p->slug]))
            ->unique(fn ($p) => $p->labTool() ?? $p->slug)
            ->sortBy(fn ($p) => array_flip(array_keys(self::LAB_TOOLS))[$p->labTool()] ?? 100)->values();
    }

    protected $fillable = [
        'title',
        'slug',
        'description',
        'image',
        'client',
        'url',
        'repo_url',
        'type',
        'tech_stack',
        'case_study',
        'meta_data',
        'completed_at',
        'is_featured',
    ];

    protected $casts = [
        'tech_stack' => 'array',
        'meta_data' => 'array',
        'completed_at' => 'date',
        'is_featured' => 'boolean',
        'title' => Translatable::class,
        'description' => Translatable::class,
    ];

    public function getTechStackListAttribute()
    {
        return implode(', ', $this->tech_stack ?? []);
    }
}
