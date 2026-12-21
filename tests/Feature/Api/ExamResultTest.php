<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Support\SkdRules;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Concerns\BuildsQuestionBank;
use Tests\TestCase;

/** Hasil, Pembahasan, dan Riwayat: akses pemilik, sesi selesai, aturan tersimpan di sesi. */
class ExamResultTest extends TestCase
{
    use BuildsQuestionBank, RefreshDatabase;

    private User $owner;

    protected function setUp(): void
    {
        parent::setUp();

        $this->useSmallExam();
        $this->seedQuestionBank();
        $this->owner = User::factory()->create();
        Sanctum::actingAs($this->owner);
    }

    private function beginSession(): array
    {
        return $this->postJson('/api/v1/exam-sessions')->assertCreated()->json('data');
    }

    private function finishedSession(): array
    {
        $session = $this->beginSession();
        $this->postJson("/api/v1/exam-sessions/{$session['id']}/finish")->assertOk();

        return $session;
    }

    public function test_result_and_review_are_hidden_from_other_users(): void
    {
        $session = $this->finishedSession();

        Sanctum::actingAs(User::factory()->create());

        $this->getJson("/api/v1/exam-sessions/{$session['id']}/result")->assertNotFound();
        $this->getJson("/api/v1/exam-sessions/{$session['id']}/review")->assertNotFound();
        $this->getJson("/api/v1/exam-sessions/{$session['id']}/review?status=wrong")->assertNotFound();
        $this->getJson('/api/v1/exam-sessions')->assertOk()->assertJsonCount(0, 'data');

        // Pemilik tetap bisa membuka keduanya.
        Sanctum::actingAs($this->owner);
        $this->getJson("/api/v1/exam-sessions/{$session['id']}/result")->assertOk();
        $this->getJson("/api/v1/exam-sessions/{$session['id']}/review")->assertOk();
    }

    public function test_result_and_review_require_finished_session(): void
    {
        $session = $this->beginSession();

        $this->getJson("/api/v1/exam-sessions/{$session['id']}/result")
            ->assertStatus(409)->assertJsonPath('code', 'session_in_progress');
        $this->getJson("/api/v1/exam-sessions/{$session['id']}/review")
            ->assertStatus(409)->assertJsonPath('code', 'session_in_progress');
        $this->getJson("/api/v1/exam-sessions/{$session['id']}/review?subtest=twk&status=correct")
            ->assertStatus(409)->assertJsonPath('code', 'session_in_progress');
    }

    public function test_guests_cannot_open_result_or_review(): void
    {
        $session = $this->finishedSession();

        $this->app['auth']->forgetGuards();

        $this->getJson("/api/v1/exam-sessions/{$session['id']}/result")->assertUnauthorized();
        $this->getJson("/api/v1/exam-sessions/{$session['id']}/review")->assertUnauthorized();
    }

    public function test_result_uses_rules_stored_in_session_not_current_config(): void
    {
        $session = $this->beginSession();
        $stored = SkdRules::fromConfig();

        // Config berubah selama sesi berjalan: ambang TWK dinaikkan melebihi nilai maksimal.
        config(['skd.subtests.twk.passing_grade' => $stored->maxScore('twk') + 1]);

        $this->postJson("/api/v1/exam-sessions/{$session['id']}/finish")->assertOk();

        $result = $this->getJson("/api/v1/exam-sessions/{$session['id']}/result")->assertOk();
        $result->assertJsonPath('data.result.subtests.0.passing_grade', $stored->passingGrade('twk'))
            ->assertJsonPath('data.session.rules.subtests.0.passing_grade', $stored->passingGrade('twk'))
            ->assertJsonPath('data.session.counts.total', $stored->totalQuestions())
            ->assertJsonPath('data.session.counts.empty', $stored->totalQuestions());

        $this->assertIsInt($result->json('data.session.duration_seconds_used'));
    }

    public function test_review_filters_doubtful_questions(): void
    {
        $session = $this->beginSession();

        $this->putJson("/api/v1/exam-sessions/{$session['id']}/questions/1/answer", ['answer' => 'A', 'doubtful' => true])->assertOk();
        $this->putJson("/api/v1/exam-sessions/{$session['id']}/questions/2/answer", ['doubtful' => true])->assertOk();
        $this->postJson("/api/v1/exam-sessions/{$session['id']}/finish")->assertOk();

        $this->getJson("/api/v1/exam-sessions/{$session['id']}/review?status=doubtful")
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.number', 1)
            ->assertJsonPath('data.0.doubtful', true)
            ->assertJsonPath('data.1.number', 2)
            ->assertJsonPath('data.1.status', 'empty');

        $this->getJson("/api/v1/exam-sessions/{$session['id']}/result")
            ->assertJsonPath('data.session.counts.doubtful', 2);
    }

    public function test_history_can_be_filtered_to_finished_sessions(): void
    {
        $first = $this->finishedSession();
        $running = $this->beginSession();

        $this->getJson('/api/v1/exam-sessions?status=finished')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $first['id'])
            ->assertJsonPath('data.0.status', 'finished');

        $this->getJson('/api/v1/exam-sessions?status=in_progress')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $running['id']);

        $this->getJson('/api/v1/exam-sessions')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/v1/exam-sessions?status=abc')->assertUnprocessable();
    }

    public function test_history_closes_expired_sessions_before_filtering(): void
    {
        $session = $this->beginSession();

        $this->travel(SkdRules::fromConfig()->durationSeconds() + 1)->seconds();

        $this->getJson('/api/v1/exam-sessions?status=finished')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $session['id'])
            ->assertJsonPath('data.0.finish_reason', 'timeout');
    }
}
