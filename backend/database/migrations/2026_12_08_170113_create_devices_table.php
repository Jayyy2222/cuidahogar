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
    Schema::create('devices', function (Blueprint $table) {
        $table->id();
        $table->string('name', 60);                         // "CuidaBot Hab. 101"
        $table->foreignId('resident_id')->nullable()
              ->unique()                                    // un CuidaBot por residente
              ->constrained()->nullOnDelete();
        $table->string('token_hash', 64)->nullable()->unique(); // sha256 del token
        $table->boolean('active')->default(true);
        $table->timestamp('last_seen_at')->nullable();      // última vez que se conectó
        $table->string('firmware', 20)->nullable();         // versión del programa de la ESP32
        $table->timestamps();
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('devices');
    }
};
