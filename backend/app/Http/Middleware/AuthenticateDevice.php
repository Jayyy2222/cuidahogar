<?php

namespace App\Http\Middleware;

use App\Models\Device;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateDevice
{
    public function handle(Request $request, Closure $next): Response
    {
        $token = $request->bearerToken();

        $device = $token
            ? Device::where('token_hash', hash('sha256', $token))->where('active', true)->first()
            : null;

        if (! $device) {
            return response()->json(['message' => 'Dispositivo no autorizado.'], 401);
        }

        // Registrar que está vivo (sin tocar updated_at)
                $cambios = ['last_seen_at' => now()];
        if ($fw = $request->header('X-Firmware')) {
            $cambios['firmware'] = substr($fw, 0, 20);
        }
        $device->forceFill($cambios)->saveQuietly();

        // Dejar el dispositivo disponible para el controlador
        $request->attributes->set('device', $device);

        return $next($request);
    }
}