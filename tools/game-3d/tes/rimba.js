//# anak-awal.js
// Jungle Run: bot memainkan mode yang diminta. Pakai: MODE=0,1,2 LEVEL=0 node chrome.mjs rimba.js
await bukaGame('jungle-run', Number(process.env.LEVEL || 0));
for (const mode of (process.env.MODE || '0,1,2,3,4,5').split(',').map(Number)) {
  const h = js(`await main(${mode}); const goal = target()[1], t0 = performance.now(), jenis = new Set(), sudah = new WeakSet(); let lewat = 0, kena = 0;
    while (target()[0] < goal && __uji.s.state === 'play' && performance.now() - t0 < 62000) {
      const s = __uji.s; if (s.pip.bonkT > .6) kena++;
      for (const o of s.things) jenis.add(o.minta || (o.kind === 'fruit' ? o.buah : o.kind + ':' + (o.rupa || 'asli')));
      const o = s.things.filter(o => o.z + (o.length || 0) > 0 && !(o.kind === 'fruit' && !o.rak)).sort((a, b) => a.z - b.z)[0];
      if (o && !sudah.has(o)) { const dtk = o.z / s.speed;
        if (o.kind === 'log' && dtk < .75) { __uji.move('ArrowUp'); sudah.add(o); }
        if (o.kind === 'vine' && dtk < .7) { __uji.move('ArrowDown'); sudah.add(o); }
        const jalur = o.rak ? o.lane : o.safe ?? (o.kind === 'rock' && s.pip.laneT === o.lane ? (o.lane + 1) % 3 : undefined);
        if (jalur !== undefined && dtk < 2 && s.pip.laneT !== jalur) { __uji.move(jalur < s.pip.laneT ? 'ArrowLeft' : 'ArrowRight'); await tidur(180); }
      }
      await tidur(25);
    }
    const a = [...target(), Math.round((performance.now() - t0) / 1000), [...jenis].join(' '), kena]; pulang(); return a;`);
  await tidur(8000); for (const n of [1, 2, 3, 4]) { await foto(`${HASIL}/rimba-${L}-m${mode}-${n}.jpg`); await tidur(1700); }
  const a = await h; cek(a[0] >= a[1] || a, `mode ${mode} tamat (${a[2]} dtk), tersandung ${a[4]}`); log('   isi:', a[3]);
}
await cekSuara();
