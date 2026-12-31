//# awalan.js
// Pelacak dibuat lambat (LAMA ms tiap deteksi): pemain harus tetap terlihat, lalu tetap ketahuan kalau hilang.
await kirim('Page.addScriptToEvaluateOnNewDocument', { source: `const W = Worker, L = Array.from({ length: 33 }, (_, i) => ({ x: .5, y: .5, visibility: 1 }));
  window.Worker = class { constructor() { this.n = 2; window.pekerja = this; } terminate() {} postMessage(d) { if (d.delegate) return setTimeout(() => this.onmessage({ data: { siap: true } }), 20);
    d.gambar.close(); setTimeout(() => this.onmessage({ data: { giliran: d.giliran, t: d.t, lama: ${Number(process.env.LAMA || 2200)}, titik: [.3, .7].slice(0, this.n).map(x => L.map((q, i) => ({ ...q, x: i === 11 ? x + .06 : i === 12 ? x - .06 : x }))) } }), ${Number(process.env.LAMA || 2200)}); } };` });
await buka('http://127.0.0.1:8124/games/warung-berdua.html?uji');
await js(siap + `await import('/games/_uji-kamera.js'); klik('[data-pilih="orang:2"]'); klik('#kamera'); await tunggu(() => document.body.dataset.layar === 'main', 40000)`); cek(true, 'pemain terlihat dan game mulai');
cek(await js(`let lepas = 0; const t = performance.now(); while (performance.now() - t < 7000) { if (!document.querySelector('#hilang').hidden) lepas++; await tidur(50); } return lepas === 0 || lepas`), 'pemain tidak berkedip hilang');
cek(await js(`pekerja.n = 1; await tunggu(() => !document.querySelector('#hilang').hidden, 20000); return true`), 'pemain yang pergi tetap ketahuan');
cek(await js(`pekerja.n = 2; await tunggu(() => document.querySelector('#hilang').hidden, 20000); return true`), 'pemain kembali, game lanjut');
