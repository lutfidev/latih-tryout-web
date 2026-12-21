<?php

namespace Tests\Feature;

use App\Models\Question;
use App\Support\SkdRules;
use Database\Seeders\SampleQuestionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SampleQuestionSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_sample_questions_are_valid_and_idempotent(): void
    {
        $this->seed(SampleQuestionSeeder::class);
        $count = Question::count();
        $rules = SkdRules::fromConfig();

        $this->assertGreaterThan(0, $count);

        foreach (Question::with('options')->get() as $question) {
            if ($rules->isWeighted($question->subtest)) {
                $this->assertSame(0, $question->options->where('is_correct', true)->count());
                $this->assertSame(count($rules->optionLabels()), $question->options->whereNotNull('weight')->count());
            } else {
                $this->assertSame(1, $question->options->where('is_correct', true)->count(), $question->body);
            }
        }

        $this->seed(SampleQuestionSeeder::class);
        $this->assertSame($count, Question::count());
    }
}
