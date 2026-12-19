<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Menyamakan nama kolom dengan respons AI service (apps/ai-service/app/schemas.py). */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('event_plans', function (Blueprint $table) {
            $table->jsonb('sources')->nullable();
        });

        Schema::table('event_rundowns', function (Blueprint $table) {
            $table->renameColumn('activity_name', 'activity');
        });

        Schema::table('event_tasks', function (Blueprint $table) {
            $table->renameColumn('number_of_students', 'student_count');
            $table->renameColumn('assigned_responsibility', 'responsibility');
            $table->renameColumn('required_equipment', 'equipment');
        });

        // Teks dan jam berasal dari LLM: rencana yang gagal validasi pun harus bisa disimpan apa adanya.
        Schema::table('event_rundowns', function (Blueprint $table) {
            $table->text('activity')->change();
            $table->text('start_time')->change();
            $table->text('end_time')->change();
            $table->text('person_in_charge')->nullable()->change();
            $table->integer('duration_minutes')->change();
        });

        Schema::table('event_tasks', function (Blueprint $table) {
            $table->text('group_name')->change();
            $table->integer('student_count')->change();
        });

        Schema::table('event_budgets', function (Blueprint $table) {
            $table->text('item')->change();
            $table->bigInteger('quantity')->change();
            $table->bigInteger('unit_cost')->change();
            $table->bigInteger('subtotal')->change();
        });
    }

    public function down(): void
    {
        // Tipe kolom sengaja dibiarkan longgar agar data yang sudah tersimpan tidak terpotong.
        Schema::table('event_tasks', function (Blueprint $table) {
            $table->renameColumn('student_count', 'number_of_students');
            $table->renameColumn('responsibility', 'assigned_responsibility');
            $table->renameColumn('equipment', 'required_equipment');
        });

        Schema::table('event_rundowns', function (Blueprint $table) {
            $table->renameColumn('activity', 'activity_name');
        });

        Schema::table('event_plans', function (Blueprint $table) {
            $table->dropColumn('sources');
        });
    }
};
