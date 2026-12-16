<?php

namespace Tests\Feature\Auth;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_screen_is_unavailable(): void
    {
        $this->get('/register')->assertNotFound();
    }

    public function test_login_has_no_account_creation_link(): void
    {
        $this->get('/login')
            ->assertOk()
            ->assertDontSee('Create account')
            ->assertDontSee('Register');
    }
}
