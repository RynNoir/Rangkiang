<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class GenerateEventRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'event_type' => ['required', 'string', 'min:2', 'max:200'],
            'education_level' => ['required', 'string', 'max:50'],
            'class' => ['required', 'string', 'max:50'],
            'participants' => ['required', 'integer', 'min:1', 'max:5000'],
            'duration_minutes' => ['required', 'integer', 'min:1', 'max:1440'],
            'budget' => ['required', 'integer', 'min:1', 'max:1000000000000'],
            'objective' => ['required', 'string', 'min:3', 'max:1000'],
            'school_name' => ['nullable', 'string', 'max:200'],
            'event_date' => ['nullable', 'date_format:Y-m-d'],
            'location' => ['nullable', 'string', 'max:200'],
            'available_equipment' => ['nullable', 'array', 'max:100'],
            'available_equipment.*' => ['required', 'string', 'max:255'],
            'additional_requirements' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
