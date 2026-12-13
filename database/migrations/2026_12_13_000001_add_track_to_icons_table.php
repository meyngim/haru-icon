<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * A faint guide behind the line (a loader's full circle), drawn in every style.
     */
    public function up(): void
    {
        Schema::table('icons', function (Blueprint $table) {
            $table->text('track')->nullable()->after('part');
        });
    }

    public function down(): void
    {
        Schema::table('icons', function (Blueprint $table) {
            $table->dropColumn('track');
        });
    }
};
