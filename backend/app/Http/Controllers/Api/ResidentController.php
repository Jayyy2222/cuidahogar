<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ResidentResource;
use App\Models\Resident;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class ResidentController extends Controller
{
    // GET /api/residents?search=rosa&status=active
    public function index(Request $request)
    {
        $user = $request->user();

        // La familia parte de SUS residentes; el personal, de todos
        $query = $user->isFamily() ? $user->residents() : Resident::query();

        $query
            ->when($request->search, fn ($q, $texto) => $q->where(fn ($q) => $q
                ->where('first_name', 'like', "%{$texto}%")
                ->orWhere('last_name', 'like', "%{$texto}%")
                ->orWhere('room', 'like', "%{$texto}%")))
            ->when($request->status, fn ($q, $estado) => $q->where('residents.status', $estado))
            ->withCount(['alerts as open_alerts_count' => fn ($q) => $q->where('status', 'open')])
            ->orderBy('room');

        return ResidentResource::collection($query->get());
    }

    // GET /api/residents/{resident}
    public function show(Request $request, Resident $resident)
    {
        Gate::authorize('view', $resident);           // ← aquí actúa la Policy

        $resident->load([
            'medications'     => fn ($q) => $q->where('active', true),
            'latestVitalSign',
            'doseRecords'     => fn ($q) => $q->whereDate('scheduled_at', today())
                                              ->orderBy('scheduled_at')
                                              ->with('medication:id,name,dose'),
            'alerts'          => fn ($q) => $q->where('status', 'open')->latest(),
        ]);

        if (! $request->user()->isFamily()) {
            $resident->load('familyMembers');
        }

        return new ResidentResource($resident);
    }

    // POST /api/residents
    public function store(Request $request)
    {
        Gate::authorize('create', Resident::class);

        $datos = $request->validate($this->reglas());
        $resident = Resident::create($datos);

        return (new ResidentResource($resident))->response()->setStatusCode(201);
    }

    // PUT /api/residents/{resident}
    public function update(Request $request, Resident $resident)
    {
        Gate::authorize('update', $resident);

        // 'sometimes' = valida solo los campos que llegan
        $datos = $request->validate($this->reglas(parcial: true));
        $resident->update($datos);

        return new ResidentResource($resident);
    }

    // DELETE /api/residents/{resident}  → se da de BAJA, no se borra
    public function destroy(Resident $resident)
    {
        Gate::authorize('delete', $resident);

        $resident->update(['status' => 'inactive']);

        return response()->json(['message' => 'Residente dado de baja']);
    }

    // Reglas de validación compartidas por store y update
    private function reglas(bool $parcial = false): array
    {
        $req = $parcial ? 'sometimes' : 'required';

        return [
            'first_name'              => [$req, 'string', 'max:100'],
            'last_name'               => [$req, 'string', 'max:100'],
            'birth_date'              => [$req, 'date', 'before:today'],
            'room'                    => ['nullable', 'string', 'max:20'],
            'blood_type'              => ['nullable', 'in:A+,A-,B+,B-,AB+,AB-,O+,O-'],
            'allergies'               => ['nullable', 'string'],
            'medical_notes'           => ['nullable', 'string'],
            'emergency_contact_name'  => ['nullable', 'string', 'max:100'],
            'emergency_contact_phone' => ['nullable', 'string', 'max:20'],
            'status'                  => ['sometimes', 'in:active,inactive'],
        ];
    }
}