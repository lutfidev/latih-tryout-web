<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('exam_sessions', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            // Urutan sesi milik user ini: "Sesi 1", "Sesi 2", ...
            $table->unsignedInteger('sequence');
            // in_progress | finished
            $table->string('status', 16)->index();
            // submitted | timeout (diisi saat selesai)
            $table->string('finish_reason', 16)->nullable();
            // Salinan config('skd') saat sesi dimulai.
            $table->json('rules');
            $table->timestamp('started_at');
            // Batas waktu dari server. Klien hanya menampilkan hitung mundur.
            $table->timestamp('deadline_at');
            $table->timestamp('finished_at')->nullable();
            // Hasil, diisi oleh ScoringService saat sesi selesai.
            $table->json('result')->nullable();
            $table->unsignedSmallInteger('total_score')->nullable();
            $table->boolean('passed')->nullable();
            $table->timestamps();

            $table->unique(['user_id', 'sequence']);
            $table->index(['user_id', 'status']);
        });

        Schema::create('exam_session_questions', function (Blueprint $table) {
            $table->id();
            $table->foreignUlid('exam_session_id')->constrained()->cascadeOnDelete();
            $table->foreignId('question_id')->constrained()->restrictOnDelete();
            // Nomor soal dalam sesi, mulai 1.
            $table->unsignedSmallInteger('number');
            $table->string('subtest', 16);
            $table->foreignId('selected_option_id')->nullable()->constrained('question_options')->nullOnDelete();
            $table->boolean('is_doubtful')->default(false);
            $table->timestamp('answered_at')->nullable();
            // Poin soal ini, diisi saat sesi selesai.
            $table->unsignedTinyInteger('score')->nullable();
            $table->timestamps();

            $table->unique(['exam_session_id', 'number']);
            $table->unique(['exam_session_id', 'question_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('exam_session_questions');
        Schema::dropIfExists('exam_sessions');
    }
};
