<?php

namespace App\Models;

use App\Enums\ExamStatus;
use App\Enums\FinishReason;
use App\Support\SkdRules;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property ExamStatus $status
 * @property FinishReason|null $finish_reason
 * @property Carbon $started_at
 * @property Carbon $deadline_at
 * @property Carbon|null $finished_at
 */
#[Fillable(['user_id', 'sequence', 'status', 'finish_reason', 'rules', 'started_at', 'deadline_at', 'finished_at', 'result', 'total_score', 'passed'])]
class ExamSession extends Model
{
    use HasUlids;

    protected function casts(): array
    {
        return [
            'status' => ExamStatus::class,
            'finish_reason' => FinishReason::class,
            'rules' => 'array',
            'result' => 'array',
            'started_at' => 'datetime',
            'deadline_at' => 'datetime',
            'finished_at' => 'datetime',
            'passed' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return HasMany<ExamSessionQuestion, $this>
     */
    public function questions(): HasMany
    {
        return $this->hasMany(ExamSessionQuestion::class)->orderBy('number');
    }

    public function skdRules(): SkdRules
    {
        return new SkdRules($this->rules);
    }

    public function isInProgress(): bool
    {
        return $this->status === ExamStatus::InProgress;
    }

    public function isFinished(): bool
    {
        return $this->status === ExamStatus::Finished;
    }

    /** Waktu server sudah melewati batas, tapi sesi belum ditutup. */
    public function isPastDeadline(): bool
    {
        return $this->isInProgress() && now()->greaterThanOrEqualTo($this->deadline_at);
    }

    public function remainingSeconds(): int
    {
        if (! $this->isInProgress()) {
            return 0;
        }

        return max(0, (int) ceil(now()->diffInSeconds($this->deadline_at, false)));
    }

    public function durationSecondsUsed(): ?int
    {
        if ($this->finished_at === null) {
            return null;
        }

        return (int) min(
            $this->started_at->diffInSeconds($this->finished_at),
            $this->skdRules()->durationSeconds(),
        );
    }
}
