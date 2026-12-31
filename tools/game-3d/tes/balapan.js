//# awalan.js
// Mencari race condition: kamera dibuka dan ditutup beruntun, kunci layar datang terlambat, menu diubah saat kamera dibuka, kamera dicabut.
const KUNCI = lama => `window.kunci = []; Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => {
  await tidur(${lama}); const k = new EventTarget(); k.lepas = false; k.release = async () => { k.lepas = true; k.dispatchEvent(new Event('release')); }; kunci.push(k); return k; } } });`;

await buka('http://127.0.0.1:8124/games/tebak-gaya.html?uji');
await js(siap + PALSU + KUNCI(1500) + `const asli = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.aliran = [];
navigator.mediaDevices.getUserMedia = async c => { await tidur(60); const a = (await asli(c)).clone(); aliran.push(a); return a; }; window.hidup = () => aliran.filter(a => a.active).length;`);
cek(await js(`klik('#main'); await tidur(1200); klik('#siap'); await tunggu(() => __tebak.layar === 'main'); __tebak.g.sisa = .01; await tunggu(() => __tebak.layar === 'rekap');
  await tidur(900); klik('#lanjut'); await tidur(900); klik('#siap'); await tidur(100); __tebak.kam.berhenti(); await tunggu(() => __tebak.layar === 'main'); klik('#jeda'); klik('#p-jeda .ke-menu'); await tidur(1800);
  return (kunci.length > 0 && kunci.every(k => k.lepas)) || kunci.map(k => k.lepas)`), 'kunci layar yang datang terlambat tetap dilepas');
cek(await js(`const k = __tebak.kam, h = await Promise.all([k.mulai(1), k.mulai(1), k.mulai(1)]), n = hidup(); k.berhenti(); return (String(h) === 'false,false,true' && n === 1 && hidup() === 0) || [h, n, hidup()]`), 'tiga permintaan kamera beruntun: hanya yang terakhir hidup');
cek(await js(`const k = __tebak.kam, p = k.mulai(1); await tidur(20); k.berhenti(); const h = await p; return (h === false && hidup() === 0) || [h, hidup()]`), 'ditutup saat kamera sedang dibuka: tidak ada kamera tertinggal');

await buka('http://127.0.0.1:8124/games/sehati.html?uji'); await js(siap + PALSU);
cek(await js(`klik('[data-pilih="cara:kamera"]'); klik('#main'); const terkunci = document.querySelector('#p-menu').inert; await tunggu(() => ['cari', 'main'].includes(document.body.dataset.layar), 40000); return terkunci && !document.querySelector('#p-menu').inert`), 'menu terkunci selama kamera dibuka, lalu terbuka lagi');
cek(await js(`document.querySelector('#cam').srcObject.getVideoTracks()[0].dispatchEvent(new Event('ended')); await tidur(100); return (document.body.dataset.layar === 'menu' && /terputus/.test(isi('#galat')) && !document.querySelector('#cam').srcObject) || document.body.dataset.layar`), 'kamera dicabut: kembali ke menu dengan pesan');
