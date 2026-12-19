<?php

namespace Database\Seeders;

use App\Enums\GenerationType;
use App\Models\User;
use App\Services\Ai\MockAiService;
use App\Services\EventPersister;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Akun guru dan riwayat untuk demo (PRD §14). Isinya selalu dari MockAiService dan bertanda [MOCK],
 * jadi tidak memanggil Gemini dan tidak memuat sumber atau ungkapan adat karangan.
 */
class DemoSeeder extends Seeder
{
    public const EMAIL = 'guru.demo@example.com';

    public const PASSWORD = 'demo-pasambahan';

    private const EVENT = [
        'event_type' => 'Makan Bajamba', 'education_level' => 'SD', 'class' => 'V', 'participants' => 90,
        'duration_minutes' => 180, 'budget' => 2000000, 'objective' => 'Mengenalkan tradisi dan nilai kebersamaan',
    ];

    public function run(EventPersister $persister): void
    {
        // Password akun ini tertulis di repositori.
        if (app()->isProduction()) {
            throw new RuntimeException('Akun demo tidak boleh dibuat di production.');
        }

        DB::transaction(function () use ($persister) {
            $teacher = User::firstOrCreate(['email' => self::EMAIL], ['name' => 'Guru Demo', 'password' => self::PASSWORD]);

            // Aman dijalankan berulang: riwayat yang sudah ada tidak disentuh.
            if ($teacher->generations()->exists()) {
                return;
            }

            $ai = new MockAiService;
            $record = fn (GenerationType $type, array $input, array $output) => $teacher->generations()
                ->create(['type' => $type, 'input' => $input, 'output' => $output]);

            $question = ['question' => 'Apa filosofi Makan Bajamba dalam budaya Minangkabau?'];
            $record(GenerationType::AssistantQuery, $question, $ai->query($question));

            // Skenario utama, lalu skenario anggaran tidak cukup.
            foreach ([self::EVENT, ['budget' => 500000] + self::EVENT] as $input) {
                $persister->save($teacher, $record(GenerationType::EventPlan, $input, $ai->generateEvent($input)));
            }

            foreach (['petatah_petitih', 'pasambahan'] as $type) {
                $input = ['type' => $type, 'mode' => 'creative', 'context' => 'Kebersamaan dalam Makan Bajamba'];
                $record(GenerationType::Expression, $input, $ai->generateExpression($input));
            }
        });
    }
}
