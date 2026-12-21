<?php

namespace Tests\Feature\Api;

use Illuminate\Routing\Route as RoutingRoute;
use Illuminate\Support\Facades\Route;
use Symfony\Component\Yaml\Yaml;
use Tests\TestCase;

/**
 * Menjaga docs/openapi.yaml tetap sinkron dengan routes/api.php, supaya
 * Flutter dan React bisa mengandalkan spesifikasinya.
 */
class OpenApiSpecTest extends TestCase
{
    /**
     * @return array<string, mixed>
     */
    private function spec(): array
    {
        return Yaml::parseFile(base_path('docs/openapi.yaml'));
    }

    public function test_spec_is_valid_yaml_with_openapi_version(): void
    {
        $spec = $this->spec();

        $this->assertStringStartsWith('3.', $spec['openapi']);
        $this->assertSame('/api/v1', $spec['servers'][0]['url']);
    }

    public function test_every_api_route_is_documented_and_vice_versa(): void
    {
        $documented = [];
        foreach ($this->spec()['paths'] as $path => $operations) {
            foreach (array_keys($operations) as $method) {
                if ($method !== 'parameters') {
                    $documented[] = strtoupper($method).' '.$path;
                }
            }
        }

        $routes = collect(Route::getRoutes()->getRoutes())
            ->filter(fn (RoutingRoute $r) => str_starts_with($r->uri(), 'api/v1/'))
            ->flatMap(fn (RoutingRoute $r) => collect($r->methods())
                ->reject(fn ($m) => $m === 'HEAD')
                ->map(fn ($m) => $m.' /'.substr($r->uri(), strlen('api/v1/'))))
            ->values()
            ->all();

        sort($documented);
        sort($routes);

        $this->assertSame($routes, $documented);
    }

    public function test_all_refs_resolve(): void
    {
        $spec = $this->spec();
        $raw = file_get_contents(base_path('docs/openapi.yaml'));

        preg_match_all("/\\\$ref: '#\\/components\\/(\\w+)\\/(\\w+)'/", $raw, $matches, PREG_SET_ORDER);
        $this->assertNotEmpty($matches);

        foreach ($matches as [, $section, $name]) {
            $this->assertArrayHasKey($name, $spec['components'][$section] ?? [], "Ref tidak ditemukan: {$section}/{$name}");
        }
    }

    public function test_spec_is_served(): void
    {
        $this->get('/api/v1/openapi.yaml')
            ->assertOk()
            ->assertHeader('Content-Type', 'application/yaml; charset=utf-8');
    }
}
