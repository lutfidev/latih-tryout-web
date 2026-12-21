<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_with_device_name_returns_token(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Rizky',
            'email' => 'rizky@example.test',
            'password' => 'rahasia-123',
            'password_confirmation' => 'rahasia-123',
            'device_name' => 'pixel-8',
        ]);

        $response->assertCreated()
            ->assertJsonPath('user.email', 'rizky@example.test')
            ->assertJsonStructure(['user' => ['id', 'name', 'email', 'participant_number'], 'token']);

        $this->assertMatchesRegularExpression('/^SIM-\d{2}-\d{4}-\d{4}$/', $response->json('user.participant_number'));
    }

    public function test_register_validates_input(): void
    {
        User::factory()->create(['email' => 'ada@example.test']);

        $this->postJson('/api/v1/auth/register', ['email' => 'ada@example.test', 'password' => 'a'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'email', 'password']);
    }

    public function test_validation_messages_are_in_indonesian(): void
    {
        User::factory()->create(['email' => 'ada@example.test']);

        $this->postJson('/api/v1/auth/register', ['email' => 'ada@example.test'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.name.0', 'Nama wajib diisi.')
            ->assertJsonPath('errors.email.0', 'Email sudah terdaftar.')
            ->assertJsonPath('errors.password.0', 'Kata sandi wajib diisi.');
    }

    public function test_token_login_and_me_and_logout(): void
    {
        $user = User::factory()->create(['password' => 'rahasia-123']);

        $token = $this->postJson('/api/v1/auth/token', [
            'email' => $user->email,
            'password' => 'rahasia-123',
            'device_name' => 'flutter',
        ])->assertCreated()->json('token');

        $this->withToken($token)->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.id', $user->id);

        $this->withToken($token)->postJson('/api/v1/auth/logout')->assertNoContent();

        $this->assertSame(0, $user->tokens()->count());
    }

    public function test_token_login_rejects_wrong_password(): void
    {
        $user = User::factory()->create(['password' => 'rahasia-123']);

        $this->postJson('/api/v1/auth/token', [
            'email' => $user->email,
            'password' => 'salah',
            'device_name' => 'flutter',
        ])->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_spa_cookie_login_from_stateful_domain(): void
    {
        $user = User::factory()->create(['password' => 'rahasia-123']);

        $this->withHeader('Referer', 'http://localhost')
            ->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'rahasia-123'])
            ->assertOk()
            ->assertJsonPath('user.id', $user->id);

        $this->withHeader('Referer', 'http://localhost')
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', $user->email);
    }

    public function test_session_login_is_refused_without_stateful_domain(): void
    {
        $user = User::factory()->create(['password' => 'rahasia-123']);

        $this->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'rahasia-123'])
            ->assertStatus(400)
            ->assertJsonPath('code', 'session_unavailable');
    }

    public function test_protected_routes_require_auth(): void
    {
        $this->getJson('/api/v1/auth/me')->assertUnauthorized();
        $this->postJson('/api/v1/exam-sessions')->assertUnauthorized();
    }
}
