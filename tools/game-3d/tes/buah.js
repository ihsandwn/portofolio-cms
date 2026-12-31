//# anak-awal.js
// Fruit Tumble: bot memainkan mode yang diminta. Pakai: MODE=0,1,2 LEVEL=0 node chrome.mjs buah.js
await bukaGame('fruit-tumble', Number(process.env.LEVEL || 0));
cek(await js(`return Object.entries(__uji.GAYA).filter(([, f]) => Math.abs(f(1)) > .01).map(([n]) => n).join() || true;`), 'semua gaya jatuh berakhir tepat di tanda');
for (const mode of (process.env.MODE || '0,1,2,3,4,5').split(',').map(Number)) {
  const h = js(`await main(${mode}); const goal = target()[1], t0 = performance.now(), jenis = new Set(); let turun = 0, pegang = 0;
    while (target()[0] < goal && __uji.s.state === 'play' && performance.now() - t0 < 62000) {
      const s = __uji.s, W = innerWidth, b = s.butterflies.find(b => !b.gone && b.p.x > 20 && b.p.x < W - 20);
      for (const it of s.items) jenis.add(it.bee || (${mode} === 4 ? it.gaya : ${mode} === 5 ? s.formasi.join('/') : it.buah));
      for (const q of s.butterflies) jenis.add('~' + q.rupa);
      const jatuh = s.items.filter(i => i.y < s.rimY && ['wiggle', 'fall'].includes(i.state)).sort((a, b) => b.y - a.y), buah = jatuh.find(i => !i.bee && !i.umpan), bahaya = jatuh.find(i => i.bee);
      if (b && ${mode} % 3 === 0 && b.t > 1.6) ptr('pointermove', b.p.x, b.p.y);
      else if (buah && !(bahaya && bahaya.y > buah.y)) ptr('pointermove', buah.start * W, innerHeight * .95);
      else if (bahaya) ptr('pointermove', bahaya.start > .5 ? W * .15 : W * .85, innerHeight * .95);
      await tidur(25);
    }
    const a = [...target(), Math.round((performance.now() - t0) / 1000), [...jenis].join(' ')]; pulang(); return a;`);
  await tidur(6200); for (const n of [1, 2, 3, 4]) { await foto(`${HASIL}/buah-${L}-m${mode}-${n}.jpg`); await tidur(1500); }
  const a = await h; cek(a[0] >= a[1] || a, `mode ${mode} tamat (${a[2]} dtk)`); log('   isi:', a[3]);
}
await cekSuara();
