<?php

namespace App\Support;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Pagination\LengthAwarePaginator;

/** Format respons standar (PRD §8). */
final class ApiResponse
{
    public static function success(mixed $data, int $status = 200): JsonResponse
    {
        return response()->json(['success' => true, 'data' => $data], $status);
    }

    /** @param class-string<JsonResource> $resource */
    public static function paginated(LengthAwarePaginator $page, string $resource): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $resource::collection($page->items()),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
            ],
        ]);
    }

    /**
     * @param  array<string, mixed>  $details
     * @param  array<string, mixed>  $headers
     */
    public static function error(string $code, string $message, int $status, array $details = [], array $headers = []): JsonResponse
    {
        return response()->json([
            'success' => false,
            // (object) agar details kosong tetap {} sesuai kontrak, bukan [].
            'error' => ['code' => $code, 'message' => $message, 'details' => (object) $details],
        ], $status, $headers);
    }
}
