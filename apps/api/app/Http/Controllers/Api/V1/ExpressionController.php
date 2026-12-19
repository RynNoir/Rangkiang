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

    public function generate(GenerateExpressionRequest $request, AiService $ai): JsonResponse
    {
        $input = $request->validated();
        $output = $ai->generateExpression($input);

        if ($input['mode'] === 'creative') {
            $output = $this->markAiGenerated($output, self::LABELS[$input['type']]);
        }

        $request->user()->generations()->create([
            'type' => GenerationType::Expression, 'input' => $input, 'output' => $output,
        ]);

        return ApiResponse::success($output);
    }

    /**
     * Teks buatan AI tidak boleh lolos sebagai ungkapan terverifikasi, apa pun jawaban AI service.
     *
     * @param  array<string, mixed>  $output
     * @return array<string, mixed>
     */
    private function markAiGenerated(array $output, string $label): array
    {
        $output['expressions'] = array_map(fn (array $row) => [
            ...$row,
            'verification_status' => 'ai_generated',
            'label' => $row['label'] ?? $label,
        ], $output['expressions']);

        return [...$output, 'verification_status' => 'ai_generated', 'notice' => $output['notice'] ?? $label];
    }
}
