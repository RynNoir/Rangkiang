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
            && $r->hasHeader('X-Service-Token', 'token-uji')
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

    public function test_event_with_unexpected_shape_is_rejected(): void
    {
        $plan = (new MockAiService)->generateEvent(self::EVENT);
        unset($plan['rundown'][0]['activity']);
        Http::fake(['ai.test/*' => Http::response(['data' => $plan])]);

        $this->postJson('/api/v1/events/generate', self::EVENT)
            ->assertServiceUnavailable()->assertJsonPath('error.code', 'AI_SERVICE_INVALID_RESPONSE');
    }

    public function test_plan_that_failed_constraints_still_reaches_the_teacher_and_can_be_saved(): void
    {
        $plan = (new MockAiService)->generateEvent(self::EVENT);
        $plan['rundown'][0] = ['start_time' => 'pukul delapan pagi', 'duration_minutes' => 0, 'person_in_charge' => str_repeat('x', 300)] + $plan['rundown'][0];
        $plan['student_groups'][0]['student_count'] = -5;
        $plan['budget']['items'][0]['unit_cost'] = -100;
        $plan['validation'] = ['passed' => false, 'violations' => ['Format jam tidak valid.'], 'warnings' => [], 'revision_count' => 2];
        Http::fake(['ai.test/*' => Http::response(['data' => $plan])]);

        $id = $this->postJson('/api/v1/events/generate', self::EVENT)->assertOk()
            ->assertJsonPath('data.validation.violations.0', 'Format jam tidak valid.')->json('data.generation_id');
        $saved = $this->postJson('/api/v1/events', ['generation_id' => $id])->assertCreated()->json('data.plan');

        $this->assertEquals($plan, $saved);
    }

    public function test_empty_optional_fields_are_not_sent(): void
    {
        Http::fake(['ai.test/*' => Http::response(['data' => (new MockAiService)->generateEvent(self::EVENT)])]);

        $this->postJson('/api/v1/events/generate', self::EVENT + ['available_equipment' => null, 'location' => ''])->assertOk();

        Http::assertSent(fn (Request $r) => $r->data() == self::EVENT);
    }

    /** @return array<string, array{array<string, string>, string, string}> */
    public static function expressionModes(): array
    {
        return [
            'verified' => [['type' => 'petatah_petitih', 'mode' => 'verified'], 'verified', 'verified'],
            'creative' => [['type' => 'petatah_petitih', 'mode' => 'creative'], 'creative', 'ai_generated'],
            'pasambahan tanpa mode' => [['type' => 'pasambahan'], 'creative', 'ai_generated'],
        ];
    }

    /** @param array<string, string> $input */
    #[DataProvider('expressionModes')]
    public function test_ai_written_text_is_never_reported_as_verified(array $input, string $sentMode, string $expected): void
    {
        // AI service palsu ini keliru mengaku verified; backend harus tetap mengoreksinya.
        Http::fake(['ai.test/*' => Http::response(['data' => [
            'expressions' => [['text' => 'x', 'source' => null, 'verification_status' => 'verified', 'label' => null]],
            'pasambahan_draft' => null, 'sources' => [], 'verification_status' => 'verified', 'notice' => null,
        ]])]);

        $response = $this->postJson('/api/v1/expressions/generate', $input + ['context' => 'kebersamaan'])->assertOk()
            ->assertJsonPath('data.verification_status', $expected)
            ->assertJsonPath('data.expressions.0.verification_status', $expected);

        $this->assertSame($expected === 'ai_generated', $response->json('data.expressions.0.label') !== null);
        $this->assertSame($expected === 'ai_generated', $response->json('data.notice') !== null);
        Http::assertSent(fn (Request $r) => $r['mode'] === $sentMode);
    }

    private const JOURNAL = ['document_title' => 'Jurnal', 'page' => null, 'verification_status' => 'unverified'];

    /** @return array<string, array{list<array{string, bool}>, list<string>, string}> */
    public static function creativeResults(): array
    {
        return [
            'semua dari sumber' => [[['unverified', true], ['unverified', true]], ['unverified', 'unverified'], 'unverified'],
            'campuran' => [[['unverified', true], ['ai_generated', false]], ['unverified', 'ai_generated'], 'ai_generated'],
            'mengaku dari sumber tanpa sumber' => [[['unverified', false]], ['ai_generated'], 'ai_generated'],
            'mengaku verified' => [[['verified', true]], ['ai_generated'], 'ai_generated'],
        ];
    }

    /**
     * @param  list<array{string, bool}>  $rows  status dari AI service dan apakah sumbernya ada
     * @param  list<string>  $expected
     */
    #[DataProvider('creativeResults')]
    public function test_creative_mode_keeps_sourced_expressions_apart_from_ai_text(array $rows, array $expected, string $overall): void
    {
        $this->fakeExpressions(array_map(fn (array $row) => [
            'text' => 'x', 'source' => $row[1] ? self::JOURNAL : null, 'verification_status' => $row[0],
            'label' => $row[0] === 'ai_generated' ? null : 'Ungkapan tercatat dalam sumber.',
        ], $rows), $overall);

        $data = $this->postJson('/api/v1/expressions/generate', ['type' => 'petatah_petitih', 'mode' => 'creative', 'context' => 'kebersamaan'])
            ->assertOk()->assertJsonPath('data.verification_status', $overall)->json('data');

        $this->assertSame($expected, array_column($data['expressions'], 'verification_status'));
        $this->assertNotNull($data['notice']);

        foreach ($data['expressions'] as $row) {
            $this->assertSame($row['verification_status'] === 'ai_generated', str_starts_with($row['label'], 'AI-generated'));
        }
    }

    public function test_expression_with_unknown_status_is_rejected(): void
    {
        $this->fakeExpressions([['text' => 'x', 'source' => null, 'verification_status' => 'asli', 'label' => null]], 'verified');

        $this->postJson('/api/v1/expressions/generate', ['type' => 'petatah_petitih', 'mode' => 'verified', 'context' => 'kebersamaan'])
            ->assertServiceUnavailable()->assertJsonPath('error.code', 'AI_SERVICE_INVALID_RESPONSE');
    }

    /** @param list<array<string, mixed>> $expressions */
    private function fakeExpressions(array $expressions, string $status): void
    {
        Http::fake(['ai.test/*' => Http::response(['data' => [
            'expressions' => $expressions, 'pasambahan_draft' => null, 'sources' => [],
            'verification_status' => $status, 'notice' => null,
        ]])]);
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
