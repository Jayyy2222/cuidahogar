<?php

use App\Http\Controllers\Api\AlertController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DoseController;
use App\Http\Controllers\Api\ResidentController;
use App\Http\Controllers\Api\VitalSignController;
use Illuminate\Support\Facades\Route;

// ─── Públicas ───
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

// ─── Requieren token ───
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::apiResource('residents', ResidentController::class);
    Route::get('/residents/{resident}/vital-signs', [VitalSignController::class, 'index']);
    Route::get('/alerts', [AlertController::class, 'index']);

    // ─── Solo personal del asilo ───
    Route::middleware('role:admin,nurse')->group(function () {
        Route::get('/shift', [DoseController::class, 'shift']);
        Route::post('/doses/{dose}/give', [DoseController::class, 'give']);
        Route::post('/doses/{dose}/skip', [DoseController::class, 'skip']);
        Route::post('/residents/{resident}/vital-signs', [VitalSignController::class, 'store']);
        Route::post('/alerts/{alert}/attend', [AlertController::class, 'attend']);
    });
});