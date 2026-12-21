<?php

namespace App\Services;

use App\Models\ExamSession;
use App\Models\ExamSessionQuestion;
use App\Models\QuestionOption;
use App\Support\SkdRules;

/**
 * Menghitung nilai SKD. Semua angka (poin, ambang batas, jumlah soal)
 * diambil dari aturan yang disalin ke sesi saat dimulai.
 */
class ScoringService
{
    /** Poin satu soal untuk pilihan yang dijawab (null = kosong). */
    public function scoreAnswer(SkdRules $rules, string $subtest, ?QuestionOption $option): int
    {
        $config = $rules->subtest($subtest);

        if ($rules->isWeighted($subtest)) {
            if ($option === null || $option->weight === null) {
                return 0;
            }

            return max((int) $config['min_points'], min((int) $config['max_points'], $option->weight));
        }

        if ($option === null) {
            return (int) $config['wrong_points'];
        }

        return $option->is_correct ? (int) $config['correct_points'] : (int) $config['wrong_points'];
    }

    /**
     * Menilai semua soal sesi, menyimpan poin per soal, dan mengembalikan
     * ringkasan hasil (bentuknya sama dengan ExamSession::$result).
     *
     * @return array<string, mixed>
     */
    public function scoreSession(ExamSession $session): array
    {
        $rules = $session->skdRules();
        $session->loadMissing('questions.selectedOption');

        $perSubtest = [];
        foreach ($rules->subtestKeys() as $key) {
            $perSubtest[$key] = ['score' => 0, 'correct' => 0, 'wrong' => 0, 'empty' => 0, 'answered' => 0];
        }

        /** @var ExamSessionQuestion $item */
        foreach ($session->questions as $item) {
            $key = $item->subtest;
            $option = $item->selectedOption;
            $score = $this->scoreAnswer($rules, $key, $option);

            if ($item->score !== $score) {
                $item->forceFill(['score' => $score])->save();
            }

            $perSubtest[$key]['score'] += $score;

            if ($option === null) {
                $perSubtest[$key]['empty']++;

                continue;
            }

            $perSubtest[$key]['answered']++;

            if (! $rules->isWeighted($key)) {
                $option->is_correct ? $perSubtest[$key]['correct']++ : $perSubtest[$key]['wrong']++;
            }
        }

        $subtests = [];
        $total = 0;
        $answered = 0;
        $passedAll = true;

        foreach ($rules->subtestKeys() as $key) {
            $config = $rules->subtest($key);
            $stats = $perSubtest[$key];
            $passingGrade = $rules->passingGrade($key);
            $passed = $stats['score'] >= $passingGrade;
            $weighted = $rules->isWeighted($key);

            $subtests[] = [
                'key' => $key,
                'code' => $config['code'],
                'name' => $config['name'],
                'scoring' => $config['scoring'],
                'score' => $stats['score'],
                'max_score' => $rules->maxScore($key),
                'passing_grade' => $passingGrade,
                'passed' => $passed,
                'question_count' => $rules->questionCount($key),
                'answered' => $stats['answered'],
                'empty' => $stats['empty'],
                // Benar/salah hanya bermakna untuk subtes berkunci (TWK, TIU).
                'correct' => $weighted ? null : $stats['correct'],
                'wrong' => $weighted ? null : $stats['wrong'],
                // Rata-rata poin per soal yang dijawab, untuk subtes berbobot (TKP).
                'average_points' => $weighted && $stats['answered'] > 0
                    ? round($stats['score'] / $stats['answered'], 2)
                    : null,
            ];

            $total += $stats['score'];
            $answered += $stats['answered'];
            $passedAll = $passedAll && $passed;
        }

        return [
            'total_score' => $total,
            'total_max_score' => $rules->totalMaxScore(),
            'passed' => $passedAll,
            'answered' => $answered,
            'total_questions' => $session->questions->count(),
            'subtests' => $subtests,
        ];
    }
}
