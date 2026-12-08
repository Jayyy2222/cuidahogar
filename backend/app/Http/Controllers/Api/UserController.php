<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Resident;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    // GET /api/users?role=nurse
    public function index(Request $request)
    {
        return User::query()
            ->when($request->role, fn ($q, $rol) => $q->where('role', $rol))
            ->with('residents:id,first_name,last_name,room')
            ->orderBy('name')
            ->get();
    }

    // POST /api/users
    public function store(Request $request)
    {
        $datos = $request->validate([
            'name'     => ['required', 'string', 'max:100'],
            'email'    => ['required', 'email', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'role'     => ['required', 'in:admin,nurse,family'],
            'phone'    => ['nullable', 'string', 'max:20'],
        ]);

        return response()->json(User::create($datos), 201);
    }

    // PUT /api/users/{user}
    public function update(Request $request, User $user)
    {
        $datos = $request->validate([
            'name'     => ['sometimes', 'string', 'max:100'],
            'email'    => ['sometimes', 'email', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['sometimes', 'string', 'min:8'],
            'role'     => ['sometimes', 'in:admin,nurse,family'],
            'phone'    => ['nullable', 'string', 'max:20'],
        ]);

        // Un admin no puede quitarse su propio rol (se quedaría el asilo sin admin)
        if ($user->is($request->user()) && isset($datos['role']) && $datos['role'] !== 'admin') {
            return response()->json(['message' => 'No puedes quitarte el rol de administrador.'], 422);
        }

        $user->update($datos);

        return $user;
    }

    // DELETE /api/users/{user}
    public function destroy(Request $request, User $user)
    {
        if ($user->is($request->user())) {
            return response()->json(['message' => 'No puedes eliminar tu propia cuenta.'], 422);
        }

        $user->tokens()->delete();   // cierra todas sus sesiones
        $user->delete();             // su historial queda (given_by → null)

        return response()->json(['message' => 'Usuario eliminado']);
    }

    // POST /api/users/{user}/residents   { resident_id, relationship }
    public function linkResident(Request $request, User $user)
    {
        if (! $user->isFamily()) {
            return response()->json(['message' => 'Solo se vinculan usuarios con rol familiar.'], 422);
        }

        $datos = $request->validate([
            'resident_id'  => ['required', 'exists:residents,id'],
            'relationship' => ['nullable', 'string', 'max:30'],
        ]);

        $user->residents()->syncWithoutDetaching([
            $datos['resident_id'] => ['relationship' => $datos['relationship'] ?? null],
        ]);

        return $user->load('residents:id,first_name,last_name,room');
    }

    // DELETE /api/users/{user}/residents/{resident}
    public function unlinkResident(User $user, Resident $resident)
    {
        $user->residents()->detach($resident->id);

        return $user->load('residents:id,first_name,last_name,room');
    }
}