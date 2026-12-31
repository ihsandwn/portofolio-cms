# Game Couple dan Keluarga

Tanggal: 29 Desember 2026. Branch: `feat/couple-family-games`.
Status dan cara melanjutkan: [serah terima](../SERAH-TERIMA-game-couple-keluarga.md).

## Tujuan

Tiga game web baru di `/games` untuk pasangan dan keluarga. Tiap game punya mode **Couple** dan
mode **Keluarga**, dimainkan bersama di satu layar (laptop atau HP), tanpa login.

Tujuh game lama tidak berubah.

## Game

### Warung Berdua (`warung-berdua`)

Masak bareng di warung. Raka di kiri menyiapkan bahan, Sari di kanan memasak. Keduanya berdiri di
belakang meja panjang dan menghadap pemain.

- **Alur:** ambil bahan yang dipesan, potong, oper ke tengah, aduk sampai matang, sajikan. Wajan yang
  tidak diaduk lama-lama gosong.
- **Couple:** satu tim, 3 menit, skor bersama.
- **Keluarga:** dua tim bergantian, 90 detik per tim, pesanannya sama persis. Skor diadu.
- **Sendiri:** komputer memegang sisi yang satu lagi.
- **HP:** sentuh dan geser. Layar tegak dibelah dua, atas Raka dan bawah Sari.
- **PC:** Raka A, D, spasi. Sari panah kiri dan kanan, enter. Mouse juga bisa.
- **Kamera:** sentuh gambar bahan, ayun tangan untuk memotong, geser tangan ke kanan untuk mengoper,
  putar tangan untuk mengaduk, angkat dua tangan untuk menyajikan. Perlu https atau localhost.

### Sehati (`sehati`)

Jawab diam-diam, lalu buka bareng. Raka dan Sari berdiri di belakang meja ruang tamu, dan jawaban
muncul dari bawah dua tudung saji.

- **Couple:** satu orang menjawab tentang dirinya, pasangannya menebak. Bergantian, 10 soal.
- **Keluarga:** "Siapa yang paling...", 3 sampai 6 pemain. HP dioper dan tiap orang memilih
  diam-diam. 8 soal, pilihan yang sama dengan suara terbanyak dapat poin. Pertanyaan hanya soal
  kebiasaan lucu yang ringan, tidak mempermalukan.
- **HP:** bergantian dengan layar penutup di antara pemain, supaya jawaban tidak bocor.
- **PC:** Couple menjawab bersamaan dengan Q W E R dan U I O P. Keluarga bergantian dengan mouse atau angka.
- **Kamera:** Couple bergaya serentak pada hitungan ketiga, satu gaya untuk tiap pilihan. Keluarga maju satu per
  satu dan menahan tangan di nama pilihannya.
- Jawaban hanya ada di memori halaman, tidak disimpan dan tidak dikirim.

### Tebak Gaya (`tebak-gaya`)

Peragakan kata tanpa bicara, yang lain menebak. Satu giliran 60 detik, paling banyak tiga kata dilewati.

- **Couple:** 4 giliran bergantian peran, target bersama 24 kata (Mudah) atau 18 kata (Campur).
- **Keluarga:** dua tim, masing-masing 3 giliran, kata terbanyak menang.
- **Kata:** 48 kata mudah untuk anak-anak, 96 kata di tingkat Campur.
- **Contoh gaya:** tokoh di layar memperagakan tiap kata. Bisa dimatikan supaya lebih menantang.
- **HP:** penebak menempelkan HP di dahi. Mengangguk = benar, mendongak = lewat, atau lewat tombol.
- **PC:** penebak membelakangi layar. Spasi = benar, panah kiri = lewat.
- **Kamera:** yang bergaya berdiri di depan kamera, tokoh menirukannya. Dua tangan ke atas = benar, tangan menyilang di
  dada = lewat. Foto gayanya jadi album di akhir, hanya disimpan di memori halaman.
- Setelah tiap giliran, kata yang salah hitung bisa dibetulkan.

## Avatar

Dibuat dengan MPFB 2.0.18 di Blender 4.5. Aset inti MakeHuman berlisensi CC0. MPFB (GPL) hanya
alat produksi dan tidak ikut dikirim ke browser.

- Proporsi manusia biasa, kulit dari foto, rambut dan baju bertekstur. Versi kartun ditolak saat review
  karena terlihat seperti alien.
- Kerangka `game_engine` (53 tulang) dan ekspresi wajah: kedip, senyum, kaget, sedih, fokus, buka.
- Gerak dasar dari Quaternius Universal Animation Library (CC0). Tangan mengikuti benda dengan IK.
- Dapur dan alat memakai model hasil pindaian Poly Haven (CC0), cahayanya dipanggang di Blender.
- Hanya aset CC0 yang dipakai. Paket CC-BY tidak dipakai.

Ukuran sekarang: sekitar 2,8 MB per avatar, 45 sampai 53 ribu segitiga.

## Teknis

- `three` 0.188.0 (MIT) disimpan di `public/games/three-0.188.0/`. Impor `three` di loader diubah
  ke path relatif, karena import map inline diblokir CSP game.
- Mode kamera memakai MediaPipe tasks-vision 1.5.0 (Apache-2.0) di `public/games/mediapipe/tasks-1.5.0/`,
  sekitar 20 MB dan hanya diunduh saat mode kamera dipilih. Gambar kamera diolah di perangkat saja.
- Kode bersama untuk avatar dan panggung 3D dipisah dari aturan tiap game.
- Tekstur berupa berkas terpisah, bukan tertanam di GLB, karena CSP hanya mengizinkan
  `connect-src 'self'`.
- Game didaftarkan di `config/games.php`. CSP dan sakelar admin yang sudah ada tetap berlaku.
- Folder berversi mendapat aturan cache di `.htaccess` dan `docker/nginx/app.conf`.
- Tanpa WebGL2, game menampilkan pesan yang jelas, bukan layar kosong.

## Pengujian

- Tes PHPUnit yang ada diperluas ke game baru.
- Aturan main (skor, giliran, pesanan) dipisah dari tampilan supaya bisa dites di Node.
- Cek di browser: ukuran laptop dan HP, kontrol dua pemain, konsol bersih, dan laju gambar.

## Tahap review

1. Dua avatar contoh dan satu adegan dapur. Sudah dinilai: avatar kartun ditolak, diganti proporsi manusia.
2. Warung Berdua, lalu Sehati, lalu Tebak Gaya. Tiap game dicoba dulu di localhost.
3. Push dan PR hanya kalau diminta.

## Di luar versi ini

Main beda HP secara online, akun, papan skor global, dan kustomisasi avatar.

## Membuat ulang aset

Skripnya ada di `tools/game-3d/`. Aset mentah (MakeHuman, Poly Haven, Quaternius) tidak disimpan di repo.
