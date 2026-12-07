<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Schedule::command('doses:generate')->dailyAt('00:05');        // todos los días a las 00:05
Schedule::command('doses:mark-missed')->everyFiveMinutes();   // revisa cada 5 minutos
Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');
