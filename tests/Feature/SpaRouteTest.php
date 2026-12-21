<?php

namespace Tests\Feature;

use Tests\TestCase;

class SpaRouteTest extends TestCase
{
    public function test_web_paths_render_spa_shell(): void
    {
        $this->withoutVite();

        $this->get('/')->assertOk()->assertSee('<div id="app"></div>', false);
        $this->get('/ujian/01JABC/soal/3')->assertOk()->assertSee('<div id="app"></div>', false);
    }

    public function test_unknown_api_path_is_json_404_not_spa(): void
    {
        $this->getJson('/api/v1/tidak-ada')->assertNotFound()->assertJsonStructure(['message']);
    }
}
