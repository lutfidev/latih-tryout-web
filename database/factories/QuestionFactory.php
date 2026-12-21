<?php

namespace Database\Factories;

use App\Models\Question;
use App\Models\QuestionOption;
use App\Support\SkdRules;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Soal palsu untuk test. Pilihan A–E dibuat otomatis sesuai aturan subtes:
 * subtes berkunci mendapat satu kunci benar, subtes berbobot mendapat
 * bobot min..max yang diacak.
 *
 * @extends Factory<Question>
 */
class QuestionFactory extends Factory
{
    public function definition(): array
    {
        return [
            'subtest' => fake()->randomElement(SkdRules::fromConfig()->subtestKeys()),
            'topic' => fake()->words(2, true),
            'body' => fake()->sentence(12).' ...',
            'explanation' => fake()->paragraph(),
            'is_active' => true,
        ];
    }

    public function subtest(string $key): static
    {
        return $this->state(fn () => ['subtest' => $key]);
    }

    public function inactive(): static
    {
        return $this->state(fn () => ['is_active' => false]);
    }

    public function configure(): static
    {
        return $this->afterCreating(function (Question $question) {
            if ($question->options()->exists()) {
                return;
            }

            $rules = SkdRules::fromConfig();
            $labels = $rules->optionLabels();

            if ($rules->isWeighted($question->subtest)) {
                $subtest = $rules->subtest($question->subtest);
                $range = range((int) $subtest['min_points'], (int) $subtest['max_points']);
                $weights = [];
                foreach ($labels as $i => $label) {
                    $weights[$label] = $range[$i % count($range)];
                }
                $shuffled = array_values($weights);
                shuffle($shuffled);
                $weights = array_combine($labels, $shuffled);
            }

            $correct = fake()->randomElement($labels);

            foreach ($labels as $label) {
                QuestionOption::create([
                    'question_id' => $question->id,
                    'label' => $label,
                    'body' => fake()->sentence(5),
                    'is_correct' => ! isset($weights) && $label === $correct,
                    'weight' => $weights[$label] ?? null,
                ]);
            }
        });
    }
}
