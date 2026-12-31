//# anak-awal.js
// Mosquito Night: bot memainkan mode yang diminta. Pakai: MODE=0,1,2 LEVEL=0 node chrome.mjs nyamuk.js
await bukaGame('mosquito-night', Number(process.env.LEVEL || 0));
for (const mode of (process.env.MODE || '0,1,2,3,4,5').split(',').map(Number)) {
  const h = js(`await main(${mode}); const goal = target()[1], t0 = performance.now(), jenis = new Set(); let gigit = 0, hati = 5, tunduk = false, geser = 0;
    const jongkok = v => { if (v !== tunduk) { __uji.move('down', v); tunduk = v; } };
    while (target()[0] < goal && __uji.s.state === 'play' && performance.now() - t0 < 62000) {
      const s = __uji.s, b = s.bugs.find(s.attacking), t = performance.now(); if (s.me.hearts < hati) gigit++; hati = s.me.hearts;
      for (const q of s.bugs) { jenis.add(q.baris || q.kind); if (q.jenis) jenis.add('!' + q.jenis); if (q.kecil) jenis.add('kecil'); }
      jongkok(!!b && b.type === 'sweep');
      if (b && b.type === 'dive' && !b.tipu && t - geser > 220) { const bahaya = [b.side, b.side2], ke = [0, -1, 1].sort((p, q) => Math.abs(p - s.me.side) - Math.abs(q - s.me.side)).find(x => !bahaya.includes(x)); if (ke !== s.me.side) { __uji.move(ke < s.me.side ? 'left' : 'right', true); geser = t; } }
      const q = s.bugs.filter(q => s.jahat(q) && !(${mode} === 1 && s.attacking(q)) && q.x > 0 && q.x < innerWidth && q.age > .7).sort((p, q) => (q.st === 'dizzy') - (p.st === 'dizzy'))[0];
      if (q && ${mode} !== 1) { ptr('pointermove', q.x, q.y); ptr('pointerdown', q.x, q.y); ptr('pointerup', q.x, q.y); }
      await tidur(${mode} === 1 ? 30 : 330);
    }
    jongkok(false); const a = [...target(), Math.round((performance.now() - t0) / 1000), [...jenis].join(' '), gigit]; pulang(); return a;`);
  await tidur(5400); for (const n of [1, 2, 3, 4]) { await foto(`${HASIL}/nyamuk-${L}-m${mode}-${n}.jpg`); await tidur(1300); }
  const a = await h; cek(a[0] >= a[1] || a, `mode ${mode} tamat (${a[2]} dtk), tergigit ${a[4]}`); log('   isi:', a[3]);
}
await cekSuara();
