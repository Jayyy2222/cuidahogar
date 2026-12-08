<?php

namespace App\Console\Commands;

use App\Models\DoseRecord;
use Illuminate\Console\Command;

class NotifyUnconfirmedDoses extends Command
{
    protected $signature = 'doses:notify-unconfirmed';

    protected $description = 'Avisa a enfermería las dosis que el residente aún no confirma';

    public function handle(): int
    {
        $aviso = config('cuidahogar.doses.notify_after');
        $omitida = config('cuidahogar.doses.missed_after');

        $dosis = DoseRecord::with('medication.resident')
            ->where('status', 'pending')
            ->where('scheduled_at', '<', now()->subMinutes($aviso))
            ->where('scheduled_at', '>=', now()->subMinutes($omitida))
            ->whereDoesntHave('alerts')             // que no se haya avisado antes
            ->get();

        foreach ($dosis as $d) {
            $med = $d->medication;
            $med->resident->alerts()->create([
                'dose_record_id' => $d->id,
                'type'    => 'missed_dose',
                'level'   => 'warning',
                'source'  => 'system',
                'message' => "{$med->resident->first_name} aún no confirma su {$med->name} {$med->dose} "
                           . "de las {$d->scheduled_at->format('H:i')}. Verificar si la tomó.",
            ]);
        }

        $this->info("Avisos enviados: {$dosis->count()}");

        return self::SUCCESS;
    }
}