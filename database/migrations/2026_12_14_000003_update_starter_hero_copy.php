<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    private const COPY = [
        'hero_badge' => [
            ['en' => 'Available for AI & Architecture Consulting', 'id' => 'Tersedia untuk Konsultasi AI & Arsitektur'],
            ['en' => 'Senior full-stack engineer', 'id' => 'Senior full-stack engineer'],
        ],
        'hero_title_prefix' => [
            ['en' => 'Building the', 'id' => 'Membangun'],
            ['en' => 'Hi, I’m Ichsan', 'id' => 'Halo, saya Ichsan'],
        ],
        'hero_title_highlight' => [
            ['en' => 'Future', 'id' => 'Masa Depan'],
            ['en' => 'Dwi Nugraha.', 'id' => 'Dwi Nugraha.'],
        ],
        'hero_title_suffix' => [
            ['en' => 'of Intelligent Web Systems.', 'id' => 'Sistem Web Cerdas.'],
            ['en' => '', 'id' => ''],
        ],
        'hero_description' => [
            ['en' => 'Senior Full-Stack Architect with 9+ years of experience, now engineering autonomous agents and scalable AI solutions for the enterprise.', 'id' => 'Arsitek Full-Stack Senior dengan pengalaman 9+ tahun, kini merancang agen otonom dan solusi AI yang scalable untuk perusahaan.'],
            ['en' => 'I build web platforms for public data, hiring and logistics. Try my AI tools for everyday retail work.', 'id' => 'Saya membangun platform web untuk data publik, rekrutmen, dan logistik. Coba alat AI saya untuk pekerjaan ritel sehari-hari.'],
        ],
        'hero_cta_projects' => [
            ['en' => 'View Projects', 'id' => 'Lihat Proyek'],
            ['en' => 'Explore my work', 'id' => 'Lihat karya'],
        ],
    ];

    public function up(): void
    {
        $this->replace(0, 1);
    }

    public function down(): void
    {
        $this->replace(1, 0);
    }

    private function replace(int $from, int $to): void
    {
        foreach (self::COPY as $key => $versions) {
            $row = DB::table('settings')->where('group', 'home')->where('key', $key);
            $content = json_decode((string) $row->value('value'), true);
            if ($content == $versions[$from]) {
                $row->update(['value' => json_encode($versions[$to], JSON_UNESCAPED_UNICODE)]);
            }
        }
    }
};
