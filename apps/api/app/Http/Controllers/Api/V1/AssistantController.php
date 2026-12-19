<?php

namespace App\Http\Controllers\Api\V1;

use App\Contracts\AiService;
use App\Enums\GenerationType;
use App\Http\Controllers\Controller;
use App\Http\Requests\AssistantQueryRequest;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class AssistantController extends Controller
{
    public function query(AssistantQueryRequest $request, AiService $ai): JsonResponse
    {
        $input = $request->validated();
        $output = $ai->query($input);

        $request->user()->generations()->create([
            'type' => GenerationType::AssistantQuery, 'input' => $input, 'output' => $output,
        ]);

        return ApiResponse::success($output);
    }
}
