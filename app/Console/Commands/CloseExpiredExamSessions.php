<?php

namespace App\Console\Commands;

use App\Enums\ExamStatus;
use App\Models\ExamSession;
use App\Services\ExamSessionService;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('skd:close-expired-sessions')]
#[Description('Menutup dan menilai sesi ujian yang batas waktunya sudah lewat')]
class CloseExpiredExamSessions extends Command
{
    public function handle(ExamSessionService $service): int
    {
        $closed = 0;

        ExamSession::where('status', ExamStatus::InProgress)
            ->where('deadline_at', '<=', now()->subSeconds((int) config('skd.answer_grace_seconds', 0)))
            ->lazyById(100)
            ->each(function (ExamSession $session) use ($service, &$closed) {
                $service->closeIfPastDeadline($session, (int) config('skd.answer_grace_seconds', 0));
                $closed++;
            });

        $this->info("{$closed} sesi ditutup.");

        return self::SUCCESS;
    }
}
