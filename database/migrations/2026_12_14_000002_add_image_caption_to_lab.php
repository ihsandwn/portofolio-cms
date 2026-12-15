<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        $url = config('services.ai_lab.apps.image-caption.url') ?: 'http://localhost:3002';
        $projects = DB::table('portfolios');
        if (! (clone $projects)->where('type', 'ai_agent')->exists()
            || (clone $projects)->where('slug', 'image-caption')->orWhere('url', $url)->exists()) {
            return;
        }
        $projects->insert([
            'slug' => 'image-caption', 'type' => 'ai_agent', 'url' => $url, 'is_featured' => true,
            'title' => json_encode(['en' => 'Product listing', 'id' => 'Deskripsi produk']),
            'description' => json_encode(['en' => 'Turn a product photo into a listing and alt text.', 'id' => 'Buat deskripsi dan teks alternatif dari foto produk.']),
            'tech_stack' => json_encode(['Next.js', 'Gemini']),
            'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    public function down(): void
    {
        // Keep CMS edits and linked access history intact.
    }
};
