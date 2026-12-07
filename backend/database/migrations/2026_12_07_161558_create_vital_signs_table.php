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
    Schema::create('vital_signs', function (Blueprint $table) {
        $table->id();
        $table->foreignId('resident_id')->constrained()->cascadeOnDelete();
        $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
        $table->unsignedSmallInteger('systolic')->nullable();     // presión alta: 120
        $table->unsignedSmallInteger('diastolic')->nullable();    // presión baja: 80
        $table->unsignedSmallInteger('heart_rate')->nullable();   // pulso (lpm)
        $table->decimal('temperature', 4, 1)->nullable();         // 36.5 °C
        $table->unsignedTinyInteger('oxygen_saturation')->nullable(); // SpO2 %
        $table->unsignedSmallInteger('glucose')->nullable();      // glucosa mg/dL
        $table->text('notes')->nullable();
        $table->dateTime('measured_at');                          // cuándo se midió
        $table->timestamps();
    });
}
    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('vital_signs');
    }
};
