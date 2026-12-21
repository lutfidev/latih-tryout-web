<?php

namespace Tests\Unit;

use App\Support\SkdRules;
use InvalidArgumentException;
use Tests\TestCase;

class SkdRulesTest extends TestCase
{
    public function test_derived_values_follow_config(): void
    {
        $rules = SkdRules::fromConfig();
        $config = config('skd');

        $this->assertSame($config['duration_minutes'] * 60, $rules->durationSeconds());
        $this->assertSame(array_keys($config['subtests']), $rules->subtestKeys());

        $total = 0;
        $maxTotal = 0;
        foreach ($config['subtests'] as $key => $subtest) {
            $perQuestion = $subtest['scoring'] === SkdRules::SCORING_WEIGHTED ? $subtest['max_points'] : $subtest['correct_points'];
            $this->assertSame($subtest['question_count'] * $perQuestion, $rules->maxScore($key));
            $total += $subtest['question_count'];
            $maxTotal += $subtest['question_count'] * $perQuestion;
        }

        $this->assertSame($total, $rules->totalQuestions());
        $this->assertSame($maxTotal, $rules->totalMaxScore());
    }

    public function test_changing_config_changes_rules(): void
    {
        config(['skd.duration_minutes' => 7, 'skd.subtests.tiu.question_count' => 4, 'skd.subtests.tiu.passing_grade' => 11]);

        $rules = SkdRules::fromConfig();

        $this->assertSame(420, $rules->durationSeconds());
        $this->assertSame(4, $rules->questionCount('tiu'));
        $this->assertSame(11, $rules->passingGrade('tiu'));
    }

    public function test_unknown_subtest_throws(): void
    {
        $this->expectException(InvalidArgumentException::class);

        SkdRules::fromConfig()->subtest('xyz');
    }

    public function test_public_array_has_one_entry_per_subtest(): void
    {
        $public = SkdRules::fromConfig()->toPublicArray();

        $this->assertSame(SkdRules::fromConfig()->subtestKeys(), array_column($public['subtests'], 'key'));
    }
}
