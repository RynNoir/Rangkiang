<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_returns_token_that_works_and_hides_password(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Guru', 'email' => 'Guru@Example.com', 'password' => 'rahasia123',
        ])->assertCreated()->assertJsonPath('success', true)->assertJsonPath('data.user.email', 'guru@example.com')
            ->assertJsonMissingPath('data.user.password');

        $this->withToken($response->json('data.token'))->getJson('/api/v1/me')
            ->assertOk()->assertJsonPath('data.email', 'guru@example.com');
    }

    public function test_register_rejects_duplicate_email_regardless_of_case(): void
    {
        User::factory()->create(['email' => 'guru@example.com']);

        $this->postJson('/api/v1/auth/register', ['name' => 'X', 'email' => 'GURU@example.com', 'password' => 'rahasia123'])
            ->assertUnprocessable()
            ->assertJsonPath('error.code', 'VALIDATION_ERROR')
            ->assertJsonPath('error.details.email.0', 'Email sudah terdaftar.');
    }

    public function test_login_accepts_valid_and_rejects_invalid_credentials(): void
    {
        User::factory()->create(['email' => 'guru@example.com']);

        $this->postJson('/api/v1/auth/login', ['email' => 'guru@example.com', 'password' => 'password'])
            ->assertOk()->assertJsonStructure(['data' => ['token', 'user']]);

        foreach (['guru@example.com', 'tidakada@example.com'] as $email) {
            $this->postJson('/api/v1/auth/login', ['email' => $email, 'password' => 'salah'])
                ->assertUnauthorized()->assertJsonPath('error.code', 'INVALID_CREDENTIALS');
        }
    }

    public function test_logout_revokes_only_the_current_token(): void
    {
        $user = User::factory()->create();
        $current = $user->createToken('a')->plainTextToken;
        $other = $user->createToken('b')->plainTextToken;

        $this->withToken($current)->postJson('/api/v1/auth/logout')->assertOk();
        $this->app['auth']->forgetGuards();
        $this->withToken($current)->getJson('/api/v1/me')->assertUnauthorized();
        $this->app['auth']->forgetGuards();
        $this->withToken($other)->getJson('/api/v1/me')->assertOk();
    }

    public function test_expired_token_is_rejected(): void
    {
        $token = User::factory()->create()->createToken('a')->plainTextToken;
        $this->travel(config('sanctum.expiration') + 1)->minutes();

        $this->withToken($token)->getJson('/api/v1/me')->assertUnauthorized();
    }

    public function test_login_is_rate_limited(): void
    {
        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/v1/auth/login', ['email' => 'a@example.com', 'password' => 'x'])->assertUnauthorized();
        }

        $this->postJson('/api/v1/auth/login', ['email' => 'a@example.com', 'password' => 'x'])
            ->assertTooManyRequests()->assertJsonPath('error.code', 'RATE_LIMITED')->assertHeader('Retry-After');
    }
}
