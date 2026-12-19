<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\HistoryIndexRequest;
use App\Http\Resources\HistoryResource;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HistoryController extends Controller
{
    public function index(HistoryIndexRequest $request): JsonResponse
    {
        $page = $request->user()->generations()
            ->select(['id', 'user_id', 'type', 'input', 'created_at'])
            ->with('event:id,generation_history_id')
            ->when($request->validated('type'), fn ($query, $type) => $query->where('type', $type))
            ->latest('id')
            ->paginate($request->integer('per_page', 15));

        return ApiResponse::paginated($page, HistoryResource::class);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        return ApiResponse::success(new HistoryResource($request->user()->generations()->with('event')->findOrFail($id)));
    }
}
