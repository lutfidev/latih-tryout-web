<?php

namespace App\Services;

use App\Enums\ExamStatus;
use App\Enums\FinishReason;
use App\Exceptions\ExamSessionException;
use App\Models\ExamSession;
use App\Models\ExamSessionQuestion;
use App\Models\Question;
use App\Models\User;
use App\Support\SkdRules;
use Illuminate\Support\Facades\DB;

class ExamSessionService
{
    public function __construct(private readonly ScoringService $scoring) {}

    /**
     * Memulai sesi baru, atau mengembalikan sesi yang masih berjalan.
     *
     * @return array{0: ExamSession, 1: bool} [sesi, true bila baru dibuat]
     */
    public function start(User $user): array
    {
        return DB::transaction(function () use ($user) {
            // Kunci baris peserta supaya dua permintaan "mulai" yang datang bersamaan
            // (klik ganda, dua tab) diproses bergantian: permintaan kedua melihat sesi
            // yang dibuat permintaan pertama dan melanjutkannya, bukan membuat sesi ganda.
            User::whereKey($user->getKey())->lockForUpdate()->first();

            $running = $user->examSessions()->where('status', ExamStatus::InProgress)->latest('started_at')->first();

            if ($running !== null) {
                $running = $this->closeIfPastDeadline($running);

                if ($running->isInProgress()) {
                    return [$running, false];
                }
            }

            $rules = SkdRules::fromConfig();
            $picked = $this->pickQuestions($rules);

            // Dibulatkan ke detik: kolom timestamp tidak menyimpan mikrodetik.
            $now = now()->startOfSecond();

            $session = $user->examSessions()->create([
                'sequence' => ((int) $user->examSessions()->max('sequence')) + 1,
                'status' => ExamStatus::InProgress,
                'rules' => $rules->toArray(),
                'started_at' => $now,
                'deadline_at' => $now->copy()->addSeconds($rules->durationSeconds()),
            ]);

            $rows = [];
            $number = 1;
            foreach ($picked as $subtest => $questionIds) {
                foreach ($questionIds as $questionId) {
                    $rows[] = [
                        'exam_session_id' => $session->id,
                        'question_id' => $questionId,
                        'number' => $number++,
                        'subtest' => $subtest,
                        'is_doubtful' => false,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ];
                }
            }
            ExamSessionQuestion::insert($rows);

            return [$session, true];
        });
    }

    /**
     * @return array<string, list<int>>
     */
    private function pickQuestions(SkdRules $rules): array
    {
        $picked = [];
        $missing = [];

        foreach ($rules->subtestKeys() as $key) {
            $needed = $rules->questionCount($key);
            $ids = Question::active()->where('subtest', $key)->inRandomOrder()->limit($needed)->pluck('id')->all();

            if (count($ids) < $needed) {
                $missing[$key] = ['needed' => $needed, 'available' => count($ids)];
            }

            $picked[$key] = $ids;
        }

        if ($missing !== []) {
            throw ExamSessionException::notEnoughQuestions($missing);
        }

        return $picked;
    }

    /**
     * Menyimpan jawaban dan/atau tanda ragu-ragu untuk satu nomor soal.
     *
     * @param  string|null|false  $label  false = jawaban tidak diubah, null = kosongkan
     */
    public function answer(ExamSession $session, int $number, string|null|false $label, ?bool $doubtful): ExamSessionQuestion
    {
        $session = $this->closeIfPastDeadline($session, $session->skdRules()->answerGraceSeconds());

        if (! $session->isInProgress()) {
            throw ExamSessionException::notInProgress($session);
        }

        $item = $this->findQuestion($session, $number);

        if ($label !== false) {
            if ($label === null) {
                $item->selected_option_id = null;
                $item->answered_at = null;
            } else {
                $option = $item->question->options()->where('label', $label)->first();

                if ($option === null) {
                    throw ExamSessionException::unknownOption($label);
                }

                $item->selected_option_id = $option->id;
                $item->answered_at = now();
            }
        }

        if ($doubtful !== null) {
            $item->is_doubtful = $doubtful;
        }

        $item->save();

        return $item;
    }

    public function findQuestion(ExamSession $session, int $number): ExamSessionQuestion
    {
        $item = $session->questions()->where('number', $number)->with('question.options')->first();

        if ($item === null) {
            throw ExamSessionException::questionNotFound($number);
        }

        return $item;
    }

    /** Menutup sesi dan menghitung nilai. Aman dipanggil berulang. */
    public function finish(ExamSession $session, FinishReason $reason): ExamSession
    {
        return DB::transaction(function () use ($session, $reason) {
            /** @var ExamSession $locked */
            $locked = ExamSession::whereKey($session->getKey())->lockForUpdate()->firstOrFail();

            if ($locked->isFinished()) {
                return $locked;
            }

            $result = $this->scoring->scoreSession($locked);

            $finishedAt = $reason === FinishReason::Timeout ? $locked->deadline_at : now();

            $locked->forceFill([
                'status' => ExamStatus::Finished,
                'finish_reason' => $reason,
                'finished_at' => $finishedAt->lessThan($locked->deadline_at) ? $finishedAt : $locked->deadline_at,
                'result' => $result,
                'total_score' => $result['total_score'],
                'passed' => $result['passed'],
            ])->save();

            return $locked;
        });
    }

    /**
     * Bila batas waktu (ditambah toleransi) sudah lewat, sesi ditutup
     * dengan alasan timeout. Mengembalikan sesi terbaru.
     */
    public function closeIfPastDeadline(ExamSession $session, int $graceSeconds = 0): ExamSession
    {
        if ($session->isInProgress() && now()->greaterThanOrEqualTo($session->deadline_at->copy()->addSeconds($graceSeconds))) {
            return $this->finish($session, FinishReason::Timeout);
        }

        return $session;
    }
}
