<?php

namespace Database\Seeders;

use App\Models\Resident;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // ─────────────── 1. PERSONAL ───────────────
        User::create([
            'name' => 'Administrador CuidaHogar', 'email' => 'admin@cuidahogar.test',
            'password' => 'password', 'role' => 'admin',
        ]);

        $enfermeras = collect([
            User::create(['name' => 'Lic. Ana Rojas', 'email' => 'ana@cuidahogar.test',
                'password' => 'password', 'role' => 'nurse', 'phone' => '70011111']),
            User::create(['name' => 'Lic. Marco Flores', 'email' => 'marco@cuidahogar.test',
                'password' => 'password', 'role' => 'nurse', 'phone' => '70022222']),
        ]);

        // ─────────────── 2. RESIDENTES Y SUS MEDICAMENTOS ───────────────
        // Cada medicamento: [nombre, dosis, horarios, indicaciones]
        $datos = [
            ['first_name' => 'Rosa', 'last_name' => 'Mamani Quispe', 'birth_date' => '1945-03-12',
             'room' => '101', 'blood_type' => 'O+', 'allergies' => 'Penicilina',
             'medical_notes' => 'Hipertensión y diabetes tipo 2',
             'emergency_contact_name' => 'Carla Mamani', 'emergency_contact_phone' => '71234567',
             'meds' => [['Losartán', '50 mg', ['08:00', '20:00'], 'Después del desayuno y la cena'],
                        ['Metformina', '850 mg', ['13:00'], 'Con el almuerzo']]],

            ['first_name' => 'Juan', 'last_name' => 'Choque Vargas', 'birth_date' => '1940-07-25',
             'room' => '102', 'blood_type' => 'A+', 'allergies' => null,
             'medical_notes' => 'Insuficiencia cardíaca leve',
             'emergency_contact_name' => 'Luis Choque', 'emergency_contact_phone' => '72345678',
             'meds' => [['Enalapril', '10 mg', ['08:00'], null],
                        ['Aspirina', '100 mg', ['13:00'], 'Con comida'],
                        ['Atorvastatina', '20 mg', ['21:00'], null]]],

            ['first_name' => 'Teresa', 'last_name' => 'Gutiérrez Rocha', 'birth_date' => '1948-11-02',
             'room' => '103', 'blood_type' => 'B+', 'allergies' => 'Ibuprofeno',
             'medical_notes' => 'Hipotiroidismo',
             'emergency_contact_name' => 'Patricia Gutiérrez', 'emergency_contact_phone' => '73456789',
             'meds' => [['Levotiroxina', '75 mcg', ['07:00'], 'En ayunas, 30 min antes del desayuno']]],

            ['first_name' => 'Alberto', 'last_name' => 'Fernández Torrico', 'birth_date' => '1938-01-15',
             'room' => '104', 'blood_type' => 'O-', 'allergies' => null,
             'medical_notes' => 'Alzheimer en etapa inicial',
             'emergency_contact_name' => 'Patricia Gutiérrez', 'emergency_contact_phone' => '73456789',
             'meds' => [['Donepezilo', '5 mg', ['21:00'], 'Antes de dormir'],
                        ['Omeprazol', '20 mg', ['07:30'], 'En ayunas']]],

            ['first_name' => 'Felicidad', 'last_name' => 'Condori Mendoza', 'birth_date' => '1950-05-30',
             'room' => '105', 'blood_type' => 'A-', 'allergies' => 'Sulfas',
             'medical_notes' => 'Osteoporosis',
             'emergency_contact_name' => 'Ramiro Condori', 'emergency_contact_phone' => '74567890',
             'meds' => [['Calcio + Vitamina D', '600 mg', ['13:00'], 'Con el almuerzo']]],

            ['first_name' => 'Víctor', 'last_name' => 'Salazar Camacho', 'birth_date' => '1942-09-08',
             'room' => '106', 'blood_type' => 'AB+', 'allergies' => null,
             'medical_notes' => 'EPOC, usa oxígeno por las noches',
             'emergency_contact_name' => 'Mónica Salazar', 'emergency_contact_phone' => '75678901',
             'meds' => [['Salbutamol inhalador', '2 inhalaciones', ['08:00', '20:00'], 'Vía inhalada']]],
        ];

        $residentes = [];
        foreach ($datos as $d) {
            $meds = $d['meds'];
            unset($d['meds']);                       // 'meds' no es columna de residents
            $residente = Resident::create($d);

            foreach ($meds as [$nombre, $dosis, $horarios, $indicaciones]) {
                $residente->medications()->create([
                    'name' => $nombre, 'dose' => $dosis, 'schedule_times' => $horarios,
                    'start_date' => now()->subDays(30)->toDateString(),
                    'instructions' => $indicaciones,
                    'route' => str_contains($nombre, 'inhalador') ? 'inhalada' : 'oral',
                ]);
            }
            $residentes[$d['first_name']] = $residente;
        }

        // ─────────────── 3. FAMILIARES (relación muchos a muchos) ───────────────
        $carla = User::create(['name' => 'Carla Mamani', 'email' => 'carla@cuidahogar.test',
            'password' => 'password', 'role' => 'family', 'phone' => '71234567']);
        $carla->residents()->attach($residentes['Rosa']->id, ['relationship' => 'hija']);

        $luis = User::create(['name' => 'Luis Choque', 'email' => 'luis@cuidahogar.test',
            'password' => 'password', 'role' => 'family', 'phone' => '72345678']);
        $luis->residents()->attach($residentes['Juan']->id, ['relationship' => 'hijo']);

        // Patricia tiene DOS familiares en el asilo → ejemplo de N:M
        $patricia = User::create(['name' => 'Patricia Gutiérrez', 'email' => 'patricia@cuidahogar.test',
            'password' => 'password', 'role' => 'family', 'phone' => '73456789']);
        $patricia->residents()->attach([
            $residentes['Teresa']->id  => ['relationship' => 'hija'],
            $residentes['Alberto']->id => ['relationship' => 'sobrina'],
        ]);

        // ─────────────── 4. UNA SEMANA DE DOSIS ───────────────
        $ahora = now();
        foreach ($residentes as $residente) {
            foreach ($residente->medications as $med) {
                for ($dia = 6; $dia >= 0; $dia--) {                  // de hace 6 días hasta hoy
                    foreach ($med->schedule_times as $hora) {
                        $programada = Carbon::today()->subDays($dia)->setTimeFromTimeString($hora);

                        if ($programada->greaterThan($ahora)) {      // todavía no llega la hora
                            $estado = 'pending';
                        } else {
                            $azar = random_int(1, 100);
                            $estado = $azar <= 85 ? 'given' : ($azar <= 93 ? 'missed' : 'refused');
                        }

                        $med->doseRecords()->create([
                            'scheduled_at' => $programada,
                            'status' => $estado,
                            'given_at' => $estado === 'given' ? $programada->copy()->addMinutes(random_int(0, 20)) : null,
                            'given_by' => $estado === 'given' ? $enfermeras->random()->id : null,
                            'source' => ($estado === 'given' && random_int(1, 100) <= 30) ? 'cuidabot' : 'panel',
                            'notes' => $estado === 'refused' ? 'El residente no quiso tomarla' : null,
                        ]);
                    }
                }
            }
        }

        // ─────────────── 5. SIGNOS VITALES (mañana y tarde, 7 días) ───────────────
        foreach ($residentes as $nombre => $residente) {
            $hipertenso = in_array($nombre, ['Rosa', 'Juan']);
            for ($dia = 6; $dia >= 0; $dia--) {
                foreach (['08:30', '18:30'] as $hora) {
                    $medida = Carbon::today()->subDays($dia)->setTimeFromTimeString($hora);
                    if ($medida->greaterThan($ahora)) continue;

                    $residente->vitalSigns()->create([
                        'recorded_by' => $enfermeras->random()->id,
                        'systolic' => $hipertenso ? random_int(135, 165) : random_int(110, 130),
                        'diastolic' => $hipertenso ? random_int(85, 100) : random_int(70, 85),
                        'heart_rate' => random_int(62, 92),
                        'temperature' => random_int(360, 374) / 10,          // 36.0 a 37.4
                        'oxygen_saturation' => $nombre === 'Víctor' ? random_int(88, 93) : random_int(94, 99),
                        'measured_at' => $medida,
                    ]);
                }
            }
        }

        // ─────────────── 6. ALERTAS DE EJEMPLO ───────────────
        $residentes['Rosa']->alerts()->create([
            'type' => 'help_button', 'level' => 'critical', 'source' => 'cuidabot',
            'message' => 'Rosa presionó el botón de ayuda',
            'status' => 'attended', 'attended_by' => $enfermeras[0]->id,
            'attended_at' => now()->subDay()->setTime(15, 12),
            'created_at' => now()->subDay()->setTime(15, 10),
        ]);
        $residentes['Víctor']->alerts()->create([
            'type' => 'vital_sign', 'level' => 'warning', 'source' => 'system',
            'message' => 'Saturación de oxígeno baja (89 %)',
        ]);
        $residentes['Juan']->alerts()->create([
            'type' => 'missed_dose', 'level' => 'warning', 'source' => 'system',
            'message' => 'Dosis de Enalapril de las 08:00 no registrada',
        ]);
    }
}