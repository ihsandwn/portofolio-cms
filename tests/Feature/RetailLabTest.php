<?php

namespace Tests\Feature;

use App\Livewire\Admin\Dashboard;
use App\Livewire\Public\AiLab\Show;
use App\Models\Engagement;
use App\Models\Portfolio;
use App\Models\Setting;
use App\Models\User;
use Database\Seeders\PortfolioSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Livewire\Livewire;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class RetailLabTest extends TestCase
{
    use RefreshDatabase;

    public function test_projects_lead_to_four_public_samples_before_live_access(): void
    {
        $this->seed(PortfolioSeeder::class);
        $this->get('/')->assertOk()->assertSee('data-template="editorial"', false)
            ->assertSee('mark-editorial.svg')->assertSeeTextInOrder(['Selected projects', 'Inside AI Lab']);
        $this->get('/contact')->assertOk()->assertSeeText(['Discuss a role', 'Discuss a project']);
        $catalog = $this->get('/ai-lab')->assertOk()->assertSeeText('Lagoon');
        foreach (Portfolio::LAB_TOOLS as $slug => [$sample, $title]) {
            $url = route('ai-lab.show', $slug);
            $catalog->assertSee($url);
            $this->get($url)->assertOk()->assertSeeInOrder(['data-sample="'.$sample.'"', 'id="live"'], false);
            $this->withSession(['locale' => 'id'])->get($url)->assertOk()->assertSeeText(__($title, [], 'id'));
        }
        $this->assertDatabaseCount('access_requests', 0);
        $this->assertDatabaseCount('engagement_counts', 0);
    }

    public function test_interactive_template_leads_with_the_lab_and_keeps_cms_copy_and_account_branding(): void
    {
        $this->seed(PortfolioSeeder::class);
        config(['app.template_type' => 'interactive']);
        Setting::create(['group' => 'home', 'key' => 'hero_description', 'value' => ['en' => 'Custom introduction']]);
        $this->get('/')->assertOk()->assertSee('data-template="interactive"', false)
            ->assertSee('mug1.webp')->assertSeeTextInOrder(['Custom introduction', 'Inside AI Lab', 'Selected projects']);
        $catalog = $this->get('/ai-lab')->assertOk()->assertSee('data-workspace')->assertSee('mark-interactive.svg');
        foreach (Portfolio::LAB_TOOLS as $slug => [$key]) {
            $catalog->assertSee('data-preview="'.$key.'"', false)->assertSee(route('ai-lab.show', $slug));
            $this->get(route('ai-lab.show', $slug))->assertOk()->assertSee('data-template="interactive"', false)
                ->assertSee('data-sample="'.$key.'"', false);
        }
        $this->get('/login')->assertOk()->assertSee('mark-interactive.svg');
        $this->actingAs(User::factory()->create()->assignRole(Role::findOrCreate('super-admin')));
        foreach (['/profile', '/admin/dashboard'] as $url) {
            $this->get($url)->assertOk()->assertSee('data-template="interactive"', false)->assertSee('mark-interactive.svg');
        }
    }

    public function test_legacy_catalog_upgrade_preserves_custom_copy_and_hides_duplicate_pdf_entries(): void
    {
        foreach (['pdf-rag-chatbot-beta', 'rag-knowledge-retrieval-system', 'automated-hr-screening-agent', 'sentiment-analysis-agent-alpha'] as $slug) {
            Portfolio::create(['slug' => $slug, 'type' => 'ai_agent', 'title' => ['en' => $slug]]);
        }
        $migration = require database_path('migrations/2026_12_14_000002_add_image_caption_to_lab.php');
        $migration->up();
        $migration->up();
        $this->assertDatabaseCount('portfolios', 5);
        $this->assertSame(array_keys(Portfolio::LAB_TOOLS), Portfolio::labProjects()->map->labTool()->all());
        $this->get('/ai-lab/pdf-rag-chatbot-beta')->assertOk()->assertSee('data-sample="pdf"', false);

        $custom = ['en' => 'Personal copy', 'id' => 'Teks pribadi'];
        Setting::create(['group' => 'home', 'key' => 'hero_description', 'value' => $custom]);
        Setting::create(['group' => 'home', 'key' => 'hero_title_prefix', 'value' => ['en' => 'Building the', 'id' => 'Membangun']]);
        (require database_path('migrations/2026_12_14_000003_update_starter_hero_copy.php'))->up();
        $this->assertSame($custom, Setting::where('key', 'hero_description')->first()->value->getArrayCopy());
        $this->get('/')->assertOk()->assertSeeText(['Hi, I’m Ichsan', 'Personal copy']);
    }

    public function test_only_anonymous_totals_are_stored_and_live_starts_need_an_exchange(): void
    {
        $this->assertEqualsCanonicalizing(['day', 'event', 'tool', 'total'], Schema::getColumnListing('engagement_counts'));
        foreach (['live/image-caption', 'other/site', 'sample/unknown', 'contact/hr-screening', 'sample/site'] as $path) {
            $this->post('/engagement/'.$path)->assertNotFound();
        }
        $this->post('/engagement/sample/image-caption')->assertNoContent();
        $this->post('/engagement/sample/image-caption')->assertNoContent();
        $this->post('/engagement/contact/site')->assertNoContent();
        $this->assertDatabaseHas('engagement_counts', ['event' => 'sample', 'tool' => 'image-caption', 'total' => 2]);
        $this->assertDatabaseHas('engagement_counts', ['event' => 'contact', 'tool' => 'site', 'total' => 1]);
        $this->assertDatabaseCount('engagement_counts', 2);
    }

    public function test_a_sample_works_without_live_configuration_and_never_spends_an_allowance(): void
    {
        $this->seed(PortfolioSeeder::class);
        config(['services.ai_lab.apps.hr-screening.secret' => null]);
        Livewire::test(Show::class, ['slug' => 'hr-screening'])
            ->assertSee('data-sample="hr"', false)
            ->assertSeeText('Live AI is unavailable right now.')
            ->assertDontSee('demo-email')
            ->set('email', 'person@example.org')->call('requestAccess')->assertHasErrors('email');
        $this->assertDatabaseCount('access_requests', 0);
    }

    public function test_dashboard_periods_include_today_and_exclude_older_events(): void
    {
        $this->travelTo(today()->startOfMonth()->addDays(4)->midDay());
        foreach ([0, 6, 7, 29, 30] as $days) {
            DB::table('engagement_counts')->insert([
                'day' => today()->subDays($days)->toDateString(), 'event' => 'sample', 'tool' => 'hr-screening', 'total' => 1,
            ]);
        }
        Engagement::count('live', 'hr-screening');
        Livewire::test(Dashboard::class)
            ->assertSeeText(['4 samples', '1 live start', '0 live starts'])
            ->assertDontSeeText('1 live starts')
            ->assertViewHas('counts', fn ($counts) => $counts->where('event', 'sample')->sum('total') == 4)
            ->set('days', 7)
            ->assertViewHas('counts', fn ($counts) => $counts->where('event', 'sample')->sum('total') == 2
                && $counts->where('event', 'live')->sum('total') == 1);
    }
}
