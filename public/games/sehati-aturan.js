// Aturan Sehati. Tidak menyentuh layar, jadi bisa dites langsung di Node.
import { SOAL_COUPLE, SOAL_KELUARGA } from './sehati-soal.js';

export const RONDE = { couple: 10, keluarga: 8 };
const kocok = (a, acak) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Bagian yang sama untuk kedua mode: tumpukan soal, ronde, dan jawaban rahasia.
function dasar(soal, jumlah, orang, acak) {
  const tumpukan = kocok(soal, acak);
  const g = {
    ronde: 0, jumlah, soal: tumpukan.shift(), jawab: Array(orang).fill(null), terbuka: null, selesai: false,
    sudah: i => g.jawab[i] !== null,
    semua: () => g.jawab.every(x => x !== null),
    pilih(i, x) {
      if (g.selesai || g.terbuka || g.jawab[i] !== null || !(x >= 0 && x < g.banyakPilihan())) return null;
      g.jawab[i] = x; return 'simpan';
    },
    // Soal hanya bisa diganti sebelum ada yang menjawab. Yang dilewati pindah ke paling bawah, jadi tumpukan tidak pernah habis.
    ganti() { if (g.selesai || g.terbuka || g.jawab.some(x => x !== null)) return null; tumpukan.push(g.soal); g.soal = tumpukan.shift(); return 'ganti'; },
    lanjut() {
      if (!g.terbuka || g.selesai) return null; g.terbuka = null; g.jawab.fill(null);
      if (++g.ronde >= jumlah) { g.selesai = true; return 'selesai'; }
      g.soal = tumpukan.shift(); return 'lanjut';
    },
  };
  return g;
}

// Couple: satu orang menjawab tentang dirinya, pasangannya menebak. Bergantian tiap ronde.
export function couple(nama, { acak = Math.random, jumlah = RONDE.couple } = {}) {
  const g = dasar(SOAL_COUPLE, jumlah, 2, acak);
  Object.assign(g, {
    nama, skor: 0, beruntun: 0, terbaik: 0, tebakan: [0, 0],
    banyakPilihan: () => 4,
    subjek: () => g.ronde % 2,
    tanya: () => g.soal.tanya.replaceAll('{a}', nama[g.subjek()]),
    buka() {
      if (!g.semua() || g.terbuka) return null; const cocok = g.jawab[0] === g.jawab[1];
      if (cocok) { g.skor++; g.beruntun++; g.tebakan[1 - g.subjek()]++; } else g.beruntun = 0;
      g.terbaik = Math.max(g.terbaik, g.beruntun); return (g.terbuka = { cocok, isi: g.jawab.map(x => g.soal.pilihan[x]) });
    },
  });
  return g;
}

// Keluarga: semua memilih satu nama. Yang pilihannya sama dengan suara terbanyak mendapat poin.
export function keluarga(nama, { acak = Math.random, jumlah = RONDE.keluarga } = {}) {
  const g = dasar(SOAL_KELUARGA, jumlah, nama.length, acak);
  Object.assign(g, {
    nama, poin: nama.map(() => 0), gelar: nama.map(() => []),
    banyakPilihan: () => nama.length,
    giliran: () => g.jawab.indexOf(null),
    tanya: () => g.soal.tanya,
    buka() {
      if (!g.semua() || g.terbuka) return null;
      const suara = nama.map((_, i) => g.jawab.filter(x => x === i).length), tinggi = Math.max(...suara), kompak = tinggi > 1;
      const terpilih = kompak ? suara.flatMap((n, i) => (n === tinggi ? [i] : [])) : [], dapat = g.jawab.flatMap((x, i) => (terpilih.includes(x) ? [i] : []));
      dapat.forEach(i => g.poin[i]++); terpilih.forEach(i => g.gelar[i].push(g.soal.gelar));
      return (g.terbuka = { cocok: tinggi === nama.length, kompak, suara, tinggi, terpilih, dapat });
    },
    juara() { const m = Math.max(...g.poin); return m ? g.poin.flatMap((p, i) => (p === m ? [i] : [])) : []; },
  });
  return g;
}

export function julukan(skor, jumlah) {
  const p = skor / jumlah;
  return p >= .9 ? 'Satu hati, satu pikiran' : p >= .7 ? 'Kompak banget' : p >= .5 ? 'Sudah saling paham' : p >= .3 ? 'Masih banyak kejutan' : 'Saatnya ngobrol lebih lama';
}

/* ---------- jawaban lewat kamera ---------- */
// Empat gaya untuk empat pilihan: tangan di kiri layar naik, tangan di kanan layar naik, dua-duanya naik, dua tangan di dada.
// Satuannya lebar bahu dari tengah bahu (lihat tubuh.js). Mengembalikan 0 sampai 3, atau -1 kalau belum jelas.
export function bacaGaya(o) {
  if (!o.ada) return -1; const kiri = o.tangan.r, kanan = o.tangan.l;
  const naik = h => h.ada && h.y < -.75, turun = h => !h.ada || h.y > .35, dada = h => h.ada && Math.abs(h.x) < .62 && h.y > -.1 && h.y < .95;
  if (naik(kiri) && naik(kanan)) return 2;
  if (naik(kiri) && turun(kanan)) return 0;
  if (naik(kanan) && turun(kiri)) return 1;
  return dada(kiri) && dada(kanan) ? 3 : -1;
}

// Letak lingkaran nama di sekitar badan untuk mode keluarga, dalam satuan yang sama.
const RUANG = {
  3: [[-1.6, -1.1], [0, -2.1], [1.6, -1.1]],
  4: [[-1.85, -.3], [-.95, -1.85], [.95, -1.85], [1.85, -.3]],
  5: [[-1.9, -.1], [-1.45, -1.5], [0, -2.2], [1.45, -1.5], [1.9, -.1]],
  6: [[-1.9, .1], [-1.75, -1.2], [-.65, -2.15], [.65, -2.15], [1.75, -1.2], [1.9, .1]],
};
export const letakNama = n => RUANG[n];
export const JANGKAU = .55;

// Menahan satu pilihan sebentar supaya tidak salah tangkap. langkah() mengembalikan pilihan yang jadi, atau -1.
export function penahan(lama = .55) {
  let kini = -1, t = 0;
  return { get kini() { return kini; }, get maju() { return Math.min(1, t / lama); }, ulang() { kini = -1; t = 0; }, langkah(x, dt) { if (x !== kini) { kini = x; t = 0; return -1; } if (x < 0) return -1; t += dt; return t >= lama ? x : -1; } };
}
