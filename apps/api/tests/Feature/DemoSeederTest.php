<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\EventPersister;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Tests\TestCase;

class DemoSeederTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        // Data demo tidak boleh memanggil Gemini, walaupun AI service asli sedang aktif.
        config(['ai.mock' => false]);
        Http::preventStrayRequests();
    }

    public function test_demo_teacher_can_log_in_and_open_both_scenarios(): void
    {
        $this->seed(DatabaseSeeder::class);

        $token = $this->postJson('/api/v1/auth/login', ['email' => DemoSeeder::EMAIL, 'password' => DemoSeeder::PASSWORD])
            ->assertOk()->json('data.token');
        $this->withToken($token);

        $events = collect($this->getJson('/api/v1/events')->assertOk()->assertJsonPath('meta.total', 2)->json('data'))
            ->map(fn (array $event) => $this->getJson("/api/v1/events/{$event['id']}")->assertOk()->json('data'));

        $this->assertSame([90, 90], $events->pluck('participants')->all());
        $this->assertSame([false, true], $events->pluck('plan.validation.passed')->all());
        $this->assertSame([500000, 2000000], $events->pluck('budget')->all());
        $this->assertNotEmpty($events[0]['plan']['validation']['violations']);
    }

    public function test_history_covers_every_type_and_never_claims_verified_content(): void
    {
        $this->seed(DatabaseSeeder::class);

        $history = User::sole()->generations()->get();

        $this->assertSame(
            ['assistant_query', 'event_plan', 'expression'],
            $history->pluck('type.value')->unique()->sort()->values()->all(),
        );

        foreach ($history as $row) {
            $json = json_encode($row->output);
            $this->assertStringContainsString('[MOCK]', $json);
            $this->assertStringNotContainsString('"verification_status":"verified"', $json);
        }

        foreach ($history->where('type.value', 'expression') as $row) {
            $this->assertNotNull($row->output['notice']);
            $this->assertNotContains(null, array_column($row->output['expressions'], 'label'));
        }
    }

    public function test_seeding_again_does_not_duplicate_or_reset_anything(): void
    {
        $this->seed(DatabaseSeeder::class);
        $teacher = User::sole();
        $teacher->update(['name' => 'Nama diubah']);
        $count = $teacher->generations()->count();

        $this->seed(DatabaseSeeder::class);

        $this->assertSame('Nama diubah', User::sole()->name);
        $this->assertDatabaseCount('generation_history', $count);
        $this->assertDatabaseCount('events', 2);
    }

    public function test_demo_account_is_never_created_in_production(): void
    {
        $this->app['env'] = 'production';

        try {
            (new DemoSeeder)->run($this->app->make(EventPersister::class));
            $this->fail('Seeder seharusnya menolak production.');
        } catch (RuntimeException) {
            $this->assertDatabaseCount('users', 0);
        }
    }
}
