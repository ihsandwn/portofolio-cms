//# anak-awal.js
// Avatar dari csp.mjs menggantikan webcam. Pelacak dan animasi game tetap asli.
await bukaGame('jungle-run');
await js(`
  await import('/games/_uji-kamera.js');
  palsu.solo = palsu.tengah = true;
  window.galat = [];
  addEventListener('error', e => galat.push(e.message));
  addEventListener('unhandledrejection', e => galat.push(String(e.reason)));
  window.jeda = {};
  const tahap = () => __uji.s.state === 'menu' ? document.querySelector('#camLabel').textContent : __uji.s.state;
  let lalu = performance.now();
  function ukur() {
    const t = performance.now(), nama = tahap();
    jeda[nama] = Math.max(jeda[nama] || 0, Math.round(t - lalu));
    lalu = t;
    if (__uji.s.state !== 'play') requestAnimationFrame(ukur);
  }
  document.querySelector('#camBtn').click();
  ukur();
  await tunggu(() => galat.length || __uji.s.state === 'play' || document.querySelector('#startMsg').textContent, 65000);
  if (galat.length || __uji.s.state !== 'play') throw Error(galat[0] || document.querySelector('#startMsg').textContent);
`);
log('Jeda terlama per tahap (ms)', await js('return jeda'));
cek(await js(`const awal = __uji.s.pip.run; await tidur(1200); return __uji.s.state === 'play' && __uji.s.pip.run > awal + .5;`), 'Pip terus berlari saat kamera aktif');
cek(await js(`const stream = document.querySelector('#cam').srcObject;
  await tunggu(() => __uji.s.state === 'end', 100000);
  return !stream.active && !document.querySelector('#cam').srcObject;`), 'kamera dilepas di akhir ronde');
cek(await js(`document.querySelector('#againBtn').click(); await tunggu(() => __uji.s.state === 'play', 30000);
  return galat.length ? galat : true;`), 'bisa main lagi tanpa galat saat berganti layar');
cek(await js(`const stream = document.querySelector('#cam').srcObject; pulang(); return !!stream && !stream.active;`), 'kamera dilepas saat kembali ke menu');
