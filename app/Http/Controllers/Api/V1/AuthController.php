<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\PersonalAccessToken;

/**
 * Dua cara masuk dengan satu API:
 * - SPA React: GET /sanctum/csrf-cookie, lalu POST /auth/login (sesi cookie).
 * - Flutter: POST /auth/token, lalu header "Authorization: Bearer <token>".
 */
class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        $user = User::create($request->safe()->only(['name', 'email', 'password']));

        $body = ['user' => new UserResource($user)];

        if ($request->filled('device_name')) {
            $body['token'] = $user->createToken($request->string('device_name'))->plainTextToken;
        } elseif ($request->hasSession()) {
            Auth::guard('web')->login($user);
            $request->session()->regenerate();
        }

        return response()->json($body, 201);
    }

    /** Masuk dengan sesi cookie (SPA, domain stateful). */
    public function login(LoginRequest $request): JsonResponse
    {
        if (! $request->hasSession()) {
            return response()->json([
                'message' => 'Login sesi hanya untuk SPA di domain stateful. Aplikasi mobile memakai /auth/token.',
                'code' => 'session_unavailable',
            ], 400);
        }

        if (! Auth::guard('web')->attempt($request->only('email', 'password'), $request->boolean('remember'))) {
            throw ValidationException::withMessages(['email' => 'Email atau kata sandi salah.']);
        }

        $request->session()->regenerate();

        return response()->json(['user' => new UserResource(Auth::guard('web')->user())]);
    }

    /** Menerbitkan token API (Flutter). */
    public function token(LoginRequest $request): JsonResponse
    {
        $request->validate(['device_name' => ['required', 'string', 'max:100']]);

        $user = User::where('email', $request->string('email'))->first();

        if ($user === null || ! Hash::check($request->string('password'), $user->password)) {
            throw ValidationException::withMessages(['email' => 'Email atau kata sandi salah.']);
        }

        return response()->json([
            'user' => new UserResource($user),
            'token' => $user->createToken($request->string('device_name'))->plainTextToken,
        ], 201);
    }

    public function logout(Request $request): Response
    {
        $token = $request->user()->currentAccessToken();

        if ($token instanceof PersonalAccessToken) {
            $token->delete();
        } else {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->noContent();
    }

    public function me(Request $request): UserResource
    {
        return new UserResource($request->user());
    }
}
