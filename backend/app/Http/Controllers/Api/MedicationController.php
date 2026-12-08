<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Medication;
use App\Models\Resident;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class MedicationController extends Controller
{
    // GET /api/residents/{resident}/medications?all=1
    public function index(Request $request, Resident $resident)
    {
        Gate::authorize('view', $resident);

        return $resident->medications()
            ->when(! $request->boolean('all'), fn ($q) => $q->where('active', true))
            ->orderBy('name')
            ->get();
    }

    // POST /api/residents/{resident}/medications
    public function store(Request $request, Resident $resident)
    {
        $datos = $request->validate($this->reglas());
        $datos['start_date'] ??= today()->toDateString();

        $med = $resident->medications()->create($datos);

        // Si empieza hoy (o antes), crear las dosis que faltan de HOY
        if ($med->start_date->lte(today())) {
            $med->generateDosesFor(today(), soloFuturas: true);
        }

        return response()->json($med, 201);
    }

    // PUT /api/medications/{medication}
    public function update(Request $request, Medication $medication)
    {
        $datos = $request->validate($this->reglas(parcial: true));
        $medication->update($datos);

        // Si cambiaron los horarios, rehacer las dosis pendientes de hoy
        if (isset($datos['schedule_times'])) {
            $medication->doseRecords()
                ->where('status', 'pending')
                ->where('scheduled_at', '>', now())
                ->delete();

            if ($medication->active) {
                $medication->generateDosesFor(today(), soloFuturas: true);
            }
        }

        return $medication->fresh();
    }

    // POST /api/medications/{medication}/suspend
    public function suspend(Medication $medication)
    {
        $medication->update(['active' => false, 'end_date' => today()]);

        // Las dosis futuras pendientes ya no corresponden
        $borradas = $medication->doseRecords()
            ->where('status', 'pending')
            ->where('scheduled_at', '>', now())
            ->delete();

        return response()->json([
            'message' => 'Medicamento suspendido',
            'pending_doses_removed' => $borradas,
        ]);
    }

    private function reglas(bool $parcial = false): array
    {
        $req = $parcial ? 'sometimes' : 'required';

        return [
            'name'             => [$req, 'string', 'max:100'],
            'dose'             => [$req, 'string', 'max:50'],
            'route'            => ['sometimes', 'in:oral,sublingual,inyectable,topica,inhalada'],
            'schedule_times'   => [$req, 'array', 'min:1', 'max:6'],
            'schedule_times.*' => ['date_format:H:i', 'distinct'],   // cada horario: "08:00"
            'start_date'       => ['nullable', 'date'],
            'end_date'         => ['nullable', 'date'],
            'instructions'     => ['nullable', 'string', 'max:500'],
        ];
    }
}