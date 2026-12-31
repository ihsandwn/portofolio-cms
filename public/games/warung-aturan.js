// Aturan Warung Berdua. Tidak menyentuh layar, jadi bisa dites langsung di Node.
//
// Sisi "siap" (kiri): ambil bahan, potong, oper. Sisi "masak" (kanan): aduk supaya tidak gosong, lalu sajikan.
// Setiap perintah mengembalikan nama kejadian, atau null kalau belum waktunya. langkah(dt) mengembalikan daftar kejadian.
export const BAHAN = { cabai: { nama: 'Cabai', potong: 4 }, bawang: { nama: 'Bawang', potong: 4 }, jahe: { nama: 'Jahe', potong: 3 }, jeruk: { nama: 'Jeruk nipis', potong: 3 }, telur: { nama: 'Telur', potong: 2 } };
export const MENU = [
  { nama: 'Nasi Goreng', isi: ['bawang', 'cabai', 'telur'], dasar: 'nasi' },
  { nama: 'Telur Balado', isi: ['telur', 'cabai', 'bawang'], dasar: 'saus' },
  { nama: 'Nasi Goreng Jahe', isi: ['jahe', 'bawang', 'telur'], dasar: 'nasi' },
  { nama: 'Sambal Jeruk', isi: ['cabai', 'jeruk', 'bawang'], dasar: 'saus' },
  { nama: 'Nasi Jeruk Pedas', isi: ['jeruk', 'cabai', 'telur'], dasar: 'nasi' },
  { nama: 'Tumis Jahe', isi: ['jahe', 'cabai', 'bawang'], dasar: 'saus' },
];
export const LAMA_OPER = 1.1, BATAS_GOSONG = 10;

// Acak berbenih, supaya dua tim mendapat pesanan yang sama persis.
export function acakBerbenih(b) {
  return () => { b = (b + 0x6D2B79F5) | 0; let t = Math.imul(b ^ (b >>> 15), 1 | b); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function warung({ lama = 180, benih = 1 } = {}) {
  const acak = acakBerbenih(benih);
  function pesan(lalu) {
    let m; do m = MENU[Math.floor(acak() * MENU.length)]; while (m === lalu);
    return { menu: m, sisa: [...m.isi], sejak: 0 };
  }
  const g = {
    sisa: lama, skor: 0, saji: 0, gosong: 0, beruntun: 0, selesai: false,
    pesanan: null, berikut: null,
    siap: { bahan: null, potongan: 0, untuk: null },      // apa yang ada di talenan
    kirim: null,                                          // { bahan, untuk, t } yang sedang dioper
    wajan: { isi: [], matang: 0, panas: 0 },
  };
  g.pesanan = pesan(null); g.berikut = pesan(g.pesanan.menu);

  // Sisi kiri boleh mencicil pesanan berikutnya kalau pesanan sekarang sudah lengkap.
  const tujuan = () => (g.pesanan.sisa.length ? g.pesanan : g.berikut);
  g.butuh = () => (tujuan().sisa.length ? [...tujuan().sisa] : []);
  g.siapDioper = () => !!g.siap.bahan && g.siap.potongan >= BAHAN[g.siap.bahan].potong;
  g.siapSaji = () => g.wajan.isi.length === 3 && g.wajan.matang >= 1;

  g.ambil = b => {
    if (g.selesai || g.siap.bahan) return null;
    const p = tujuan(), i = p.sisa.indexOf(b);
    if (i < 0) { if (!p.sisa.length) return null; g.beruntun = 0; return 'salah'; }
    p.sisa.splice(i, 1); g.siap = { bahan: b, potongan: 0, untuk: p }; return 'ambil';
  };
  g.potong = () => {
    if (g.selesai || !g.siap.bahan || g.siapDioper()) return null;
    g.siap.potongan++; return g.siapDioper() ? 'terpotong' : 'potong';
  };
  g.oper = () => {
    if (g.selesai || !g.siapDioper() || g.kirim) return null;
    if (g.siap.untuk !== g.pesanan) return 'tunggu'; // wajan masih dipakai pesanan sebelumnya
    g.kirim = { bahan: g.siap.bahan, untuk: g.siap.untuk, t: 0 }; g.siap = { bahan: null, potongan: 0, untuk: null }; return 'oper';
  };
  g.aduk = (n = 1) => {
    if (g.selesai || !g.wajan.isi.length) return null;
    const batas = g.wajan.isi.length / 3, w = g.wajan;
    w.panas = Math.max(0, w.panas - .16 * n); w.matang = Math.min(batas, w.matang + .085 * n); return 'aduk';
  };
  g.sajikan = () => {
    if (g.selesai || !g.siapSaji()) return null;
    const cepat = Math.max(0, Math.round(60 - g.pesanan.sejak * 1.5)); g.beruntun++;
    g.terakhir = 100 + cepat + Math.min(4, g.beruntun - 1) * 10; g.skor += g.terakhir; g.saji++;
    g.wajan = { isi: [], matang: 0, panas: 0 }; g.pesanan = g.berikut; g.pesanan.sejak = 0; g.berikut = pesan(g.pesanan.menu); return 'saji';
  };
  g.langkah = dt => {
    const k = []; if (g.selesai) return k;
    g.sisa -= dt; g.pesanan.sejak += dt;
    if (g.kirim && (g.kirim.t += dt) >= LAMA_OPER) { g.wajan.isi.push(g.kirim.bahan); g.wajan.panas = Math.max(0, g.wajan.panas - .3); g.kirim = null; k.push('masuk'); }
    const w = g.wajan;
    if (w.isi.length) {
      const dulu = g.siapSaji(); w.panas += dt / BATAS_GOSONG; w.matang = Math.min(w.isi.length / 3, w.matang + dt * .02);
      if (!dulu && g.siapSaji()) k.push('matang');
      if (w.panas >= 1) { // gosong: isi wajan dibuang, bahannya harus disiapkan lagi
        g.pesanan.sisa.push(...w.isi); g.wajan = { isi: [], matang: 0, panas: 0 }; g.gosong++; g.beruntun = 0; g.skor = Math.max(0, g.skor - 20);
        // Cicilan untuk pesanan berikutnya dikembalikan dulu, supaya tidak saling menunggu.
        if (g.siap.untuk === g.berikut) { g.berikut.sisa.push(g.siap.bahan); g.siap = { bahan: null, potongan: 0, untuk: null }; }
        k.push('gosong');
      }
    }
    if (g.sisa <= 0) { g.sisa = 0; g.selesai = true; k.push('habis'); }
    return k;
  };
  return g;
}

// Pembantu komputer untuk main sendiri. Kecepatannya sengaja seperti orang santai.
export function pembantu(g, sisi) {
  let tunggu = 1.2;
  return dt => {
    if ((tunggu -= dt) > 0) return null;
    if (sisi === 'masak') {
      tunggu = .5; if (g.siapSaji()) { tunggu = 1.2; return ['sajikan', g.sajikan()]; }
      return g.wajan.isi.length ? ['aduk', g.aduk(1)] : null;
    }
    tunggu = .55;
    if (g.siapDioper()) { tunggu = .9; const k = g.oper(); return k === 'oper' ? ['oper', k] : null; }
    if (g.siap.bahan) return ['potong', g.potong()];
    const b = g.butuh()[0]; tunggu = .9; return b ? ['ambil', g.ambil(b), b] : null;
  };
}

export const bintang = (skor, lama) => { const s = skor * 180 / lama; return s >= 1500 ? 3 : s >= 800 ? 2 : skor > 0 ? 1 : 0; };
