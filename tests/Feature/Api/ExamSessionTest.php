<?php

namespace Tests\Feature\Api;

use App\Models\ExamSession;
use App\Models\Question;
use App\Models\User;
use App\Support\SkdRules;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Concerns\BuildsQuestionBank;
use Tests\TestCase;

class ExamSessionTest extends TestCase
{
    use BuildsQuestionBank, RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->create();
        Sanctum::actingAs($this->user);
    }

    private function beginSession(): array
    {
        return $this->postJson('/api/v1/exam-sessions')->assertCreated()->json('data');
    }

    public function test_full_config_session_has_questions_in_subtest_order(): void
    {
        $this->freezeTime();
        $this->seedQuestionBank(extraPerSubtest: 2);
        Question::factory()->inactive()->subtest('twk')->create();
        $rules = SkdRules::fromConfig();

        $data = $this->beginSession();

        $this->assertSame($rules->totalQuestions(), $data['counts']['total']);
        $this->assertSame($rules->durationSeconds(), $data['remaining_seconds']);
        $this->assertSame('in_progress', $data['status']);
        $this->assertSame(1, $data['sequence']);

        $expected = [];
        foreach ($rules->subtestKeys() as $key) {
            $expected = array_merge($expected, array_fill(0, $rules->questionCount($key), $key));
        }
        $this->assertSame($expected, array_column($data['questions'], 'subtest'));
        $this->assertSame(range(1, $rules->totalQuestions()), array_column($data['questions'], 'number'));
    }

    public function test_starting_again_returns_running_session(): void
    {
        $this->useSmallExam();
        $this->seedQuestionBank();

        $first = $this->beginSession();

        $this->postJson('/api/v1/exam-sessions')->assertOk()->assertJsonPath('data.id', $first['id']);
        $this->assertSame(1, ExamSession::count());
    }

    public function test_cannot_start_when_bank_is_too_small(): void
    {
        $this->useSmallExam();
        Question::factory()->subtest('twk')->create();

        $this->postJson('/api/v1/exam-sessions')
            ->assertUnprocessable()
            ->assertJsonPath('code', 'not_enough_questions')
            ->assertJsonPath('details.missing.twk.available', 1);
    }

    public function test_question_hides_answer_key_and_explanation(): void
    {
        $this->useSmallExam();
        $this->seedQuestionBank();
        $session = $this->beginSession();

        $response = $this->getJson("/api/v1/exam-sessions/{$session['id']}/questions/1")->assertOk();

        $response->assertJsonPath('data.number', 1)->assertJsonPath('data.answer', null);
        $this->assertSame(SkdRules::fromConfig()->optionLabels(), array_column($response->json('data.options'), 'label'));
        $this->assertArrayNotHasKey('explanation', $response->json('data'));
        foreach ($response->json('data.options') as $option) {
            $this->assertSame(['label', 'body'], array_keys($option));
        }
    }

    public function test_answer_doubtful_and_clear(): void
    {
        $this->useSmallExam();
        $this->seedQuestionBank();
        $session = $this->beginSession();
        $url = "/api/v1/exam-sessions/{$session['id']}/questions/2/answer";

        $this->putJson($url, ['answer' => 'C'])->assertOk()
            ->assertJsonPath('data.answer', 'C')
            ->assertJsonPath('data.doubtful', false);

        $this->putJson($url, ['doubtful' => true])->assertOk()
            ->assertJsonPath('data.answer', 'C')
            ->assertJsonPath('data.doubtful', true);

        $state = $this->getJson("/api/v1/exam-sessions/{$session['id']}")->assertOk();
        $state->assertJsonPath('data.counts.answered', 1)->assertJsonPath('data.counts.doubtful', 1);
        $state->assertJsonPath('data.questions.1.answered', true)->assertJsonPath('data.questions.1.doubtful', true);

        $this->putJson($url, ['answer' => null])->assertOk()
            ->assertJsonPath('data.answer', null)
            ->assertJsonPath('data.doubtful', true);
    }

    public function test_answer_validation(): void
    {
        $this->useSmallExam();
        $this->seedQuestionBank();
        $session = $this->beginSession();

        $this->putJson("/api/v1/exam-sessions/{$session['id']}/questions/1/answer", ['answer' => 'Z'])
            ->assertUnprocessable()->assertJsonValidationErrors('answer');

        $this->putJson("/api/v1/exam-sessions/{$session['id']}/questions/1/answer", [])
            ->assertUnprocessable();

        $this->putJson("/api/v1/exam-sessions/{$session['id']}/questions/999/answer", ['answer' => 'A'])
            ->assertNotFound()->assertJsonPath('code', 'question_not_found');
    }

    public function test_other_users_session_is_not_found(): void
    {
        $this->useSmallExam();
        $this->seedQuestionBank();
        $session = $this->beginSession();

        Sanctum::actingAs(User::factory()->create());

        $this->getJson("/api/v1/exam-sessions/{$session['id']}")->assertNotFound();
        $this->putJson("/api/v1/exam-sessions/{$session['id']}/questions/1/answer", ['answer' => 'A'])->assertNotFound();
        $this->postJson("/api/v1/exam-sessions/{$session['id']}/finish")->assertNotFound();
    }

    public function test_finish_scores_and_locks_session(): void
    {
        $this->useSmallExam();
        $this->seedQuestionBank();
        $session = $this->beginSession();
        $model = ExamSession::find($session['id']);
        $first = $model->questions()->with('question.options')->first();
        $correct = $this->correctOption($first->question)->label;

        $this->putJson("/api/v1/exam-sessions/{$session['id']}/questions/1/answer", ['answer' => $correct])->assertOk();

        $this->getJson("/api/v1/exam-sessions/{$session['id']}/result")
            ->assertStatus(409)->assertJsonPath('code', 'session_in_progress');

        $this->postJson("/api/v1/exam-sessions/{$session['id']}/finish")
            ->assertOk()
            ->assertJsonPath('data.status', 'finished')
            ->assertJsonPath('data.finish_reason', 'submitted')
            ->assertJsonPath('data.remaining_seconds', 0);

        $points = SkdRules::fromConfig()->subtest('twk')['correct_points'];
        $this->getJson("/api/v1/exam-sessions/{$session['id']}/result")
            ->assertOk()
            ->assertJsonPath('data.result.total_score', $points)
            ->assertJsonPath('data.result.subtests.0.correct', 1)
            ->assertJsonPath('data.result.passed', false);

        $this->putJson("/api/v1/exam-sessions/{$session['id']}/questions/1/answer", ['answer' => 'A'])
            ->assertStatus(409)->assertJsonPath('code', 'session_finished');

        // Finish berulang aman.
        $this->postJson("/api/v1/exam-sessions/{$session['id']}/finish")->assertOk();

        // Setelah selesai, sesi baru bisa dimulai dengan nomor urut berikutnya.
        $this->postJson('/api/v1/exam-sessions')->assertCreated()->assertJsonPath('data.sequence', 2);
    }

    public function test_session_times_out_on_server_clock(): void
    {
        $this->useSmallExam();
        $this->seedQuestionBank();
        $session = $this->beginSession();
        $rules = SkdRules::fromConfig();

        $this->putJson("/api/v1/exam-sessions/{$session['id']}/questions/1/answer", ['answer' => 'A'])->assertOk();

        // Masih dalam toleransi: jawaban diterima.
        $this->travel($rules->durationSeconds())->seconds();
        $this->putJson("/api/v1/exam-sessions/{$session['id']}/questions/2/answer", ['answer' => 'B'])->assertOk();

        // Lewat toleransi: sesi ditutup otomatis.
        $this->travel(config('skd.answer_grace_seconds') + 1)->seconds();
        $this->putJson("/api/v1/exam-sessions/{$session['id']}/questions/3/answer", ['answer' => 'C'])
            ->assertStatus(409)->assertJsonPath('details.finish_reason', 'timeout');

        $this->getJson("/api/v1/exam-sessions/{$session['id']}")
            ->assertJsonPath('data.status', 'finished')
            ->assertJsonPath('data.finish_reason', 'timeout')
            ->assertJsonPath('data.duration_seconds_used', $rules->durationSeconds())
            ->assertJsonPath('data.counts.answered', 2);
    }

    public function test_close_expired_sessions_command(): void
    {
        $this->useSmallExam();
        $this->seedQuestionBank();
        $session = $this->beginSession();

        $this->travel(SkdRules::fromConfig()->durationSeconds() + config('skd.answer_grace_seconds') + 1)->seconds();
        $this->artisan('skd:close-expired-sessions')->assertSuccessful();

        $this->assertTrue(ExamSession::find($session['id'])->isFinished());
    }

    public function test_answer_after_time_is_up_is_rejected_and_not_saved(): void
    {
        $this->useSmallExam();
        $this->seedQuestionBank();
        $session = $this->beginSession();
        $base = "/api/v1/exam-sessions/{$session['id']}";

        $this->travel(SkdRules::fromConfig()->durationSeconds() + config('skd.answer_grace_seconds') + 1)->seconds();

        $this->putJson("{$base}/questions/1/answer", ['answer' => 'A'])
            ->assertStatus(409)
            ->assertJsonPath('code', 'session_finished')
            ->assertJsonPath('details.finish_reason', 'timeout');

        // Tanda ragu-ragu saja juga ditolak, dan soal tidak bisa dibuka lagi.
        $this->putJson("{$base}/questions/2/answer", ['doubtful' => true])
            ->assertStatus(409)->assertJsonPath('code', 'session_finished');
        $this->getJson("{$base}/questions/1")
            ->assertStatus(409)->assertJsonPath('code', 'session_finished');

        $this->getJson($base)
            ->assertJsonPath('data.status', 'finished')
            ->assertJsonPath('data.counts.answered', 0)
            ->assertJsonPath('data.counts.doubtful', 0);
    }

    public function test_finish_after_deadline_is_recorded_as_timeout(): void
    {
        $this->useSmallExam();
        $this->seedQuestionBank();
        $session = $this->beginSession();

        $this->travel(SkdRules::fromConfig()->durationSeconds() + 1)->seconds();

        // Peserta menekan "Selesai" setelah waktu habis: sesi tetap tercatat timeout,
        // dan waktu selesai tidak melewati batas waktu.
        $this->postJson("/api/v1/exam-sessions/{$session['id']}/finish")
            ->assertOk()
            ->assertJsonPath('data.status', 'finished')
            ->assertJsonPath('data.finish_reason', 'timeout')
            ->assertJsonPath('data.finished_at', $session['deadline_at']);
    }

    public function test_finishing_twice_keeps_the_first_result(): void
    {
        $this->useSmallExam();
        $this->seedQuestionBank();
        $session = $this->beginSession();
        $base = "/api/v1/exam-sessions/{$session['id']}";
        $first = ExamSession::find($session['id'])->questions()->with('question.options')->first();

        $this->putJson("{$base}/questions/1/answer", ['answer' => $this->correctOption($first->question)->label])->assertOk();

        $this->travel(60)->seconds();
        $finished = $this->postJson("{$base}/finish")->assertOk()->json('data');

        // Permintaan kedua (klik ganda, retry jaringan) mengembalikan hasil yang sama.
        $this->travel(60)->seconds();
        $again = $this->postJson("{$base}/finish")->assertOk()->json('data');

        foreach (['status', 'finish_reason', 'finished_at', 'total_score', 'passed', 'duration_seconds_used'] as $key) {
            $this->assertSame($finished[$key], $again[$key], $key);
        }
        $this->assertSame('submitted', $again['finish_reason']);

        // Lewat batas waktu pun, sesi yang sudah dikirim tidak berubah menjadi timeout.
        $this->travel(SkdRules::fromConfig()->durationSeconds())->seconds();
        $this->postJson("{$base}/finish")->assertOk()
            ->assertJsonPath('data.finish_reason', 'submitted')
            ->assertJsonPath('data.finished_at', $finished['finished_at']);
    }

    public function test_starting_again_resumes_running_session_with_its_answers(): void
    {
        $this->useSmallExam();
        $this->seedQuestionBank();
        $session = $this->beginSession();

        $this->putJson("/api/v1/exam-sessions/{$session['id']}/questions/1/answer", ['answer' => 'B', 'doubtful' => true])->assertOk();
        $this->travel(90)->seconds();

        // Memuat ulang halaman atau menekan "Mulai" lagi tidak mengulang ujian.
        $resumed = $this->postJson('/api/v1/exam-sessions')->assertOk()->json('data');

        $this->assertSame($session['id'], $resumed['id']);
        $this->assertSame($session['deadline_at'], $resumed['deadline_at']);
        $this->assertSame($session['remaining_seconds'] - 90, $resumed['remaining_seconds']);
        $this->assertSame(1, $resumed['counts']['answered']);
        $this->assertSame(1, $resumed['counts']['doubtful']);
        $this->assertSame(1, ExamSession::where('status', 'in_progress')->count());
        $this->assertSame(1, ExamSession::count());
    }

    public function test_starting_after_running_session_timed_out_creates_a_new_one(): void
    {
        $this->useSmallExam();
        $this->seedQuestionBank();
        $old = $this->beginSession();

        $this->travel(SkdRules::fromConfig()->durationSeconds() + 1)->seconds();

        $new = $this->postJson('/api/v1/exam-sessions')->assertCreated()->json('data');

        $this->assertNotSame($old['id'], $new['id']);
        $this->assertSame(2, $new['sequence']);
        $this->assertSame('timeout', ExamSession::find($old['id'])->finish_reason->value);
        $this->assertSame(1, ExamSession::where('status', 'in_progress')->count());
    }

    public function test_server_time_has_milliseconds_for_clock_sync(): void
    {
        $this->useSmallExam();
        $this->seedQuestionBank();

        $session = $this->beginSession();

        $this->assertMatchesRegularExpression('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}[+-]\d{2}:\d{2}$/', $session['server_time']);
    }

    public function test_review_shows_keys_and_filters(): void
    {
        $this->useSmallExam();
        $this->seedQuestionBank();
        $session = $this->beginSession();
        $model = ExamSession::find($session['id']);
        $items = $model->questions()->with('question.options')->get();

        // Soal 1 (TWK) benar, soal 2 (TWK) salah, soal TKP pertama dijawab.
        $this->putJson("/api/v1/exam-sessions/{$session['id']}/questions/1/answer", ['answer' => $this->correctOption($items[0]->question)->label]);
        $this->putJson("/api/v1/exam-sessions/{$session['id']}/questions/2/answer", ['answer' => $this->wrongOption($items[1]->question)->label]);
        $tkp = $items->firstWhere('subtest', 'tkp');
        $this->putJson("/api/v1/exam-sessions/{$session['id']}/questions/{$tkp->number}/answer", ['answer' => 'A']);

        $this->getJson("/api/v1/exam-sessions/{$session['id']}/review")
            ->assertStatus(409);

        $this->postJson("/api/v1/exam-sessions/{$session['id']}/finish")->assertOk();

        $perPage = SkdRules::fromConfig()->totalQuestions();
        $all = $this->getJson("/api/v1/exam-sessions/{$session['id']}/review?per_page={$perPage}")->assertOk();
        $all->assertJsonCount(SkdRules::fromConfig()->totalQuestions(), 'data')
            ->assertJsonPath('data.0.status', 'correct')
            ->assertJsonPath('data.1.status', 'wrong')
            ->assertJsonPath('meta.weighted_subtests', ['tkp']);
        $this->assertNotNull($all->json('data.0.explanation'));
        $this->assertContains(true, array_column($all->json('data.0.options'), 'is_correct'));

        $this->getJson("/api/v1/exam-sessions/{$session['id']}/review?status=wrong")
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.number', 2);

        $tkpReview = $this->getJson("/api/v1/exam-sessions/{$session['id']}/review?subtest=tkp&status=answered")
            ->assertOk()->assertJsonCount(1, 'data');
        $this->assertNull($tkpReview->json('data.0.options.0.is_correct'));
        $this->assertNotNull($tkpReview->json('data.0.options.0.weight'));

        $this->getJson("/api/v1/exam-sessions/{$session['id']}/review?subtest=abc")->assertUnprocessable();
    }

    public function test_index_lists_own_sessions(): void
    {
        $this->useSmallExam();
        $this->seedQuestionBank();
        $session = $this->beginSession();

        $this->getJson('/api/v1/exam-sessions')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $session['id'])
            ->assertJsonStructure(['data', 'links', 'meta']);
    }
}
