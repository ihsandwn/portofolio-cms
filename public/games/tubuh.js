/*
 * Pelacak badan untuk satu atau dua pemain di depan satu kamera.
 * Gambar kamera diolah di perangkat ini saja, tidak disimpan dan tidak dikirim.
 *
 * Posisi tangan diukur dari tengah bahu dalam satuan lebar bahu, jadi jauh dekatnya pemain tidak berpengaruh.
 * x positif = kanan layar (gambar dicerminkan), y positif = bawah.
 */
const titikKosong = () => ({ x: 0, y: 0, ada: false, tempuh: 0, turun: 0 });
const orangKosong = () => ({ ada: false, terakhir: 0, sejak: 0, cx: .5, lebar: .15, tangan: { l: titikKosong(), r: titikKosong() }, angkat: false, titik: null });

export function pesanKamera(e) {
  if (e?.message === 'video') return 'Gambar kamera belum muncul. Tutup aplikasi kamera lain, lalu coba lagi.';
  if (e?.message === 'tak-ada') return 'Kamera tidak bisa dipakai di alamat ini. Buka lewat https atau localhost.';
  if (e?.name === 'NotAllowedError') return 'Izin kamera ditolak. Izinkan kamera di browser, lalu coba lagi.';
  if (e?.name === 'NotFoundError' || e?.name === 'OverconstrainedError') return 'Kamera tidak ditemukan di perangkat ini.';
  if (e?.name === 'NotReadableError') return 'Kamera sedang dipakai aplikasi lain. Tutup dulu, lalu coba lagi.';
  return 'Pelacak gerak gagal dimuat. Periksa koneksi, lalu coba lagi.';
}

// Satu hasil deteksi dibagi ke pemain kiri dan kanan. Dipisah supaya bisa dites tanpa kamera.
export function bagi(orang, daftar, jumlah, rasio, t, sabar = 600) {
  const lihat = daftar.filter(L => L[11].visibility > .5 && L[12].visibility > .5)
    .map(L => ({ L, cx: 1 - (L[11].x + L[12].x) / 2, w: Math.max(.03, Math.hypot(L[11].x - L[12].x, (L[11].y - L[12].y) * rasio)) }))
    .sort((a, b) => b.w - a.w).slice(0, jumlah).sort((a, b) => a.cx - b.cx);
  let pasangan;
  if (jumlah === 1) pasangan = [[0, lihat[0]]];
  else if (lihat.length === 2) pasangan = [[0, lihat[0]], [1, lihat[1]]];
  else if (lihat.length === 1) { // satu orang hilang sesaat: cocokkan dengan pemain terdekat
    const [a, b] = orang, d = o => (o.ada ? Math.abs(o.cx - lihat[0].cx) : 9), i = a.ada || b.ada ? (d(a) <= d(b) ? 0 : 1) : lihat[0].cx < .5 ? 0 : 1; pasangan = [[i, lihat[0]]];
  } else pasangan = [];
  for (const [i, m] of pasangan) {
    if (!m) continue; const o = orang[i], L = m.L, baru = !o.ada, dt = Math.max(.01, Math.min(.3, (t - o.terakhir) / 1000));
    if (baru) { o.sejak = t; o.lebar = m.w; }
    o.ada = true; o.terakhir = t; o.cx = m.cx; o.lebar += (m.w - o.lebar) * .08; o.titik = L;
    const cy = (L[11].y + L[12].y) / 2, lebar = Math.max(o.lebar, m.w * .8);
    // Tangan kanan pemain ada di kanan layar cermin, dan menggerakkan tangan tokoh di sisi layar yang sama.
    for (const [s, per, jari] of [['l', 16, 20], ['r', 15, 19]]) {
      const h = o.tangan[s], q = L[per]; if (!(q.visibility > .4)) { h.ada = false; h.turun = 0; continue; }
      const f = L[jari].visibility > .3 ? L[jari] : q, x = (1 - (q.x + f.x) / 2 - m.cx) / lebar, y = ((q.y + f.y) / 2 - cy) * rasio / lebar;
      if (!h.ada) { h.x = x; h.y = y; h.ada = true; continue; }
      const k = 1 - Math.exp(-dt * 22), nx = h.x + (x - h.x) * k, ny = h.y + (y - h.y) * k; h.tempuh += Math.hypot(nx - h.x, ny - h.y); h.turun = ny > h.y ? h.turun + ny - h.y : ny < h.y - .015 ? 0 : h.turun; h.x = nx; h.y = ny;
    }
    o.angkat = L[15].visibility > .4 && L[16].visibility > .4 && Math.max(L[15].y, L[16].y) < L[0].y;
  }
  for (const o of orang) if (o.ada && t - o.terakhir > sabar) Object.assign(o, orangKosong());
}

// Deteksinya di utas terpisah (tubuh-pekerja.js) dan memakai CPU, karena jalur GPU membuat gambar game tersendat.
// saatPutus dipanggil kalau kamera dicabut, izinnya ditarik, pelacaknya mati, atau halaman ditinggalkan.
const ISTIRAHAT = 30000, BASI = 1500; // pelacak menganggur dimatikan setelah 30 detik, posisi lama dibuang kalau 1,5 detik tidak ada hasil baru
// Game anak membaca titik satu pemain langsung, termasuk saat bahunya tidak terlihat.
export function pelacak(video, saatPutus = () => {}, saatPose = null) {
  const orang = [orangKosong(), orangKosong()]; let pekerja = null, aliran = null, jalan = 0, jumlah = 2, lalu = -1, sibuk = false, berikut = 0, jadwalMati = 0, tiba = 0, jarak = 0;
  const sentuh = matchMedia('(pointer: coarse)').matches, interval = 1000 / (sentuh ? 24 : 30);
  let hasil = false, cermin = -1;
  function matikan(alasan = 'dihentikan') {
    clearTimeout(jadwalMati);
    const p = pekerja; pekerja = null; sibuk = false; berikut = 0;
    if (p) { clearTimeout(p.batas); p.w.terminate(); p.gagal(new Error(alasan)); }
  }
  function putus() { if (!aliran) return; api.berhenti(); saatPutus(); }
  function siapkan(n) {
    clearTimeout(jadwalMati);
    if (pekerja && pekerja.jumlah !== n) matikan();
    if (pekerja) return pekerja.janji;
    const p = { jumlah: n, w: new Worker(new URL('./tubuh-pekerja.js', import.meta.url), { type: 'module' }) };
    pekerja = p;
    p.janji = new Promise((ok, gagal) => { p.ok = ok; p.gagal = gagal; });
    function gagal(pesan) {
      if (p !== pekerja) return;
      matikan(pesan);
      if (p.siap) putus();
    }
    p.batas = setTimeout(() => gagal('Pelacak terlalu lama dimuat'), 45000);
    p.w.onerror = e => gagal(e.message || 'pekerja');
    p.w.onmessage = ({ data }) => {
      if (p !== pekerja) return;
      if (data.gagal) { gagal(data.gagal); return; }
      if (data.siap) { clearTimeout(p.batas); p.siap = true; p.ok(p.w); return; }
      if (data.giliran !== jalan || !aliran) return;
      hasil = true; sibuk = false; api.laju += (data.lama - api.laju) * .1;
      berikut = Math.max(data.t + interval, performance.now() + Math.max(10, data.lama * .2));
      // Di perangkat lambat satu deteksi bisa lebih dari satu detik. Batas "hilang" mengikutinya, supaya pemain yang terbaca tidak langsung dibuang.
      tiba = performance.now(); jarak = tiba - data.t;
      if (saatPose) saatPose(data.titik[0], jarak);
      else bagi(orang, data.titik, jumlah, video.videoHeight / video.videoWidth || .75, data.t, Math.max(600, jarak * 1.6));
    };
    p.w.postMessage({ delegate: 'CPU', jumlah: n });
    return p.janji;
  }
  async function buka(giliran, n, kabar, pratinjau) {
    // Hanya ukuran ideal. Perangkat yang tidak punya resolusi ini boleh memilih ukuran terdekat.
    const kecil = sentuh && n === 1;
    const a = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: kecil ? 480 : 640 }, height: { ideal: kecil ? 360 : 480 },
        frameRate: { ideal: sentuh ? 24 : 30 }, facingMode: 'user' },
      audio: false,
    });
    if (giliran !== jalan) { a.getTracks().forEach(x => x.stop()); return; }
    aliran = a;
    a.getVideoTracks()[0].addEventListener('ended', () => { if (giliran === jalan) putus(); });
    video.srcObject = a;
    let batas;
    try {
      await Promise.race([video.play(), new Promise((_, gagal) => {
        batas = setTimeout(() => gagal(new Error('video')), 15000);
      })]);
    } finally { clearTimeout(batas); }
    if (giliran !== jalan) return;
    kabar('Menyiapkan pelacak gerak…');
    pratinjau();
  }
  const api = {
    orang, laju: 0,
    get siap() { return hasil; },
    get hidup() { return !!aliran; }, get pekerjaHidup() { return !!pekerja; },
    // Jangan salin video ke canvas 60–120 kali per detik pada layar dengan refresh rate tinggi.
    gambarBaru() {
      if (!aliran || video.readyState < 2 || document.hidden) return false;
      const t = video.currentTime;
      if (t >= cermin && (t - cermin) * 1000 < interval - 1) return false;
      cermin = t;
      return true;
    },
    // Setelah pemain memilih mode kamera, model boleh disiapkan tanpa membuka kamera.
    hangatkan(n) {
      if (aliran || document.hidden || !navigator.mediaDevices?.getUserMedia || navigator.connection?.saveData) return;
      try {
        siapkan(n).catch(() => {});
        pekerja.pemanasan = true;
        jadwalMati = setTimeout(matikan, ISTIRAHAT);
      } catch { /* mulai() akan mencoba lagi dan menampilkan pesan bila perlu */ }
    },
    // Mengembalikan false kalau dibatalkan sebelum siap. Panggilan terbaru selalu menang.
    async mulai(n, kabar = () => {}, pratinjau = () => {}) {
      api.berhenti(); jumlah = n; const giliran = ++jalan; if (!navigator.mediaDevices?.getUserMedia) throw new Error('tak-ada');
      kabar('Membuka kamera…');
      let w;
      try {
        // Izin, video, dan model berjalan bersamaan. Pratinjau tidak menunggu model.
        const model = siapkan(n);
        pekerja.pemanasan = false;
        [w] = await Promise.all([model, buka(giliran, n, kabar, pratinjau)]);
      } catch (e) { if (giliran !== jalan) return false; api.berhenti(); throw e; }
      if (giliran !== jalan) return false;
      tiba = performance.now();
      const baca = async () => {
        if (giliran !== jalan) return; requestAnimationFrame(baca); const t = performance.now();
        if (document.hidden) return;
        // Tetap dapat kembali ke menu jika video atau pekerja berhenti merespons.
        if (t - tiba > 15000) { matikan(); putus(); return; }
        for (const o of orang) if (o.ada && t - tiba > Math.max(BASI, jarak * 2.5)) Object.assign(o, orangKosong());
        if (sibuk || t < berikut || video.readyState < 2 || video.currentTime === lalu) return; sibuk = true; lalu = video.currentTime;
        try {
          const s = 320 / Math.max(video.videoWidth, video.videoHeight), gambar = await createImageBitmap(video, { resizeWidth: Math.round(video.videoWidth * s), resizeHeight: Math.round(video.videoHeight * s) });
          if (giliran !== jalan) { gambar.close(); return; }
          w.postMessage({ gambar, t, giliran }, [gambar]);
        } catch { if (giliran === jalan) sibuk = false; }
      };
      baca(); return true;
    },
    berhenti() {
      jalan++; aliran?.getTracks().forEach(x => x.stop()); aliran = null; video.srcObject = null; orang.forEach(o => Object.assign(o, orangKosong()));
      hasil = sibuk = false; lalu = cermin = -1; berikut = jarak = 0;
      clearTimeout(jadwalMati);
      if (pekerja?.siap || pekerja?.pemanasan) jadwalMati = setTimeout(matikan, ISTIRAHAT); // modelnya memakai banyak memori
      else if (pekerja) matikan();
    },
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tiba = performance.now(); });
  addEventListener('pagehide', () => { putus(); jalan++; matikan(); });
  return api;
}
