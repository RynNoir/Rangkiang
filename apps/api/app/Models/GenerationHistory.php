<?php

namespace App\Models;

use App\Enums\GenerationType;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable(['type', 'input', 'output'])]
class GenerationHistory extends Model
{
    protected $table = 'generation_history';

    /** @return HasOne<Event, $this> */
    public function event(): HasOne
    {
        return $this->hasOne(Event::class);
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['type' => GenerationType::class, 'input' => 'array', 'output' => 'array'];
    }
}
