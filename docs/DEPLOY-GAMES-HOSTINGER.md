# Memperbarui game di Hostinger

Panduan ini untuk situs Laravel yang sudah berjalan dan sudah menampilkan 10 game di `/games`. Paket lokal `storage/app/private/deploy/games-hostinger.zip` berisi folder `games/` lengkap dari `public/games/`, termasuk pelacak kamera, model, font, suara dan aset 3D.

Vite hanya membangun aset aplikasi dari `resources/css/app.css` dan `resources/js/app.js`. Untuk pembaruan game ini, lewati `npm run build`, Composer, migrasi, dan pembersihan cache Laravel. Mengunggah `public/build` saja tidak memperbarui game.

## 1. Pastikan folder tujuan

Di **cPanel → Domains**, periksa *Document Root* domain yang akan diperbarui. Cari direktori yang berisi `index.php`, `.htaccess` dan folder `games`. Contohnya bisa berupa `public_html` atau `public_html/nama-proyek/public`. Di hPanel, lokasi yang umum adalah `domains/nama-domain/public_html`.

Di Terminal, masuk ke folder proyek yang berisi `artisan`. Sesuaikan contoh jalur dengan hostingmu.

```bash
cd "$HOME/nama-proyek" && php artisan route:list --path=games
php -r 'require "vendor/autoload.php"; $app = require "bootstrap/app.php"; echo $app->publicPath(), PHP_EOL;'
```

Pastikan rute `games.index`, `games.play` dan `games.file` tersedia. Bandingkan jalur `public` Laravel dengan *Document Root*. Jika keduanya menunjuk ke folder yang sama atau terhubung lewat symlink, cukup ekstrak satu kali.

Jika hosting memakai dua salinan terpisah, Laravel membaca HTML dari `public_path("games/...")` sedangkan browser mengambil JS, CSS dan model dari folder publik domain. Cadangkan dan perbarui **keduanya** dengan paket yang sama.

## 2. Unggah dan ekstrak

1. Buka **Files → File Manager**. Unggah `games-hostinger.zip` ke direktori home akun, di luar folder publik. [Panduan File Manager cPanel dari Hostinger](https://www.hostinger.com/support/4548506-how-to-upload-a-backup-with-file-manager-in-cpanel/).
2. Gunakan Terminal untuk mengecek ZIP dan membuat salinan folder lama. Sesuaikan `DOCROOT` dengan hasil langkah 1. Jalankan perintah berikut dalam satu sesi.

```bash
DOCROOT="$HOME/public_html"
PAKET="$HOME/games-hostinger.zip"
CADANGAN="$HOME/games-sebelum-$(date +%Y%m%d-%H%M%S)"
test -f "$DOCROOT/index.php" && test -f "$DOCROOT/games/jungle-run.html" &&
  unzip -tq "$PAKET" &&
  mkdir "$CADANGAN" &&
  cp -a "$DOCROOT/games/." "$CADANGAN/" &&
  echo "Cadangan siap di $CADANGAN"
```

3. Lanjutkan hanya jika muncul **Cadangan siap**. Di File Manager pilih ZIP → **Extract** dan masukkan folder `DOCROOT` yang tadi dicek. Izinkan penggantian file game lama. Jika memakai Terminal, cukup jalankan perintah berikut sebagai pengganti tombol Extract.

```bash
unzip -o "$PAKET" -d "$DOCROOT"
```

4. Cek hasilnya. Contoh jalur yang benar adalah `public_html/games/jungle-run.html`. Jika muncul `games/games/`, tujuan ekstraksi terlalu dalam.

Jika Terminal tidak menyediakan `unzip`, buat salinan folder `games` ke luar direktori publik memakai **Copy** di File Manager. Verifikasi isi cadangan sebelum memakai **Extract**.

## 3. Cek hasil di HP

- Buka `https://domainmu/games/jungle-run` di tab baru. Izinkan kamera, cek video bergerak saat pelacak disiapkan, lalu berdiri di tengah. Coba main ulang dan kembali ke menu. Indikator kamera harus mati setelah keluar.
- Coba satu game dua pemain, misalnya Sehati. Uji juga tombol kembali sebelum pelacak siap. Waktu pemuatan pertama dipengaruhi jaringan dan kecepatan HP.
- Kalau yang tampil masih versi lama, bersihkan cache CDN untuk `/games/*` jika dipakai, lalu muat ulang di tab privat. Pastikan fitur optimasi hosting tidak menulis ulang skrip dalam HTML game karena Laravel menghitung hash CSP dari file aslinya.
- Bila pelacak gagal dimuat, periksa respons file berikut. Ganti nama domain contoh. Harus terlihat status 200, JS harus bertipe JavaScript dan WASM harus bertipe `application/wasm`. Halaman HTML pengganti atau redirect ke login menandakan jalur aset bermasalah.

```bash
SITUS="https://domainmu"
curl -sSI "$SITUS/games/tubuh-pekerja.js"
curl -sSI "$SITUS/games/mediapipe/tasks-1.5.0/pose_landmarker_lite.task"
curl -sSI "$SITUS/games/mediapipe/tasks-1.5.0/wasm/vision_wasm_module_internal.wasm"
```

## Jika versi Laravel di hosting masih lama

ZIP ini hanya berisi game. Jika situs belum punya ketiga rute, masih menampilkan tujuh game, atau belum mengizinkan kamera pada halaman game, periksa dahulu apakah fitur Games diaktifkan di admin. Sinkronkan perubahan backend yang diperlukan lewat proses deploy aplikasi yang biasa dipakai. Periksa `config/games.php`, `routes/web.php`, `app/Http/Controllers/GameFileController.php`, `app/Http/Middleware/SecurityHeaders.php`, tampilan di `resources/views/games`, komponen yang dipakai dan berkas bahasa. Perbarui cache konfigurasi, rute atau tampilan sesuai alur deploy aplikasi bila file tersebut berubah.

Bandingkan `public/.htaccess` lokal dengan aturan hosting. Pertahankan aturan khusus domain, lalu gabungkan aturan rute HTML game, MIME WASM, cache aset dan CSP `tubuh-pekerja.js` yang diperlukan. Pastikan halaman game dan iframe berasal dari domain HTTPS yang sama serta kamera diizinkan pada keduanya. Simpan `.env` dan kode privat di luar direktori publik.

## Kembali ke versi sebelumnya

Di File Manager, pindahkan folder `games` yang bermasalah ke lokasi lain di luar web root. Salin folder cadangan dari langkah 2 ke folder publik dengan nama `games`. Jika ada dua salinan, pulihkan keduanya. Perbarui cache CDN bila ada, lalu cek kembali `/games/jungle-run`.
