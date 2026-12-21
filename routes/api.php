<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\ExamSessionController;
use App\Http\Controllers\Api\V1\OpenApiController;
use App\Http\Controllers\Api\V1\SkdRulesController;
use Illuminate\Support\Facades\Route;

/*
| REST API v1. Dipakai bersama oleh React SPA (cookie Sanctum) dan Flutter
| (token Sanctum). Setiap perubahan route wajib diikuti docs/openapi.yaml;
| tests/Feature/Api/OpenApiSpecTest memeriksa keduanya tetap sinkron.
*/

Route::prefix('v1')->name('api.v1.')->group(function () {
    Route::get('openapi.yaml', OpenApiController::class)->name('openapi');
    Route::get('skd/rules', SkdRulesController::class)->name('skd.rules');

    Route::prefix('auth')->name('auth.')->middleware('throttle:auth')->group(function () {
        Route::post('register', [AuthController::class, 'register'])->name('register');
        Route::post('login', [AuthController::class, 'login'])->name('login');
        Route::post('token', [AuthController::class, 'token'])->name('token');
    });

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('auth/me', [AuthController::class, 'me'])->name('auth.me');
        Route::post('auth/logout', [AuthController::class, 'logout'])->name('auth.logout');

        Route::prefix('exam-sessions')->name('exam-sessions.')->controller(ExamSessionController::class)->group(function () {
            Route::get('/', 'index')->name('index');
            Route::post('/', 'store')->name('store');
            Route::get('{examSession}', 'show')->name('show');
            Route::get('{examSession}/questions/{number}', 'question')->whereNumber('number')->name('question');
            Route::put('{examSession}/questions/{number}/answer', 'answer')->whereNumber('number')->name('answer');
            Route::post('{examSession}/finish', 'finish')->name('finish');
            Route::get('{examSession}/result', 'result')->name('result');
            Route::get('{examSession}/review', 'review')->name('review');
        });
    });
});
