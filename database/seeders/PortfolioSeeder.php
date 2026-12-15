<?php

namespace Database\Seeders;

use App\Models\Portfolio;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class PortfolioSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $portfolios = [
            // AI Lab slugs match the audiences configured for the four live apps.
            [
                'slug' => 'image-caption',
                'title' => ['en' => 'Product listing', 'id' => 'Deskripsi produk'],
                'description' => ['en' => 'Turn a photo into product copy and accessible alt text.', 'id' => 'Ubah foto menjadi deskripsi produk dan teks alternatif.'],
                'url' => config('services.ai_lab.apps.image-caption.url') ?: 'http://localhost:3002',
                'type' => 'ai_agent',
                'tech_stack' => ['Next.js', 'Gemini'],
                'is_featured' => true,
            ],
            [
                'slug' => 'pdf-rag-chatbot',
                'title' => ['en' => 'Supplier terms', 'id' => 'Ketentuan pemasok'],
                'description' => ['en' => 'Review supplier terms with page citations and an action list.', 'id' => 'Periksa kontrak dengan rujukan halaman dan daftar tindakan.'],
                'url' => config('services.ai_lab.apps.pdf-rag-chatbot.url') ?: 'http://localhost:3000',
                'type' => 'ai_agent',
                'tech_stack' => ['Next.js', 'Gemini', 'PostgreSQL'],
                'is_featured' => true,
            ],
            [
                'slug' => 'sentiment-analyzer',
                'title' => ['en' => 'Customer feedback', 'id' => 'Ulasan pelanggan'],
                'description' => ['en' => 'Group customer feedback by theme and draft replies.', 'id' => 'Kelompokkan ulasan berdasarkan tema dan susun balasan.'],
                'url' => config('services.ai_lab.apps.sentiment-analyzer.url') ?: 'http://localhost:3001',
                'type' => 'ai_agent',
                'tech_stack' => ['Next.js', 'Gemini'],
                'is_featured' => true,
            ],
            [
                'slug' => 'hr-screening',
                'title' => ['en' => 'Interview prep', 'id' => 'Persiapan wawancara'],
                'description' => ['en' => 'Review job criteria, résumé evidence and questions for interviewers.', 'id' => 'Tinjau kriteria, bukti CV dan pertanyaan untuk wawancara.'],
                'url' => config('services.ai_lab.apps.hr-screening.url') ?: 'http://localhost:3003',
                'type' => 'ai_agent',
                'tech_stack' => ['Next.js', 'Gemini'],
                'is_featured' => true,
            ],

            // Core Web Dev / Architecture (From CV)
            [
                'title' => ['en' => 'SKCK Online Microservices', 'id' => 'Microservices SKCK Online'],
                'description' => ['en' => 'Architected a high-traffic microservices application for police record checks using Lumen, Vue.js, and Solr.', 'id' => 'Arsitektur aplikasi microservices trafik tinggi untuk SKCK menggunakan Lumen, Vue.js, dan Solr.'],
                'client' => 'PT Mitreka Indonesia',
                'url' => 'https://skck.polri.go.id',
                'type' => 'consulting', // Architecture fits consulting/specialist
                'tech_stack' => ['Lumen', 'Vue.js', 'MongoDB', 'Solr', 'Docker', 'Redis'],
                'case_study' => "## Architecture\nDesigned a distributed system to handle high concurrency. \n\n## Key Tech\n- **Solr**: For sub-second search queries across millions of records.\n- **Docker**: Reduced environment setup time by 40%.\n- **Gateway**: Express.js gateway for request aggregation.",
                'completed_at' => '2023-12-01',
                'is_featured' => false,
            ],
            [
                'title' => ['en' => 'Satu Data BKPM Portal', 'id' => 'Portal Satu Data BKPM'],
                'description' => ['en' => 'Led the development of a scalable open data portal for investment data.', 'id' => 'Memimpin pengembangan portal data terbuka yang scalable untuk data investasi.'],
                'client' => 'PT Mitreka Indonesia',
                'url' => 'https://data.bkpm.go.id',
                'type' => 'web',
                'tech_stack' => ['Laravel', 'PostgreSQL', 'CKan Integration'],
                'case_study' => "Built a user-friendly CMS to streamline access to investment data. Focused on data visualization and performance optimization using Laravel's caching mechanisms.",
                'completed_at' => '2024-06-01', // Estimated
                'is_featured' => true,
            ],
            [
                'title' => ['en' => 'HRIS & Job Portal Platform', 'id' => 'Platform HRIS & Job Portal'],
                'description' => ['en' => 'Engineered a comprehensive platform for recruitment tracking and HR management.', 'id' => 'Platform komprehensif untuk pelacakan rekrutmen dan manajemen SDM.'],
                'client' => 'PT Elabram Systems',
                'url' => 'https://job.elabram.com',
                'type' => 'web',
                'tech_stack' => ['Laravel', 'Vue.js', 'PostgreSQL'],
                'case_study' => "Optimized PostgreSQL queries to reduce data retrieval latency by 20%. Integrated role-based access control for secure HR data management.",
                'completed_at' => '2023-05-01',
                'is_featured' => false,
            ],
            [
                'title' => ['en' => 'Coal Shipping Backend System', 'id' => 'Sistem Backend Pengiriman Batubara'],
                'description' => ['en' => 'Developed backend systems for coal order tracking and supply chain transparency.', 'id' => 'Mengembangkan sistem backend untuk pelacakan pesanan batubara dan transparansi rantai pasok.'],
                'client' => 'PT Barito Integra Teknologi',
                'type' => 'web',
                'tech_stack' => ['Laravel', 'Angular', 'MySQL'],
                'case_study' => "Optimized MySQL performance, reducing query times by 20%. Enhanced supply chain transparency through secure APIs.",
                'completed_at' => '2020-06-01',
                'is_featured' => false,
            ],
            [
                'title' => ['en' => 'SBN Ritel Online', 'id' => 'SBN Ritel Online'],
                'description' => ['en' => 'Built a platform for ordering government securities with high transaction integrity.', 'id' => 'Platform pemesanan surat berharga negara dengan integritas transaksi tinggi.'],
                'client' => 'PT Lawencon (BRI)',
                'url' => 'https://sbn.bri.co.id',
                'type' => 'web',
                'tech_stack' => ['CodeIgniter', 'jQuery', 'Oracle'],
                'case_study' => "Designed efficient database structures and dashboards, improving transaction processing speed by 15%.",
                'completed_at' => '2018-10-01',
                'is_featured' => false,
            ],
        ];

        foreach ($portfolios as $portfolio) {
            $slug = $portfolio['slug'] ?? Str::slug($portfolio['title']['en']);

            Portfolio::firstOrCreate(
                ['slug' => $slug],
                array_merge($portfolio, ['slug' => $slug])
            );
        }
    }
}
