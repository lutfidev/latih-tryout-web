<?php

namespace Database\Seeders;

use App\Models\Question;
use App\Support\SkdRules;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

/**
 * Memasukkan soal contoh dari database/seeders/data/soal-contoh.php.
 * Aman dijalankan ulang: soal dengan teks yang sama tidak diduplikasi.
 */
class SampleQuestionSeeder extends Seeder
{
    public function run(): void
    {
        $rules = SkdRules::fromConfig();
        $items = require database_path('seeders/data/soal-contoh.php');

        DB::transaction(function () use ($items, $rules) {
            foreach ($items as $index => $item) {
                $this->validate($item, $index, $rules);

                $question = Question::firstOrCreate(
                    ['subtest' => $item['subtest'], 'body' => $item['body']],
                    ['topic' => $item['topic'] ?? null, 'explanation' => $item['explanation'] ?? null, 'is_active' => true],
                );

                if ($question->options()->exists()) {
                    continue;
                }

                foreach ($item['options'] as $label => $body) {
                    $question->options()->create([
                        'label' => $label,
                        'body' => $body,
                        'is_correct' => ($item['answer'] ?? null) === $label,
                        'weight' => $item['weights'][$label] ?? null,
                    ]);
                }
            }
        });
    }

    /**
     * @param  array<string, mixed>  $item
     */
    private function validate(array $item, int $index, SkdRules $rules): void
    {
        $where = "soal-contoh.php #{$index}";

        if (! $rules->hasSubtest($item['subtest'] ?? '')) {
            throw new InvalidArgumentException("{$where}: subtes tidak dikenal.");
        }

        if (array_keys($item['options']) !== $rules->optionLabels()) {
            throw new InvalidArgumentException("{$where}: pilihan harus berlabel ".implode(', ', $rules->optionLabels()).'.');
        }

        if ($rules->isWeighted($item['subtest'])) {
            $config = $rules->subtest($item['subtest']);
            foreach ($rules->optionLabels() as $label) {
                $weight = $item['weights'][$label] ?? null;
                if (! is_int($weight) || $weight < $config['min_points'] || $weight > $config['max_points']) {
                    throw new InvalidArgumentException("{$where}: bobot pilihan {$label} di luar rentang.");
                }
            }
        } elseif (! in_array($item['answer'] ?? null, $rules->optionLabels(), true)) {
            throw new InvalidArgumentException("{$where}: kunci jawaban tidak valid.");
        }
    }
}
