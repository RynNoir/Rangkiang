<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable([
    'event_concept', 'curriculum_mapping', 'equipment', 'cultural_scripts',
    'evaluation', 'sources', 'validation', 'total_budget', 'remaining_budget',
])]
class EventPlan extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'event_concept' => 'array',
            'curriculum_mapping' => 'array',
            'equipment' => 'array',
            'cultural_scripts' => 'array',
            'evaluation' => 'array',
            'sources' => 'array',
            'validation' => 'array',
            'total_budget' => 'integer',
            'remaining_budget' => 'integer',
        ];
    }
}
