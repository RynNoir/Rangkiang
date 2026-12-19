<?php

namespace App\Services;

use App\Models\Event;
use App\Models\GenerationHistory;
use App\Models\User;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

/** Menyimpan hasil generate (dari server, bukan kiriman klien) ke tabel event. */
final class EventPersister
{
    public function save(User $user, GenerationHistory $generation): Event
    {
        return DB::transaction(function () use ($user, $generation) {
            // Kunci baris agar klik simpan ganda tidak membuat event ganda.
            GenerationHistory::whereKey($generation->id)->lockForUpdate()->first();

            if ($existing = $user->events()->where('generation_history_id', $generation->id)->first()) {
                return $existing;
            }

            $plan = $generation->output;
            $event = $user->events()->create($generation->input + ['generation_history_id' => $generation->id]);

            $event->plan()->create([
                ...Arr::only($plan, ['event_concept', 'curriculum_mapping', 'equipment', 'cultural_scripts', 'evaluation', 'validation']),
                'total_budget' => $plan['budget']['total_budget'],
                'remaining_budget' => $plan['budget']['remaining_budget'],
            ]);
            $event->rundowns()->createMany($this->positioned($plan['rundown']));
            $event->tasks()->createMany($this->positioned($plan['student_groups']));
            $event->budgetItems()->createMany($this->positioned($plan['budget']['items']));

            return $event;
        });
    }

    /**
     * @param  array<int, array<string, mixed>>  $rows
     * @return list<array<string, mixed>>
     */
    private function positioned(array $rows): array
    {
        $result = [];

        foreach (array_values($rows) as $index => $row) {
            $result[] = ['position' => $index + 1] + $row;
        }

        return $result;
    }
}
