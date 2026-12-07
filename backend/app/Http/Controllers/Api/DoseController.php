<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\DoseResource;
use App\Models\DoseRecord;
use Illuminate\Http\Request;

class DoseController extends Controller
{
    // GET /api/shift?date=2026-12-07  → todas las dosis del día
    public function shift(Request $request)
    {
        $fecha = $request->date('date') ?? today();

        $doses = DoseRecord::with([
                'medication:id,resident_id,name,dose,route,instructions',
                'medication.resident:id,first_name,last_name,room',
                'nurse:id,name',
            ])
            ->whereDate('scheduled_at', $fecha)
            ->whereHas('medication.resident', fn ($q) => $q->where('status', 'active'))
            ->orderBy('scheduled_at')
            ->get();

        return response()->json([
            'date'    => $fecha->toDateString(),
            'summary' => [
                'total'   => $doses->count(),
                'given'   => $doses->where('status', 'given')->count(),
                'pending' => $doses->where('status', 'pending')->count(),
                'missed'  => $doses->where('status', 'missed')->count(),
                'refused' => $doses->where('status', 'refused')->count(),
            ],
            'doses'   => DoseResource::collection($doses),
        ]);
    }

    // POST /api/doses/{dose}/give  → "ya se la di"
    public function give(Request $request, DoseRecord $dose)
    {
        $datos = $request->validate([
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        if (! in_array($dose->status, ['pending', 'missed'])) {
            return response()->json(['message' => 'Esta dosis ya fue registrada.'], 422);
        }

        $dose->update([
            'status'   => 'given',
            'given_at' => now(),
            'given_by' => $request->user()->id,
            'source'   => 'panel',
            'notes'    => $datos['notes'] ?? $dose->notes,
        ]);

        return new DoseResource($dose->load(['medication.resident', 'nurse']));
    }

    // POST /api/doses/{dose}/skip  → no se dio (omitida o rechazada)
    public function skip(Request $request, DoseRecord $dose)
    {
        $datos = $request->validate([
            'status' => ['required', 'in:missed,refused'],
            'notes'  => ['required', 'string', 'max:500'],   // obligatorio explicar por qué
        ]);

        if ($dose->status !== 'pending') {
            return response()->json(['message' => 'Esta dosis ya fue registrada.'], 422);
        }

        $dose->update([
            'status'   => $datos['status'],
            'given_by' => $request->user()->id,               // quién lo registró
            'notes'    => $datos['notes'],
        ]);

        return new DoseResource($dose->load(['medication.resident', 'nurse']));
    }
}