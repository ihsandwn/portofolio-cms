// Aturan Tebak Gaya: giliran, poin, kata, HP di dahi, dan isyarat kamera.
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const A = await import('../../../public/games/tebak-aturan.js'), { KATA, pilihKata } = await import('../../../public/games/tebak-kata.js'), { CONTOH } = await import('../../../public/games/tebak-contoh.js');
const klip = JSON.parse(readFileSync(new URL('../../../public/games/aset-1/tokoh/gaya.json', import.meta.url))).klip;

// Kata: tidak ada yang kembar, semua punya contoh yang gerak dasarnya ada, dan angkanya wajar sepanjang 20 detik.
assert.equal(new Set(KATA.map(k => k.kata.toLowerCase())).size, KATA.length); assert(pilihKata(true).length >= 45 && KATA.length >= 90); assert(KATA.every(k => k.kata.length <= 22 && k.kategori));
for (const { kata, gaya } of KATA) {
  const c = CONTOH[gaya]; assert(c, 'tanpa contoh: ' + kata); assert(klip[c.k], `gerak ${c.k} tidak ada (${kata})`);
  for (let t = 0; t < 20; t += .09) { const p = c.f(t); for (const s of 'lr') if (p[s]) { const { x, y, z } = p[s]; assert([x, y, z].every(Number.isFinite) && Math.hypot(x, y, z) < 1.7 && z > -.2, `${kata} ${s} ${t}`); assert(p[s].jari !== p[s].telapak, kata); } }
}
assert.deepEqual(Object.keys(CONTOH).filter(n => !KATA.some(k => k.gaya === n)), [], 'contoh yang tidak dipakai');

// Couple: empat giliran, target bersama, lewat dibatasi tiga.
let g = A.permainan({ mode: 'couple', nama: ['A', 'B'], kata: KATA, mudah: true, detik: 10 }); const keluar = [];
assert(!g.benar() && !g.lewati() && g.lanjut() === ''); assert(g.mulai() && !g.mulai()); keluar.push(g.kata);
for (let i = 0; i < 5; i++) { g.benar(); keluar.push(g.kata); } assert(g.lewati() && g.lewati() && g.lewati() && !g.lewati()); assert.equal(g.skor, 5);
assert(!g.langkah(9.9) && g.langkah(.2) && !g.langkah(1) && g.tahap === 'rekap'); assert.equal(g.catatan.length, 9); assert(!g.benar());
assert(g.ubah(8) && g.skor === 6 && g.ubah(8) && g.skor === 5 && !g.ubah(99)); assert.equal(g.lanjut(), 'siap'); assert.equal(g.pemain, 1); assert.equal(g.lewat, 0); g.mulai(); assert.equal(g.lewat, 3); assert.equal(g.sisa, 10);
for (let i = 0; i < 2; i++) { g.langkah(99); g.lanjut(); g.mulai(); } g.langkah(99); assert.equal(g.lanjut(), 'selesai'); assert(!g.mulai());
assert.equal(new Set(keluar.map(k => k.kata)).size, keluar.length);

// Keluarga: enam giliran bergantian, seri diakui, kata tidak berulang sebelum habis.
g = A.permainan({ mode: 'keluarga', nama: ['X', 'Y'], kata: KATA.slice(0, 8), detik: 1 }); let semua = [];
for (let i = 0; i < 6; i++) { assert.equal(g.pemain, i % 2); g.mulai(); for (let n = 0; n < (i % 2 ? 2 : 3); n++) { semua.push(g.kata.kata); g.benar(); } semua.push(g.kata.kata); g.langkah(2); g.lanjut(); }
assert.deepEqual(g.poin, [9, 6]); assert.equal(g.pemenang(), 0); assert.equal(new Set(semua.slice(0, 8)).size, 8);
g = A.permainan({ mode: 'keluarga', nama: ['X', 'Y'], kata: KATA }); assert.equal(g.pemenang(), -1);
assert.equal(A.julukan(24, 24), 'Target tembus!');

// HP di dahi: tegak rebah = 0, mengangguk = benar, mendongak = lewat, dan harus tegak lagi.
const m = A.pembacaMiring(); assert(Math.abs(A.hadap(0, 90)) < .01 && Math.abs(A.hadap(90, 0)) < .01); assert(A.hadap(0, 0) > .99 && A.hadap(180, 0) < -.99);
assert.equal(m.baca(-.9), ''); m.baca(0); assert.equal(m.baca(-.5), ''); assert.equal(m.baca(-.8), 'benar'); assert.equal(m.baca(-.9), ''); assert.equal(m.baca(.9), ''); m.baca(.1); assert.equal(m.baca(.8), 'lewat');

// Isyarat kamera: ditahan satu detik, dilepas dulu sebelum yang berikutnya, gaya biasa tidak terbaca.
const o = (lx, ly, rx, ry) => ({ ada: true, tangan: { l: { ada: true, x: lx, y: ly }, r: { ada: true, x: rx, y: ry } } });
assert.equal(A.isyarat(o(.6, -1.8, -.6, -1.8)), 'benar'); assert.equal(A.isyarat(o(-.4, .3, .4, .3)), 'lewat'); assert.equal(A.isyarat(o(.8, 1.8, -.8, 1.8)), ''); assert.equal(A.isyarat(o(.3, -1, -.3, -1)), ''); assert.equal(A.isyarat({ ada: false }), '');
const p = A.penahanIsyarat(1), tahan = (x, s) => { let h = ''; for (let i = 0; i < s * 50; i++) h = p.langkah(x, .02) || h; return h; };
assert.equal(tahan('benar', .8), ''); assert.equal(tahan('', .5), ''); assert.equal(tahan('benar', 1.1), 'benar'); assert.equal(tahan('benar', 5), ''); assert.equal(tahan('', .4), ''); assert.equal(tahan('lewat', 1.1), 'lewat');
tahan('', .4); for (let i = 0; i < 30; i++) p.langkah('benar', .02); p.langkah('', .04); let h = ''; for (let i = 0; i < 30; i++) h = p.langkah('benar', .02) || h; assert.equal(h, 'benar', 'kedipan sesaat tidak mengulang hitungan');
p.ulang(); assert.equal(tahan('benar', 3), '', 'isyarat lama tidak terbawa ke tahap baru');
console.log('aturan Tebak Gaya lolos,', KATA.length, 'kata');
