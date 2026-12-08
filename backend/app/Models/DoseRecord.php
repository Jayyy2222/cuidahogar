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
        public function alerts()
    {
        return $this->hasMany(Alert::class);
    }

    // Evento: cada vez que se actualiza una dosis...
    protected static function booted(): void
    {
        static::updated(function (DoseRecord $dosis) {
            if (! $dosis->wasChanged('status')) {
                return;
            }

            // Se resolvió si la dieron (panel o CuidaBot) o si la enfermera registró que no se dio
            $resuelta = $dosis->status === 'given'
                || ($dosis->given_by && in_array($dosis->status, ['missed', 'refused']));

            if ($resuelta) {
                $dosis->alerts()->where('status', 'open')->update([
                    'status'      => 'attended',
                    'attended_at' => now(),
                    'attended_by' => $dosis->given_by,
                ]);
            }
        });
    }
}