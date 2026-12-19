<?php

namespace Tests\Feature;

use App\Contracts\AiService;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use RuntimeException;
use Tests\TestCase;

class ApiErrorTest extends TestCase
{
    use RefreshDatabase;

    /** @return array<string, array{string, string}> */
    public static function protectedRoutes(): array
    {
        return [
            'me' => ['GET', 'me'],
            'logout' => ['POST', 'auth/logout'],
            'query' => ['POST', 'assistant/query'],
            'generate event' => ['POST', 'events/generate'],
            'generate expression' => ['POST', 'expressions/generate'],
            'save event' => ['POST', 'events'],
            'list events' => ['GET', 'events'],
            'show event' => ['GET', 'events/1'],
            'list history' => ['GET', 'history'],
            'show history' => ['GET', 'history/1'],
        ];
    }

    #[DataProvider('protectedRoutes')]
    public function test_protected_routes_return_json_401_even_without_accept_header(string $method, string $path): void
    {
        $this->call($method, "/api/v1/{$path}")
            ->assertUnauthorized()->assertJsonPath('success', false)->assertJsonPath('error.code', 'UNAUTHORIZED');
    }

    public function test_unknown_route_uses_standard_error_format(): void
    {
        $response = $this->get('/api/v1/tidak-ada')->assertNotFound()->assertJsonPath('error.code', 'NOT_FOUND');

        $this->assertStringContainsString('"details":{}', $response->getContent());
    }

    public function test_server_error_does_not_leak_details(): void
    {
        config(['app.debug' => true]);
        $this->mock(AiService::class)->shouldReceive('query')->andThrow(new RuntimeException('rahasia internal'));
        Sanctum::actingAs(User::factory()->create());

        $response = $this->postJson('/api/v1/assistant/query', ['question' => 'Apa itu adat?'])
            ->assertInternalServerError()->assertJsonPath('error.code', 'SERVER_ERROR');

        $this->assertStringNotContainsString('rahasia internal', $response->getContent());
    }

    public function test_cors_allows_only_the_configured_frontend(): void
    {
        $preflight = fn (string $origin) => $this->call('OPTIONS', '/api/v1/auth/login', server: [
            'HTTP_ORIGIN' => $origin, 'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
        ])->headers->get('Access-Control-Allow-Origin');

        $this->assertSame('http://localhost:3000', $preflight('http://localhost:3000'));
        $this->assertNotSame('http://jahat.example', $preflight('http://jahat.example'));
    }
}
