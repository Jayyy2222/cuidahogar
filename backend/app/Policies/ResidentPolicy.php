<?php

namespace App\Policies;

use App\Models\Resident;
use App\Models\User;

class ResidentPolicy
{
    // ¿Puede ver la lista? Todos (el controlador filtra a la familia)
    public function viewAny(User $user): bool
    {
        return true;
    }

    // ¿Puede ver ESTE residente?
    public function view(User $user, Resident $resident): bool
    {
        if ($user->isAdmin() || $user->isNurse()) {
            return true;
        }
        // La familia solo si está vinculada a este residente
        return $user->residents()->where('residents.id', $resident->id)->exists();
    }

    public function create(User $user): bool
    {
        return $user->isAdmin();
    }

    public function update(User $user, Resident $resident): bool
    {
        return $user->isAdmin() || $user->isNurse();
    }

    public function delete(User $user, Resident $resident): bool
    {
        return $user->isAdmin();
    }
}