<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Device;
use App\Models\Resident;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

class CuidaBotController extends Controller
{
    // GET /api/device/status  → lo consulta el CuidaBot cada 30 s
    public function status(Request $request)
    {
        $device = $this->dispositivo($request);
        $residente = $device->resident;

        if (! $residente) {
            return response()->json([
                'device' => $device->name, 'time' => now()->format('H:i'),
                'resident' => null, 'due' => [], 'next' => null, 'announcement' => null,
            ]);
        }

        $porConfirmar = $this->dosisPorConfirmar($residente);

        $proxima = $residente->doseRecords()
            ->with('medication:id,name,dose')
            ->where('dose_records.status', 'pending')
            ->where('scheduled_at', '>', now()->addMinute())
            ->whereDate('scheduled_at', today())
            ->orderBy('scheduled_at')
            ->first();

        return response()->json([
            'device'   => $device->name,
            'time'     => now()->format('H:i'),
            'date'     => now()->toDateString(),
            'resident' => [
                'id'         => $residente->id,
                'first_name' => $residente->first_name,
                'full_name'  => "{$residente->first_name} {$residente->last_name}",
            ],
            // Dosis que tocan AHORA (el CuidaBot muestra el recordatorio)
            'due' => $porConfirmar->map(fn ($d) => [
                'dose_id'      => $d->id,
                'time'         => $d->scheduled_at->format('H:i'),
                'name'         => $d->medication->name,
                'dose'         => $d->medication->dose,
                'instructions' => $d->medication->instructions,
            ])->values(),
            // La siguiente del día (para mostrar "Próx. 13:00")
            'next' => $proxima ? [
                'time' => $proxima->scheduled_at->format('H:i'),
                'name' => $proxima->medication->name,
                'dose' => $proxima->medication->dose,
            ] : null,
            // La frase que dirá por el parlante (Fase 6.3)
            'announcement' => $porConfirmar->isEmpty() ? null : $this->frase($residente, $porConfirmar),
        ]);
    }

    // POST /api/device/confirm  → botón verde
    public function confirm(Request $request)
    {
        $device = $this->dispositivo($request);
        if (! $device->resident) {
            return response()->json(['message' => 'Este CuidaBot no tiene residente asignado.'], 409);
        }

        $dosis = $this->dosisPorConfirmar($device->resident);

        if ($dosis->isEmpty()) {
            return response()->json(['confirmed' => 0, 'message' => 'No hay dosis por confirmar.']);
        }

        foreach ($dosis as $d) {
            // Al pasar a "given", el evento del modelo cierra solo la alerta de esta dosis
            $d->update([
                'status'   => 'given',
                'given_at' => now(),
                'source'   => 'cuidabot',
                'notes'    => "Confirmada desde {$device->name}",
            ]);
        }

        return response()->json(['confirmed' => $dosis->count(), 'message' => '¡Muy bien! Dosis registrada.']);
    }

    // POST /api/device/help  → botón rojo
    public function help(Request $request)
    {
        $device = $this->dispositivo($request);
        $r = $device->resident;
        if (! $r) {
            return response()->json(['message' => 'Este CuidaBot no tiene residente asignado.'], 409);
        }

        // Evitar duplicados si presiona varias veces seguidas
        $reciente = $r->alerts()
            ->where('type', 'help_button')->where('status', 'open')
            ->where('created_at', '>=', now()->subMinutes(2))
            ->first();

        if ($reciente) {
            return response()->json(['alert_id' => $reciente->id, 'message' => 'Ya avisé al personal. La ayuda está en camino.']);
        }

        $alerta = $r->alerts()->create([
            'type'    => 'help_button',
            'level'   => 'critical',
            'source'  => 'cuidabot',
            'message' => "{$r->first_name} {$r->last_name} pidió ayuda desde {$device->name}",
        ]);

        return response()->json(['alert_id' => $alerta->id, 'message' => 'Avisé al personal. La ayuda está en camino.'], 201);
    }

    // ─── Ayudas internas ───

    private function dispositivo(Request $request): Device
    {
        return $request->attributes->get('device');
    }

    // Pendientes cuya hora ya llegó, hasta que se cumple el tiempo de "omitida" (config)
    private function dosisPorConfirmar(Resident $residente): Collection
    {
        return $residente->doseRecords()
            ->with('medication:id,name,dose,instructions')
            ->where('dose_records.status', 'pending')
            ->whereBetween('scheduled_at', [
                now()->subMinutes(config('cuidahogar.doses.missed_after')),
                now()->addMinute(),
            ])
            ->orderBy('scheduled_at')
            ->get();
    }

    // "Rosa, es hora de su Losartán de 50 mg. Después del desayuno. Cuando la tome, presione el botón verde."
    private function frase(Resident $r, Collection $dosis): string
    {
        $lista = $dosis->map(fn ($d) => "{$d->medication->name} de {$d->medication->dose}")->join(', ', ' y ');
        $indicacion = $dosis->pluck('medication.instructions')->filter()->first();

        return trim("{$r->first_name}, es hora de su {$lista}. "
            . ($indicacion ? "{$indicacion}. " : '')
            . 'Cuando la tome, presione el botón verde.');
    }
}