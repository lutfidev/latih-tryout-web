<?php

namespace Tests\Concerns;

use App\Models\Question;
use App\Models\QuestionOption;
use App\Support\SkdRules;

trait BuildsQuestionBank
{
    /**
     * Memperkecil jumlah soal per subtes agar test cepat. Poin dan ambang
     * batas tetap diambil dari config, tidak ditulis di test.
     *
     * @param  array<string, int>  $counts
     */
    protected function useSmallExam(array $counts = ['twk' => 3, 'tiu' => 2, 'tkp' => 4]): void
    {
        foreach ($counts as $key => $count) {
            config(["skd.subtests.{$key}.question_count" => $count]);
        }
    }

    /** Membuat soal aktif sebanyak kebutuhan config untuk setiap subtes. */
    protected function seedQuestionBank(int $extraPerSubtest = 0): void
    {
        $rules = SkdRules::fromConfig();

        foreach ($rules->subtestKeys() as $key) {
            Question::factory()->count($rules->questionCount($key) + $extraPerSubtest)->subtest($key)->create();
        }
    }

    protected function correctOption(Question $question): QuestionOption
    {
        return $question->options->firstWhere('is_correct', true);
    }

    protected function wrongOption(Question $question): QuestionOption
    {
        return $question->options->firstWhere('is_correct', false);
    }

    protected function optionWithWeight(Question $question, int $weight): QuestionOption
    {
        return $question->options->firstWhere('weight', $weight);
    }
}
