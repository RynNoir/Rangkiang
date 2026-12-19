<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('generation_history', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('type', 32);
            $table->jsonb('input');
            $table->jsonb('output');
            $table->timestamps();

            $table->index(['user_id', 'type', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('generation_history');
    }
};
