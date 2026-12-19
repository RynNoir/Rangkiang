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
    /** Label wajib dari PRD §6.3. */
    private const CREATIVE_LABEL = 'AI-generated creative expression — not verified traditional Petatah-Petitih.';

    private const DRAFT_LABEL = 'Draf AI. Urutan adat memerlukan pemeriksaan guru atau praktisi.';

    public function generate(GenerateExpressionRequest $request, AiService $ai): JsonResponse
    {
        $input = $request->validated();
        $output = $ai->generateExpression($input);

        if ($input['type'] === 'pasambahan') {
            $output = $this->markUnverified($output, self::DRAFT_LABEL);
        } elseif ($input['mode'] === 'creative') {
            $output = $this->markUnverified($output, self::CREATIVE_LABEL);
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
    private function markUnverified(array $output, string $label): array
    {
        $mark = ['verification_status' => 'unverified', 'label' => $label];
        $output['expressions'] = array_map(fn (array $row) => $mark + $row, $output['expressions']);

        return $mark + $output;
    }
}
