//# awalan.js
// Tebak Gaya dengan kamera: satu pemain palsu bergaya, memberi isyarat benar dan lewat, dan memulai giliran dari jauh.
await buka('http://127.0.0.1:8124/games/tebak-gaya.html?uji');
await js(siap + `await import('/games/_uji-kamera.js'); palsu.solo = palsu.tengah = true; window.gaya = 'santai';
const G = { santai: [-.8, 1.7, .8, 1.7], atas: [-.55, -2.05, .55, -2.05], silang: [.35, .35, -.35, .35], burung: [-1.6, .1, 1.6, .1] };
palsu.atur = taruh => { const g = G[gaya]; taruh('siap', 'r', g[0], g[1]); taruh('siap', 'l', g[2], g[3]); };
klik('[data-pilih="cara:kamera"]'); klik('#main'); await tunggu(() => window.__tebak?.layar === 'siap', 25000)`); await foto(HASIL + '/tebak-kam0.jpg');
cek(await js(`await tidur(1500); gaya = 'atas'; await tunggu(() => __tebak.layar === 'hitung', 6000).catch(() => {}); gaya = 'santai'; return __tebak.layar === 'hitung' || __tebak.layar`), 'giliran dimulai dengan dua tangan');
await js(`await tunggu(() => __tebak.layar === 'main'); gaya = 'burung'; await tidur(2300)`); await foto(HASIL + '/tebak-kam1.jpg'); cek(await js(`return __tebak.g.skor === 0 && __tebak.g.lewat === 3`), 'gaya biasa tidak terbaca sebagai isyarat');
await js(`gaya = 'atas'; await tidur(900)`); await foto(HASIL + '/tebak-kam2.jpg'); cek(await js(`await tunggu(() => __tebak.g.skor === 1, 5000).catch(() => {}); await tidur(1800); const n = __tebak.g.skor; gaya = 'santai'; return n === 1 || n`), 'dua tangan ke atas = benar, sekali saja');
cek(await js(`await tidur(900); gaya = 'silang'; await tunggu(() => __tebak.g.lewat === 2, 5000).catch(() => {}); gaya = 'santai'; return __tebak.g.lewat === 2 || [__tebak.g.lewat, __tebak.kam.orang[0].tangan]`), 'tangan menyilang = lewat');
cek(await js(`return __tebak.foto.isi.length === 1 && __tebak.foto.isi[0].c.width === 320`), 'foto gaya tersimpan untuk album'); log('lama satu deteksi (ms)', await js(`return Math.round(__tebak.kam.laju)`));
cek(await js(`__tebak.g.giliran = 3; __tebak.g.sisa = .2; __tebak.g.riwayat[3] = __tebak.g.riwayat[0]; await tunggu(() => __tebak.layar === 'rekap'); await tidur(1400); gaya = 'atas'; await tunggu(() => __tebak.layar === 'akhir', 6000).catch(() => {}); await tidur(800); return __tebak.layar === 'akhir' && !__tebak.kam.hidup && document.querySelectorAll('#album figure').length === 1`), 'rekap dilanjutkan dengan tangan, kamera mati di akhir'); await foto(HASIL + '/tebak-kam3.jpg');
cek(await js(`let nama = ''; const asli = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { nama = this.download + ' ' + this.href.slice(0, 5); }; klik('#simpan'); await tidur(600); HTMLAnchorElement.prototype.click = asli; return nama === 'tebak-gaya.jpg blob:' || nama`), 'album bisa disimpan');
