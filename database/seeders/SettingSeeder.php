<?php

namespace Database\Seeders;

use App\Models\Setting;
use Illuminate\Database\Seeder;

class SettingSeeder extends Seeder
{
    public function run(): void
    {
        $settings = [
            [
                'key' => 'hero_badge',
                'value' => [
                    'en' => 'Senior full-stack engineer',
                    'id' => 'Senior full-stack engineer',
                ],
                'type' => 'text',
                'group' => 'home',
            ],
            [
                'key' => 'hero_title_prefix',
                'value' => [
                    'en' => 'Hi, I’m Ichsan',
                    'id' => 'Halo, saya Ichsan',
                ],
                'type' => 'text',
                'group' => 'home',
            ],
            [
                'key' => 'hero_title_highlight',
                'value' => [
                    'en' => 'Dwi Nugraha.',
                    'id' => 'Dwi Nugraha.',
                ],
                'type' => 'text',
                'group' => 'home',
            ],
            [
                'key' => 'hero_title_suffix',
                'value' => [
                    'en' => '',
                    'id' => '',
                ],
                'type' => 'text',
                'group' => 'home',
            ],
            [
                'key' => 'hero_description',
                'value' => [
                    'en' => 'I build web platforms for public data, hiring and logistics. Try my AI tools for everyday retail work.',
                    'id' => 'Saya membangun platform web untuk data publik, rekrutmen, dan logistik. Coba alat AI saya untuk pekerjaan ritel sehari-hari.',
                ],
                'type' => 'text',
                'group' => 'home',
            ],
            [
                'key' => 'hero_cta_projects',
                'value' => [
                    'en' => 'Explore my work',
                    'id' => 'Lihat karya',
                ],
                'type' => 'text',
                'group' => 'home',
            ],
            [
                'key' => 'hero_cta_cv',
                'value' => [
                    'en' => 'View CV',
                    'id' => 'Lihat CV',
                ],
                'type' => 'text',
                'group' => 'home',
            ],
        ];

        foreach ($settings as $setting) {
            Setting::updateOrCreate(
                ['key' => $setting['key']],
                $setting
            );
        }
    }
}
