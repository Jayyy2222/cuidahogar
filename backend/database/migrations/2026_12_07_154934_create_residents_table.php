<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
{
    Schema::create('residents', function (Blueprint $table) {
        $table->id();                                   // id automático (1, 2, 3...)
        $table->string('first_name');                   // nombres
        $table->string('last_name');                    // apellidos
        $table->date('birth_date');                     // fecha de nacimiento
        $table->string('room', 20)->nullable();         // habitación (puede quedar vacía)
        $table->string('blood_type', 5)->nullable();    // tipo de sangre
        $table->text('allergies')->nullable();          // alergias
        $table->text('medical_notes')->nullable();      // notas médicas
        $table->string('emergency_contact_name')->nullable();
        $table->string('emergency_contact_phone', 20)->nullable();
        $table->enum('status', ['active', 'inactive'])->default('active'); // activo o dado de baja
        $table->timestamps();                           // created_at y updated_at automáticos
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('residents');
    }
};
