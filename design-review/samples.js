// ponytail: fixed, fictional examples for design review. Live tools use the existing Gemini services.
function retailSamples(t) {
  const delivery = t('Delivery', 'Pengiriman')
  const damage = t('Damage claims','Klaim kerusakan')
  return {
    photo: {
      icon:'ScanLine', title:t('Product listing','Deskripsi produk'), short:t('Listing','Produk'),
      task:t('Turn a photo into a listing','Buat deskripsi dari foto'),
      desc:t('Write product copy and alt text. Flag details the photo can’t confirm.','Buat teks produk dan teks alternatif. Tandai detail yang belum pasti.'),
      source:t('Product photo','Foto produk'), action:t('Create listing','Buat deskripsi'), label:t('Sales channel','Kanal penjualan'),
      input:t('Use a product photo up to 10 MB (JPG, PNG, WebP or GIF). Check all claims against supplier specifications.','Gunakan foto produk hingga 10 MB (JPG, PNG, WebP atau GIF). Periksa klaim dengan spesifikasi pemasok.'),
      choices:[t('Storefront','Toko online'),t('Social post','Media sosial'),t('Marketplace','Lokapasar')],
      warning:t('Confirm capacity, material, and dishwasher safety with the supplier.','Konfirmasikan kapasitas, bahan, dan keamanan mesin cuci piring dengan pemasok.'),
      result:t('Listing draft','Draf produk'),
      titles:[t('Lagoon · Sea-green mug','Lagoon · Cangkir hijau laut'),t('A little green for your morning','Hijau untuk mengawali pagi'),t('Lagoon mug in sea green with loop handle','Cangkir Lagoon hijau laut dengan gagang lengkung')],
      copy:[
        t('A sea-green glaze, a pale interior and a warm clay-colored foot. A round handle curves away from the cup.','Glasir hijau laut, bagian dalam berwarna terang, dan dasar berwarna tanah liat. Gagangnya melengkung di sisi cangkir.'),
        t('Meet Lagoon. A swirl of sea green and a warm earth-toned base for your first cup of the day. Which brew would you choose?','Kenalkan Lagoon. Corak hijau laut dan dasar berwarna tanah untuk minuman pertama Anda hari ini. Apa minuman pilihan Anda?'),
        t('Sea-green mug with a mottled finish, pale lining and curved handle. Contrasting brown base. One mug shown.','Cangkir hijau laut bercorak dengan lapisan dalam cerah dan gagang lengkung. Dasar cokelat kontras. Foto menampilkan satu cangkir.')
      ],
      alt:t('Sea-green mug with a cream interior, round handle and narrow brown base.','Cangkir hijau laut dengan bagian dalam krem, gagang bulat, dan dasar cokelat tipis.'),
      tags:[t('Mug','Cangkir'),t('Sea green','Hijau laut'),t('Loop handle','Gagang lengkung')]
    },
    pdf: {
      icon:'FileSearch',title:t('Supplier terms','Ketentuan pemasok'),short:t('Contracts','Kontrak'),
      task:t('Check a supplier agreement','Periksa kontrak pemasok'),
      desc:t('Find claim deadlines, payment terms and supporting paragraphs.','Temukan tenggat klaim, syarat pembayaran, dan pasal pendukung.'),
      source:'Lagoon-supply.pdf',action:t('Check terms','Periksa syarat'),label:t('Choose a clause','Pilih pasal'),
      input:t('Use a public PDF up to 10 MB. Extracted text and embeddings expire after 30 minutes by default. Cleanup runs on later uploads. Verify each clause before acting.','Gunakan PDF publik hingga 10 MB. Teks dan vektor biasanya kedaluwarsa setelah 30 menit. Pembersihan dilakukan saat unggahan berikutnya. Periksa setiap pasal sebelum bertindak.'),
      dates:[t('Goods received','Barang diterima'),t('Order accepted','Pesanan diterima pemasok'),t('Invoice date','Tanggal faktur')],
      deadlines:[t('Report damage by','Laporkan sebelum'),t('Delivery due','Batas pengiriman'),t('Payment due','Batas pembayaran')],
      days:[2,14,15],
      choices:[damage, delivery,t('Payment','Pembayaran'),t('Warranty','Garansi')],
      question:[t('How long do we have to report broken mugs?','Berapa lama waktu untuk melaporkan kerusakan?'),t('When should our order arrive?','Kapan pesanan akan tiba?'),t('When is the balance due?','Kapan pelunasan dilakukan?'),t('Does the supplier cover normal wear?','Apakah pemakaian normal termasuk garansi?')],
      evidence:[
        [3,'4.2',t('Notify the supplier of transit damage within 48 hours of receipt. Attach photos of the packaging and affected pieces, with the purchase order number.','Beri tahu pemasok tentang kerusakan selama pengiriman dalam 48 jam sejak penerimaan. Lampirkan foto kemasan, barang yang rusak, dan nomor pesanan.')],
        [2,'3.1',t('Delivery to the retailer’s warehouse shall take place within 14 calendar days after acceptance of the purchase order.','Pengiriman ke gudang peritel dilakukan dalam 14 hari kalender setelah pesanan diterima.')],
        [4,'6.3',t('A deposit of 30% is required at confirmation. The remaining 70% is due within 15 calendar days of invoice.','Uang muka 30% wajib dibayar saat konfirmasi. Sisa 70% jatuh tempo dalam 15 hari kalender sejak tanggal faktur.')]
      ],
      answers:[
        t('Report damage within 48 hours of delivery.','Laporkan kerusakan dalam 48 jam sejak barang diterima.'),
        t('Allow 14 calendar days after order acceptance.','Perkirakan 14 hari kalender setelah pesanan diterima.'),
        t('Pay the remaining 70% within 15 days of the invoice.','Bayar sisa 70% dalam 15 hari sejak tanggal faktur.'),
        t('No warranty terms found.','Ketentuan garansi tidak ditemukan.')
      ],
      tasks:[
        [t('Photograph the damaged mugs and packaging.','Foto cangkir rusak dan kemasannya.'),t('Include the purchase order number.','Cantumkan nomor pesanan.'),t('Notify the supplier within 48 hours.','Hubungi pemasok dalam 48 jam.')],
        [t('Confirm the order acceptance date.','Pastikan tanggal penerimaan pesanan.'),t('Reserve warehouse receiving time.','Jadwalkan penerimaan di gudang.')],
        [t('Confirm the 30% deposit.','Konfirmasi uang muka 30%.'),t('Schedule final payment against the invoice date.','Jadwalkan pelunasan berdasarkan tanggal faktur.')],
        [t('Request written warranty terms from the supplier.','Minta ketentuan garansi tertulis dari pemasok.')]
      ],
      result:t('Supplier checklist','Daftar tugas pemasok')
    },
    reviews: {
      icon:'MessagesSquare',title:t('Customer feedback','Ulasan pelanggan'),short:t('Feedback','Ulasan'),
      task:t('Find out what went wrong','Cari penyebab keluhan'),
      desc:t('Spot recurring issues in customer reviews and prepare a reply.','Temukan keluhan berulang dan siapkan balasan.'),
      source:t('Customer reviews','Ulasan pelanggan'),action:t('Analyze reviews','Analisis ulasan'),label:t('Filter reviews','Filter ulasan'),
      input:t('Remove names and order numbers from reviews. Check each response before sending it to a customer.','Hapus nama serta nomor pesanan dari ulasan. Periksa setiap respons sebelum mengirimnya ke pelanggan.'),
      choices:[t('All reviews','Semua'),t('Packaging','Kemasan'),delivery,t('Design','Desain')],
      sentiments:[t('Positive','Positif'),t('Mixed','Campuran'),t('Negative','Negatif')],
      items:[
        [1,2,t('Two mugs arrived chipped. The box had no padding.','Dua cangkir pecah di bagian tepi. Kotaknya tanpa pelindung.')],
        [1,1,t('Beautiful glaze, but one handle broke in transit.','Glasirnya indah, tetapi satu gagang patah saat dikirim.')],
        [2,2,t('My order was three days late and I couldn’t track it.','Pesanan terlambat tiga hari dan tidak bisa dilacak.')],
        [3,0,t('The green looks even better on my kitchen shelf.','Warna hijaunya makin cantik di rak dapur saya.')],
        [1,2,t('The rim is cracked. Please use thicker wrapping.','Tepi cangkir retak. Mohon gunakan pembungkus yang lebih tebal.')],
        [2,0,t('Quick delivery and helpful tracking updates.','Pengiriman cepat dan informasi pelacakan jelas.')],
        [3,0,t('Love the wide handle and the color.','Suka gagangnya yang lebar dan warnanya.')],
        [3,1,t('Lovely finish, though I expected a larger cup.','Warnanya indah, tetapi saya mengira ukurannya lebih besar.')]
      ],
      result:t('Feedback report','Laporan ulasan'),
      findings:[
        t('Packaging needs attention','Kemasan perlu diperbaiki'),
        t('Three damage reports','Tiga laporan kerusakan'),
        t('Inconsistent tracking','Pelacakan belum konsisten'),
        t('Shoppers love the finish','Pelanggan menyukai warnanya')
      ],
      actions:[
        t('Check protective inserts and reply to affected customers first.','Periksa pelindung kemasan dan prioritaskan pelanggan terdampak.'),
        t('Test thicker padding around rims and handles before the next shipment.','Uji pelindung tebal di tepi dan gagang sebelum pengiriman berikutnya.'),
        t('Check the delayed order and confirm when tracking links are sent.','Periksa pesanan yang terlambat dan waktu pengiriman tautan pelacakan.'),
        t('Show verified dimensions alongside the color photos.','Tampilkan ukuran terverifikasi di samping foto produk.')
      ],
      replies:[
        t('We’re sorry your mug arrived damaged. Please send your order number and a photo privately so we can check the next steps.','Maaf, cangkir Anda tiba dalam kondisi rusak. Kirim nomor pesanan dan foto lewat pesan pribadi agar bisa kami periksa.'),
        t('We’re sorry about the wait. Please send your order number privately so we can check the tracking status.','Maaf atas keterlambatannya. Kirim nomor pesanan melalui pesan pribadi agar kami bisa mengecek status pengiriman.'),
        t('Thanks for sharing how the mug fits your kitchen. We’ll check the sizing details on our listing.','Terima kasih sudah berbagi pengalaman. Kami akan memeriksa detail ukuran di halaman produk.')
      ]
    },
    hr:{
      icon:'UserRoundSearch',title:t('Interview prep','Persiapan wawancara'),short:t('Hiring','Rekrutmen'),
      task:t('Prepare a structured interview','Siapkan wawancara terstruktur'),
      desc:t('Compare job requirements with résumé evidence and choose follow-up questions.','Cocokkan kriteria pekerjaan dengan bukti di CV dan pilih pertanyaan lanjutan.'),
      source:t('Anonymized résumé','CV anonim'),action:t('Prepare questions','Siapkan pertanyaan'),label:t('Open position','Posisi'),
      input:t('Use a job description and a fictional or anonymized résumé PDF up to 10 MB. Interviewers verify evidence and make every hiring decision.','Gunakan deskripsi kerja dan CV PDF fiktif atau anonim hingga 10 MB. Pewawancara memeriksa bukti dan mengambil keputusan rekrutmen.'),
      choices:[t('Support specialist','Staf layanan pelanggan'),t('Operations lead','Kepala operasional')],
      resume:[
        t('Handled returns and exchanges by email.','Menangani retur dan penukaran lewat email.'),
        t('Reviewed damaged shipments with the warehouse team.','Meninjau pengiriman rusak bersama tim gudang.'),
        t('Updated stock records and prepared weekly inventory reports.','Memperbarui stok dan menyiapkan laporan persediaan mingguan.')
      ],
      criteria:[
        [[t('Returns support','Layanan retur'),0,t('How would you handle a customer reporting a chipped mug?','Bagaimana Anda menangani laporan cangkir yang gompal?')],
        [t('Warehouse coordination','Koordinasi gudang'),1,t('What details do you pass on when reporting damage?','Informasi apa yang Anda teruskan saat melaporkan kerusakan?')],
        [t('Live chat support','Layanan obrolan langsung'),-1,t('How would you prioritize three urgent chats?','Bagaimana Anda mengatur prioritas tiga percakapan mendesak?')]],
        [[t('Inventory reporting','Pelaporan stok'),2,t('How do you investigate a mismatch in stock counts?','Bagaimana Anda menelusuri selisih stok?')],
        [t('Quality checks','Pemeriksaan kualitas'),1,t('What would change in your packing process after several damaged deliveries?','Apa yang Anda ubah setelah beberapa pengiriman rusak?')],
        [t('Team leadership','Kepemimpinan tim'),-1,t('Tell us about a time you trained a team member.','Ceritakan pengalaman Anda melatih anggota tim.')]]
      ],
      result:t('Interview worksheet','Panduan wawancara')
    }
  }
}
