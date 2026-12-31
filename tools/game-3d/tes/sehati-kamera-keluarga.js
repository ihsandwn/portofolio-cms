//# awalan.js
// Sehati Keluarga dengan kamera: pemain maju satu per satu dan memilih nama dengan tangan.
await buka('http://127.0.0.1:8124/games/sehati.html?uji'); await js(siap + PALSU + `palsu.solo = palsu.tengah = true; klik('[data-pilih="mode:keluarga"]'); klik('[data-pilih="cara:kamera"]'); klik('#main'); await tunggu(() => document.body.dataset.layar === 'main', 60000)`);
for (const [i, x, y] of [[0, -1.85, -.3], [1, -.95, -1.85], [3, 1.85, -.3], [2, .95, -1.85]]) {
  await js(`tuju = null; await tunggu(() => __sehati.tahap === 'jawab', 8000); await tidur(500); window.n0 = __sehati.g.jawab.filter(q => q !== null).length; tuju = [${x}, ${y}]; await tidur(${i === 1 ? 900 : 200})`); if (i === 1) await foto(HASIL + '/sehati-kam3.jpg');
  cek(await js(`await tunggu(() => __sehati.g.jawab.filter(q => q !== null).length > n0, 8000).catch(() => {}); const j = __sehati.g.jawab[n0]; tuju = null; return j === ${i} || 'terbaca ' + j`), `nama ke-${i + 1} terpilih`);
}
