<?php

namespace App\Http\Controllers\Api\V1;

use App\Contracts\AiService;
use App\Enums\GenerationType;
use App\Http\Controllers\Controller;
use App\Http\Requests\GenerateExpressionRequest;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class ExpressionController extends Controller
{
    private const LABELS = [
        // Label wajib dari PRD §6.3.
        'petatah_petitih' => 'AI-generated creative expression — not verified traditional Petatah-Petitih.',
        'pasambahan' => 'Draf buatan AI. Urutan dan isi adat perlu diperiksa guru atau praktisi.',
    ];

    private const SOURCED_LABEL = 'Ungkapan tercatat dalam sumber; belum divalidasi validator budaya.';

    public function generate(GenerateExpressionRequest $request, AiService $ai): JsonResponse
    {
        $input = $request->validated();
        $output = $ai->generateExpression($input);

        if ($input['mode'] === 'creative') {
            $output = $this->labelCreative($output, self::LABELS[$input['type']]);
        }

        $request->user()->generations()->create([
            'type' => GenerationType::Expression, 'input' => $input, 'output' => $output,
        ]);

        return ApiResponse::success($output);
    }

    /**
     * Mode creative tidak pernah menghasilkan `verified`. Hanya ungkapan `unverified` yang menyertakan
     * sumbernya yang dibiarkan; selain itu dianggap buatan AI, apa pun jawaban AI service.
     *
     * @param  array<string, mixed>  $output
     * @return array<string, mixed>
     */
    private function labelCreative(array $output, string $aiLabel): array
    {
        $expressions = array_map(function (array $row) use ($aiLabel) {
            $sourced = $row['verification_status'] === 'unverified' && ! empty($row['source']);

            $status = $sourced ? 'unverified' : 'ai_generated';
            // Label dari AI service hanya berlaku bila statusnya tidak dikoreksi.
            $label = $status === $row['verification_status'] ? ($row['label'] ?? null) : null;

            return [
                ...$row,
                'verification_status' => $status,
                'label' => $label ?? ($sourced ? self::SOURCED_LABEL : $aiLabel),
            ];
        }, $output['expressions']);

        // Satu saja teks buatan AI (termasuk draf pasambahan) membuat seluruh hasil berstatus ai_generated.
        $allSourced = empty($output['pasambahan_draft'])
            && array_unique(array_column($expressions, 'verification_status')) === ['unverified'];
        $status = $allSourced ? 'unverified' : 'ai_generated';
        $notice = $status === $output['verification_status'] ? ($output['notice'] ?? null) : null;

        return [
            ...$output,
            'expressions' => $expressions,
            'verification_status' => $status,
            'notice' => $notice ?? ($allSourced ? self::SOURCED_LABEL : $aiLabel),
        ];
    }
}
