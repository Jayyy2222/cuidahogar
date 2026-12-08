<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// ─── Tareas automáticas de CuidaHogar ───
Schedule::command('doses:generate')->dailyAt('00:05');             // crea las dosis del día
Schedule::command('doses:notify-unconfirmed')->everyMinute();      // aviso a enfermería (15 min)
Schedule::command('doses:mark-missed')->everyMinute();             // dosis omitida (60 min)