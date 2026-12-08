<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DoseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'           => $this->id,
            'scheduled_at' => $this->scheduled_at->format('Y-m-d H:i'),
            'time'         => $this->scheduled_at->format('H:i'),
            'status'       => $this->status,
            // Atrasada = pendiente y ya pasó el tiempo de aviso a enfermería (config)
            'is_late'      => $this->status === 'pending'
                              && $this->scheduled_at->lt(now()->subMinutes(config('cuidahogar.doses.notify_after'))),
            'given_at'     => $this->given_at?->format('H:i'),
            'given_by'     => $this->whenLoaded('nurse', fn () => $this->nurse?->name),
            'source'       => $this->source,
            'notes'        => $this->notes,
            'medication'   => $this->whenLoaded('medication', fn () => [
                'id'           => $this->medication->id,
                'name'         => $this->medication->name,
                'dose'         => $this->medication->dose,
                'route'        => $this->medication->route,
                'instructions' => $this->medication->instructions,
            ]),
            'resident'     => $this->when(
                $this->relationLoaded('medication') && $this->medication->relationLoaded('resident'),
                fn () => [
                    'id'        => $this->medication->resident->id,
                    'full_name' => $this->medication->resident->first_name . ' ' . $this->medication->resident->last_name,
                    'room'      => $this->medication->resident->room,
                ]
            ),
        ];
    }
}