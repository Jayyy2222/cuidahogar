<?php

namespace App\Console\Commands;

use App\Models\DoseRecord;
use Illuminate\Console\Command;

class MarkMissedDoses extends Command
{
    protected $signature = 'doses:mark-missed {--minutes=60 : Minutos de tolerancia}';

    protected $description = 'Marca como omitidas las dosis pendientes vencidas y genera una alerta';

    public function handle(): int
    {
        $limite = now()->subMinutes((int) $this->option('minutes'));

        $vencidas = DoseRecord::with('medication.resident')
            ->where('status', 'pending')
            ->where('scheduled_at', '<', $limite)
            ->get();

        foreach ($vencidas as $dosis) {
            $dosis->update(['status' => 'missed']);

            $med = $dosis->medication;
            $med->resident->alerts()->create([
                'type'    => 'missed_dose',
                'level'   => 'warning',
                'source'  => 'system',
                'message' => "Dosis de {$med->name} {$med->dose} de las {$dosis->scheduled_at->format('H:i')} no registrada",
            ]);
        }

        $this->info("Dosis marcadas como omitidas: {$vencidas->count()}");

        return self::SUCCESS;
    }
}