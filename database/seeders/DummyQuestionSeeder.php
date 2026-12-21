<?php

namespace Database\Seeders;

use App\Models\Question;
use App\Support\SkdRules;
use Illuminate\Database\Seeder;

/**
 * Khusus pengembangan lokal: menambah soal dummy sampai setiap subtes
 * punya soal sebanyak config('skd.subtests.*.question_count'), supaya
 * simulasi penuh bisa dicoba sebelum bank soal asli lengkap.
 *
 * Soal dummy bertopik "Dummy" dan mudah dihapus:
 *   Question::where('topic', 'Dummy')->delete();
 */
class DummyQuestionSeeder extends Seeder
{
    public function run(): void
    {
        $rules = SkdRules::fromConfig();

        foreach ($rules->subtestKeys() as $key) {
            $missing = $rules->questionCount($key) - Question::active()->where('subtest', $key)->count();

            if ($missing > 0) {
                Question::factory()
                    ->count($missing)
                    ->subtest($key)
                    ->state(fn () => [
                        'topic' => 'Dummy',
                        'body' => '[Dummy '.strtoupper($key).'] '.fake()->sentence(14).' ...',
                    ])
                    ->create();
            }
        }
    }
}
