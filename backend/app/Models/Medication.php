<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Medication extends Model
{
    protected $fillable = [
        'resident_id', 'name', 'dose', 'route', 'schedule_times',
        'start_date', 'end_date', 'instructions', 'active',
    ];

    protected $casts = [
        'schedule_times' => 'array',   // el JSON se convierte en lista de PHP
        'start_date' => 'date',
        'end_date' => 'date',
        'active' => 'boolean',
    ];

    // Un medicamento PERTENECE A un residente
    public function resident()
    {
        return $this->belongsTo(Resident::class);
    }

    // Un medicamento tiene muchos registros de dosis
    public function doseRecords()
    {
        return $this->hasMany(DoseRecord::class);
    }
}