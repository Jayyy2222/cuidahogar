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
    Schema::create('family_resident', function (Blueprint $table) {
        $table->id();
        $table->foreignId('user_id')->constrained()->cascadeOnDelete();
        $table->foreignId('resident_id')->constrained()->cascadeOnDelete();
        $table->string('relationship', 30)->nullable();   // hija, hijo, sobrino...
        $table->unique(['user_id', 'resident_id']);       // no repetir la misma pareja
        $table->timestamps();
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('family_resident');
    }
};
