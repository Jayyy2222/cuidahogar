<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    // POST /api/login
    public function login(Request $request)
    {
        // 1. Validar lo que llega
        $datos = $request->validate([
            'email'       => ['required', 'email'],
            'password'    => ['required', 'string'],
            'device_name' => ['nullable', 'string', 'max:100'],   // "web", "app-android", "cuidabot-101"
        ]);

        // 2. Buscar al usuario y comparar la contraseña encriptada
        $user = User::where('email', $datos['email'])->first();

        if (! $user || ! Hash::check($datos['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Correo o contraseña incorrectos.'],
            ]);
        }

        // 3. Crear el token
        $token = $user->createToken($datos['device_name'] ?? 'web')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user'  => $user,
        ]);
    }

    // GET /api/me  → ¿quién soy?
    public function me(Request $request)
    {
        $user = $request->user();

        // Si es familiar, también devuelve a SUS residentes
        if ($user->isFamily()) {
            $user->load('residents:id,first_name,last_name,room');
        }

        return response()->json($user);
    }

    // POST /api/logout
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Sesión cerrada']);
    }
}