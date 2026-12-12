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
        Schema::create('icons', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('group');
            $table->string('hint');
            $table->string('gesture');
            $table->string('loop')->nullable();
            $table->json('origin')->nullable();
            $table->text('d');
            $table->json('dot');
            $table->integer('sort')->default(0)->index();
            $table->boolean('is_early_access')->default(false)->index();
            $table->timestamp('released_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('icons');
    }
};
