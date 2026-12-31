# Serah terima: game Couple dan Keluarga

Per 31 Desember 2026. Baca ini dulu, lalu [rancangannya](specs/2026-12-29-couple-family-games-design.md).

## Permintaan pemilik repo

- Tiga game web untuk couple dan keluarga, masing-masing punya mode **Couple** dan **Keluarga**. Jenis game diserahkan ke AI.
- Bisa direview dulu sebelum lanjut. Kualitas aset setara Meta Avatars.
- Avatar **harus terlihat seperti manusia**. Versi kartun ditolak karena "seperti alien".
- Objek 3D halus, gerakan tidak kaku.
- Harus bisa dimainkan di **HP, PC, dan sensor kamera**.
- Bahasa percakapan: Indonesia santai.
- Game anak: tantangannya harus **benar-benar beragam**, bukan tantangan sama dengan aturan berbeda.
- Suara pemandu harus natural, tidak seperti robot. Pemilik repo memilih suara **kakak laki-laki** (31 Desember 2026).
- Teks berbahasa daerah atau Inggris untuk pemain harus disertai arti Indonesianya.

## Batas kerja

- Branch `feat/couple-family-games`. Jangan commit, push, merge, atau buat PR tanpa diminta.
- Kerjakan satu game, minta review, baru lanjut ke game berikutnya.
- Tujuh game anak boleh diubah hanya untuk permintaan variasi, suara, dan terjemahan di atas.
- Hanya aset berlisensi CC0. Pustaka yang ikut disajikan: three.js (MIT) dan MediaPipe (Apache-2.0).

## Status

| Bagian | Status |
|---|---|
| Riset konsep dan rancangan | Selesai |
| Warung Berdua | Bisa dimainkan, **disetujui pemilik repo** (30 Desember 2026) |
| Sehati | Bisa dimainkan, **disetujui pemilik repo** (30 Desember 2026) |
| Pendaftaran di `/games` | Selesai, dengan label Anak atau Dewasa |
| Cek keamanan, kinerja, race condition, dan kebocoran memori | Selesai, lihat bagian di bawah |
| Tebak Gaya | Bisa dimainkan, **menunggu review pemilik repo** |
| Variasi tujuh game anak dan suara pemandu baru | Selesai, **menunggu review pemilik repo** |
| Commit | Belum ada. Berkas game masih untracked, dan beberapa berkas lama ikut berubah |

## Berkas

Di `public/games/`:

| Berkas | Isi |
|---|---|
| `warung-berdua.html` | Halaman, gaya, dan panel menu |
| `warung.js` | Adegan, keyboard, sentuh, kamera, dan alur layar |
| `warung-aturan.js` | Aturan main tanpa tampilan, bisa dites di Node |
| `panggung.js` | **Dipakai bersama:** kamera 3D, cahaya, avatar, IK tangan, layar terbelah |
| `tubuh.js`, `tubuh-pekerja.js` | **Dipakai bersama:** pelacak badan untuk 1 atau 2 orang |
| `aset-1/tokoh/` | Raka, Sari, dan `gerakan.json/.bin` |
| `aset-1/dapur/` | Dapur dengan cahaya terpanggang, plus `alat/` |
| `sehati.html`, `sehati.js` | Halaman, masukan, dan alur Sehati |
| `sehati-aturan.js`, `sehati-soal.js` | Aturan main dan pertanyaan, bisa dites di Node |
| `sehati-adegan.js` | Adegan 3D: tudung saji, kartu jawaban, sikap tokoh |
| `aset-1/ruang/` | Ruang tamu dengan cahaya terpanggang |
| `tebak-gaya.html`, `tebak.js` | Halaman, masukan, dan alur Tebak Gaya |
| `tebak-aturan.js`, `tebak-kata.js` | Aturan main, pembaca miring, isyarat kamera, dan 96 kata. Bisa dites di Node |
| `tebak-contoh.js` | Contoh gaya tiap kata: gerak dasar plus letak tangan. Cara menulisnya ada di awal berkas |
| `tebak-adegan.js` | Adegan 3D: karpet, bangku pot, dan peran tokoh |
| `aset-1/tokoh/gaya.json/.bin` | Gerakan tambahan seluruh badan, hanya diunduh Tebak Gaya |
| `bersama.css`, `bunyi.js` | **Dipakai bersama** Sehati dan Tebak Gaya: gaya halaman dan suara |
| `three-0.188.0/`, `mediapipe/tasks-1.5.0/` | Pustaka, disajikan sendiri. Berkas three sudah diperkecil dengan esbuild |

`aset-1/`, `three-0.188.0/`, dan `mediapipe/` disimpan browser selama satu tahun. **Kalau isi `aset-1/` berubah, ganti nama
foldernya jadi `aset-2/`** dan perbarui alamatnya di kode, supaya pengunjung lama tidak memakai berkas lama.

Di `tools/game-3d/`: skrip pembuat aset, dan `tes/` untuk pengujian.

## Mencoba dan mengetes

```bash
php -S 127.0.0.1:8123 -t public tools/server-lokal.php   # lalu buka /games
bash tools/game-3d/tes/jalan.sh        # Warung Berdua: aturan main + 3 tes browser, sekitar 45 detik
bash tools/game-3d/tes/sehati.sh       # Sehati: aturan main + 5 tes browser. Tambah "layar" atau "kamera" untuk sebagian
bash tools/game-3d/tes/tebak.sh        # Tebak Gaya: aturan main + 4 tes browser, pilihan yang sama
bash tools/game-3d/tes/ketahanan.sh    # kebocoran memori, race condition, dan telemetri. Tambah "bocor", "balapan", "lambat", atau "telemetri"
php artisan test --filter=Games        # daftar, label, CSP, dan kelengkapan berkas semua game
```

- `tools/server-lokal.php` meniru `.htaccess`. Tanpa itu `/games` 404 di server lokal, juga di `php artisan serve`;
  `tes/csp.mjs` menyajikannya dengan salinan CSP dari `GameFileController`. Kalau CSP itu berubah, ubah keduanya.
- Alamat dengan `?uji` membuka `window.__warung`, `window.__sehati`, atau `window.__tebak` untuk tes.
- Mode kamera dites dengan `tes/uji-kamera.js`: dua avatar bergerak sebagai pengganti webcam.

Hasil terakhir: semua tes di atas lolos (212 tes PHPUnit untuk seluruh repo). Jalankan tes kamera satu per satu: pelacak butuh sekitar 15 detik untuk siap dan bisa lewat batas waktu kalau beberapa Chrome jalan bersamaan. **Belum pernah diuji:** orang asli di depan kamera,
HP sungguhan, Safari, dan Firefox.

## Hal yang sudah dipelajari

- Pelacak badan harus di Worker dengan delegate **CPU**. Di utas utama atau dengan GPU, game turun ke 2 fps
  di Intel UHD. Sekarang sekitar 32 fps.
- Worker itu bertipe module, jadi memakai `vision_wasm_module_internal`, bukan `vision_wasm_internal`.
- CSP memblokir import map inline dan tekstur yang tertanam. Pakai import relatif dan tekstur berkas terpisah.
- Kamera hanya jalan di https atau localhost, jadi tidak bisa dicoba dari HP lewat alamat LAN http.
- Kartu dan tombol Sehati mengabaikan ketukan selama 0,3 detik pertama, supaya ketukan ganda di layar penutup tidak
  memilih jawaban. Tes otomatis harus menunggu selama itu.
- Mode Keluarga dengan kamera dimainkan satu per satu, karena pelacaknya hanya sanggup dua orang sekaligus.
- "HP di dahi" memakai `deviceorientation`. Di Android sensor ini butuh https, di iPhone butuh izin yang diminta saat
  Main ditekan. Kalau sensornya tidak ada, tombol di layar tetap jalan.
- Di Tebak Gaya badan tokoh terlihat penuh, jadi cacat busana dirapikan saat dimuat (`rapikan` di `tebak-adegan.js`).
- `ruang/` dibuat untuk Sehati: potnya melayang dan ada noda bekas kaki meja. Di Tebak Gaya itu ditutup bangku dan karpet.
- Panci di tungku belakang kanan sengaja tidak ada: dari depan terlihat seperti tanduk di kepala Sari.

## Tujuh game anak

Tiap game punya enam mode dengan isi yang berbeda, dan `kantong()` di `taman.js` mengundi tanpa mengulang.

| Game | Isi sekarang |
|---|---|
| Copy the Animal | 18 hewan dan pose (15 untuk 3–4 tahun), 12 aksi berulang, parade, teka-teki |
| Bubble Garden | 6 jenis gelembung, 10 gambar bintang, 6 jenis urutan, 8 hewan, 10 pasangan, 7 formasi |
| Jungle Run | 16 rintangan, 10 buah pesanan |
| Beach Rally | 6 bola, 8 pola, 8 benda baik/berbahaya, 6 jalur lingkaran, 6 sasaran pukulan, 6 aba-aba |
| Fruit Tumble | 10 buah, 5 jebakan, 5 serangga dan burung, 6 cara jatuh, 7 formasi |
| Mosquito Night | 6 serangga dan 3 teman, 5 serangan, 6 kawanan, 3 fase Raja |
| Dance Party | 8 gerakan (6 untuk 3–4 tahun), koreografi baru tiap ronde, 6 irama |

- Bot memainkan semuanya: jalankan `node tools/game-3d/tes/csp.mjs`, lalu
  `HASIL=<folder> bash tools/game-3d/tes/bot-anak.sh <nama>` dengan nama `hewan`, `gelembung`, `rimba`, `pantai`, `buah`,
  `nyamuk`, atau `joget`. Gerakan kamera Dance Party: `node chrome.mjs joget-kamera.js`.
- Nama game berbahasa Inggris punya `meaning` di `config/games.php`, tampil untuk pengunjung berbahasa Indonesia, dan juga di menu game.

### Suara pemandu

Semua kalimat direkam lebih dulu; suara bawaan browser tidak dipakai lagi. Suaranya rancangan AI (VoxCPM2, Apache-2.0), bukan tiruan
orang. `suara.js` memetakan kalimat ke satu mp3 per game. **Kalau menambah atau mengubah kalimat, rekam dulu**, karena kalimat tanpa
rekaman hanya muncul sebagai tulisan. Bot gagal kalau ada kalimat yang belum direkam. Urutan di `tools/game-3d/suara/`:

1. `node kalimat.mjs kalimat.json` mengumpulkan semua kalimat dan nadanya.
2. `python buat.py <model> suara-pemandu.wav kalimat.json <rekaman>` merekam. `suara-pemandu.wav` adalah contoh suara yang dipilih.
3. `python periksa.py <whisper> kalimat.json <rekaman> nilai.json ulang.json` mencari salah ucap.
4. Ulangi `buat.py` dengan `ulang.json` dan benih lain (genap = ejaan pemandu bunyi "c"), lalu periksa lagi.
5. `node kemas.mjs <rekaman> nilai.json` mengganti `suara-*.mp3` dan `suara.js`. Tiap kalimat adalah mp3 pendek di dalam satu file.

Model VoxCPM2 (5 GB) dan Whisper small ada di folder sementara laptop. VoxCPM2 butuh Python di bawah 3.13 dan GPU 8 GB.

## Label Anak dan Dewasa

`config/games.php` berisi `slug => ['name' => ..., 'audience' => 'kids' atau 'adults']`, ditambah `meaning` untuk nama Inggris. Tujuh game lama berlabel Anak, tiga game baru
berlabel Dewasa. Label tampil di daftar dan di halaman main lewat `components/game-audience.blade.php`. Ini hanya informasi,
bukan pembatas umur.

## Keamanan dan ketahanan

- **Paket PHP:** Livewire dinaikkan ke 4.4.14 karena celah kritis di komponen berhalaman, begitu juga egulias/email-validator,
  league/commonmark, dan nette/utils. `composer audit` dan `npm audit` bersih pada 30 Desember 2026.
- **Telemetri:** pustaka MediaPipe mengirim statistik pemakaian ke `odml.pa.googleapis.com` tiap menit. Worker tidak ikut CSP
  halaman, jadi `tubuh-pekerja.js` menolak alamat luar di kodenya dan lewat header CSP sendiri (`.htaccess` dan nginx).
- **Kamera:** `pelacak(video, saatPutus)` memberi nomor pada tiap permintaan, dan hanya yang terbaru berlaku. Kamera dicabut atau
  worker mati berarti kembali ke menu. Worker menganggur dimatikan setelah 30 detik.
- **Menu** dikunci (`inert`) selama kamera dibuka, supaya nama dan pilihan tidak berubah di tengah jalan.
- **Kejadian tertunda** di dalam game memakai jam adegan, bukan `setTimeout`, jadi ikut berhenti saat jeda dan batal saat ronde berganti.
- Saat jeda, gambar 3D tidak digambar ulang. Suara dihentikan saat tab disembunyikan.

## Langkah berikutnya

1. Tunggu review Tebak Gaya, variasi game anak, dan suara pemandu, lalu tanyakan soal commit.
2. Coba dengan orang asli di depan kamera, HP sungguhan (butuh https), Safari, dan Firefox.
3. Sesudah deploy, cek header `/games/tubuh-pekerja.js` di server produksi. Aturan nginx belum pernah dijalankan, hanya Apache.

## Membuat ulang aset

Hanya perlu kalau avatar atau dapur mau diubah. Hasil jadinya sudah ada di `public/games/`.

**Aset mentah (sekitar 860 MB) tidak ada di repo** dan sekarang hanya ada di folder sementara laptop pemilik repo.
Kalau hilang, unduh ulang:

- MPFB 2.0.18 untuk Blender 4.5, plus paket aset MakeHuman: system, hair01, shirts01, pants01, faceunits01, visemes02.
  Paket bisa memuat berkas non-CC0, jadi cek lisensi di tiap `.mhclo`.
- Model dan tekstur Poly Haven. Nama modelnya ada di pemanggilan `pindai(...)` pada `dapur2.py`, `ruang.py`, dan `alat.py`,
  nama teksturnya di `foto(...)`. Unduh dengan `node skrip/unduh.mjs aset/ph m:<model> t:<tekstur>`.
- Quaternius Universal Animation Library
  [1](https://opengameart.org/content/universal-animation-library) dan
  [2](https://opengameart.org/content/universal-animation-library-2), versi Standard.

Susunan folder kerja: `skrip/` (isi `tools/game-3d/`), `aset/` (`system`, `hair01`, ..., `ph/m`, `ph/t`, `gerak1`, `gerak2`),
dan `hasil/`. MPFB dipasang di profil terpisah lewat `BLENDER_USER_RESOURCES`. Dari folder kerja itu:

```bash
blender -b --python skrip/manusia.py -- raka ekspor          # atau sari; "lihat" untuk pratinjau
node skrip/ringkas.mjs hasil/manusia/raka <repo>/public/games/aset-1/tokoh/raka
blender -b --factory-startup --python skrip/alat.py -- "$PWD/hasil/alat"
node skrip/ringkas.mjs hasil/alat <repo>/public/games/aset-1/dapur/alat 512
blender -b --factory-startup --python skrip/dapur2.py -- "$PWD/hasil/dapur" [cepat]   # penuh sekitar 5 menit
blender -b --factory-startup --python skrip/ruang.py -- "$PWD/hasil/ruang" [cepat]    # penuh sekitar 5 menit, lalu salin ke public/games/aset-1/ruang/
node skrip/gerakan.mjs aset hasil/gerakan <path ke three.module.js>
node skrip/gerakan.mjs aset <repo>/public/games/aset-1/tokoh <path ke three.module.js> gaya   # gerakan Tebak Gaya
```

`ringkas.mjs` menghapus folder tujuannya dulu dan butuh ffmpeg. Isi `hasil/dapur` disalin manual ke
`public/games/aset-1/dapur/` tanpa menghapus `alat/`. Sesudah menyalin dapur atau ruang, ringkas dengan
`node skrip/latar.mjs <folder> dapur` atau `ruang`.
