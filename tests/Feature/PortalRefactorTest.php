<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
use App\Models\Portfolio;

class PortalRefactorTest extends TestCase
{
    use RefreshDatabase;
    
    public function setUp(): void
    {
        parent::setUp();
        $this->seed([\Database\Seeders\PageSeeder::class, \Database\Seeders\PortfolioSeeder::class]);
        app()->setLocale('en');
    }

    public function test_about_page_is_accessible()
    {
        $response = $this->get('/about');
        $response->assertStatus(200);
        $response->assertSee('About Me');
    }

    public function test_services_page_is_accessible()
    {
        $response = $this->get('/services');
        $response->assertStatus(200);
        $response->assertSee('Expertise');
    }

    public function test_portfolio_index_is_accessible()
    {
        $response = $this->get('/portfolio');
        $response->assertStatus(200);
        $response->assertSee('Selected Work');
    }

    public function test_portfolio_editor_preserves_history_and_exposes_the_role_on_the_case_study(): void
    {
        $project = Portfolio::where('slug', 'satu-data-bkpm-portal')->firstOrFail();
        $project->update(['meta_data' => ['reference' => 'case-1']]);
        $date = $project->completed_at->toDateString();
        \Livewire\Livewire::test(\App\Livewire\Admin\Portfolio\Form::class, ['portfolio' => $project])
            ->assertSet('completed_at', $date)
            ->set('role', 'Lead developer')
            ->call('save')->assertHasNoErrors();
        $this->assertSame($date, $project->refresh()->completed_at->toDateString());
        $this->assertSame('case-1', $project->meta_data['reference']);
        $this->get(route('portfolio.show', $project->slug))->assertSeeText('Lead developer');
    }

    public function test_portfolio_show_is_accessible()
    {
        // Get a web portfolio
        $portfolio = Portfolio::where('type', 'web')->first();
        
        if ($portfolio) {
            $response = $this->get(route('portfolio.show', $portfolio->slug));
            $response->assertStatus(200);
            $response->assertSee($portfolio->title); // Implicitly casts TranslatableContent
        } else {
            $this->markTestSkipped('No web portfolio found via Seeder.');
        }
    }

    public function test_ai_lab_index_is_accessible()
    {
        $response = $this->get('/ai-lab');
        $response->assertStatus(200);
        $response->assertSee('AI Laboratory');
    }

    public function test_ai_lab_show_is_accessible()
    {
         // Get an AI portfolio
        $project = Portfolio::where('type', 'ai_agent')->first();
        
        if ($project) {
            $response = $this->get(route('ai-lab.show', $project->slug));
            $response->assertStatus(200);
            $response->assertSee($project->title);
        } else {
             $this->markTestSkipped('No AI portfolio found from Seeder.');
        }
    }

    public function test_seeded_ai_lab_projects_show_request_access()
    {
        $projects = Portfolio::where('type', 'ai_agent')->get();

        $this->assertNotEmpty($projects);

        foreach ($projects as $project) {
            $this->assertNotEmpty($project->url, "{$project->slug} must have an MVP URL.");
            config(['services.ai_lab.cache_store' => 'array', "services.ai_lab.apps.{$project->slug}" => [
                'url' => $project->url, 'secret' => hash('sha256', $project->slug),
            ]]);

            $this->get(route('ai-lab.show', $project->slug))
                ->assertOk()
                ->assertSee('Request Access');
        }
    }
    public function test_homepage_case_study_links_are_correct()
    {
        $response = $this->get('/');
        $response->assertStatus(200);
        
        // Check for Featured AI Lab link (if any)
        $aiProject = Portfolio::where('type', 'ai_agent')->where('is_featured', true)->first();
        if ($aiProject) {
            $response->assertSee(route('ai-lab.show', $aiProject->slug));
        }

        // Check for Featured Portfolio link (if any)
        $webProject = Portfolio::where('type', 'web')->where('is_featured', true)->first();
        if ($webProject) {
            $response->assertSee(route('portfolio.show', $webProject->slug));
        }
    }
    public function test_portfolio_index_contains_all_types_with_correct_links()
    {
        $response = $this->get('/portfolio');
        $response->assertStatus(200);

        // Check for AI Lab link
        $aiProject = Portfolio::where('type', 'ai_agent')->first();
        if ($aiProject) {
            $response->assertSee(route('ai-lab.show', $aiProject->slug));
        }

        // Check for Web Portfolio link
        $webProject = Portfolio::where('type', 'web')->where('is_featured', true)->first();
        if ($webProject) {
            $response->assertSee(route('portfolio.show', $webProject->slug));
        }
    }
}
