//# awalan.js
// Sehati di HP: jawaban bergantian, mode Couple lalu Keluarga dengan enam pemain. Dijalankan tegak dan rebah.
const L = +process.argv[3], T = +process.argv[4], nm = HASIL + '/sehati-' + (T > L ? 'tegak' : 'rebah');
await kirim('Emulation.setDeviceMetricsOverride', { width: L, height: T, deviceScaleFactor: 2, mobile: true }); await kirim('Emulation.setTouchEmulationEnabled', { enabled: true });
await buka('http://127.0.0.1:8124/games/sehati.html?uji'); await js(siap); log('cara bawaan', await js(`return document.querySelector('[data-pilih^="cara"][aria-pressed=true]').textContent`));
await js(`klik('[data-pilih="cara:oper"]')`); await foto(nm + '0.jpg'); await js(`klik('#main'); await tidur(1500)`); await foto(nm + '1.jpg');
cek(await js(`klik('#lanjut'); document.querySelectorAll('.opsi')[0].click(); return __sehati.g.jawab.every(x => x === null)`), 'ketukan ganda tidak ikut memilih');
await tidur(900); await foto(nm + '2.jpg'); cek(kosong(await js(`return luber()`)), 'soal muat di layar');
cek(await js(`document.querySelectorAll('.opsi')[2].click(); await tidur(400); return __sehati.tahap === 'oper' && /Sari/.test(isi('#kartu')) && !document.querySelector('#tanya').getClientRects().length`), 'layar penutup untuk pemain kedua');
await js(`klik('#lanjut'); await tidur(400); document.querySelectorAll('.opsi')[1].click(); await tidur(400); klik('#lanjut'); await tunggu(() => __sehati.tahap === 'hasil'); await tidur(900)`); await foto(nm + '3.jpg'); cek(kosong(await js(`return luber()`)), 'hasil muat di layar');

// Keluarga, enam orang
cek(await js(`klik('#jeda'); klik('#p-jeda .ke-menu'); klik('[data-pilih="mode:keluarga"]'); klik('#tambah'); klik('#main'); await tidur(100); return document.body.dataset.layar === 'menu' && /Isi dulu/.test(isi('#galat'))`), 'nama kosong ditolak');
cek(await js(`const ketik = (i, v) => { const x = document.querySelectorAll('#nama input')[i]; x.value = v; x.dispatchEvent(new Event('input', { bubbles: true })); }; ketik(4, ' ayah '); klik('#main'); const sama = /nama yang sama/.test(isi('#galat')); ketik(4, 'Nenek'); klik('#tambah'); ketik(5, '<b>Kakek</b>'); return sama && !document.querySelector('#tambah')`), 'nama kembar ditolak, paling banyak enam');
await foto(nm + '4.jpg'); await js(`klik('#main'); await tidur(400); klik('#lanjut'); await tidur(900)`); await foto(nm + '5.jpg'); cek(kosong(await js(`return luber()`)), 'enam nama muat di layar');
await js(`const { SOAL_KELUARGA } = await import('./sehati-soal.js'); __sehati.g.soal = SOAL_KELUARGA.reduce((a, b) => ((a.tanya + a.gelar).length > (b.tanya + b.gelar).length ? a : b)); // soal terpanjang
for (const x of [3, 3, 0, 3, 5, 3]) { if (__sehati.tahap === 'oper') { klik('#lanjut'); await tidur(380); } document.querySelectorAll('.opsi')[x].click(); await tidur(380); } klik('#lanjut'); await tunggu(() => __sehati.tahap === 'hasil'); await tidur(900)`);
await foto(nm + '6.jpg'); cek(kosong(await js(`return luber()`)), 'hasil suara muat di layar'); cek(await js(`return __sehati.g.poin.join() === '1,1,0,1,0,1' && !document.querySelector('#suara-daftar b')`), 'poin untuk suara terbanyak, nama tidak dibaca sebagai HTML');
await js(`__sehati.g.ronde = 7; klik('#lanjut'); await tidur(900)`); await foto(nm + '7.jpg'); cek(await js(`return /paling kompak/.test(isi('#akhir-judul')) && document.querySelectorAll('#akhir-daftar li').length === 6 && document.documentElement.scrollWidth <= innerWidth`), 'layar akhir keluarga');
