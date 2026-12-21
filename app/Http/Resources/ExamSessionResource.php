<?php

namespace App\Http\Resources;

use App\Models\ExamSession;
use App\Models\ExamSessionQuestion;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ExamSession */
class ExamSessionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $counts = $this->whenLoaded('questions', function () {
            $answered = $this->questions->filter(fn (ExamSessionQuestion $q) => $q->isAnswered())->count();

            return [
                'total' => $this->questions->count(),
                'answered' => $answered,
                'doubtful' => $this->questions->where('is_doubtful', true)->count(),
                'empty' => $this->questions->count() - $answered,
            ];
        });

        return [
            'id' => $this->id,
            'sequence' => $this->sequence,
            'status' => $this->status->value,
            'finish_reason' => $this->finish_reason?->value,
            'started_at' => $this->started_at->toIso8601String(),
            'deadline_at' => $this->deadline_at->toIso8601String(),
            'finished_at' => $this->finished_at?->toIso8601String(),
            // Klien menghitung mundur ke deadline_at memakai server_time
            // (dengan milidetik) untuk mengoreksi jam perangkat yang tidak akurat.
            'server_time' => now()->format('Y-m-d\\TH:i:s.vP'),
            'remaining_seconds' => $this->remainingSeconds(),
            'duration_seconds_used' => $this->durationSecondsUsed(),
            'total_score' => $this->total_score,
            'passed' => $this->passed,
            'rules' => $this->skdRules()->toPublicArray(),
            'counts' => $counts,
            'questions' => $this->whenLoaded('questions', fn () => $this->questions->map(fn (ExamSessionQuestion $q) => [
                'number' => $q->number,
                'subtest' => $q->subtest,
                'answered' => $q->isAnswered(),
                'doubtful' => $q->is_doubtful,
            ])->values()),
        ];
    }
}
