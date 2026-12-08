<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Device;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DeviceController extends Controller
{
    // GET /api/devices
    public function index()
    {
        return Device::with('resident:id,first_name,last_name,room')->orderBy('name')->get();
    }

    // POST /api/devices  → devuelve el token UNA sola vez
    public function store(Request $request)
    {
        $datos = $request->validate([
            'name'        => ['required', 'string', 'max:60'],
            'resident_id' => ['nullable', 'exists:residents,id', Rule::unique('devices', 'resident_id')],
        ]);

        $device = Device::create($datos);
        $token = $device->issueToken();

        return response()->json([
            'device' => $device->load('resident:id,first_name,last_name,room'),
            'token'  => $token,
        ], 201);
    }

    // PUT /api/devices/{device}
    public function update(Request $request, Device $device)
    {
        $datos = $request->validate([
            'name'        => ['sometimes', 'string', 'max:60'],
            'resident_id' => ['nullable', 'exists:residents,id',
                              Rule::unique('devices', 'resident_id')->ignore($device->id)],
            'active'      => ['sometimes', 'boolean'],
        ]);

        $device->update($datos);

        return $device->load('resident:id,first_name,last_name,room');
    }

    // POST /api/devices/{device}/token  → token nuevo (el anterior deja de servir)
    public function regenerateToken(Device $device)
    {
        return response()->json(['token' => $device->issueToken()]);
    }

    // DELETE /api/devices/{device}
    public function destroy(Device $device)
    {
        $device->delete();

        return response()->json(['message' => 'Dispositivo eliminado']);
    }
}