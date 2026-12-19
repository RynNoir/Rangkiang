<?php

namespace App\Exceptions;

use App\Support\ApiResponse;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Throwable;

/** Mengubah semua exception API menjadi format error standar (PRD §8.6). */
final class ApiExceptionRenderer
{
    private const HTTP_ERRORS = [
        400 => ['BAD_REQUEST', 'Permintaan tidak valid.'],
        401 => ['UNAUTHORIZED', 'Silakan login terlebih dahulu.'],
        403 => ['FORBIDDEN', 'Anda tidak memiliki akses.'],
        404 => ['NOT_FOUND', 'Data tidak ditemukan.'],
        405 => ['METHOD_NOT_ALLOWED', 'Metode HTTP tidak didukung untuk endpoint ini.'],
        429 => ['RATE_LIMITED', 'Terlalu banyak permintaan. Silakan coba beberapa saat lagi.'],
        503 => ['SERVICE_UNAVAILABLE', 'Layanan sedang tidak tersedia.'],
    ];

    public static function render(Throwable $e): JsonResponse
    {
        if ($e instanceof ValidationException) {
            return ApiResponse::error('VALIDATION_ERROR', $e->validator->errors()->first(), 422, $e->errors());
        }

        if ($e instanceof AiServiceException) {
            return ApiResponse::error($e->errorCode, $e->getMessage(), $e->status);
        }

        $status = match (true) {
            $e instanceof AuthenticationException => 401,
            $e instanceof HttpExceptionInterface => $e->getStatusCode(),
            default => 500,
        };

        // Detail error server hanya masuk log, tidak pernah dikirim ke klien.
        [$code, $message] = self::HTTP_ERRORS[$status]
            ?? ($status < 500 ? ['REQUEST_ERROR', 'Permintaan tidak dapat diproses.'] : ['SERVER_ERROR', 'Terjadi kesalahan pada server.']);

        return ApiResponse::error($code, $message, $status, [], $e instanceof HttpExceptionInterface ? $e->getHeaders() : []);
    }
}
