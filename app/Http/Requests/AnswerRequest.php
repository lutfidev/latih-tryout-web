<?php

namespace App\Http\Requests;

use App\Support\SkdRules;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class AnswerRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            // Kirim "answer" untuk mengubah jawaban (null = kosongkan).
            // Tanpa "answer", jawaban tidak berubah.
            'answer' => ['nullable', 'string', Rule::in(SkdRules::fromConfig()->optionLabels())],
            'doubtful' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * @return array<int, \Closure>
     */
    public function after(): array
    {
        return [
            function (Validator $validator) {
                if (! $this->exists('answer') && ! $this->exists('doubtful')) {
                    $validator->errors()->add('answer', 'Kirim "answer", "doubtful", atau keduanya.');
                }
            },
        ];
    }

    /** false = jawaban tidak diubah. */
    public function answerLabel(): string|null|false
    {
        return $this->exists('answer') ? $this->input('answer') : false;
    }

    public function doubtful(): ?bool
    {
        return $this->exists('doubtful') ? $this->boolean('doubtful') : null;
    }
}
