<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\Ai\MockAiService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** Menguji klien HTTP ke FastAPI dengan AI service palsu. */
class AiGatewayTest extends TestCase
{
    use RefreshDatabase;

    private const ANSWER = [
        'answer' => 'Jawaban', 'sources' => [['document_title' => 'Buku', 'page' => 10, 'verification_status' => 'verified']],
        'related_entities' => [], 'confidence_label' => 'source_supported',
    ];

    private const EVENT = [
        'event_type' => 'Makan Bajamba', 'education_level' => 'SD', 'class' => 'V', 'participants' => 90,
        'duration_minutes' => 180, 'budget' => 2000000, 'objective' => 'Kebersamaan',
    ];

    protected function setUp(): void
    {
        parent::setUp();
        config(['ai.mock' => false, 'ai.url' => 'http://ai.test', 'ai.token' => 'token-uji', 'ai.timeout' => 5]);
        Http::preventStrayRequests();
        Sanctum::actingAs(User::factory()->create());
    }

    public function test_query_is_forwarded_with_service_token_and_recorded(): void
    {
        Http::fake(['ai.test/*' => Http::response(['success' => true, 'data' => self::ANSWER])]);

        $this->postJson('/api/v1/assistant/query', ['question' => 'Apa filosofi Makan Bajamba?'])
            ->assertOk()->assertExactJson(['success' => true, 'data' => self::ANSWER]);

        Http::assertSent(fn (Request $r) => $r->url() === 'http://ai.test/internal/v1/query'
            && $r->hasHeader('Authorization', 'Bearer token-uji')
            && $r->data() === ['question' => 'Apa filosofi Makan Bajamba?']);
        $this->getJson('/api/v1/history')->assertJsonPath('data.0.type', 'assistant_query')->assertJsonMissingPath('data.0.output');
    }

    /** @return array<string, array{int|null, mixed, int, string}> */
    public static function failures(): array
    {
        return [
            'mati' => [null, null, 503, 'AI_SERVICE_UNAVAILABLE'],
            'error 500' => [500, [], 503, 'AI_SERVICE_UNAVAILABLE'],
            'token salah' => [401, [], 503, 'AI_SERVICE_UNAVAILABLE'],
            'sibuk' => [429, [], 429, 'RATE_LIMITED'],
            'bukan json' => [200, '<html>', 503, 'AI_SERVICE_INVALID_RESPONSE'],
            'tanpa sumber' => [200, ['data' => ['answer' => 'x', 'related_entities' => [], 'confidence_label' => 'x']], 503, 'AI_SERVICE_INVALID_RESPONSE'],
        ];
    }

    #[DataProvider('failures')]
    public function test_ai_failure_becomes_standard_error_and_is_not_recorded(?int $status, mixed $body, int $expected, string $code): void
    {
        Http::fake(['ai.test/*' => $status === null ? Http::failedConnection() : Http::response($body, $status)]);

        $this->postJson('/api/v1/assistant/query', ['question' => 'Apa itu adat?'])
            ->assertStatus($expected)->assertJsonPath('success', false)->assertJsonPath('error.code', $code);
        $this->assertDatabaseCount('generation_history', 0);
    }

    public function test_event_mock_matches_the_contract_enforced_on_the_real_service(): void
    {
        $plan = (new MockAiService)->generateEvent(self::EVENT);
        Http::fake(['ai.test/*' => Http::response(['data' => $plan])]);

        $this->postJson('/api/v1/events/generate', self::EVENT)->assertOk();
    }

    public function test_event_with_malformed_rundown_is_rejected(): void
    {
        $plan = (new MockAiService)->generateEvent(self::EVENT);
        $plan['rundown'][0]['start_time'] = 'pagi';
        Http::fake(['ai.test/*' => Http::response(['data' => $plan])]);

        $this->postJson('/api/v1/events/generate', self::EVENT)
            ->assertServiceUnavailable()->assertJsonPath('error.code', 'AI_SERVICE_INVALID_RESPONSE');
    }

    /** @return array<string, array{array<string, string>, string}> */
    public static function expressionModes(): array
    {
        return [
            'verified' => [['type' => 'petatah_petitih', 'mode' => 'verified'], 'verified'],
            'creative' => [['type' => 'petatah_petitih', 'mode' => 'creative'], 'unverified'],
            'pasambahan' => [['type' => 'pasambahan'], 'unverified'],
        ];
    }

    /** @param array<string, string> $input */
    #[DataProvider('expressionModes')]
    public function test_ai_written_text_is_never_reported_as_verified(array $input, string $expected): void
    {
        Http::fake(['ai.test/*' => Http::response(['data' => [
            'expressions' => [['expression' => 'x', 'verification_status' => 'verified']],
            'sources' => [], 'verification_status' => 'verified',
        ]])]);

        $response = $this->postJson('/api/v1/expressions/generate', $input + ['context' => 'kebersamaan'])->assertOk()
            ->assertJsonPath('data.verification_status', $expected)
            ->assertJsonPath('data.expressions.0.verification_status', $expected);
        $this->assertSame($expected === 'unverified', $response->json('data.expressions.0.label') !== null);
    }

    public function test_petatah_petitih_requires_mode(): void
    {
        $this->postJson('/api/v1/expressions/generate', ['type' => 'petatah_petitih', 'context' => 'x'])
            ->assertUnprocessable()->assertJsonStructure(['error' => ['details' => ['mode']]]);
    }

    public function test_ai_endpoints_are_rate_limited_per_user(): void
    {
        Http::fake(['ai.test/*' => Http::response(['data' => self::ANSWER])]);

        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/v1/assistant/query', ['question' => 'Apa itu adat?'])->assertOk();
        }

        $this->postJson('/api/v1/assistant/query', ['question' => 'Apa itu adat?'])->assertTooManyRequests();
    }
}
