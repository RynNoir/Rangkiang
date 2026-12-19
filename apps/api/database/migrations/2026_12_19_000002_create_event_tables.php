<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            // Unik: satu hasil generate hanya bisa disimpan sekali.
            $table->foreignId('generation_history_id')->unique()->constrained('generation_history')->cascadeOnDelete();
            $table->string('event_type');
            $table->string('education_level', 50);
            $table->string('class', 50);
            $table->unsignedInteger('participants');
            $table->unsignedInteger('duration_minutes');
            $table->unsignedBigInteger('budget');
            $table->text('objective');
            $table->string('school_name')->nullable();
            $table->date('event_date')->nullable();
            $table->string('location')->nullable();
            $table->jsonb('available_equipment')->nullable();
            $table->text('additional_requirements')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'id']);
        });

        Schema::create('event_plans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('event_id')->unique()->constrained()->cascadeOnDelete();
            $table->jsonb('event_concept');
            $table->jsonb('curriculum_mapping');
            $table->jsonb('equipment');
            $table->jsonb('cultural_scripts');
            $table->jsonb('evaluation');
            $table->jsonb('validation');
            $table->bigInteger('total_budget');
            // Bisa negatif bila rencana melebihi anggaran.
            $table->bigInteger('remaining_budget');
            $table->timestamps();
        });

        Schema::create('event_rundowns', function (Blueprint $table) {
            $table->id();
            $table->foreignId('event_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('position');
            $table->string('activity_name');
            $table->string('start_time', 5);
            $table->string('end_time', 5);
            $table->unsignedInteger('duration_minutes');
            $table->string('person_in_charge')->nullable();
            $table->text('description')->nullable();

            $table->unique(['event_id', 'position']);
        });

        Schema::create('event_tasks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('event_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('position');
            $table->string('group_name');
            $table->unsignedInteger('number_of_students');
            $table->text('assigned_responsibility');
            $table->jsonb('required_equipment')->nullable();

            $table->unique(['event_id', 'position']);
        });

        Schema::create('event_budgets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('event_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('position');
            $table->string('item');
            $table->decimal('quantity', 12, 2);
            $table->unsignedBigInteger('unit_cost');
            $table->unsignedBigInteger('subtotal');

            $table->unique(['event_id', 'position']);
        });
    }

    public function down(): void
    {
        foreach (['event_budgets', 'event_tasks', 'event_rundowns', 'event_plans', 'events'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
