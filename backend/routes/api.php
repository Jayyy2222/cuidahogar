<?php

use App\Http\Controllers\Api\AuthController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\ResidentController;

// ─── Públicas ───
Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:5,1');        // máximo 5 intentos por minuto (contra ataques)

// ─── Requieren token ───
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Ruta de PRUEBA de roles (la quitaremos en la Fase 3)
            Route::apiResource('residents', ResidentController::class);
});