//# anak-awal.js
// Dance Party: bot memainkan mode yang diminta. Pakai: MODE=0,1,2 LEVEL=0 node chrome.mjs joget.js
await bukaGame('dance-party', Number(process.env.LEVEL || 0));
if (L < 600) await js(`document.body.classList.add('sentuh');`);
for (const mode of (process.env.MODE || '0,1,2,3,4,5').split(',').map(Number)) {
  const h = js(`const urut = []; for (let i = 0; i < 2; i++) { await main(${mode}); urut.push(__uji.s.notes.slice(0, 14).map(n => n.show).join(' ')); if (!i) pulang(); }
    const goal = target()[1], t0 = performance.now(); let salah = 0; const sudah = new Set();
    while (target()[0] < goal && __uji.s.state === 'play' && performance.now() - t0 < 64000) {
      const p = __uji.pos(); for (const n of __uji.s.notes) { if (n.contoh || n.diam || n.status || sudah.has(n) || p < n.t - .015) continue; sudah.add(n); __uji.move(n.need, true); setTimeout(() => __uji.move(n.need, false), 160); }
      await tidur(12);
    }
    const a = [...target(), Math.round((performance.now() - t0) / 1000), urut[0] !== urut[1], urut[1], new Set(__uji.s.notes.map(n => n.show)).size]; pulang(); return a;`);
  await tidur(14500); for (const n of [1, 2, 3, 4]) { await foto(`${HASIL}/joget-${L}-m${mode}-${n}.jpg`); await tidur(1250); }
  const a = await h; cek(a[0] >= a[1] || a, `mode ${mode} tamat (${a[2]} dtk), ${a[5]} macam kartu`); cek(a[3], 'koreografi berbeda di ronde berikutnya'); log('   isi:', a[4]);
}
await cekSuara();
