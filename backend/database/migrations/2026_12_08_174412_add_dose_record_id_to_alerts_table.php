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
    Schema::table('alerts', function (Blueprint $table) {
        $table->foreignId('dose_record_id')->nullable()->after('resident_id')
              ->constrained()->nullOnDelete();
    });
}

public function down(): void
{
    Schema::table('alerts', function (Blueprint $table) {
        $table->dropConstrainedForeignId('dose_record_id');
    });
}
};
