//# anak-awal.js
// Beach Rally: bot memainkan mode yang diminta. Pakai: MODE=0,1,2 LEVEL=0 node chrome.mjs pantai.js
await bukaGame('beach-rally', Number(process.env.LEVEL || 0));
for (const mode of (process.env.MODE || '0,1,2,3,4,5').split(',').map(Number)) {
  const h = js(`await main(${mode}); const goal = target()[1], t0 = performance.now(), jenis = new Set(); let salah = 0, m0 = 0, i = 0;
    while (target()[0] < goal && __uji.s.state === 'play' && performance.now() - t0 < 62000) {
      const {ball, target: q, pola, misses} = __uji.s; if (misses > m0) salah++; m0 = misses;
      if (q) { jenis.add(${mode} === 1 ? pola[0] : ${mode} === 3 ? q.lintas : q.aba || (q.skip ? '-' : '+') + q.rupa);
        if (q.skip) ptr('pointermove', innerWidth * (q.tx < .5 ? .95 : .05), innerHeight * .95);
        else { i++; const goyang = q.green || ball.u > .75 ? (${mode} === 4 ? Math.sin(performance.now() / 64) * Math.min(innerWidth, innerHeight) * .2 : (i % 2 ? 1 : -1) * innerWidth * .045) : 0; ptr('pointermove', q.x + goyang, q.y); if (q.green && ${mode} === 5) { ptr('pointerdown', q.x, q.y); ptr('pointerup', q.x, q.y); } } }
      await tidur(25);
    }
    const a = [...target(), Math.round((performance.now() - t0) / 1000), [...jenis].join(' '), salah]; pulang(); return a;`);
  await tidur(5600); for (const n of [1, 2, 3, 4]) { await foto(`${HASIL}/pantai-${L}-m${mode}-${n}.jpg`); await tidur(1900); }
  const a = await h; cek(a[0] >= a[1] || a, `mode ${mode} tamat (${a[2]} dtk), meleset ${a[4]}`); log('   isi:', a[3]);
}
await cekSuara();
