<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('engagement_counts', function (Blueprint $table) {
            $table->date('day');
            $table->string('event', 16);
            $table->string('tool', 32);
            $table->unsignedBigInteger('total');
            $table->primary(['day', 'event', 'tool']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('engagement_counts');
    }
};
