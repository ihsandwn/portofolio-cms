//# anak-awal.js
// Dance Party dengan kamera: titik tubuh tiruan menarikan semua gerakan lewat gerak.js yang asli.
await bukaGame('dance-party', 1);
await js(`
  const cv = document.createElement('canvas'); cv.width = 640; cv.height = 480; const c2 = cv.getContext('2d'); setInterval(() => c2.fillRect(0, 0, 640, 480), 40);
  navigator.mediaDevices.getUserMedia = async () => cv.captureStream(25);
  window.gaya = null; const kini = {x:0, y:0, lx:.64, ly:.75, rx:.36, ry:.75};
  const POSE = {left:{x:.14}, right:{x:-.14}, down:{y:.17}, up:{lx:.62, ly:.14, rx:.38, ry:.14}, tepuk:{lx:.52, ly:.55, rx:.48, ry:.55}, sayap:{lx:.8, ly:.45, rx:.2, ry:.45}, satuKiri:{ly:.14}, satuKanan:{ry:.14}};
  window.Worker = class {
    terminate() { this.mati = true; }
    async postMessage(d) {
      if (d.delegate) return this.onmessage({data:{siap:true}});
      d.gambar.close(); await tidur(30);
      if (this.mati) return;
      const mau = {x:0, y:0, lx:.64, ly:.75, rx:.36, ry:.75, ...POSE[gaya]}; for (const k in kini) kini[k] += (mau[k] - kini[k]) * .45;
      const L = Array.from({length:33}, () => ({x:.5, y:.5, visibility:0})), p = (i, x, y) => L[i] = {x:x + kini.x + (Math.random() - .5) * .006, y:y + kini.y + (Math.random() - .5) * .006, visibility:.95};
      p(0, .5, .3); p(11, .6, .45); p(12, .4, .45); p(15, kini.lx, kini.ly); p(16, kini.rx, kini.ry); p(19, kini.lx, kini.ly); p(20, kini.rx, kini.ry);
      this.onmessage({data:{titik:[L], t:d.t, giliran:d.giliran, lama:30}});
    }
  };`);
for (const mode of [5, 3, 4]) {
  const a = await js(`document.querySelectorAll('#choices button')[${mode}].click(); document.querySelector('#camBtn').click(); await tunggu(() => __uji.s.state === 'play', 15000);
    const kena = {}, lewat = {}, dilihat = new Set(), t0 = performance.now();
    while (__uji.s.state === 'play' && performance.now() - t0 < 19000) {
      const p = __uji.pos(), n = __uji.s.notes.find(n => !n.contoh && !n.diam && p > n.t - .16 && p < n.t + .3); gaya = n ? n.need : null;
      for (const q of __uji.s.notes) if (q.status && !dilihat.has(q)) { dilihat.add(q); const o = q.status > 0 ? kena : lewat; o[q.need] = (o[q.need] || 0) + 1; }
      await tidur(10);
    } gaya = null; pulang(); return [kena, lewat];`);
  const j = o => Object.values(o).reduce((x, y) => x + y, 0), k = j(a[0]), l = j(a[1]);
  cek(k / (k + l) >= .9 || a, `kamera mode ${mode}: ${k} kena, ${l} lewat ${JSON.stringify(a)}`);
}
