<?php

use Illuminate\Support\Facades\Schedule;

// Sesi yang ditinggal (aplikasi ditutup) tetap dinilai saat waktunya habis.
// Endpoint API juga menutup sesi kedaluwarsa saat diakses.
Schedule::command('skd:close-expired-sessions')->everyMinute()->withoutOverlapping();
