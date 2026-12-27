<?php

namespace Tests\Feature;

use App\Livewire\Admin\Setting\Index;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Livewire\Livewire;
use PHPUnit\Framework\Attributes\DataProvider;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class GamesAccessTest extends TestCase
{
    use RefreshDatabase;

    private const MESSAGE = 'Halaman saat ini tidak bisa diakses';

    private string $publicPath;

    protected function setUp(): void
    {
        parent::setUp();

        // A stand-in game in a temporary public folder, so the real game files don't matter here.
        $this->withoutVite();
        $this->publicPath = sys_get_temp_dir().'/games-access-'.uniqid();
        File::makeDirectory($this->publicPath.'/games', 0755, true);
        File::put($this->publicPath.'/games/bubble-garden.html', '<p>stand-in game</p>');
        $this->app->usePublicPath($this->publicPath);
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->publicPath);
        parent::tearDown();
    }

    public static function gameUrls(): array
    {
        return [
            'list' => ['/games'],
            'play page' => ['/games/bubble-garden'],
            'game file itself' => ['/games/bubble-garden.html'],
        ];
    }

    #[DataProvider('gameUrls')]
    public function test_games_are_open_by_default(string $url): void
    {
        $this->get($url)->assertOk();
    }

    #[DataProvider('gameUrls')]
    public function test_disabled_games_show_the_unavailable_message(string $url): void
    {
        Setting::setRouteEnabled('games', false);

        $this->withSession(['locale' => 'id'])->get($url)
            ->assertStatus(503)
            ->assertSee(self::MESSAGE)
            ->assertDontSee('stand-in game');
    }

    /** Livewire only injects its scripts into 200 responses; without them the menu and language switch are dead. */
    public function test_unavailable_page_loads_livewire_assets(): void
    {
        Setting::setRouteEnabled('games', false);

        $html = $this->get('/games')->assertStatus(503)->getContent();

        $this->assertMatchesRegularExpression('#<script[^>]+src="[^"]*livewire[^"]*"#', $html);
    }

    public function test_disabling_games_leaves_other_pages_open(): void
    {
        Setting::setRouteEnabled('games', false);

        $this->get('/portfolio')->assertOk();
    }

    public function test_game_file_is_served_as_html_with_camera_allowed(): void
    {
        $response = $this->get('/games/bubble-garden.html')->assertOk();

        $this->assertStringContainsString('text/html', $response->headers->get('Content-Type'));
        $this->assertStringContainsString('camera=(self)', $response->headers->get('Permissions-Policy'));
        $this->assertSame('<p>stand-in game</p>', $response->getFile()->getContent());
    }

    public function test_html_files_not_in_the_config_are_not_served(): void
    {
        File::put($this->publicPath.'/games/secret.html', 'secret');

        $this->get('/games/secret.html')->assertNotFound();
    }

    public function test_admin_can_turn_games_off_and_on(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole(Role::firstOrCreate(['name' => 'super-admin', 'guard_name' => 'web']));

        $component = Livewire::actingAs($admin)->test(Index::class)->assertSee('/games');

        $component->call('toggleRoute', 'games');
        $this->get('/games')->assertStatus(503);

        $component->call('toggleRoute', 'games');
        $this->get('/games')->assertOk();
    }

    public function test_only_known_routes_can_be_toggled(): void
    {
        $admin = User::factory()->create();

        Livewire::actingAs($admin)->test(Index::class)
            ->call('toggleRoute', 'login')
            ->assertNotFound();

        $this->assertDatabaseMissing('settings', ['group' => 'routes']);
    }
}
