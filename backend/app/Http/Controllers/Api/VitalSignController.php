<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Resident;
use App\Services\VitalSignEvaluator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class VitalSignController extends Controller
{
    // GET /api/residents/{resident}/vital-signs?days=7
    public function index(Request $request, Resident $resident)
    {
        Gate::authorize('view', $resident);       // la familia solo los de SU residente

        $dias = min((int) $request->input('days', 7), 90);

        return $resident->vitalSigns()
            ->with('recorder:id,name')
            ->where('measured_at', '>=', now()->subDays($dias))
            ->orderByDesc('measured_at')
            ->get();
    }

    // POST /api/residents/{resident}/vital-signs
    public function store(Request $request, Resident $resident, VitalSignEvaluator $evaluador)
    {
        $datos = $request->validate([
            'systolic'          => ['nullable', 'integer', 'between:50,260'],
            'diastolic'         => ['nullable', 'integer', 'between:30,160'],
            'heart_rate'        => ['nullable', 'integer', 'between:20,220'],
            'temperature'       => ['nullable', 'numeric', 'between:30,43'],
            'oxygen_saturation' => ['nullable', 'integer', 'between:50,100'],
            'glucose'           => ['nullable', 'integer', 'between:20,700'],
            'notes'             => ['nullable', 'string', 'max:500'],
            'measured_at'       => ['nullable', 'date', 'before_or_equal:now'],
        ]);

        // Debe venir al menos un valor medido
        if (collect($datos)->except(['notes', 'measured_at'])->filter(fn ($v) => ! is_null($v))->isEmpty()) {
            return response()->json(['message' => 'Registra al menos un signo vital.'], 422);
        }

        $vital = $resident->vitalSigns()->create([
            ...$datos,
            'recorded_by' => $request->user()->id,
            'measured_at' => $datos['measured_at'] ?? now(),
        ]);

        $alerta = $evaluador->createAlertIfNeeded($vital);

        return response()->json([
            'vital_sign' => $vital->load('recorder:id,name'),
            'alert'      => $alerta,          // null si todo está normal
        ], 201);
    }
}