//# awalan.js
// Jalankan lewat chrome.mjs dengan csp.mjs aktif. Model sengaja ditahan sampai tes melepasnya.
await kirim('Emulation.setDeviceMetricsOverride', {width:390, height:844, deviceScaleFactor:2, mobile:true});
await kirim('Emulation.setTouchEmulationEnabled', {enabled:true});
await kirim('Page.addScriptToEvaluateOnNewDocument', {source: `
  window.galatUji = [];
  addEventListener('error', e => galatUji.push(e.message));
  addEventListener('unhandledrejection', e => galatUji.push(String(e.reason)));
  window.pekerja = [];
  window.Worker = class {
    constructor() { pekerja.push(this); }
    terminate() { this.mati = true; }
    postMessage(d) {
      if (d.delegate) { this.jumlah = d.jumlah; return; }
      d.gambar.close();
      const pose = Array.from({length:33}, (_, i) => ({
        x:i === 11 ? .56 : i === 12 ? .44 : .5, y:i === 0 ? .28 : .5, visibility:1
      }));
      setTimeout(() => this.onmessage({data:{titik:Array(this.jumlah).fill(pose), t:d.t, giliran:d.giliran, lama:30}}), 30);
    }
  };
`});
const daftar = ['jungle-run', 'bubble-garden', 'beach-rally', 'fruit-tumble', 'copy-the-animal', 'mosquito-night', 'dance-party', 'warung-berdua', 'sehati', 'tebak-gaya'];
for (const nama of daftar) {
  await buka('http://127.0.0.1:8124/games/' + nama + '.html?uji');
  const data = await js(`
    const q = s => document.querySelector(s), tidur = ms => new Promise(ok => setTimeout(ok, ms));
    async function tunggu(f) {
      const t = performance.now();
      while (!f()) { if (performance.now() - t > 25000) throw Error(location.pathname + ' ' + f + ' ' + galatUji); await tidur(30); }
    }
    await tunggu(() => window.__uji || q('#pesan.selesai'));
    const anak = !!window.__uji, warung = !!q('#kamera'), mode = q('[data-pilih="cara:kamera"]');
    const layar = () => anak ? __uji.s.state : document.body.dataset.layar;
    const tombol = q(anak ? '#camBtn' : warung ? '#kamera' : '#main');
    const c = document.createElement('canvas'), pena = c.getContext('2d'), aliran = [];
    c.width = 480; c.height = 360;
    let syarat, warna = 'green', bersamaan;
    setInterval(() => { pena.fillStyle = warna; pena.fillRect(0, 0, c.width, c.height); }, 40);
    navigator.mediaDevices.getUserMedia = async s => {
      syarat = s;
      await tidur(250);
      bersamaan = pekerja.some(x => !x.mati);
      const a = c.captureStream(24); aliran.push(a); return a;
    };
    if (warung) q('[data-pilih="orang:2"]').click();
    mode?.click();
    await tidur(100);
    const tanpaIzin = !syarat;
    tombol.click();
    const cari = () => ['find','cari'].includes(layar());
    await tunggu(cari);
    const cv = q(anak ? '#mirrorCv' : '#cermin'), piksel = () => cv.getContext('2d').getImageData(40,40,1,1).data;
    await tunggu(() => piksel()[1] > 50);
    warna = 'red';
    await tunggu(() => piksel()[0] > 100);
    const r = cv.getBoundingClientRect(), tengah = document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
    const tampil = r.width > 100 && r.left >= 0 && r.right <= innerWidth && !!tengah?.closest('#find, #p-cari');
    const teks = q(anak ? '#findMsg' : '#cari-teks').textContent;
    const n = warung || location.pathname.includes('sehati') ? 2 : 1;
    const awal = tanpaIzin && bersamaan && pekerja.length === 1 && pekerja[0].jumlah === n &&
      syarat.audio === false && syarat.video.width.ideal === (n === 1 ? 480 : 640) && syarat.video.frameRate.ideal === 24;
    // Batalkan saat model belum selesai. Pesan pekerja lama tidak boleh memulai game.
    q(anak ? '#homeBtn' : '#p-cari .ke-menu').click();
    pekerja[0].onmessage({data:{siap:true}});
    await tidur(100);
    const batal = layar() === 'menu' && pekerja[0].mati && !aliran[0].active;
    tombol.click(); await tunggu(cari);
    pekerja.at(-1).onmessage({data:{gagal:'uji'}});
    await tunggu(() => layar() === 'menu');
    const gagal = !aliran[1].active && !!q(anak ? '#startMsg' : '#galat').textContent;
    tombol.click(); await tunggu(cari);
    pekerja.at(-1).onmessage({data:{siap:true}});
    await tunggu(() => ['count','hitung','main','siap'].includes(layar()));
    const lanjut = aliran[2].active;
    aliran[2].getVideoTracks()[0].dispatchEvent(new Event('ended'));
    await tunggu(() => layar() === 'menu');
    return {awal, tampil, teks, batal, gagal, lanjut, mati:aliran.every(a => !a.active), galat:galatUji};
  `);
  cek(data.awal && data.tampil && /pelacak/.test(data.teks) && data.batal && data.gagal && data.lanjut && data.mati && !data.galat.length || data,
    nama + ' pratinjau HP, batal, gagal dan coba lagi');
}
