<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Alert;
use Illuminate\Http\Request;

class AlertController extends Controller
{
    // GET /api/alerts?status=open|attended|all
    public function index(Request $request)
    {
        $user = $request->user();
        $estado = $request->input('status', 'open');

        return Alert::with(['resident:id,first_name,last_name,room', 'attendant:id,name'])
            // La familia solo ve las alertas de SUS residentes
            ->when($user->isFamily(), fn ($q) => $q->whereIn(
                'resident_id', $user->residents()->pluck('residents.id')
            ))
            ->when($estado !== 'all', fn ($q) => $q->where('status', $estado))
            // Primero las críticas, después las más recientes
            ->orderByRaw("CASE level WHEN 'critical' THEN 0 WHEN 'warning' THEN 1 ELSE 2 END")
            ->latest()
            ->paginate(20);
    }

    // POST /api/alerts/{alert}/attend
    public function attend(Request $request, Alert $alert)
    {
        if ($alert->status === 'attended') {
            return response()->json(['message' => 'Esta alerta ya fue atendida.'], 422);
        }

        $alert->update([
            'status'      => 'attended',
            'attended_by' => $request->user()->id,
            'attended_at' => now(),
        ]);

        return response()->json([
            'alert'            => $alert->load(['resident:id,first_name,last_name,room', 'attendant:id,name']),
            'response_minutes' => (int) $alert->created_at->diffInMinutes($alert->attended_at),
        ]);
    }
}   