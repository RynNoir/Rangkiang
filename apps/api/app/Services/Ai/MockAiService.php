<?php

namespace App\Services\Ai;

use App\Contracts\AiService;

/**
 * Data contoh dengan bentuk yang sama seperti AI service (apps/ai-service/app/schemas.py).
 * Semua isi ditandai [MOCK] dan tidak pernah verified: ini bukan pengetahuan budaya atau sumber nyata.
 */
final class MockAiService implements AiService
{
    private const SOURCE = [
        'document_title' => '[MOCK] Contoh sumber, bukan referensi nyata',
        'page' => null,
        'verification_status' => 'unverified',
    ];

    private const CREATIVE_LABEL = 'AI-generated creative expression — not verified traditional Petatah-Petitih.';

    private const PASAMBAHAN_NOTICE = 'Draf contoh. Urutan dan isi adat perlu diperiksa guru atau praktisi.';

    public function query(array $payload): array
    {
        return [
            'answer' => '[MOCK] Contoh jawaban untuk pertanyaan: '.$payload['question'],
            'sources' => [self::SOURCE],
            'related_entities' => ['[MOCK] Entitas terkait'],
            'confidence_label' => 'source_supported',
        ];
    }

    public function generateEvent(array $payload): array
    {
        $participants = $payload['participants'];
        $equipment = [
            $this->equipment('[MOCK] Konsumsi per siswa', $participants, 10000),
            $this->equipment('[MOCK] Perlengkapan kegiatan', 1, 250000),
        ];
        $total = array_sum(array_column($equipment, 'subtotal'));
        $violations = $total > $payload['budget']
            ? ["Total anggaran Rp{$total} melebihi anggaran tersedia Rp{$payload['budget']}."]
            : [];

        return [
            'event_concept' => [
                'name' => '[MOCK] '.$payload['event_type'],
                'description' => '[MOCK] Deskripsi kegiatan.',
                'objectives' => [$payload['objective']],
                'cultural_values' => ['[MOCK] Nilai budaya'],
                'learning_targets' => ['[MOCK] Target pembelajaran'],
            ],
            'curriculum_mapping' => [[
                'education_level' => $payload['education_level'],
                'class_phase' => $payload['class'],
                'topic' => '[MOCK] Topik terkait',
                'relation_to_objective' => '[MOCK] Hubungan dengan tujuan kegiatan',
                'reference' => null,
                'status' => 'suggestion',
            ]],
            'rundown' => $this->rundown($payload['duration_minutes']),
            'student_groups' => $this->groups($participants),
            'equipment' => $equipment,
            'budget' => [
                'items' => array_map(fn (array $row) => [
                    'item' => $row['item'],
                    'quantity' => $row['quantity'],
                    'unit_cost' => $row['unit_price'],
                    'subtotal' => $row['subtotal'],
                ], $equipment),
                'total' => $total,
                'available' => $payload['budget'],
                'remaining' => $payload['budget'] - $total,
                'currency' => 'IDR',
            ],
            'cultural_scripts' => [[
                'kind' => 'opening',
                'content' => '[MOCK] Naskah pembukaan.',
                'source' => null,
                'verification_status' => 'unverified',
            ]],
            'evaluation' => [
                'indicators' => [['aspect' => '[MOCK] Partisipasi siswa', 'indicator' => '[MOCK] Indikator']],
                'teacher_notes' => '[MOCK] Catatan guru',
                'improvement_suggestions' => ['[MOCK] Saran perbaikan'],
            ],
            'sources' => [self::SOURCE],
            'validation' => [
                'passed' => $violations === [],
                'violations' => $violations,
                'warnings' => ['[MOCK] Rencana ini data contoh, bukan hasil AI.'],
                'revision_count' => $violations === [] ? 0 : 2,
            ],
        ];
    }

    public function generateExpression(array $payload): array
    {
        // Mock tidak pernah mengarang ungkapan terverifikasi, jadi mode verified selalu tidak ditemukan.
        if ($payload['mode'] === 'verified') {
            return $this->expressionResult('not_found', '[MOCK] Belum ada ungkapan tervalidasi yang cocok.');
        }

        if ($payload['type'] === 'pasambahan') {
            return ['pasambahan_draft' => [
                'opening' => '[MOCK] Pembukaan',
                'main_script' => '[MOCK] Isi naskah',
                'closing' => '[MOCK] Penutup',
                'explanation' => '[MOCK] Penjelasan',
            ]] + $this->expressionResult('ai_generated', self::PASAMBAHAN_NOTICE);
        }

        return ['expressions' => [[
            'text' => '[MOCK] Contoh ungkapan',
            'meaning' => '[MOCK] Arti dalam bahasa Indonesia',
            'interpretation' => '[MOCK] Tafsir budaya',
            'usage_context' => $payload['context'],
            'source' => null,
            'verification_status' => 'ai_generated',
            'label' => self::CREATIVE_LABEL,
        ]]] + $this->expressionResult('ai_generated', self::CREATIVE_LABEL);
    }

    /** @return array<string, mixed> */
    private function expressionResult(string $status, ?string $notice): array
    {
        return [
            'expressions' => [],
            'pasambahan_draft' => null,
            'sources' => [],
            'verification_status' => $status,
            'notice' => $notice,
        ];
    }

    /** @return array<string, int|string> */
    private function equipment(string $item, int $quantity, int $unitPrice): array
    {
        return [
            'item' => $item,
            'quantity' => $quantity,
            'unit_price' => $unitPrice,
            'notes' => '',
            'subtotal' => $quantity * $unitPrice,
        ];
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
                'activity' => "[MOCK] {$name}",
                'start_time' => $this->clock($cursor),
                'end_time' => $this->clock($cursor + $length),
                'person_in_charge' => 'Guru',
                'description' => '[MOCK] Deskripsi',
                'duration_minutes' => $length,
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
                'student_count' => intdiv($participants, $count) + ($i < $participants % $count ? 1 : 0),
                'responsibility' => '[MOCK] Tugas kelompok',
                'equipment' => [],
            ];
        }

        return $groups;
    }
}
