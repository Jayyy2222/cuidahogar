<?php

// Rangos de alerta para signos vitales de adultos mayores.
// critical = alerta crítica | warning = alerta de advertencia
// *_high: alerta si el valor es MAYOR O IGUAL | *_low: alerta si es MENOR

return [
        'doses' => [
        'notify_after' => 15,   // minutos sin confirmar → avisar a enfermería
        'missed_after' => 60,   // minutos sin registro → dosis omitida (alerta crítica)
    ],
    'vitals' => [
        'systolic' => [            // presión sistólica (mmHg)
            'critical_high' => 180, 'warning_high' => 160,
            'critical_low'  => 90,
        ],
        'diastolic' => [           // presión diastólica (mmHg)
            'critical_high' => 110, 'warning_high' => 100,
            'warning_low'   => 60,
        ],
        'heart_rate' => [          // pulso (lpm)
            'critical_high' => 120, 'warning_high' => 100,
            'critical_low'  => 45,  'warning_low'  => 55,
        ],
        'temperature' => [         // °C
            'critical_high' => 39.0, 'warning_high' => 37.8,
            'warning_low'   => 35.5,
        ],
        'oxygen_saturation' => [   // SpO2 %
            'critical_low' => 90, 'warning_low' => 94,
        ],
        'glucose' => [             // mg/dL
            'critical_high' => 400, 'warning_high' => 250,
            'critical_low'  => 70,
        ],
    ],
];