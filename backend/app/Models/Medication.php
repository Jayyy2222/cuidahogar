<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

use Illuminate\Support\Carbon;
class Medication extends Model
{
    protected $fillable = [
        'resident_id', 'name', 'dose', 'route', 'schedule_times',
        'start_date', 'end_date', 'instructions', 'active',
    ];

    protected $casts = [
        'schedule_times' => 'array',   // el JSON se convierte en lista de PHP
        'start_date' => 'date',
        'end_date' => 'date',
        'active' => 'boolean',
    ];

    // Un medicamento PERTENECE A un residente
    public function resident()
    {
        return $this->belongsTo(Resident::class);
    }

    // Un medicamento tiene muchos registros de dosis
    public function doseRecords()
    {
        return $this->hasMany(DoseRecord::class);
    }
        /**
     * Crea las dosis de este medicamento para una fecha.
     * $soloFuturas = true → solo las de horas que aún no pasaron (útil al crearlo a media mañana).
     */
    public function generateDosesFor(Carbon $fecha, bool $soloFuturas = false): int
    {
        $creadas = 0;

        foreach ($this->schedule_times as $hora) {
            $momento = $fecha->copy()->setTimeFromTimeString($hora);

            if ($soloFuturas && $momento->lte(now())) {
                continue;
            }
            if ($this->doseRecords()->firstOrCreate(['scheduled_at' => $momento])->wasRecentlyCreated) {
                $creadas++;
            }
        }

        return $creadas;
    }
}