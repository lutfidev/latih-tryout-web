<?php

/*
|--------------------------------------------------------------------------
| Aturan Seleksi Kompetensi Dasar (SKD)
|--------------------------------------------------------------------------
|
| Semua angka aturan SKD (jumlah soal, durasi, poin, ambang batas) hanya
| boleh dibaca dari file ini. Jangan menulis angka ini langsung di kode,
| test, maupun UI: ambil lewat config('skd...') di Laravel, atau lewat
| GET /api/v1/skd/rules di React dan Flutter.
|
| Setiap sesi ujian menyimpan salinan aturan saat dimulai (kolom
| exam_sessions.rules), jadi perubahan file ini tidak mengubah nilai
| sesi yang sudah berjalan atau selesai.
|
*/

return [

    // Durasi total satu sesi simulasi, dalam menit. Timer dihitung di server.
    'duration_minutes' => (int) env('SKD_DURATION_MINUTES', 100),

    // Jumlah pilihan jawaban per soal dan labelnya, berurutan.
    'option_labels' => ['A', 'B', 'C', 'D', 'E'],

    // Ambang "waktu hampir habis" untuk UI (timer berubah merah), dalam detik.
    'warning_seconds' => (int) env('SKD_WARNING_SECONDS', 300),

    // Toleransi jaringan: jawaban yang tiba paling lambat sekian detik setelah
    // batas waktu masih diterima. Sesudah itu sesi ditutup otomatis.
    'answer_grace_seconds' => (int) env('SKD_ANSWER_GRACE_SECONDS', 5),

    // Urutan subtes di sini = urutan soal dalam sesi (TWK, lalu TIU, lalu TKP).
    'subtests' => [

        'twk' => [
            'code' => 'TWK',
            'name' => 'Tes Wawasan Kebangsaan',
            // Ringkasan cakupan materi, ditampilkan di Landing.
            'description' => 'Pancasila, UUD NRI 1945, NKRI, Bhinneka Tunggal Ika, nasionalisme, dan bela negara.',
            'question_count' => (int) env('SKD_TWK_COUNT', 30),
            // "correct_answer": satu kunci benar, benar = correct_points,
            // salah atau kosong = wrong_points.
            'scoring' => 'correct_answer',
            'correct_points' => 5,
            'wrong_points' => 0,
            'passing_grade' => (int) env('SKD_TWK_PASSING_GRADE', 65),
        ],

        'tiu' => [
            'code' => 'TIU',
            'name' => 'Tes Intelegensia Umum',
            'description' => 'Analogi verbal, silogisme, deret angka, hitungan, membaca tabel, dan penalaran figural.',
            'question_count' => (int) env('SKD_TIU_COUNT', 35),
            'scoring' => 'correct_answer',
            'correct_points' => 5,
            'wrong_points' => 0,
            'passing_grade' => (int) env('SKD_TIU_PASSING_GRADE', 80),
        ],

        'tkp' => [
            'code' => 'TKP',
            'name' => 'Tes Karakteristik Pribadi',
            'description' => 'Situasi kerja: pelayanan publik, jejaring kerja, profesionalisme, sosial budaya, dan teknologi informasi.',
            'question_count' => (int) env('SKD_TKP_COUNT', 45),
            // "weighted": setiap pilihan punya bobot sendiri (min..max poin),
            // tidak ada jawaban salah. Kosong = 0.
            'scoring' => 'weighted',
            'min_points' => 1,
            'max_points' => 5,
            'passing_grade' => (int) env('SKD_TKP_PASSING_GRADE', 166),
        ],

    ],

];
