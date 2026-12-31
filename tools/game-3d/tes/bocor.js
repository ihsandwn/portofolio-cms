//# awalan.js
// Mencari kebocoran: satu game dimainkan ulang berkali-kali, lalu memori, elemen, dan pendengar kejadian dibandingkan.
// Pakai: GAME=sehati node chrome.mjs bocor.js
const nama = process.env.GAME || 'sehati';
const PUTARAN = {
  'warung-berdua': ['__warung', `klik('#main'); await tunggu(() => document.body.dataset.layar === 'main'); const { g, A } = __warung;
    for (let k = 0; k < 4; k++) {
      for (const b of ['cabai', 'bawang', 'telur']) { g.siap.bahan = b; A.kejadian.terpotong(); g.siap.bahan = null; A.kejadian.oper(); A.kejadian.masuk(); await tidur(60); }
      k % 2 ? A.kejadian.saji(g.pesanan.menu) : A.kejadian.gosong(); await tidur(120);
    }
    g.sisa = .05; await tunggu(() => document.body.dataset.layar === 'akhir'); await tidur(100); klik('#p-akhir .ke-menu'); await tidur(100);`],
  sehati: ['__sehati', `klik('#main');
    for (let k = 0; k < 2; k++) { await tunggu(() => __sehati.tahap === 'jawab'); await tidur(350); tekan('KeyQ'); tekan(k ? 'KeyU' : 'KeyI'); await tunggu(() => __sehati.tahap === 'hasil'); await tidur(350); klik('#lanjut'); }
    await tidur(100); klik('#jeda'); klik('#p-jeda .ke-menu'); await tidur(100);`],
  'tebak-gaya': ['__tebak', `klik('#main'); await tidur(350); klik('#siap'); await tunggu(() => __tebak.layar === 'main');
    for (let k = 0; k < 3; k++) { await tidur(600); tekan('Space'); }
    __tebak.g.sisa = .05; await tunggu(() => __tebak.layar === 'rekap'); await tidur(900); klik('#lanjut'); await tidur(350); klik('#siap');
    await tunggu(() => __tebak.layar === 'main'); klik('#jeda'); klik('#p-jeda .ke-menu'); await tidur(100);`],
};
const [jendela, putaran] = PUTARAN[nama];
const ukur = async () => {
  await kirim('HeapProfiler.collectGarbage'); await kirim('HeapProfiler.collectGarbage');
  const m = Object.fromEntries((await kirim('Performance.getMetrics')).result.metrics.map(x => [x.name, x.value]));
  return { heapMB: +(m.JSHeapUsedSize / 1e6).toFixed(2), elemen: m.Nodes, pendengar: m.JSEventListeners, ...(await js(`const i = ${jendela}.A.p.layar.info.memory; return { geometri: i.geometries, tekstur: i.textures };`)) };
};
await kirim('Performance.enable'); await buka(`http://127.0.0.1:8124/games/${nama}.html?uji`); await js(siap);
for (let i = 0; i < 2; i++) await js(putaran); // dua putaran pemanasan
const a = await ukur(), n = 4; for (let i = 0; i < n; i++) await js(putaran); const b = await ukur();
log(nama, `sesudah 2 putaran ${JSON.stringify(a)}`); log(nama, `sesudah ${n + 2} putaran ${JSON.stringify(b)}`);
cek((b.heapMB - a.heapMB < 2 && b.elemen - a.elemen < 60 && b.pendengar - a.pendengar < 25 && b.geometri - a.geometri < 4 && b.tekstur - a.tekstur < 4) || [a, b], nama + ' tidak bocor');
