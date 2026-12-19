<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['position', 'activity_name', 'start_time', 'end_time', 'duration_minutes', 'person_in_charge', 'description'])]
class EventRundown extends Model
{
    public $timestamps = false;
}
