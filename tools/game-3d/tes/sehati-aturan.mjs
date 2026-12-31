import { couple, keluarga, bacaGaya, letakNama, penahan, JANGKAU, julukan } from '../../../public/games/sehati-aturan.js';
import { SOAL_COUPLE, SOAL_KELUARGA } from '../../../public/games/sehati-soal.js';
import assert from 'node:assert/strict';

// isi soal
assert(SOAL_COUPLE.length >= 40 && SOAL_KELUARGA.length >= 36);
for (const s of SOAL_COUPLE) { assert.equal(s.pilihan.length, 4, s.tanya); assert.equal(new Set(s.pilihan).size, 4, s.tanya); assert(s.tanya.includes('{a}'), s.tanya); for (const p of s.pilihan) assert(p.length <= 18, p); }
assert.equal(new Set([...SOAL_COUPLE, ...SOAL_KELUARGA].map(s => s.tanya)).size, SOAL_COUPLE.length + SOAL_KELUARGA.length); assert.equal(new Set(SOAL_KELUARGA.map(s => s.gelar)).size, SOAL_KELUARGA.length);

// couple: cocok, tidak cocok, jawaban terkunci, bergantian
let g = couple(['Raka', 'Sari']); assert(g.tanya().includes('Raka')); assert.equal(g.buka(), null); assert.equal(g.lanjut(), null);
assert.equal(g.ganti(), 'ganti'); assert.equal(g.pilih(0, 4), null); assert.equal(g.pilih(0, 2), 'simpan'); assert.equal(g.pilih(0, 1), null); assert.equal(g.ganti(), null); assert.equal(g.buka(), null);
g.pilih(1, 2); assert(g.buka().cocok); assert.equal(g.buka(), null); assert.equal(g.skor, 1); assert.deepEqual(g.tebakan, [0, 1]); assert.equal(g.lanjut(), 'lanjut');
assert.equal(g.subjek(), 1); assert(g.tanya().includes('Sari')); g.pilih(0, 0); g.pilih(1, 3); assert(!g.buka().cocok); assert.equal(g.beruntun, 0); assert.equal(g.terbaik, 1);
for (let k = 0; k < 40; k++) { g = couple(['A', 'B']); const lihat = new Set(); let n = 0; do { assert(!lihat.has(g.tanya())); lihat.add(g.soal); g.pilih(0, 1); g.pilih(1, 1); g.buka(); n++; } while (g.lanjut() === 'lanjut'); assert.equal(n, 10); assert.equal(g.skor, 10); assert.equal(lihat.size, 10); assert.equal(g.pilih(0, 1), null); }
g = couple(['A', 'B']); const awal = g.soal; for (let i = 0; i < SOAL_COUPLE.length; i++) assert.equal(g.ganti(), 'ganti'); assert.equal(g.soal, awal);
// Mengganti soal terus-menerus tidak boleh membuat ronde berikutnya kosong.
g.pilih(0, 0); g.pilih(1, 0); g.buka(); assert.equal(g.lanjut(), 'lanjut'); assert(g.soal, 'soal habis');

// keluarga: mayoritas, seri, semua beda, poin
g = keluarga(['Ayah', 'Ibu', 'Dina', 'Budi']); assert.equal(g.giliran(), 0); [2, 2, 0, 2].forEach((x, i) => g.pilih(i, x)); assert.equal(g.giliran(), -1);
let h = g.buka(); assert.deepEqual([h.terpilih, h.dapat, h.suara, h.cocok], [[2], [0, 1, 3], [1, 0, 3, 0], false]); assert.equal(g.gelar[2].length, 1); g.lanjut();
[0, 0, 1, 1].forEach((x, i) => g.pilih(i, x)); h = g.buka(); assert.deepEqual([h.terpilih, h.dapat], [[0, 1], [0, 1, 2, 3]]); g.lanjut();
[0, 1, 2, 3].forEach((x, i) => g.pilih(i, x)); h = g.buka(); assert(!h.kompak); assert.deepEqual([h.terpilih, h.dapat], [[], []]); assert.deepEqual(g.juara(), [0, 1, 3]); g.lanjut();
[1, 1, 1, 1].forEach((x, i) => g.pilih(i, x)); assert(g.buka().cocok);

// gaya kamera
const o = (kiri, kanan) => ({ ada: true, tangan: { r: { ada: !!kiri, x: kiri?.[0], y: kiri?.[1] }, l: { ada: !!kanan, x: kanan?.[0], y: kanan?.[1] } } });
assert.deepEqual([o([-.8, -1.3], [.7, 1.8]), o([-.7, 1.8], [.8, -1.3]), o([-.6, -1.6], [.6, -1.6]), o([-.2, .4], [.2, .4]), o([-.7, 1.8], [.7, 1.8]), o([-1.9, 0], [1.9, 0]), o([-.8, -1.3], null)].map(bacaGaya), [0, 1, 2, 3, -1, -1, 0]); assert.equal(bacaGaya({ ada: false }), -1);
for (const k of [3, 4, 5, 6]) { const L = letakNama(k); assert.equal(L.length, k); L.forEach((a, i) => L.forEach((b, j) => { if (i < j) assert(Math.hypot(a[0] - b[0], a[1] - b[1]) > JANGKAU * 2, `${k}: ${i} dan ${j} bertumpuk`); })); }
const t = penahan(.5); assert.equal(t.langkah(1, .1), -1); assert.equal(t.langkah(1, .3), -1); assert.equal(t.langkah(2, .3), -1); assert.equal(t.langkah(2, .3), -1); assert.equal(t.langkah(2, .3), 2);
assert.equal(new Set([0, 3, 5, 7, 10].map(x => julukan(x, 10))).size, 5);
console.log('aturan Sehati lolos');
