<?php

use Illuminate\Support\Facades\Route;

// Semua halaman web dirender oleh React SPA (resources/js). Data hanya
// lewat REST API /api/v1; tidak ada Inertia atau Blade per halaman.
Route::view('/{path?}', 'app')
    ->where('path', '^(?!api/|sanctum/|up$).*')
    ->name('spa');
