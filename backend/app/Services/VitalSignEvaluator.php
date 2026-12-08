<?php

namespace App\Services;

use App\Models\Alert;
use App\Models\VitalSign;

class VitalSignEvaluator
{
    // Nombre y unidad de cada campo, para armar mensajes legibles
    private const ETIQUETAS = [
        'systolic'          => ['Presión sistólica', 'mmHg'],
        'diastolic'         => ['Presión diastólica', 'mmHg'],
        'heart_rate'        => ['Pulso', 'lpm'],
        'temperature'       => ['Temperatura', '°C'],
        'oxygen_saturation' => ['Saturación de oxígeno', '%'],
        'glucose'           => ['Glucosa', 'mg/dL'],
    ];

    /**
     * Revisa cada valor y devuelve la lista de hallazgos fuera de rango.
     * Ejemplo: [['level' => 'critical', 'text' => 'Presión sistólica 185 mmHg']]
     */
    public function evaluate(VitalSign $vital): array
    {
        $hallazgos = [];

        foreach (config('cuidahogar.vitals') as $campo => $limites) {
            if (is_null($vital->{$campo})) {
                continue;                      // no se midió → no se evalúa
            }
            $valor = (float) $vital->{$campo};

            $nivel = match (true) {
                isset($limites['critical_high']) && $valor >= $limites['critical_high'],
                isset($limites['critical_low'])  && $valor <  $limites['critical_low']  => 'critical',
                isset($limites['warning_high'])  && $valor >= $limites['warning_high'],
                isset($limites['warning_low'])   && $valor <  $limites['warning_low']   => 'warning',
                default => null,
            };

            if ($nivel) {
                [$nombre, $unidad] = self::ETIQUETAS[$campo];
                $hallazgos[] = ['level' => $nivel, 'text' => "{$nombre} {$vital->{$campo}} {$unidad}"];
            }
        }

        return $hallazgos;
    }

    /**
     * Si hay hallazgos, crea UNA alerta con todos ellos. Si no, devuelve null.
     */
    public function createAlertIfNeeded(VitalSign $vital): ?Alert
    {
        $hallazgos = collect($this->evaluate($vital));

        if ($hallazgos->isEmpty()) {
            return null;
        }

        return $vital->resident->alerts()->create([
            'type'    => 'vital_sign',
            'level'   => $hallazgos->contains('level', 'critical') ? 'critical' : 'warning',
            'source'  => 'system',
            'message' => 'Signos fuera de rango: ' . $hallazgos->pluck('text')->join(', '),
        ]);
    }
}