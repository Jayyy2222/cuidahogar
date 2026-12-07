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
    Schema::create('medications', function (Blueprint $table) {
        $table->id();
        $table->foreignId('resident_id')        // llave foránea → residents.id
              ->constrained()                   // la base verifica que el residente exista
              ->cascadeOnDelete();              // si se borra el residente, se borran sus medicamentos
        $table->string('name');                 // Losartán
        $table->string('dose', 50);             // 50 mg
        $table->string('route', 30)->default('oral'); // vía: oral, sublingual, inyectable...
        $table->json('schedule_times');         // horarios: ["08:00", "20:00"]
        $table->date('start_date');
        $table->date('end_date')->nullable();   // vacío = tratamiento permanente
        $table->text('instructions')->nullable(); // "tomar después del desayuno"
        $table->boolean('active')->default(true);
        $table->timestamps();
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('medications');
    }
};
