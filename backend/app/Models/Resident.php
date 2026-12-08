<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Resident extends Model
{
    // Campos que se pueden llenar desde un formulario (protección de seguridad)
    protected $fillable = [
        'first_name', 'last_name', 'birth_date', 'room', 'blood_type',
        'allergies', 'medical_notes', 'emergency_contact_name',
        'emergency_contact_phone', 'status',
    ];

    // Convierte birth_date en una fecha real, no en texto
    protected $casts = [
        'birth_date' => 'date',
    ];

    // Campo calculado: la edad (no se guarda, se calcula)
    public function getAgeAttribute(): int
    {
        return $this->birth_date->age;
    }
    public function medications()
    {
        return $this->hasMany(Medication::class);
    }

    // Un residente tiene muchas dosis, A TRAVÉS de sus medicamentos
    public function doseRecords()
    {
        return $this->hasManyThrough(DoseRecord::class, Medication::class);
    }
        public function vitalSigns()
    {
        return $this->hasMany(VitalSign::class);
    }

    public function alerts()
    {
        return $this->hasMany(Alert::class);
    }

    // Muchos a muchos: los familiares de este residente
    public function familyMembers()
    {
        return $this->belongsToMany(User::class, 'family_resident')
                    ->withPivot('relationship')
                    ->withTimestamps();
    }
        // Solo el signo vital MÁS RECIENTE (para mostrar en tarjetas)
    public function latestVitalSign()
    {
        return $this->hasOne(VitalSign::class)->latestOfMany('measured_at');
    }
        public function device()
    {
        return $this->hasOne(Device::class);
    }
}