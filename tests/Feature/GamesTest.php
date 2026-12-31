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
            ...self::adultGames(),
        ];
    }

    /** The 3D games for couples and families. They have no inline script and their own page layout. */
    public static function adultGames(): array
    {
        return [
            'warung-berdua' => ['warung-berdua', 'Warung Berdua'],
            'sehati' => ['sehati', 'Sehati'],
            'tebak-gaya' => ['tebak-gaya', 'Tebak Gaya'],
        ];
    }

    public static function kidsGames(): array
    {
        return array_diff_key(self::games(), self::adultGames());
    }

    public function test_config_lists_exactly_the_tested_games(): void
    {
        $this->assertSame(array_keys(self::games()), array_keys(config('games')));
    }

    #[DataProvider('games')]
    public function test_list_links_to_each_game(string $slug, string $name): void
    {
        $this->get('/games')
            ->assertOk()
            ->assertSee($name)
            ->assertSee('href="'.route('games.play', $slug).'"', false);
    }

    /** Visitors must see which games are for kids and which are for adults, in the list and on the play page. */
    public function test_games_are_labelled_for_kids_or_adults(): void
    {
        $html = $this->withSession(['locale' => 'id'])->get('/games')->assertOk()->getContent();
        [$kids, $adults] = explode('id="games-adults"', $html);
        $this->assertStringContainsString('Game untuk anak', $kids);
        $this->assertStringContainsString('Game untuk dewasa', $adults);

        foreach (self::games() as $slug => [, $name]) {
            [$group, $other, $label] = isset(self::adultGames()[$slug]) ? [$adults, $kids, 'Dewasa'] : [$kids, $adults, 'Anak'];
            $this->assertMatchesRegularExpression('#<h3>'.$name.'</h3>\s*(?:<p class="!mt-1">[^<]+</p>)?\s*</div>\s*<span class="tags"><span>'.$label.'</span>#', $group);
            $this->assertStringNotContainsString("<h3>{$name}</h3>", $other);
            $this->withSession(['locale' => 'id'])->get("/games/{$slug}")->assertSee('<span class="tags"><span>'.$label.'</span>', false);
        }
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

    /** Children cannot be expected to know English, so every English name comes with its meaning. */
    #[DataProvider('kidsGames')]
    public function test_english_names_are_translated_for_indonesian_visitors(string $slug, string $name): void
    {
        $meaning = config("games.{$slug}.meaning");
        $this->assertNotEmpty($meaning);

        foreach (['/games', "/games/{$slug}"] as $url) {
            $this->withSession(['locale' => 'id'])->get($url)->assertSee('<p class="!mt-1">'.$meaning.'</p>', false);
            $this->withSession(['locale' => 'en'])->get($url)->assertDontSee($meaning);
        }
        $this->assertStringContainsString("<h1>{$name} <small>{$meaning}</small></h1>", file_get_contents(public_path("games/{$slug}.html")));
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

    /** The recordings are separate files, so a wrong name would only show up as silence. */
    public function test_voice_recordings_named_in_suara_js_exist(): void
    {
        preg_match_all('#"([a-z-]+)": \{\s*"file": "(suara-[a-z0-9-]+\.mp3)"#', file_get_contents(public_path('games/suara.js')), $found);
        $this->assertEqualsCanonicalizing(array_keys(self::kidsGames()), $found[1]);

        foreach ($found[2] as $file) {
            $this->assertFileExists(public_path("games/{$file}"));
        }
        $this->assertCount(count($found[2]), glob(public_path('games/suara-*.mp3')), 'Old recordings must be removed.');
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

        // One hash per inline script, and none for a game that has no inline script.
        $inline = preg_match_all('#<script>#', file_get_contents(public_path("games/{$slug}.html")));
        $this->assertSame($inline, substr_count($scripts[1], "'sha256-"));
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
    #[DataProvider('kidsGames')]
    public function test_every_card_in_a_game_links_back_to_the_games_list(string $slug): void
    {
        $html = file_get_contents(public_path("games/{$slug}.html"));

        $this->assertSame(3, substr_count($html, '<div class="card">'));
        $this->assertSame(3, preg_match_all('#<div class="card">\s*<a class="back" href="\.\./games" target="_top">#', $html));
    }

    /** On the menu, waiting-for-camera and end panels. */
    #[DataProvider('adultGames')]
    public function test_adult_games_link_back_to_the_games_list(string $slug): void
    {
        $html = file_get_contents(public_path("games/{$slug}.html"));

        foreach (['p-menu', 'p-cari', 'p-akhir'] as $panel) {
            $this->assertMatchesRegularExpression('#id="'.$panel.'">(?:(?!</section>).)*href="\.\./games" target="_top"#s', $html, $panel);
        }
    }

    /** A wrong path or a file left out of a deploy would only show up as a game that never loads. */
    #[DataProvider('adultGames')]
    public function test_every_file_an_adult_game_asks_for_exists(string $slug): void
    {
        $dir = public_path('games');
        preg_match_all('#(?:href|src)="([^":]+\.js)"#', file_get_contents("{$dir}/{$slug}.html"), $modules);
        $this->assertNotEmpty($modules[1]);

        foreach (array_unique($modules[1]) as $module) {
            $this->assertFileExists("{$dir}/{$module}");
            $code = file_get_contents("{$dir}/{$module}");
            preg_match_all('#from\s*["\'](\./[^"\']+)["\']#', $code, $imports);
            foreach ($imports[1] as $import) {
                $path = preg_replace('#^(\./)+#', '', dirname($module).'/'.substr($import, 2));
                $this->assertContains($path, $modules[1], "{$module} imports {$import} without a modulepreload");
            }
            preg_match_all("#'(aset-\d+/[^']+\.gltf)'#", $code, $models);
            foreach ($models[1] as $model) {
                $gltf = json_decode(file_get_contents("{$dir}/{$model}"), true);
                foreach ([...$gltf['buffers'], ...($gltf['images'] ?? [])] as $part) {
                    $this->assertFileExists(dirname("{$dir}/{$model}").'/'.rawurldecode($part['uri']));
                }
            }
        }
    }

    /** The tracker's library reports usage to Google. A worker does not inherit the page's CSP, so it needs both guards. */
    public function test_body_tracker_can_only_reach_this_site(): void
    {
        $this->assertStringContainsString('origin === location.origin', file_get_contents(public_path('games/tubuh-pekerja.js')));
        foreach ([public_path('.htaccess'), base_path('docker/nginx/app.conf')] as $file) {
            $this->assertMatchesRegularExpression("#tubuh-pekerja\.js(?:(?!connect-src).)*connect-src 'self'\"#s", file_get_contents($file), $file);
        }
        foreach (['vision_bundle.js', 'pose_landmarker_lite.task', 'wasm/vision_wasm_module_internal.js', 'wasm/vision_wasm_module_internal.wasm'] as $file) {
            $this->assertFileExists(public_path("games/mediapipe/tasks-1.5.0/{$file}"));
        }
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
