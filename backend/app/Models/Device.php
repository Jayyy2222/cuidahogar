<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Device extends Model
{
    protected $fillable = ['name', 'resident_id', 'active', 'firmware'];

    protected $hidden = ['token_hash'];          // el hash nunca sale en el JSON

    protected $casts = [
        'active' => 'boolean',
        'last_seen_at' => 'datetime',
    ];

    protected $appends = ['online'];             // agrega "online" al JSON automáticamente

    public function resident()
    {
        return $this->belongsTo(Resident::class);
    }

    // En línea = se conectó en los últimos 2 minutos
    public function getOnlineAttribute(): bool
    {
        return $this->last_seen_at !== null && $this->last_seen_at->gt(now()->subMinutes(2));
    }

    // Crea un token nuevo, guarda SOLO su hash y devuelve el texto plano (se muestra una vez)
    public function issueToken(): string
    {
        $plano = 'cb_' . Str::random(40);
        $this->forceFill(['token_hash' => hash('sha256', $plano)])->save();

        return $plano;
    }
}