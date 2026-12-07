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
    Schema::create('alerts', function (Blueprint $table) {
        $table->id();
        $table->foreignId('resident_id')->constrained()->cascadeOnDelete();
        $table->enum('type', ['help_button', 'vital_sign', 'missed_dose', 'other']);
        $table->enum('level', ['info', 'warning', 'critical'])->default('warning');
        $table->string('message');                        // "Doña Rosa pidió ayuda"
        $table->enum('source', ['panel', 'cuidabot', 'system'])->default('system');
        $table->enum('status', ['open', 'attended'])->default('open');
        $table->foreignId('attended_by')->nullable()->constrained('users')->nullOnDelete();
        $table->dateTime('attended_at')->nullable();
        $table->timestamps();
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('alerts');
    }
};
