<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class GamesTest extends TestCase
{
    use RefreshDatabase;

    public static function games(): array
    {
        return [
            'bubble-garden' => ['bubble-garden', 'Bubble Garden'],
            'jungle-run' => ['jungle-run', 'Jungle Run'],
            'copy-the-animal' => ['copy-the-animal', 'Copy the Animal'],
            'beach-rally' => ['beach-rally', 'Beach Rally'],
            'fruit-tumble' => ['fruit-tumble', 'Fruit Tumble'],
            'mosquito-night' => ['mosquito-night', 'Mosquito Night'],
            'dance-party' => ['dance-party', 'Dance Party'],
        ];
    }

    #[DataProvider('games')]
    public function test_list_links_to_each_game(string $slug, string $name): void
    {
        $this->get('/games')
            ->assertOk()
            ->assertSee($name)
            ->assertSee('href="'.route('games.play', $slug).'"', false);
    }

    /**
     * Permissions-Policy is fixed when a document loads. wire:navigate swaps the body
     * but keeps the old document, so the camera would stay blocked inside the game.
     */
    public function test_game_links_do_a_full_page_load(): void
    {
        $html = $this->get('/games')->assertOk()->getContent();

        preg_match_all('#<a [^>]*href="[^"]*/games/[^"]+"[^>]*>#', $html, $links);

        $this->assertCount(count(self::games()), $links[0]);
        foreach ($links[0] as $link) {
            $this->assertStringNotContainsString('wire:navigate', $link);
        }
    }

    #[DataProvider('games')]
    public function test_play_page_embeds_the_game_file(string $slug, string $name): void
    {
        $this->get("/games/{$slug}")
            ->assertOk()
            ->assertSee($name)
            ->assertSee('src="'.asset("games/{$slug}.html").'"', false)
            ->assertSee('allow="camera; fullscreen; autoplay"', false);
    }

    /** Phones get the whole screen this way, including iPhones, which have no fullscreen button. */
    #[DataProvider('games')]
    public function test_play_page_links_to_the_full_screen_game(string $slug): void
    {
        $html = $this->get("/games/{$slug}")->assertOk()->getContent();

        $this->assertSame(1, preg_match('#<a [^>]*href="'.preg_quote(asset("games/{$slug}.html"), '#').'"[^>]*>#', $html, $link));
        $this->assertStringNotContainsString('wire:navigate', $link[0]);
    }

    #[DataProvider('games')]
    public function test_every_game_in_the_config_has_its_file(string $slug): void
    {
        $this->get("/games/{$slug}.html")->assertOk();
    }

    public function test_shared_game_assets_are_present_with_exact_filename_case(): void
    {
        $files = scandir(public_path('games'));
        foreach (['main.css', 'taman.js', 'suara.js', 'teman.js', 'gerak.css', 'gerak.js', 'lagu.js', 'dunia.js', 'aset.js', 'Fredoka.woff2', 'Fredoka-OFL.txt'] as $asset) {
            $this->assertContains($asset, $files);
            $this->assertGreaterThan(0, filesize(public_path("games/{$asset}")), $asset);
        }
    }

    /** The recording is a separate file, so a wrong name would only show up as silence. */
    public function test_voice_recording_named_in_suara_js_exists(): void
    {
        $this->assertSame(1, preg_match("#rekaman\s*=\s*'(suara-[0-9a-f]+\.mp3)'#", file_get_contents(public_path('games/suara.js')), $name));
        $this->assertFileExists(public_path("games/{$name[1]}"));
    }

    /** A cached response with a session cookie would hand one visitor's session to another. */
    #[DataProvider('games')]
    public function test_game_file_sets_no_cookie_and_stays_out_of_shared_caches(string $slug): void
    {
        $response = $this->get("/games/{$slug}.html")->assertOk();

        $this->assertSame([], $response->headers->getCookies());
        $this->assertTrue($response->headers->hasCacheControlDirective('private'));
        $this->assertFalse($response->headers->hasCacheControlDirective('public'));

        $this->get("/games/{$slug}.html", ['If-Modified-Since' => $response->headers->get('Last-Modified')])
            ->assertStatus(304);
    }

    #[DataProvider('games')]
    public function test_game_file_only_allows_its_own_scripts(string $slug): void
    {
        $csp = $this->get("/games/{$slug}.html")->headers->get('Content-Security-Policy');
        preg_match('#script-src ([^;]+)#', $csp, $scripts);

        $this->assertStringContainsString("'sha256-", $scripts[1]);
        $this->assertStringNotContainsString("'unsafe-inline'", $scripts[1]);
        $this->assertStringNotContainsString('http', $csp);
    }

    /** The tracker can reach the camera, so it must come from this site. */
    public function test_motion_tracker_is_served_from_this_site(): void
    {
        foreach ([...array_keys(self::games()), 'gerak'] as $name) {
            $source = file_get_contents(public_path('games/'.$name.($name === 'gerak' ? '.js' : '.html')));
            $this->assertStringNotContainsString('jsdelivr', $source, $name);
        }
        foreach (['pose.js', 'pose_web.binarypb', 'pose_landmark_lite.tflite', 'pose_solution_packed_assets_loader.js', 'pose_solution_packed_assets.data', 'pose_solution_simd_wasm_bin.js', 'pose_solution_simd_wasm_bin.wasm', 'pose_solution_wasm_bin.js', 'pose_solution_wasm_bin.wasm'] as $file) {
            $this->assertFileExists(public_path("games/mediapipe/0.5.1675469404/{$file}"));
        }
    }

    /** On the start, waiting-for-camera and end cards. It must leave the frame, not load the list inside it. */
    #[DataProvider('games')]
    public function test_every_card_in_a_game_links_back_to_the_games_list(string $slug): void
    {
        $html = file_get_contents(public_path("games/{$slug}.html"));

        $this->assertSame(3, substr_count($html, '<div class="card">'));
        $this->assertSame(3, preg_match_all('#<div class="card">\s*<a class="back" href="\.\./games" target="_top">#', $html));
    }

    public function test_unknown_game_returns_404(): void
    {
        $this->get('/games/not-a-game')->assertNotFound();
    }

    public function test_camera_is_allowed_only_on_the_play_page(): void
    {
        $this->assertStringContainsString(
            'camera=(self)',
            $this->get('/games/bubble-garden')->headers->get('Permissions-Policy')
        );

        foreach (['/games', '/portfolio'] as $path) {
            $this->assertStringContainsString(
                'camera=()',
                $this->get($path)->headers->get('Permissions-Policy')
            );
        }
    }
}
