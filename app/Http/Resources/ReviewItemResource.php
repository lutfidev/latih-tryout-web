<?php

namespace App\Http\Resources;

use App\Models\ExamSessionQuestion;
use App\Models\QuestionOption;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Soal pada layar Pembahasan: jawaban peserta, kunci/bobot, dan penjelasan.
 *
 * @mixin ExamSessionQuestion
 */
class ReviewItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $rules = $this->examSession->skdRules();
        $weighted = $rules->isWeighted($this->subtest);
        $selected = $this->question->options->firstWhere('id', $this->selected_option_id);

        $status = match (true) {
            $selected === null => 'empty',
            $weighted => 'answered',
            $selected->is_correct => 'correct',
            default => 'wrong',
        };

        return [
            'number' => $this->number,
            'subtest' => $this->subtest,
            'topic' => $this->question->topic,
            'body' => $this->question->body,
            'explanation' => $this->question->explanation,
            'answer' => $selected?->label,
            'doubtful' => $this->is_doubtful,
            // correct | wrong | empty (subtes berkunci), answered | empty (subtes berbobot)
            'status' => $status,
            'score' => (int) $this->score,
            'max_points' => $rules->maxPointsPerQuestion($this->subtest),
            'options' => $this->question->options->map(fn (QuestionOption $o) => [
                'label' => $o->label,
                'body' => $o->body,
                'is_correct' => $weighted ? null : $o->is_correct,
                'weight' => $weighted ? $o->weight : null,
            ])->values(),
        ];
    }
}
