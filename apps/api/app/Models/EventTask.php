<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['position', 'group_name', 'number_of_students', 'assigned_responsibility', 'required_equipment'])]
class EventTask extends Model
{
    public $timestamps = false;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['required_equipment' => 'array'];
    }
}
