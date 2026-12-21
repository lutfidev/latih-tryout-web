<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('questions', function (Blueprint $table) {
            $table->id();
            // Kunci subtes dari config/skd.php: twk, tiu, tkp.
            $table->string('subtest', 16)->index();
            // Topik bebas, contoh "Deret angka", "Jejaring kerja".
            $table->string('topic', 100)->nullable();
            // Teks soal. Markdown sederhana (paragraf, tabel, tebal/miring).
            $table->text('body');
            $table->text('explanation')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('question_options', function (Blueprint $table) {
            $table->id();
            $table->foreignId('question_id')->constrained()->cascadeOnDelete();
            $table->string('label', 1);
            $table->text('body');
            // TWK/TIU: tepat satu pilihan bernilai true.
            $table->boolean('is_correct')->default(false);
            // TKP: bobot pilihan (rentang dari config skd.subtests.tkp).
            $table->unsignedTinyInteger('weight')->nullable();
            $table->timestamps();

            $table->unique(['question_id', 'label']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('question_options');
        Schema::dropIfExists('questions');
    }
};
