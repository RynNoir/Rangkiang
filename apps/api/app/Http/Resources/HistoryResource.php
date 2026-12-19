<?php

namespace App\Http\Resources;

use App\Models\GenerationHistory;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin GenerationHistory */
class HistoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'input' => $this->input,
            // Daftar riwayat tidak memuat output karena ukurannya bisa besar.
            'output' => $this->whenHas('output'),
            'event_id' => $this->event?->id,
            'created_at' => $this->created_at,
        ];
    }
}
