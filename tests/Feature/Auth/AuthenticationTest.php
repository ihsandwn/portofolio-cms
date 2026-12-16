<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Volt\Volt;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_screen_can_be_rendered(): void
    {
        $response = $this->get('/login');

        $response
            ->assertOk()
            ->assertSeeVolt('pages.auth.login');
    }

    public function test_users_can_authenticate_using_the_login_screen(): void
    {
        $user = User::factory()->create(['email' => config('auth.owner_email')]);

        $component = Volt::test('pages.auth.login')
            ->set('form.email', $user->email)
            ->set('form.password', 'password');

        $component->call('login');

        $component
            ->assertHasNoErrors()
            ->assertRedirect(route('profile', absolute: false));

        $this->assertAuthenticated();
    }

    public function test_users_can_not_authenticate_with_invalid_password(): void
    {
        $user = User::factory()->create(['email' => config('auth.owner_email')]);

        $component = Volt::test('pages.auth.login')
            ->set('form.email', $user->email)
            ->set('form.password', 'wrong-password');

        $component->call('login');

        $component
            ->assertHasErrors()
            ->assertNoRedirect();

        $this->assertGuest();
    }

    public function test_other_users_can_not_authenticate(): void
    {
        $user = User::factory()->create();

        Volt::test('pages.auth.login')
            ->set('form.email', $user->email)
            ->set('form.password', 'password')
            ->call('login')
            ->assertHasErrors()
            ->assertNoRedirect();

        $this->assertGuest();
    }

    public function test_only_super_admin_can_open_admin_dashboard(): void
    {
        $this->seed(\Database\Seeders\RolesAndPermissionsSeeder::class);
        $user = User::factory()->create();
        $url = route('admin.dashboard');
        $this->get($url)->assertRedirect(route('login'));
        $this->actingAs($user)->get($url)->assertForbidden();
        $user->assignRole('super-admin');
        $this->get($url)
            ->assertOk()
            ->assertSee(route('admin.portfolios.index'))
            ->assertHeader('X-Content-Type-Options', 'nosniff');
    }

    public function test_mvp_token_lifecycle_is_scoped_to_its_owner_and_ability(): void
    {
        $this->getJson('/api/user')->assertUnauthorized();
        $user = User::factory()->create();
        $other = User::factory()->create()->createToken('tablet', ['mvp-access']);
        $unrelated = $user->createToken('mvp archive', ['read']);
        $issued = $this->actingAs($user)->postJson('/api/mvp/token', ['device_name' => 'phone'])
            ->assertOk()->assertJsonPath('user.id', $user->id)->json('token');
        auth()->forgetGuards();
        $this->withToken($issued)->getJson('/api/validate-token')
            ->assertOk()->assertJsonPath('user.id', $user->id);
        $this->deleteJson('/api/mvp/tokens')->assertOk();
        auth()->forgetGuards();
        $this->getJson('/api/user')->assertUnauthorized();
        $this->assertModelExists($other->accessToken);
        $this->assertModelExists($unrelated->accessToken);
    }

    public function test_users_can_logout(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user);

        $component = Volt::test('layout.navigation');

        $component->call('logout');

        $component
            ->assertHasNoErrors()
            ->assertRedirect('/');

        $this->assertGuest();
    }
}
