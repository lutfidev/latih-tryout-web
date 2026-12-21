<?php

namespace App\Http\Resources;

use App\Models\ExamSessionQuestion;
use App\Models\QuestionOption;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Soal selama ujian. Tidak pernah memuat kunci, bobot, atau pembahasan.
 *
 * @mixin ExamSessionQuestion
 */
class ExamQuestionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $options = $this->question->options;

        return [
            'number' => $this->number,
            'subtest' => $this->subtest,
            'topic' => $this->question->topic,
            'body' => $this->question->body,
            'options' => $options->map(fn (QuestionOption $o) => [
                'label' => $o->label,
                'body' => $o->body,
            ])->values(),
            'answer' => $options->firstWhere('id', $this->selected_option_id)?->label,
            'doubtful' => $this->is_doubtful,
            'answered_at' => $this->answered_at?->toIso8601String(),
        ];
    }
}
