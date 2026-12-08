<?php

use App\Http\Controllers\Api\AlertController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DoseController;
use App\Http\Controllers\Api\MedicationController;
use App\Http\Controllers\Api\ResidentController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\VitalSignController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\CuidaBotController;
use App\Http\Controllers\Api\DeviceController;
// ─── Públicas ───
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

// ─── Requieren token (cualquier rol) ───
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Lectura: la Policy filtra a la familia
    Route::apiResource('residents', ResidentController::class);
    Route::get('/residents/{resident}/medications', [MedicationController::class, 'index']);
    Route::get('/residents/{resident}/vital-signs', [VitalSignController::class, 'index']);
    Route::get('/alerts', [AlertController::class, 'index']);

    // ─── Solo personal del asilo (admin y enfermera) ───
    Route::middleware('role:admin,nurse')->group(function () {
        // Turno y dosis
        Route::get('/shift', [DoseController::class, 'shift']);
        Route::post('/doses/{dose}/give', [DoseController::class, 'give']);
        Route::post('/doses/{dose}/skip', [DoseController::class, 'skip']);

        // Medicamentos
        Route::post('/residents/{resident}/medications', [MedicationController::class, 'store']);
        Route::put('/medications/{medication}', [MedicationController::class, 'update']);
        Route::post('/medications/{medication}/suspend', [MedicationController::class, 'suspend']);

        // Signos vitales y alertas
        Route::post('/residents/{resident}/vital-signs', [VitalSignController::class, 'store']);
        Route::post('/alerts/{alert}/attend', [AlertController::class, 'attend']);
    });

    // ─── Solo administrador ───
    Route::middleware('role:admin')->group(function () {
        Route::apiResource('users', UserController::class)->except('show');
        Route::post('/users/{user}/residents', [UserController::class, 'linkResident']);
        Route::delete('/users/{user}/residents/{resident}', [UserController::class, 'unlinkResident']);
                Route::apiResource('devices', DeviceController::class)->except('show');
        Route::post('/devices/{device}/token', [DeviceController::class, 'regenerateToken']);
    });
});
// ─── CuidaBot (token de dispositivo) ───
Route::prefix('device')->middleware(['device', 'throttle:60,1'])->group(function () {
    Route::get('/status', [CuidaBotController::class, 'status']);
    Route::post('/confirm', [CuidaBotController::class, 'confirm']);
    Route::post('/help', [CuidaBotController::class, 'help']);
});