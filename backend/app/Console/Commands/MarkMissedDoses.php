<?php

namespace App\Console\Commands;

use App\Models\DoseRecord;
use Illuminate\Console\Command;

class MarkMissedDoses extends Command
{
    protected $signature = 'doses:mark-missed {--minutes= : Minutos de tolerancia (por defecto, la configuración)}';

    protected $description = 'Marca como omitidas las dosis vencidas y escala su alerta a crítica';

    public function handle(): int
    {
        $minutos = (int) ($this->option('minutes') ?? config('cuidahogar.doses.missed_after'));

        $vencidas = DoseRecord::with('medication.resident')
            ->where('status', 'pending')
            ->where('scheduled_at', '<', now()->subMinutes($minutos))
            ->get();

        foreach ($vencidas as $dosis) {
            $dosis->update(['status' => 'missed']);

            $med = $dosis->medication;
            $texto = "{$med->resident->first_name} no tomó su {$med->name} {$med->dose} "
                   . "de las {$dosis->scheduled_at->format('H:i')} (dosis omitida)";

            // Si ya había un aviso abierto de esta dosis, se ESCALA; si no, se crea
            $abierta = $dosis->alerts()->where('status', 'open')->first();

            if ($abierta) {
                $abierta->update(['level' => 'critical', 'message' => $texto]);
            } else {
                $med->resident->alerts()->create([
                    'dose_record_id' => $dosis->id,
                    'type'    => 'missed_dose',
                    'level'   => 'critical',
                    'source'  => 'system',
                    'message' => $texto,
                ]);
            }
        }

        $this->info("Dosis marcadas como omitidas: {$vencidas->count()}");

        return self::SUCCESS;
    }
}