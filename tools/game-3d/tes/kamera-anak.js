//# anak-awal.js
// Dari folder tes, jalankan node chrome.mjs kamera-anak.js dengan csp.mjs aktif.
// Video sungguhan dari canvas dan titik buatan agar gerak, jeda, dan putus bisa diulang.
const daftar = ['jungle-run', 'bubble-garden', 'copy-the-animal', 'beach-rally', 'fruit-tumble', 'mosquito-night', 'dance-party'];
await kirim('Page.addScriptToEvaluateOnNewDocument', {source: `
  window.galat = [];
  addEventListener('error', e => galat.push(e.message));
  addEventListener('unhandledrejection', e => galat.push(String(e.reason)));
`});
for (const nama of daftar) {
  await bukaGame(nama);
  await js(`
    const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    cv.width = 640; cv.height = 480;
    setInterval(() => ctx.fillRect(0, 0, 640, 480), 40);
    window.kam = document.querySelector('#camBtn');
    window.manual = document.querySelector('#keyBtn, #mouseBtn');
    window.izin = 'tolak';
    window.hilang = false;
    window.geser = 0;
    window.aliran = [];
    navigator.mediaDevices.getUserMedia = async () => {
      if (izin === 'tolak') throw new DOMException('', 'NotAllowedError');
      if (izin === 'tunda') await new Promise(r => window.izinkan = r);
      const s = cv.captureStream(25);
      aliran.push(s);
      return s;
    };
    window.Worker = class {
      terminate() { this.mati = true; }
      async postMessage(d) {
        if (d.delegate) {
          if (d.delegate !== 'CPU' || d.jumlah !== 1) throw Error('konfigurasi pelacak');
          this.onmessage({data:{siap:true}});
          return;
        }
        d.gambar.close();
        await tidur(40);
        if (this.mati) return;
        const L = Array.from({length:33}, () => ({x:.5 + geser, y:.5, visibility:1}));
        L[0].y = .2; L[11].x += .1; L[12].x -= .1;
        L[15].x += .15; L[16].x -= .15;
        this.onmessage({data:{titik:hilang ? [] : [L], t:d.t, giliran:d.giliran, lama:40}});
      }
    };
    window.etape = s => tunggu(() => __uji.s.state === s, 15000);
  `);
  cek(await js(`kam.click(); await tunggu(() => !kam.disabled);
    return /izin/i.test(document.querySelector('#startMsg').textContent) && __uji.s.state === 'menu'`), nama + ' izin ditolak');
  cek(await js(`izin = 'tunda'; kam.click(); await tunggu(() => window.izinkan);
    manual.click(); izinkan(); await etape('play');
    const ok = !aliran[0].active && !document.querySelector('#cam').srcObject;
    pulang(); return ok;`), nama + ' pindah ke kontrol manual saat kamera dibuka');
  await js(`izin = 'boleh'; kam.click(); await etape('play');`);
  if (nama === 'jungle-run') {
    cek(await js(`geser = -.22; await tunggu(() => __uji.s.pip.lane > 1.8);
      hilang = true; await tidur(1500);
      const awal = __uji.s.pip.run; await tidur(300); const berhenti = __uji.s.pip.run === awal;
      hilang = false; geser = 0; await tunggu(() => __uji.s.pip.run > awal + .3);
      return berhenti && __uji.s.pip.laneT === 1;`), 'pindah jalur, pemain hilang, lalu kembali');
  }
  cek(await js(`document.querySelector('#helpBtn').click();
    const jeda = __uji.coach.paused;
    document.querySelector('#resume').click();
    return jeda && !__uji.coach.paused && aliran[1].active`), nama + ' kamera aktif, jeda dan lanjut');
  cek(await js(`aliran[1].getVideoTracks()[0].dispatchEvent(new Event('ended'));
    await etape('menu');
    return !aliran[1].active && !kam.disabled && /terputus/.test(document.querySelector('#startMsg').textContent)`), nama + ' kamera terputus');
  cek(await js(`kam.click(); await etape('find');
    document.querySelector('#findKeys, #findMouse').click(); await etape('count');
    pulang(); return !aliran.some(s => s.active) && !kam.disabled;`), nama + ' coba lagi dan batalkan pencarian');
  cek(await js('return galat.length ? galat : true'), nama + ' tanpa galat');
}
