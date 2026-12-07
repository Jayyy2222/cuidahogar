<?php

namespace App\Console\Commands;

use App\Models\Medication;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;

class GenerateDailyDoses extends Command
{
    // Cómo se llama en la terminal:  php artisan doses:generate --date=2026-12-08
    protected $signature = 'doses:generate {--date= : Fecha YYYY-MM-DD (por defecto hoy)}';

    protected $description = 'Crea las dosis del día según los horarios de cada medicamento activo';

    public function handle(): int
    {
        $fecha = $this->option('date') ? Carbon::parse($this->option('date')) : today();
        $creadas = 0;

        Medication::where('active', true)
            ->whereDate('start_date', '<=', $fecha)
            ->where(fn ($q) => $q->whereNull('end_date')->orWhereDate('end_date', '>=', $fecha))
            ->whereHas('resident', fn ($q) => $q->where('status', 'active'))
            ->each(function (Medication $med) use ($fecha, &$creadas) {
                foreach ($med->schedule_times as $hora) {
                    $dosis = $med->doseRecords()->firstOrCreate([
                        'scheduled_at' => $fecha->copy()->setTimeFromTimeString($hora),
                    ]);
                    if ($dosis->wasRecentlyCreated) {
                        $creadas++;
                    }
                }
            });

        $this->info("Dosis creadas para {$fecha->toDateString()}: {$creadas}");

        return self::SUCCESS;
    }
}