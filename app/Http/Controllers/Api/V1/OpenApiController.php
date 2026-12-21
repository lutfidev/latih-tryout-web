<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class OpenApiController extends Controller
{
    /** Spesifikasi OpenAPI untuk klien (Flutter, React, Swagger UI). */
    public function __invoke(): BinaryFileResponse
    {
        return response()->file(base_path('docs/openapi.yaml'), [
            'Content-Type' => 'application/yaml; charset=utf-8',
        ]);
    }
}
