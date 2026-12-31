//# anak-awal.js
// Bubble Garden: bot memainkan enam mode memakai pointer. Pakai: LEVEL=0 node chrome.mjs gelembung.js
await bukaGame('bubble-garden', Number(process.env.LEVEL || 0));
const isi = {};
for (const mode of (process.env.MODE || '0,1,2,3,4,5').split(',').map(Number)) {
  const h = js(`await main(${mode}); const goal = target()[1], t0 = performance.now(), jenis = new Set(); let selesai = 0, akhir = 0, terakhir = null;
    while (target()[0] < goal && __uji.s.state === 'play' && performance.now() - t0 < 85000) {
      const s = __uji.s, hidup = s.bubbles.filter(b => b.age > .3);
      for (const b of s.bubbles) jenis.add(${mode} === 0 ? b.jenis : ${mode} === 1 ? s.tugas : ${mode} === 2 ? s.tugas : ${mode} === 3 ? b.gerak + b.hewan : ${mode} === 4 ? b.ikon : Math.round(b.x0 / innerWidth * 9));
      const b = hidup.find(b => b === terakhir && ${mode} === 3) || hidup.find(b => b.num ? b.num === s.next : ${mode} === 4 ? b.ikon === s.kembar : ${mode} === 5 ? s.green : true);
      terakhir = b; if (b) ptr('pointermove', b.x, b.y); else ptr('pointermove', 4, innerHeight - 4);
      await tidur(${mode} === 3 ? 16 : 90);
    }
    const a = [...target(), Math.round((performance.now() - t0) / 1000), [...jenis].filter(x => x !== undefined).join(' | ')]; pulang(); return a;`);
  await tidur(7500); for (const n of [1, 2, 3, 4]) { await foto(`${HASIL}/gelembung-${L}-m${mode}-${n}.jpg`); await tidur(900); }
  const a = await h; cek(a[0] >= a[1] || a, `mode ${mode} tamat (${a[2]} dtk)`); log('   isi:', a[3]);
}
await cekSuara();
