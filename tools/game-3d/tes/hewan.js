//# anak-awal.js
// Copy the Animal: pose tiap hewan, keragaman tantangan, dan semua mode dimainkan bot. Pakai: LEVEL=0 node chrome.mjs hewan.js
await bukaGame('copy-the-animal', Number(process.env.LEVEL || 0));
// 1. Titik badan tiruan dibuat dari pose gambar, lalu dinilai aturan kamera untuk semua hewan.
const m = await js(`const {check, kid, ANIMALS, poseFor, AKSI} = __uji, LEN = .8, sw = .16;
  const buat = (kind, dir, rasio) => {
    const P = poseFor(kind, dir), L = Array.from({length: 33}, () => ({x: .5, y: .5, visibility: 1})), t = P.tilt || 0, turun = (P.crouch ? 1 : 0) * sw * 1.1;
    // cermin: kiri pemain ada di kanan gambar kamera
    const at = (i, x, y) => { const rx = x * Math.cos(t) - (y - 1.9) * Math.sin(t), ry = x * Math.sin(t) + (y - 1.9) * Math.cos(t) + 1.9; L[i] = {x: .5 - rx * sw, y: .3 + (ry * sw + turun) * rasio, visibility: 1}; };
    const tangan = (e, w, s, a) => { const x = s * .5, ex = x + s * Math.sin(a[0]) * LEN, ey = Math.cos(a[0]) * LEN; at(e, ex, ey); at(w, ex + s * Math.sin(a[1]) * LEN, ey + Math.cos(a[1]) * LEN); };
    at(0, 0, -.75); at(11, -.5, 0); at(12, .5, 0); tangan(13, 15, -1, P.la); tangan(14, 16, 1, P.ra); at(23, -.35, 1.6); at(24, .35, 1.6);
    const lebar = kind === 'star' ? .95 : .3; at(25, -lebar * .7, 2.4); at(26, lebar * .7, P.lift ? 2 : 2.4); at(27, -lebar, 3.2); at(28, lebar, P.lift ? 2.5 : 3.2);
    return L;
  };
  const hasil = {}; kid.baseY = .3; kid.sw0 = sw;
  for (const rasio of [4 / 3, 3 / 4]) for (const a of ANIMALS) {
    if (a.pose === 'jump') continue;
    kid.rasio = rasio; const L = buat(a.pose, 0, rasio), h = hasil[a.name] ??= {gagal: [], lain: []};
    if (!check(a.pose, L)) h.gagal.push(rasio.toFixed(2));
    for (const b of ANIMALS) if (b !== a && b.pose !== 'jump' && check(b.pose, L) && !h.lain.includes(b.name)) h.lain.push(b.name);
  }
  kid.rasio = 4 / 3; const berdiri = ANIMALS.filter(a => a.pose !== 'jump' && check(a.pose, buat('stand', 0, 4 / 3))).map(a => a.name), arah = [];
  for (const k of ['oneUp', 'tilt', 'cheek', 'trunk', 'swan']) for (const d of [-1, 1]) { const L = buat(k, d, 4 / 3); if (!check(k, L, d) || check(k, L, -d)) arah.push(k + d); }
  const aksi = AKSI.filter(a => a[1][0] !== 'jump').filter(([, a, b]) => { const x = buat(a[0], a[1], 4 / 3), y = buat(b[0], b[1], 4 / 3); return !check(a[0], x, a[1]) || !check(b[0], y, b[1]) || check(b[0], x, b[1]) || check(a[0], y, a[1]); }).map(a => a[0]);
  return {hasil, berdiri, arah, aksi, n: ANIMALS.length};`);
const salah = Object.entries(m.hasil).filter(([, h]) => h.gagal.length).map(([n, h]) => n + ' ' + h.gagal);
cek(!salah.length || salah, `${m.n} hewan, posenya dikenali dari titik badan`);
for (const [n, h] of Object.entries(m.hasil)) if (h.lain.length) log('  pose', n, 'juga cocok untuk', h.lain.join(', '));
cek(!m.berdiri.length || m.berdiri, 'berdiri tegak tidak dihitung sebagai pose');
cek(!m.arah.length || m.arah, 'kiri dan kanan dibedakan'); cek(!m.aksi.length || m.aksi, 'dua langkah tiap aksi saling berbeda');
// 2. Keragaman isi antar ronde
const r = await js(`const out = {};
  for (let mode = 0; mode < 6; mode++) { out[mode] = []; for (let k = 0; k < 2; k++) { await main(mode); out[mode].push(__uji.s.list.map(j => j.act ? j.act[0] : j.seq ? j.seq.map(a => a.name).join('>') : j.a.name + (j.dir || ''))); pulang(); } }
  return out;`);
for (const [k, v] of Object.entries(r)) {
  const beda = new Set(v.flat().flatMap(x => x.split('>'))).size;
  log('  mode', k, 'isi berbeda', beda, '| ronde 1:', v[0].join(' '));
  cek(!v.some(l => l.some((x, i) => i && x === l[i - 1])) || v, 'mode ' + k + ' tidak mengulang berurutan');
  cek(beda >= (k === '5' ? 5 : 7) || beda, 'mode ' + k + ' isinya beragam dalam 2 ronde');
}
// 3. Bot memainkan tiap mode sampai target tercapai
for (const mode of (process.env.MODE || '0,1,2,3,4,5').split(',').map(Number)) {
  const h = js(`await main(${mode}); let turun = null; const lepas = () => { if (turun !== null) key(turun, false); turun = null; }, tekan = k => { if (turun !== k) { lepas(); key(k); turun = k; } };
    const t0 = performance.now(), goal = target()[1];
    while (__uji.s.got < goal && __uji.s.state === 'play' && performance.now() - t0 < 60000) {
      const s = __uji.s;
      if (s.phase !== 'copy') lepas();
      else if (${mode} === 1) s.lean > .2 ? tekan('ArrowLeft') : s.lean < -.2 ? tekan('ArrowRight') : lepas();
      else if (${mode} === 0) tekan(' ');
      else if (${mode} === 5) tekan(s.want < 0 ? 'ArrowLeft' : 'ArrowRight');
      else { lepas(); await tidur(250); if (__uji.s.phase === 'copy') tekan(__uji.s.want < 0 ? 'ArrowLeft' : 'ArrowRight'); }
      await tidur(40);
    }
    lepas(); const a = [__uji.s.got, goal, Math.round((performance.now() - t0) / 1000), target()]; pulang(); return a;`);
  await tidur(5400); for (const n of [1, 2, 3, 4]) { await foto(`${HASIL}/hewan-${L}-m${mode}-${n}.jpg`); await tidur(900); }
  const a = await h; cek(a[0] >= a[1] && a[3][0] === a[3][1] || a, `mode ${mode} tamat (${a[2]} dtk)`);
}
await cekSuara();
