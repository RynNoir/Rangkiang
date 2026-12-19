<?php

namespace App\Http\Resources;

use App\Models\Event;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Event */
class EventResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'generation_id' => $this->generation_history_id,
            'event_type' => $this->event_type,
            'education_level' => $this->education_level,
            'class' => $this->class,
            'participants' => $this->participants,
            'duration_minutes' => $this->duration_minutes,
            'budget' => $this->budget,
            'objective' => $this->objective,
            'school_name' => $this->school_name,
            'event_date' => $this->event_date?->format('Y-m-d'),
            'location' => $this->location,
            'available_equipment' => $this->available_equipment,
            'additional_requirements' => $this->additional_requirements,
            'created_at' => $this->created_at,
            'plan' => $this->whenLoaded('plan', fn () => $this->planData()),
        ];
    }

    /**
     * Bentuknya sama dengan respons /events/generate agar FE memakai satu komponen.
     *
     * @return array<string, mixed>
     */
    private function planData(): array
    {
        return [
            'event_concept' => $this->plan->event_concept,
            'curriculum_mapping' => $this->plan->curriculum_mapping,
            'rundown' => $this->rundowns->map->only([
                'activity', 'start_time', 'end_time', 'duration_minutes', 'person_in_charge', 'description',
            ]),
            'student_groups' => $this->tasks->map->only([
                'group_name', 'student_count', 'responsibility', 'equipment',
            ]),
            'equipment' => $this->plan->equipment,
            'budget' => [
                'items' => $this->budgetItems->map->only(['item', 'quantity', 'unit_cost', 'subtotal']),
                'total' => $this->plan->total_budget,
                'available' => $this->budget,
                'remaining' => $this->plan->remaining_budget,
                'currency' => 'IDR',
            ],
            'cultural_scripts' => $this->plan->cultural_scripts,
            'evaluation' => $this->plan->evaluation,
            'sources' => $this->plan->sources ?? [],
            'validation' => $this->plan->validation,
        ];
    }
}
