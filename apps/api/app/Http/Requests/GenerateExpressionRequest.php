<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class GenerateExpressionRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'type' => ['required', Rule::in(['petatah_petitih', 'pasambahan'])],
            'context' => ['required', 'string', 'max:2000'],
            'mode' => ['required_if:type,petatah_petitih', Rule::in(['verified', 'creative'])],
            'purpose' => ['nullable', 'string', 'max:1000'],
            'education_level' => ['nullable', 'string', 'max:50'],
            'language' => ['nullable', 'string', 'max:50'],
            'speaker_role' => ['nullable', 'string', 'max:255'],
            'audience' => ['nullable', 'string', 'max:255'],
            'length' => ['nullable', 'string', 'max:50'],
        ];
    }
}
