<?php

use App\Http\Controllers\Api\V1\AssistantController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\EventController;
use App\Http\Controllers\Api\V1\ExpressionController;
use App\Http\Controllers\Api\V1\HistoryController;
use Illuminate\Support\Facades\Route;

Route::middleware('throttle:auth')->group(function () {
    Route::post('auth/register', [AuthController::class, 'register']);
    Route::post('auth/login', [AuthController::class, 'login']);
});

Route::middleware('auth:sanctum')->group(function () {
    Route::post('auth/logout', [AuthController::class, 'logout']);
    Route::get('me', [AuthController::class, 'me']);

    Route::middleware('throttle:ai')->group(function () {
        Route::post('assistant/query', [AssistantController::class, 'query']);
        Route::post('events/generate', [EventController::class, 'generate']);
        Route::post('expressions/generate', [ExpressionController::class, 'generate']);
    });

    Route::get('events', [EventController::class, 'index']);
    Route::post('events', [EventController::class, 'store']);
    Route::get('events/{id}', [EventController::class, 'show'])->whereNumber('id');

    Route::get('history', [HistoryController::class, 'index']);
    Route::get('history/{id}', [HistoryController::class, 'show'])->whereNumber('id');
});
