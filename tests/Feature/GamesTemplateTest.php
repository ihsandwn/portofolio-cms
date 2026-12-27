<?php

namespace Tests\Feature;

use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** The games pages use the site's shared design, which TEMPLATE_TYPE switches. */
class GamesTemplateTest extends TestCase
{
    use RefreshDatabase;

    public static function templates(): array
    {
        return [['editorial'], ['interactive']];
    }

    #[DataProvider('templates')]
    public function test_games_pages_use_the_selected_template(string $template): void
    {
        config(['app.template_type' => $template]);

        $this->get('/games')->assertOk()
            ->assertSee('data-template="'.$template.'"', false)
            ->assertSee('class="lead"', false)
            ->assertSee('class="link-row"', false);

        $this->get('/games/jungle-run')->assertOk()
            ->assertSee('data-template="'.$template.'"', false)
            ->assertSee('class="tool-heading', false);
    }

    #[DataProvider('templates')]
    public function test_the_unavailable_page_uses_the_selected_template(string $template): void
    {
        config(['app.template_type' => $template]);
        Setting::setRouteEnabled('games', false);

        $this->get('/games')->assertStatus(503)
            ->assertSee('data-template="'.$template.'"', false)
            ->assertSee('class="lead"', false);
    }
}
