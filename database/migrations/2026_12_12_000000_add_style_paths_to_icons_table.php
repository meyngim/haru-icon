<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Paths for the filled, duotone and glass styles. All nullable: line icons have none.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('icons', function (Blueprint $table) {
            $table->text('area')->nullable()->after('dot');
            $table->text('inner')->nullable()->after('area');
            $table->text('cross')->nullable()->after('inner');
        });
    }

    public function down(): void
    {
        Schema::table('icons', function (Blueprint $table) {
            $table->dropColumn(['area', 'inner', 'cross']);
        });
    }
};
