<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        return $this->tokenResponse(User::create($request->validated()), 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $provider = Auth::createUserProvider('users');
        $user = $provider->retrieveByCredentials($request->validated());

        if (! $user instanceof User || ! $provider->validateCredentials($user, $request->validated())) {
            return ApiResponse::error('INVALID_CREDENTIALS', 'Email atau kata sandi salah.', 401);
        }

        return $this->tokenResponse($user);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return ApiResponse::success(null);
    }

    public function me(Request $request): JsonResponse
    {
        return ApiResponse::success(new UserResource($request->user()));
    }

    private function tokenResponse(User $user, int $status = 200): JsonResponse
    {
        return ApiResponse::success([
            'user' => new UserResource($user),
            'token' => $user->createToken('web')->plainTextToken,
            'token_type' => 'Bearer',
        ], $status);
    }
}
