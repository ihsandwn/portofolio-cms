//# awalan.js
// Pelacak badan tidak boleh menghubungi server luar. Pustakanya mengirim statistik tiap 60 detik, jadi tes ini berjalan 70 detik.
// Pakai: node chrome.mjs telemetri.js 1280 720 --log-net-log=catatan.json, lalu cari "googleapis" di catatan.json.
await buka('http://127.0.0.1:8124/games/tebak-gaya.html?uji');
await js(siap + PALSU + `klik('[data-pilih="cara:kamera"]'); klik('#main'); await tunggu(() => ['cari', 'siap'].includes(document.body.dataset.layar), 40000);`);
for (let i = 0; i < 14; i++) await tidur(5000);
cek(await js(`return document.querySelector('#cam').srcObject?.active === true`), 'kamera tetap jalan 70 detik');
