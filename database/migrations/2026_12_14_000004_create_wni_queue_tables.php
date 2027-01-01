<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('wni_queue_lock', function (Blueprint $table) {
            $table->innoDb();
            $table->unsignedTinyInteger('id')->primary();
            $table->unsignedBigInteger('version')->default(0);
        });

        DB::table('wni_queue_lock')->insert(['id' => 1]);

        Schema::create('wni_queue_tickets', function (Blueprint $table) {
            $table->innoDb();
            $table->id();
            $table->char('ticket_hash', 64)->unique();
            $table->boolean('is_active')->default(false);
            $table->unsignedBigInteger('expires_at')->index();
            $table->index(['is_active', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('wni_queue_tickets');
        Schema::dropIfExists('wni_queue_lock');
    }
};
