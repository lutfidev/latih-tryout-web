<?php

namespace App\Exceptions;

use App\Models\ExamSession;
use Illuminate\Http\JsonResponse;
use RuntimeException;

/**
 * Kesalahan alur sesi ujian. Dirender sebagai JSON dengan field "code"
 * yang stabil, supaya React dan Flutter bisa menanganinya tanpa membaca teks.
 */
class ExamSessionException extends RuntimeException
{
    /**
     * @param  array<string, mixed>  $details
     */
    public function __construct(
        string $message,
        public readonly string $errorCode,
        public readonly int $status,
        public readonly array $details = [],
    ) {
        parent::__construct($message);
    }

    /**
     * @param  array<string, array{needed: int, available: int}>  $missing
     */
    public static function notEnoughQuestions(array $missing): self
    {
        return new self('Bank soal belum cukup untuk memulai simulasi.', 'not_enough_questions', 422, ['missing' => $missing]);
    }

    public static function notInProgress(ExamSession $session): self
    {
        return new self('Sesi ujian sudah selesai. Jawaban tidak dapat diubah.', 'session_finished', 409, [
            'finish_reason' => $session->finish_reason?->value,
        ]);
    }

    public static function notFinished(): self
    {
        return new self('Hasil baru tersedia setelah sesi ujian selesai.', 'session_in_progress', 409);
    }

    public static function questionNotFound(int $number): self
    {
        return new self("Soal nomor {$number} tidak ada di sesi ini.", 'question_not_found', 404);
    }

    public static function unknownOption(string $label): self
    {
        return new self("Pilihan jawaban {$label} tidak ada pada soal ini.", 'unknown_option', 422);
    }

    public function render(): JsonResponse
    {
        return response()->json(array_filter([
            'message' => $this->getMessage(),
            'code' => $this->errorCode,
            'details' => $this->details ?: null,
        ], fn ($value) => $value !== null), $this->status);
    }
}
