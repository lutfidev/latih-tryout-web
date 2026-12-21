<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(SampleQuestionSeeder::class);

        if (app()->environment('local')) {
            $this->call(DummyQuestionSeeder::class);

            User::firstOrCreate(
                ['email' => 'peserta@example.test'],
                ['name' => 'Peserta Contoh', 'password' => 'password'],
            );
        }
    }
}
