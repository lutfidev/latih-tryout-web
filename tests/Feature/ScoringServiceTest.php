<?php

namespace Tests\Feature;

use App\Models\ExamSession;
use App\Models\User;
use App\Services\ExamSessionService;
use App\Services\ScoringService;
use App\Support\SkdRules;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\BuildsQuestionBank;
use Tests\TestCase;

class ScoringServiceTest extends TestCase
{
    use BuildsQuestionBank, RefreshDatabase;

    private function beginSession(): ExamSession
    {
        $this->useSmallExam();
        $this->seedQuestionBank();

        [$session] = app(ExamSessionService::class)->start(User::factory()->create());

        return $session->load('questions.question.options');
    }

    public function test_keyed_answer_scores_from_config(): void
    {
        $session = $this->beginSession();
        $rules = $session->skdRules();
        $scoring = app(ScoringService::class);
        $twk = $session->questions->firstWhere('subtest', 'twk')->question;

        $this->assertSame($rules->subtest('twk')['correct_points'], $scoring->scoreAnswer($rules, 'twk', $this->correctOption($twk)));
        $this->assertSame($rules->subtest('twk')['wrong_points'], $scoring->scoreAnswer($rules, 'twk', $this->wrongOption($twk)));
        $this->assertSame($rules->subtest('twk')['wrong_points'], $scoring->scoreAnswer($rules, 'twk', null));
    }

    public function test_weighted_answer_uses_option_weight(): void
    {
        $session = $this->beginSession();
        $rules = $session->skdRules();
        $scoring = app(ScoringService::class);
        $tkp = $session->questions->firstWhere('subtest', 'tkp')->question;
        $config = $rules->subtest('tkp');

        foreach (range($config['min_points'], $config['max_points']) as $weight) {
            $this->assertSame($weight, $scoring->scoreAnswer($rules, 'tkp', $this->optionWithWeight($tkp, $weight)));
        }
        $this->assertSame(0, $scoring->scoreAnswer($rules, 'tkp', null));
    }

    public function test_session_summary_counts_and_totals(): void
    {
        $session = $this->beginSession();
        $rules = $session->skdRules();

        // TWK: benar, salah, kosong. TIU: semua benar. TKP: bobot maksimum kecuali satu kosong.
        $twk = $session->questions->where('subtest', 'twk')->values();
        $twk[0]->update(['selected_option_id' => $this->correctOption($twk[0]->question)->id]);
        $twk[1]->update(['selected_option_id' => $this->wrongOption($twk[1]->question)->id]);

        foreach ($session->questions->where('subtest', 'tiu') as $item) {
            $item->update(['selected_option_id' => $this->correctOption($item->question)->id]);
        }

        $max = $rules->subtest('tkp')['max_points'];
        $tkp = $session->questions->where('subtest', 'tkp')->values();
        foreach ($tkp->slice(1) as $item) {
            $item->update(['selected_option_id' => $this->optionWithWeight($item->question, $max)->id]);
        }

        $result = app(ScoringService::class)->scoreSession($session->fresh());
        $bySubtest = collect($result['subtests'])->keyBy('key');

        $correct = $rules->subtest('twk')['correct_points'];
        $this->assertSame($correct, $bySubtest['twk']['score']);
        $this->assertSame(1, $bySubtest['twk']['correct']);
        $this->assertSame(1, $bySubtest['twk']['wrong']);
        $this->assertSame(1, $bySubtest['twk']['empty']);

        $this->assertSame($rules->maxScore('tiu'), $bySubtest['tiu']['score']);
        $this->assertNull($bySubtest['tkp']['correct']);
        $this->assertSame(($tkp->count() - 1) * $max, $bySubtest['tkp']['score']);
        $this->assertEquals($max, $bySubtest['tkp']['average_points']);
        $this->assertSame(1, $bySubtest['tkp']['empty']);

        $this->assertSame($bySubtest->sum('score'), $result['total_score']);
        $this->assertSame($rules->totalMaxScore(), $result['total_max_score']);
        $this->assertSame($rules->totalQuestions() - 2, $result['answered']);

        // Per-soal tersimpan.
        $this->assertSame($result['total_score'], (int) $session->questions()->sum('score'));
    }

    public function test_passing_requires_every_subtest_to_reach_its_grade(): void
    {
        $session = $this->beginSession();

        // Semua benar/maksimum.
        foreach ($session->questions as $item) {
            $option = $session->skdRules()->isWeighted($item->subtest)
                ? $this->optionWithWeight($item->question, $session->skdRules()->subtest($item->subtest)['max_points'])
                : $this->correctOption($item->question);
            $item->update(['selected_option_id' => $option->id]);
        }

        // Ambang batas disalin ke sesi saat mulai; set ambang TIU di atas nilai maksimum.
        $rules = $session->rules;
        foreach (array_keys($rules['subtests']) as $key) {
            $rules['subtests'][$key]['passing_grade'] = (new SkdRules($rules))->maxScore($key);
        }
        $session->update(['rules' => $rules]);

        $result = app(ScoringService::class)->scoreSession($session->fresh());
        $this->assertTrue($result['passed']);

        $rules['subtests']['tiu']['passing_grade'] = (new SkdRules($rules))->maxScore('tiu') + 1;
        $session->update(['rules' => $rules]);

        $result = app(ScoringService::class)->scoreSession($session->fresh());
        $this->assertFalse($result['passed']);
        $this->assertFalse(collect($result['subtests'])->firstWhere('key', 'tiu')['passed']);
        $this->assertTrue(collect($result['subtests'])->firstWhere('key', 'twk')['passed']);
    }

    public function test_config_change_after_start_does_not_affect_session(): void
    {
        $session = $this->beginSession();
        $before = $session->skdRules()->passingGrade('twk');

        config(['skd.subtests.twk.passing_grade' => $before + 50]);

        $this->assertSame($before, $session->fresh()->skdRules()->passingGrade('twk'));
    }
}
