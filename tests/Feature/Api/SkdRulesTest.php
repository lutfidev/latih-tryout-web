<?php

namespace Tests\Feature\Api;

use App\Support\SkdRules;
use Tests\TestCase;

class SkdRulesTest extends TestCase
{
    public function test_rules_endpoint_reflects_config(): void
    {
        config(['skd.subtests.twk.passing_grade' => 70]);

        $this->getJson('/api/v1/skd/rules')
            ->assertOk()
            ->assertJsonPath('data', SkdRules::fromConfig()->toPublicArray())
            ->assertJsonPath('data.subtests.0.passing_grade', 70)
            ->assertJsonPath('data.subtests.0.description', config('skd.subtests.twk.description'));
    }
}
