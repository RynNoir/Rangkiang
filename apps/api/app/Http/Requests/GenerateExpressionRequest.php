<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class GenerateExpressionRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        // Generator Pasambahan menyusun draf; tanpa ini AI service memakai mode verified.
        if ($this->input('type') === 'pasambahan' && $this->input('mode') === null) {
            $this->merge(['mode' => 'creative']);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'type' => ['required', Rule::in(['petatah_petitih', 'pasambahan'])],
            'context' => ['required', 'string', 'min:2', 'max:500'],
            'mode' => ['required', Rule::in(['verified', 'creative'])],
            'purpose' => ['nullable', 'string', 'max:500'],
            'education_level' => ['nullable', 'string', 'max:50'],
            'language' => ['nullable', 'string', 'max:50'],
            'speaker_role' => ['nullable', 'string', 'max:100'],
            'audience' => ['nullable', 'string', 'max:200'],
            'length' => ['nullable', Rule::in(['short', 'medium', 'long'])],
        ];
    }
}
