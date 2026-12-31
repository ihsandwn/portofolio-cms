//# awalan.js
// Sehati di PC: dua pemain menjawab bersamaan lewat keyboard, jeda, ganti soal, sampai layar akhir.
await buka('http://127.0.0.1:8124/games/sehati.html?uji'); await js(siap + `klik('[data-pilih="cara:papan"]'); klik('#main'); await tidur(600)`);
cek(await js(`const a = __sehati.g.tanya(); klik('#ganti'); await tidur(400); return a !== __sehati.g.tanya()`), 'ganti soal');
await tidur(700); await foto(HASIL + '/sehati-pc1.jpg');
cek(await js(`tekan('Escape'); tekan('KeyQ'); const x = __sehati.g.jawab[0] === null && document.body.classList.contains('jeda'); tekan('Escape'); return x`), 'jeda menahan jawaban');
cek(await js(`tekan('KeyQ'); tekan('KeyW'); await tidur(60); return __sehati.g.jawab[0] === 0 && /Raka sudah/.test(isi('#status')) && /Sari mikir/.test(isi('#status')) && new Set([...document.querySelectorAll('.opsi')].map(e => e.className + e.style.cssText)).size === 1`), 'jawaban terkunci dan tidak bocor ke layar');
await js(`tekan('KeyU'); await tunggu(() => __sehati.tahap === 'hasil'); await tidur(700)`); await foto(HASIL + '/sehati-pc2.jpg');
cek(await js(`return /Sehati!/.test(isi('#kartu')) && __sehati.g.skor === 1`), 'jawaban sama dapat poin');
await js(`klik('#lanjut'); await tidur(500); tekan('KeyE'); tekan('KeyO'); tekan('KeyI'); await tunggu(() => __sehati.tahap === 'hasil'); await tidur(400)`); cek(await js(`return __sehati.g.skor === 2`), 'tombol kedua pemain sama tidak mengubah jawaban');
await js(`klik('#lanjut'); await tidur(500); tekan('KeyR'); tekan('KeyU'); await tunggu(() => __sehati.tahap === 'hasil'); await tidur(700)`); await foto(HASIL + '/sehati-pc3.jpg');
cek(await js(`return /Belum sama/.test(isi('#kartu')) && __sehati.g.skor === 2`), 'jawaban beda tidak dapat poin');
await js(`__sehati.g.ronde = 9; klik('#lanjut'); await tidur(900)`); await foto(HASIL + '/sehati-pc4.jpg'); cek(await js(`return document.body.dataset.layar === 'akhir' && isi('#akhir-skor') === '2/10'`), 'layar akhir');
cek(await js(`klik('#lagi'); await tidur(300); return __sehati.g.skor === 0 && __sehati.tahap === 'jawab'`), 'main lagi');
