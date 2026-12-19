<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class EventTest extends TestCase
{
    use RefreshDatabase;

    private const INPUT = [
        'event_type' => 'Makan Bajamba', 'education_level' => 'SD', 'class' => 'V', 'participants' => 90,
        'duration_minutes' => 180, 'budget' => 2000000, 'objective' => 'Mengenalkan tradisi dan nilai kebersamaan',
    ];

    protected function setUp(): void
    {
        parent::setUp();
        Sanctum::actingAs(User::factory()->create());
    }

    public function test_demo_scenario_can_be_generated_saved_and_reopened_unchanged(): void
    {
        $input = self::INPUT + ['event_date' => '2027-01-20', 'available_equipment' => ['Tikar']];
        $plan = $this->postJson('/api/v1/events/generate', $input)->assertOk()
            ->assertJsonPath('data.validation.passed', true)->json('data');

        $this->assertSame(90, array_sum(array_column($plan['student_groups'], 'number_of_students')));
        $this->assertSame(180, array_sum(array_column($plan['rundown'], 'duration_minutes')));

        $id = $this->postJson('/api/v1/events', ['generation_id' => $plan['generation_id']])->assertCreated()->json('data.id');

        $saved = $this->getJson("/api/v1/events/{$id}")->assertOk()
            ->assertJsonPath('data.event_date', '2027-01-20')
            ->assertJsonPath('data.available_equipment', ['Tikar'])->json('data.plan');
        unset($plan['generation_id']);
        $this->assertEquals($plan, $saved);

        $this->getJson('/api/v1/events')->assertOk()->assertJsonPath('meta.total', 1)->assertJsonMissingPath('data.0.plan');
        $this->getJson('/api/v1/history?type=event_plan')->assertJsonPath('data.0.event_id', $id);
    }

    public function test_insufficient_budget_is_reported_and_still_savable(): void
    {
        $plan = $this->postJson('/api/v1/events/generate', ['budget' => 100000] + self::INPUT)->assertOk()
            ->assertJsonPath('data.validation.passed', false)->json('data');

        $this->postJson('/api/v1/events', ['generation_id' => $plan['generation_id']])
            ->assertCreated()->assertJsonPath('data.plan.validation.passed', false)
            ->assertJsonPath('data.plan.budget.remaining_budget', 100000 - 1150000);
    }

    public function test_saving_twice_does_not_duplicate(): void
    {
        $body = ['generation_id' => $this->postJson('/api/v1/events/generate', self::INPUT)->json('data.generation_id')];

        $first = $this->postJson('/api/v1/events', $body)->assertCreated()->json('data.id');
        $this->postJson('/api/v1/events', $body)->assertOk()->assertJsonPath('data.id', $first);
        $this->assertDatabaseCount('events', 1);
    }

    public function test_user_cannot_access_another_users_data(): void
    {
        $generation = $this->postJson('/api/v1/events/generate', self::INPUT)->json('data.generation_id');
        $event = $this->postJson('/api/v1/events', ['generation_id' => $generation])->json('data.id');

        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/v1/events', ['generation_id' => $generation])->assertNotFound();
        $this->getJson("/api/v1/events/{$event}")->assertNotFound();
        $this->getJson("/api/v1/history/{$generation}")->assertNotFound();
        $this->getJson('/api/v1/events')->assertJsonPath('meta.total', 0);
        $this->getJson('/api/v1/history')->assertJsonPath('meta.total', 0);
    }

    public function test_non_event_generation_cannot_be_saved_as_event(): void
    {
        $this->postJson('/api/v1/assistant/query', ['question' => 'Apa itu adat?'])->assertOk();
        $id = $this->getJson('/api/v1/history')->json('data.0.id');

        $this->postJson('/api/v1/events', ['generation_id' => $id])->assertNotFound();
    }

    /** @return array<string, array{string, mixed}> */
    public static function invalidInput(): array
    {
        return [
            'budget nol' => ['budget', 0],
            'budget desimal' => ['budget', 1000.5],
            'peserta negatif' => ['participants', -1],
            'durasi nol' => ['duration_minutes', 0],
            'durasi lebih dari sehari' => ['duration_minutes', 1441],
            'tujuan kosong' => ['objective', ''],
            'tanggal salah' => ['event_date', '20-01-2027'],
        ];
    }

    #[DataProvider('invalidInput')]
    public function test_invalid_input_is_rejected(string $field, mixed $value): void
    {
        $this->postJson('/api/v1/events/generate', [$field => $value] + self::INPUT)
            ->assertUnprocessable()->assertJsonPath('error.code', 'VALIDATION_ERROR')
            ->assertJsonStructure(['error' => ['message', 'details' => [$field]]]);
        $this->assertDatabaseCount('generation_history', 0);
    }
}
