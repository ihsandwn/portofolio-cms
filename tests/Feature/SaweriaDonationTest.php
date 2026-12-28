<?php

namespace Tests\Feature;

use App\Livewire\Admin\Setting\Index;
use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class SaweriaDonationTest extends TestCase
{
    use RefreshDatabase;

    public static function pages(): array
    {
        return ['list' => ['/games'], 'play page' => ['/games/bubble-garden']];
    }

    #[DataProvider('pages')]
    public function test_button_uses_the_configured_account_by_default(string $url): void
    {
        config(['services.saweria.username' => 'bawaan']);

        $this->get($url)->assertOk()->assertSee('href="https://saweria.co/bawaan"', false);
    }

    #[DataProvider('pages')]
    public function test_button_opens_the_saweria_page_in_a_new_tab(string $url): void
    {
        Setting::setSaweriaUsername('gerakseru');

        $this->get($url)->assertOk()
            ->assertSee('href="https://saweria.co/gerakseru" target="_blank" rel="noopener noreferrer"', false);
    }

    public static function accepted(): array
    {
        return [
            'username' => ['gerakseru'],
            'with @' => ['@gerakseru'],
            'link' => ['https://saweria.co/gerakseru'],
            'link without scheme, with slash' => [' saweria.co/gerakseru/ '],
        ];
    }

    #[DataProvider('accepted')]
    public function test_admin_can_save_a_username_or_link(string $input): void
    {
        Livewire::test(Index::class)->set('saweria', $input)->call('saveSaweria')
            ->assertHasNoErrors()->assertSet('saweria', 'gerakseru');

        $this->assertSame('https://saweria.co/gerakseru', Setting::saweriaUrl());
    }

    public static function rejected(): array
    {
        return [
            'other site' => ['https://example.com/gerakseru'],
            'lookalike host' => ['https://saweria.co.example.com/x'],
            'script' => ['javascript:alert(1)'],
            'markup' => ['"><script>'],
            'path' => ['../admin'],
            'query' => ['nama?x=1'],
        ];
    }

    #[DataProvider('rejected')]
    public function test_anything_else_is_rejected(string $input): void
    {
        Livewire::test(Index::class)->set('saweria', $input)->call('saveSaweria')->assertHasErrors('saweria');
        $this->assertDatabaseMissing('settings', ['key' => 'saweria']);

        // Also when a bad value got into the database some other way.
        Setting::setSaweriaUsername($input);
        $this->assertNull(Setting::saweriaUrl());
    }

    public function test_clearing_the_username_hides_the_button_again(): void
    {
        Setting::setSaweriaUsername('gerakseru');
        Livewire::test(Index::class)->assertSet('saweria', 'gerakseru')->set('saweria', '')->call('saveSaweria')->assertHasNoErrors();

        $this->get('/games')->assertOk()->assertDontSee('saweria.co');
    }
}
