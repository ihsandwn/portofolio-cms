//# awalan.js
// Warung Berdua dengan kamera di ukuran HP. Menunggu kejadian, bukan detik, supaya laptop yang lambat tidak mengubah hasil.
await kirim('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true}); await kirim('Emulation.setTouchEmulationEnabled',{enabled:true});
await buka('http://127.0.0.1:8124/games/warung-berdua.html?uji');
await js(siap + `await import('/games/_uji-kamera.js'); window.mulai = async () => { klik('#kamera'); await tunggu(() => document.body.dataset.layar === 'main', 90000); };
  window.masak = async () => { const w = __warung.g; await tunggu(() => w.wajan.isi.length || w.saji || w.sisa <= 1, 100000); return w.wajan.isi.length + w.saji > 0; }; klik('[data-pilih="orang:2"]'); await mulai()`);
cek(await js(`return document.querySelector('#galat').textContent === '' && document.documentElement.scrollWidth <= innerWidth`), 'kamera menyala dan layar muat');
cek(await js(`return await masak()`), 'dua pemain: bahan sampai di wajan'); await foto(HASIL + '/b1.jpg');
cek(await js(`palsu.hilang = true; await tunggu(() => !document.querySelector('#hilang').hidden, 20000); await tidur(200); const s = __warung.g.sisa; await tidur(1000); return s === __warung.g.sisa`), 'waktu berhenti saat pemain hilang'); await foto(HASIL + '/b2.jpg');
cek(await js(`palsu.hilang = false; await tunggu(() => document.querySelector('#hilang').hidden, 20000); const s = __warung.g.sisa; await tunggu(() => __warung.g.sisa < s, 10000); return true`), 'waktu jalan lagi saat pemain kembali');
log('lama satu deteksi (ms)', await js(`return Math.round(__warung.kam.laju)`));
cek(await js(`klik('#jeda'); klik('#p-jeda .ke-menu'); await tidur(300); return !__warung.kam.hidup`), 'kamera mati di menu');
cek(await js(`palsu.solo = true; klik('[data-pilih="orang:1"]'); await mulai(); return await masak()`), 'satu pemain: bahan sampai di wajan'); await foto(HASIL + '/b3.jpg');
