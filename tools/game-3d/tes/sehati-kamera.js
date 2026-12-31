//# awalan.js
// Sehati Couple dengan kamera: dua pemain palsu bergaya, dan satu sempat hilang.
await buka('http://127.0.0.1:8124/games/sehati.html?uji'); await js(siap + PALSU + `klik('[data-pilih="cara:kamera"]'); klik('#main'); await tunggu(() => document.body.dataset.layar === 'main', 60000); await tidur(1500)`); await foto(HASIL + '/sehati-kam1.jpg');
cek(await js(`palsu.hilang = true; await tunggu(() => !document.querySelector('#hilang').hidden, 20000); const x = isi('#hilang'); palsu.hilang = false; await tunggu(() => document.querySelector('#hilang').hidden, 20000); return /belum terlihat/.test(x) || x`), 'pemain yang hilang diberi tahu');
for (const [a, b] of [[0, 0], [1, 2], [3, 3]]) {
  await js(`await tunggu(() => __sehati.tahap === 'gerak', 22000); mau = [${a}, ${b}]; await tidur(420)`); if (a === 1) await foto(HASIL + '/sehati-kam2.jpg');
  cek(await js(`await tunggu(() => __sehati.g.semua(), 7000).catch(() => {}); const j = __sehati.g.jawab.join(); mau = [-1, -1]; return j === '${a},${b}' || 'terbaca ' + j`), `gaya ${a} dan ${b} terbaca`);
}
log('lama satu deteksi (ms)', await js(`return Math.round(__sehati.kam.laju)`));
cek(await js(`klik('#jeda'); klik('#p-jeda .ke-menu'); await tidur(200); return !__sehati.kam.hidup`), 'kamera mati di menu');
