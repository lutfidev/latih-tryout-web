<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\SkdRules;
use Illuminate\Http\JsonResponse;

class SkdRulesController extends Controller
{
    /** Aturan SKD yang berlaku untuk sesi baru (dari config/skd.php). */
    public function __invoke(): JsonResponse
    {
        return response()->json(['data' => SkdRules::fromConfig()->toPublicArray()]);
    }
}
