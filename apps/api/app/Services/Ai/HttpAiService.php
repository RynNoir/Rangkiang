<?php

namespace App\Services\Ai;

use App\Contracts\AiService;
use App\Exceptions\AiServiceException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;

final class HttpAiService implements AiService
{
    private const SOURCE_RULES = [
        'sources' => ['present', 'array'],
        'sources.*.document_title' => ['required', 'string'],
        'sources.*.page' => ['nullable', 'integer'],
        'sources.*.verification_status' => ['required', 'in:verified,unverified'],
    ];

    /**
     * Hanya memeriksa bentuk data. Rencana dengan validation.passed=false boleh berisi jam tidak valid
     * atau angka negatif: itu urusan constraint engine, dan pelanggarannya harus sampai ke guru.
     */
    private const EVENT_RULES = self::SOURCE_RULES + [
        'event_concept' => ['required', 'array'],
        'curriculum_mapping' => ['present', 'array'],
        'rundown' => ['present', 'array'],
        'rundown.*.activity' => ['present', 'string'],
        'rundown.*.start_time' => ['present', 'string'],
        'rundown.*.end_time' => ['present', 'string'],
        'rundown.*.duration_minutes' => ['required', 'integer'],
        'rundown.*.person_in_charge' => ['present', 'string'],
        'rundown.*.description' => ['present', 'string'],
        'student_groups' => ['present', 'array'],
        'student_groups.*.group_name' => ['present', 'string'],
        'student_groups.*.student_count' => ['required', 'integer'],
        'student_groups.*.responsibility' => ['present', 'string'],
        'student_groups.*.equipment' => ['present', 'array'],
        'equipment' => ['present', 'array'],
        'budget' => ['required', 'array'],
        'budget.items' => ['present', 'array'],
        'budget.items.*.item' => ['present', 'string'],
        'budget.items.*.quantity' => ['required', 'integer'],
        'budget.items.*.unit_cost' => ['required', 'integer'],
        'budget.items.*.subtotal' => ['required', 'integer'],
        'budget.total' => ['required', 'integer'],
        'budget.remaining' => ['required', 'integer'],
        'cultural_scripts' => ['present', 'array'],
        'evaluation' => ['required', 'array'],
        'validation' => ['required', 'array'],
        'validation.passed' => ['required', 'boolean'],
        'validation.violations' => ['present', 'array'],
        'validation.warnings' => ['present', 'array'],
    ];

    public function __construct(
        private readonly string $baseUrl,
        private readonly string $token,
        private readonly int $timeout,
    ) {}

    public function query(array $payload): array
    {
        return $this->post('/internal/v1/query', $payload, self::SOURCE_RULES + [
            'answer' => ['required', 'string'],
            'related_entities' => ['present', 'array'],
            'confidence_label' => ['required', 'in:source_supported,not_found'],
        ]);
    }

    public function generateEvent(array $payload): array
    {
        return $this->post('/internal/v1/events/generate', $payload, self::EVENT_RULES);
    }

    public function generateExpression(array $payload): array
    {
        return $this->post('/internal/v1/expressions/generate', $payload, self::SOURCE_RULES + [
            'expressions' => ['present', 'array'],
            'expressions.*' => ['array'],
            'expressions.*.source' => ['nullable', 'array'],
            'expressions.*.verification_status' => ['required', 'in:verified,unverified,ai_generated'],
            'pasambahan_draft' => ['nullable', 'array'],
            'verification_status' => ['required', 'in:verified,unverified,ai_generated,not_found'],
        ]);
    }

    /**
     * @param  array<string, mixed>  $payload
     * @param  array<string, mixed>  $rules
     * @return array<string, mixed>
     */
    private function post(string $path, array $payload, array $rules): array
    {
        // Batas eksekusi PHP harus lebih panjang dari timeout HTTP agar error tetap terformat.
        set_time_limit($this->timeout + 30);

        try {
            // Tanpa retry: generate mahal, dan auto-revision sudah ditangani AI service.
            $response = Http::baseUrl($this->baseUrl)
                ->withHeader('X-Service-Token', $this->token)
                ->acceptJson()
                ->connectTimeout(5)
                ->timeout($this->timeout)
                // Field opsional yang kosong dibuang agar AI service memakai nilai bawaannya.
                ->post($path, array_filter($payload, fn ($value) => $value !== null));
        } catch (ConnectionException $e) {
            Log::error('AI service tidak dapat dihubungi', ['path' => $path]);

            throw AiServiceException::unavailable($e);
        }

        if ($response->status() === 429) {
            throw AiServiceException::rateLimited();
        }

        if (! $response->successful()) {
            Log::error('AI service mengembalikan error', ['path' => $path, 'status' => $response->status()]);

            throw AiServiceException::unavailable();
        }

        $data = $response->json('data');

        if (! is_array($data)) {
            Log::error('Respons AI service tanpa "data"', ['path' => $path]);

            throw AiServiceException::invalidResponse();
        }

        $validator = Validator::make($data, $rules);

        if ($validator->fails()) {
            Log::error('Respons AI service tidak sesuai kontrak', ['path' => $path, 'errors' => $validator->errors()->keys()]);

            throw AiServiceException::invalidResponse();
        }

        return $data;
    }
}
