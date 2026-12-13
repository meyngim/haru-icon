<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * What the signal dot stands for (a knob, a spoke, a bullet), drawn in every style except dot.
     */
    public function up(): void
    {
        Schema::table('icons', function (Blueprint $table) {
            $table->text('part')->nullable()->after('dot');
        });
    }

    public function down(): void
    {
        Schema::table('icons', function (Blueprint $table) {
            $table->dropColumn('part');
        });
    }
};
