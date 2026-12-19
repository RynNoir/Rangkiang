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
        'sources.*.verification_status' => ['required', 'string'],
    ];

    private const EVENT_RULES = [
        'event_concept' => ['required', 'array'],
        'curriculum_mapping' => ['present', 'array'],
        'rundown' => ['required', 'array'],
        'rundown.*.activity_name' => ['required', 'string', 'max:255'],
        'rundown.*.start_time' => ['required', 'date_format:H:i'],
        'rundown.*.end_time' => ['required', 'date_format:H:i'],
        'rundown.*.duration_minutes' => ['required', 'integer', 'min:0'],
        'rundown.*.person_in_charge' => ['nullable', 'string', 'max:255'],
        'rundown.*.description' => ['nullable', 'string'],
        'student_groups' => ['required', 'array'],
        'student_groups.*.group_name' => ['required', 'string', 'max:255'],
        'student_groups.*.number_of_students' => ['required', 'integer', 'min:0'],
        'student_groups.*.assigned_responsibility' => ['required', 'string'],
        'student_groups.*.required_equipment' => ['nullable', 'array'],
        'equipment' => ['present', 'array'],
        'budget' => ['required', 'array'],
        'budget.items' => ['present', 'array'],
        'budget.items.*.item' => ['required', 'string', 'max:255'],
        'budget.items.*.quantity' => ['required', 'numeric', 'min:0'],
        'budget.items.*.unit_cost' => ['required', 'integer', 'min:0'],
        'budget.items.*.subtotal' => ['required', 'integer', 'min:0'],
        'budget.total_budget' => ['required', 'integer', 'min:0'],
        'budget.remaining_budget' => ['required', 'integer'],
        'cultural_scripts' => ['present', 'array'],
        'evaluation' => ['present', 'array'],
        'validation' => ['required', 'array'],
        'validation.passed' => ['required', 'boolean'],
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
            'confidence_label' => ['required', 'string'],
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
            'verification_status' => ['required', 'string'],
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
                ->post($path, $payload);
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
