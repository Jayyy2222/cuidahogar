<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DoseRecord extends Model
{
    protected $fillable = [
        'medication_id', 'scheduled_at', 'status', 'given_at',
        'given_by', 'source', 'notes',
    ];

    protected $casts = [
        'scheduled_at' => 'datetime',
        'given_at' => 'datetime',
    ];

    // La dosis PERTENECE A un medicamento
    public function medication()
    {
        return $this->belongsTo(Medication::class);
    }

    // La enfermera que la dio
    public function nurse()
    {
        return $this->belongsTo(User::class, 'given_by');
    }
}