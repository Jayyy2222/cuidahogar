<?php

use App\Http\Controllers\Api\AuthController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\ResidentController;
use App\Http\Controllers\Api\DoseController;    

// ─── Públicas ───
Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:5,1');        // máximo 5 intentos por minuto (contra ataques)

// ─── Requieren token ───
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Ruta de PRUEBA de roles (la quitaremos en la Fase 3)
            Route::apiResource('residents', ResidentController::class);
                // Solo personal del asilo
    Route::middleware('role:admin,nurse')->group(function () {
        Route::get('/shift', [DoseController::class, 'shift']);
        Route::post('/doses/{dose}/give', [DoseController::class, 'give']);
        Route::post('/doses/{dose}/skip', [DoseController::class, 'skip']);
    });
});