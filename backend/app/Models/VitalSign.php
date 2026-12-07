<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class VitalSign extends Model
{
    protected $fillable = [
        'resident_id', 'recorded_by', 'systolic', 'diastolic', 'heart_rate',
        'temperature', 'oxygen_saturation', 'glucose', 'notes', 'measured_at',
    ];

    protected $casts = [
        'measured_at' => 'datetime',
        'temperature' => 'decimal:1',
    ];

    public function resident()
    {
        return $this->belongsTo(Resident::class);
    }

    public function recorder()
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}