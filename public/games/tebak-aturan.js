// Aturan Tebak Gaya tanpa tampilan, supaya bisa dites di Node.
export const DETIK = 60, LEWAT = 3; // lama satu giliran, dan berapa kata yang boleh dilewati

export function kocok(a, acak = Math.random) {
  a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a;
}

/*
 * couple: 4 giliran, pemain bergantian memperagakan, mengejar satu target bersama.
 * keluarga: dua tim, masing-masing 3 giliran, poin terbanyak menang.
 */
export function permainan({ mode, nama, kata, mudah = false, detik = DETIK, acak = Math.random }) {
  const couple = mode === 'couple', jumlah = couple ? 4 : 6;
  let tumpuk = kocok(kata, acak), lama = [];
  const ambil = () => { // kata yang sudah keluar baru muncul lagi kalau semuanya habis
    if (!tumpuk.length) { tumpuk = kocok(lama, acak); lama = []; } const k = tumpuk.pop(); lama.push(k); return k;
  };
  const hitung = r => r.filter(x => x.hasil === 'benar').length;
  const g = {
    mode, nama, jumlah, detik, target: couple ? (mudah ? 24 : 18) : 0,
    giliran: 0, tahap: 'siap', sisa: detik, lewat: LEWAT, kata: null, riwayat: Array.from({ length: jumlah }, () => []),
    get pemain() { return g.giliran % 2; }, // penampil (couple) atau tim (keluarga) yang sedang main
    get catatan() { return g.riwayat[g.giliran]; },
    get poin() { return [0, 1].map(i => g.riwayat.reduce((n, r, k) => n + (k % 2 === i ? hitung(r) : 0), 0)); },
    get skor() { return couple ? g.poin[0] + g.poin[1] : g.poin[g.pemain]; },
    mulai() { if (g.tahap !== 'siap') return false; g.tahap = 'main'; g.sisa = detik; g.lewat = LEWAT; g.kata = ambil(); return true; },
    langkah(dt) { // true tepat saat waktunya habis
      if (g.tahap !== 'main') return false; g.sisa -= dt; if (g.sisa > 0) return false;
      g.sisa = 0; g.catatan.push({ kata: g.kata, hasil: 'habis' }); g.kata = null; g.tahap = 'rekap'; return true;
    },
    benar() { if (g.tahap !== 'main') return false; g.catatan.push({ kata: g.kata, hasil: 'benar' }); g.kata = ambil(); return true; },
    lewati() { if (g.tahap !== 'main' || g.lewat < 1) return false; g.lewat--; g.catatan.push({ kata: g.kata, hasil: 'lewat' }); g.kata = ambil(); return true; },
    ubah(i) { // betulkan kata yang salah tekan, di layar rekap
      const x = g.catatan[i]; if (g.tahap !== 'rekap' || !x) return false; x.hasil = x.hasil === 'benar' ? 'lewat' : 'benar'; return true;
    },
    lanjut() { if (g.tahap !== 'rekap') return ''; if (g.giliran + 1 >= jumlah) return (g.tahap = 'selesai'); g.giliran++; g.sisa = detik; return (g.tahap = 'siap'); },
    pemenang() { const [a, b] = g.poin; return a === b ? -1 : a > b ? 0 : 1; },
  };
  return g;
}

export function julukan(skor, target) {
  const r = skor / target; return r >= 1.3 ? 'Satu pikiran!' : r >= 1 ? 'Target tembus!' : r >= .7 ? 'Tipis banget!' : r >= .35 ? 'Lumayan kompak' : 'Masih pemanasan';
}

/*
 * HP di dahi. Angkanya 1 saat layar menghadap langit-langit, -1 saat menghadap lantai, 0 saat tegak.
 * Mengangguk = benar, mendongak = lewat. HP harus tegak lagi sebelum gerakan berikutnya dibaca.
 */
export const hadap = (beta, gamma) => Math.cos(beta * Math.PI / 180) * Math.cos(gamma * Math.PI / 180);
export function pembacaMiring() {
  let siap = false;
  return { ulang() { siap = false; }, baca(n) { if (Math.abs(n) < .4) { siap = true; return ''; } if (!siap || Math.abs(n) < .72) return ''; siap = false; return n < 0 ? 'benar' : 'lewat'; } };
}

// Isyarat penampil di depan kamera. Satuannya lebar bahu dari tengah bahu, lihat tubuh.js.
export function isyarat(o) {
  if (!o?.ada) return ''; const { l, r } = o.tangan; if (!l.ada || !r.ada) return '';
  if (l.y < -1.35 && r.y < -1.35) return 'benar';                                     // dua tangan lurus ke atas
  if (l.x < -.12 && r.x > .12 && [l, r].every(h => h.y > -.35 && h.y < 1.15)) return 'lewat'; // tangan menyilang di dada
  return '';
}
// Isyarat harus ditahan, lalu dilepas, supaya gaya sesaat tidak terbaca sebagai jawaban.
export function penahanIsyarat(lama = 1) {
  let kini = '', t = 0, kunci = false, lepas = 0;
  return {
    get kini() { return kunci ? '' : kini; }, get maju() { return kunci ? 0 : Math.min(1, t / lama); },
    ulang() { kini = ''; t = 0; kunci = true; lepas = 0; },
    langkah(x, dt) {
      if (kunci) { lepas = x ? 0 : lepas + dt; if (lepas > .25) kunci = false; return ''; }
      if (x !== kini) { t -= dt * 3; if (t <= 0 || x) { kini = x; t = 0; } return ''; } // kedipan pelacak tidak langsung mengulang hitungan
      if (!x) return ''; t += dt; if (t < lama) return ''; kunci = true; lepas = 0; t = 0; kini = ''; return x;
    },
  };
}
