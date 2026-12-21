<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['exam_session_id', 'question_id', 'number', 'subtest', 'selected_option_id', 'is_doubtful', 'answered_at', 'score'])]
class ExamSessionQuestion extends Model
{
    protected function casts(): array
    {
        return [
            'is_doubtful' => 'boolean',
            'answered_at' => 'datetime',
            'score' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<ExamSession, $this>
     */
    public function examSession(): BelongsTo
    {
        return $this->belongsTo(ExamSession::class);
    }

    /**
     * @return BelongsTo<Question, $this>
     */
    public function question(): BelongsTo
    {
        return $this->belongsTo(Question::class);
    }

    /**
     * @return BelongsTo<QuestionOption, $this>
     */
    public function selectedOption(): BelongsTo
    {
        return $this->belongsTo(QuestionOption::class, 'selected_option_id');
    }

    public function isAnswered(): bool
    {
        return $this->selected_option_id !== null;
    }
}
