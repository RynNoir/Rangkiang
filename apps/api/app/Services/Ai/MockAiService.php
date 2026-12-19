<?php

namespace App\Services\Ai;

use App\Contracts\AiService;

/**
 * Data contoh agar FE dan BE dapat bekerja sebelum AI service siap.
 * Semua isi ditandai [MOCK] dan unverified: ini bukan pengetahuan budaya atau sumber nyata.
 */
final class MockAiService implements AiService
{
    private const SOURCE = [
        'document_title' => '[MOCK] Contoh sumber, bukan referensi nyata',
        'page' => null,
        'verification_status' => 'unverified',
    ];

    public function query(array $payload): array
    {
        return [
            'answer' => '[MOCK] Contoh jawaban untuk pertanyaan: '.$payload['question'],
            'sources' => [self::SOURCE],
            'related_entities' => [],
            'confidence_label' => 'source_supported',
        ];
    }

    public function generateEvent(array $payload): array
    {
        $participants = $payload['participants'];
        $items = [
            $this->budgetItem('[MOCK] Konsumsi per siswa', $participants, 10000),
            $this->budgetItem('[MOCK] Perlengkapan kegiatan', 1, 250000),
        ];
        $total = array_sum(array_column($items, 'subtotal'));
        $warnings = ['[MOCK] Rencana ini data contoh, bukan hasil AI.'];

        if ($total > $payload['budget']) {
            $warnings[] = "Estimasi biaya Rp{$total} melebihi anggaran Rp{$payload['budget']}.";
        }

        return [
            'event_concept' => [
                'name' => '[MOCK] '.$payload['event_type'],
                'description' => '[MOCK] Deskripsi kegiatan.',
                'objective' => $payload['objective'],
                'cultural_values' => [],
                'learning_targets' => [],
            ],
            'curriculum_mapping' => [[
                'education_level' => $payload['education_level'],
                'class' => $payload['class'],
                'topic' => '[MOCK] Topik terkait',
                'relation' => '[MOCK] Hubungan dengan tujuan kegiatan',
                'reference' => null,
                'status' => 'suggestion',
            ]],
            'rundown' => $this->rundown($payload['duration_minutes']),
            'student_groups' => $this->groups($participants),
            'equipment' => [[
                'item_name' => '[MOCK] Perlengkapan kegiatan',
                'quantity' => 1,
                'estimated_unit_price' => 250000,
                'estimated_subtotal' => 250000,
                'notes' => null,
            ]],
            'budget' => [
                'items' => $items,
                'total_budget' => $total,
                'remaining_budget' => $payload['budget'] - $total,
            ],
            'cultural_scripts' => [[
                'type' => 'opening',
                'content' => '[MOCK] Naskah pembukaan.',
                'source' => null,
                'verification_status' => 'unverified',
            ]],
            'evaluation' => [
                'activity_completion' => [],
                'student_participation' => [],
                'cultural_understanding' => [],
                'teacher_notes' => null,
                'improvement_suggestions' => [],
            ],
            'validation' => ['passed' => $total <= $payload['budget'], 'warnings' => $warnings],
        ];
    }

    public function generateExpression(array $payload): array
    {
        return [
            'expressions' => [[
                'expression' => '[MOCK] Contoh ungkapan',
                'meaning' => '[MOCK] Arti dalam bahasa Indonesia',
                'interpretation' => '[MOCK] Tafsir budaya',
                'usage_context' => $payload['context'],
                'source' => null,
                'verification_status' => 'unverified',
            ]],
            'sources' => [],
            'verification_status' => 'unverified',
        ];
    }

    /** @return array<string, int|string> */
    private function budgetItem(string $item, int $quantity, int $unitCost): array
    {
        return ['item' => $item, 'quantity' => $quantity, 'unit_cost' => $unitCost, 'subtotal' => $quantity * $unitCost];
    }

    /** @return list<array<string, mixed>> */
    private function rundown(int $duration): array
    {
        $opening = intdiv($duration, 6);
        $minutes = ['Pembukaan' => $opening, 'Kegiatan inti' => $duration - 2 * $opening, 'Penutup' => $opening];
        $cursor = 8 * 60;
        $rows = [];

        foreach ($minutes as $name => $length) {
            $rows[] = [
                'activity_name' => "[MOCK] {$name}",
                'start_time' => $this->clock($cursor),
                'end_time' => $this->clock($cursor + $length),
                'duration_minutes' => $length,
                'person_in_charge' => 'Guru',
                'description' => null,
            ];
            $cursor += $length;
        }

        return $rows;
    }

    private function clock(int $minutes): string
    {
        return sprintf('%02d:%02d', intdiv($minutes, 60) % 24, $minutes % 60);
    }

    /** @return list<array<string, mixed>> */
    private function groups(int $participants): array
    {
        $count = min(4, $participants);
        $groups = [];

        for ($i = 0; $i < $count; $i++) {
            $groups[] = [
                'group_name' => 'Kelompok '.($i + 1),
                'number_of_students' => intdiv($participants, $count) + ($i < $participants % $count ? 1 : 0),
                'assigned_responsibility' => '[MOCK] Tugas kelompok',
                'required_equipment' => [],
            ];
        }

        return $groups;
    }
}
