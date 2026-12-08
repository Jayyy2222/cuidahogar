<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Alert extends Model
{
    protected $fillable = [
        'resident_id', 'type', 'level', 'message', 'source',
        'status', 'attended_by', 'attended_at',
    ];

    protected $casts = [
        'attended_at' => 'datetime',
    ];

    public function resident()
    {
        return $this->belongsTo(Resident::class);
    }

    public function attendant()
    {
        return $this->belongsTo(User::class, 'attended_by');
    }
        public function doseRecord()
    {
        return $this->belongsTo(DoseRecord::class);
    }
}