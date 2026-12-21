<?php

namespace App\Support;

use InvalidArgumentException;

/**
 * Pembungkus aturan SKD (isi config/skd.php atau salinannya di sebuah sesi).
 *
 * Semua angka aturan dibaca lewat kelas ini, supaya tidak ada angka SKD
 * yang ditulis langsung di kode.
 */
final class SkdRules
{
    public const SCORING_CORRECT_ANSWER = 'correct_answer';

    public const SCORING_WEIGHTED = 'weighted';

    /**
     * @param  array<string, mixed>  $rules
     */
    public function __construct(private readonly array $rules) {}

    public static function fromConfig(): self
    {
        return new self(config('skd'));
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return $this->rules;
    }

    public function durationMinutes(): int
    {
        return (int) $this->rules['duration_minutes'];
    }

    public function durationSeconds(): int
    {
        return $this->durationMinutes() * 60;
    }

    public function warningSeconds(): int
    {
        return (int) ($this->rules['warning_seconds'] ?? 0);
    }

    /** Toleransi jaringan untuk jawaban yang tiba sesudah batas waktu, dalam detik. */
    public function answerGraceSeconds(): int
    {
        return (int) ($this->rules['answer_grace_seconds'] ?? 0);
    }

    /**
     * @return list<string>
     */
    public function optionLabels(): array
    {
        return array_values($this->rules['option_labels']);
    }

    /**
     * Kunci subtes sesuai urutan di config, contoh ['twk', 'tiu', 'tkp'].
     *
     * @return list<string>
     */
    public function subtestKeys(): array
    {
        return array_keys($this->rules['subtests']);
    }

    public function hasSubtest(string $key): bool
    {
        return isset($this->rules['subtests'][$key]);
    }

    /**
     * @return array<string, mixed>
     */
    public function subtest(string $key): array
    {
        if (! $this->hasSubtest($key)) {
            throw new InvalidArgumentException("Subtes SKD tidak dikenal: {$key}");
        }

        return $this->rules['subtests'][$key];
    }

    public function isWeighted(string $key): bool
    {
        return $this->subtest($key)['scoring'] === self::SCORING_WEIGHTED;
    }

    public function questionCount(string $key): int
    {
        return (int) $this->subtest($key)['question_count'];
    }

    public function totalQuestions(): int
    {
        return array_sum(array_map(fn (string $key) => $this->questionCount($key), $this->subtestKeys()));
    }

    public function passingGrade(string $key): int
    {
        return (int) $this->subtest($key)['passing_grade'];
    }

    /** Poin tertinggi untuk satu soal di subtes ini. */
    public function maxPointsPerQuestion(string $key): int
    {
        $subtest = $this->subtest($key);

        return (int) ($this->isWeighted($key) ? $subtest['max_points'] : $subtest['correct_points']);
    }

    public function maxScore(string $key): int
    {
        return $this->questionCount($key) * $this->maxPointsPerQuestion($key);
    }

    public function totalMaxScore(): int
    {
        return array_sum(array_map(fn (string $key) => $this->maxScore($key), $this->subtestKeys()));
    }

    /**
     * Bentuk publik untuk API (dipakai React dan Flutter).
     *
     * @return array<string, mixed>
     */
    public function toPublicArray(): array
    {
        return [
            'duration_minutes' => $this->durationMinutes(),
            'warning_seconds' => $this->warningSeconds(),
            'answer_grace_seconds' => $this->answerGraceSeconds(),
            'option_labels' => $this->optionLabels(),
            'total_questions' => $this->totalQuestions(),
            'total_max_score' => $this->totalMaxScore(),
            'subtests' => array_map(function (string $key) {
                $subtest = $this->subtest($key);

                return [
                    'key' => $key,
                    'code' => $subtest['code'],
                    'name' => $subtest['name'],
                    'description' => $subtest['description'] ?? null,
                    'question_count' => $this->questionCount($key),
                    'scoring' => $subtest['scoring'],
                    'correct_points' => $subtest['correct_points'] ?? null,
                    'wrong_points' => $subtest['wrong_points'] ?? null,
                    'min_points' => $subtest['min_points'] ?? null,
                    'max_points' => $subtest['max_points'] ?? null,
                    'max_score' => $this->maxScore($key),
                    'passing_grade' => $this->passingGrade($key),
                ];
            }, $this->subtestKeys()),
        ];
    }
}
