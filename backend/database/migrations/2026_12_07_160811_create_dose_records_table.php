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
    Schema::create('dose_records', function (Blueprint $table) {
        $table->id();
        $table->foreignId('medication_id')->constrained()->cascadeOnDelete();
        $table->dateTime('scheduled_at');       // cuándo TOCABA darla
        $table->enum('status', ['pending', 'given', 'missed', 'refused'])->default('pending');
        $table->dateTime('given_at')->nullable(); // cuándo SE DIO de verdad
        $table->foreignId('given_by')           // qué enfermera la dio
              ->nullable()
              ->constrained('users')            // el nombre no es "givens", así que se indica la tabla
              ->nullOnDelete();                 // si se borra la enfermera, el registro queda (sin nombre)
        $table->enum('source', ['panel', 'cuidabot'])->default('panel'); // desde dónde se confirmó
        $table->text('notes')->nullable();
        $table->timestamps();
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('dose_records');
    }
};
