<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable([
    'generation_history_id', 'event_type', 'education_level', 'class', 'participants', 'duration_minutes',
    'budget', 'objective', 'school_name', 'event_date', 'location', 'available_equipment', 'additional_requirements',
])]
class Event extends Model
{
    /** @return HasOne<EventPlan, $this> */
    public function plan(): HasOne
    {
        return $this->hasOne(EventPlan::class);
    }

    /** @return HasMany<EventRundown, $this> */
    public function rundowns(): HasMany
    {
        return $this->hasMany(EventRundown::class)->orderBy('position');
    }

    /** @return HasMany<EventTask, $this> */
    public function tasks(): HasMany
    {
        return $this->hasMany(EventTask::class)->orderBy('position');
    }

    /** @return HasMany<EventBudget, $this> */
    public function budgetItems(): HasMany
    {
        return $this->hasMany(EventBudget::class)->orderBy('position');
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['event_date' => 'date:Y-m-d', 'available_equipment' => 'array', 'budget' => 'integer'];
    }
}
