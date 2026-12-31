//# anak-awal.js
// Ukur dari klik sampai video terlihat dan sampai pekerja mengirim hasil pertama.
// Kamera canvas 2D menghindari waktu kompilasi shader avatar. Pelacak WASM tetap asli.
await kirim('Emulation.setDeviceMetricsOverride', {width:390, height:844, deviceScaleFactor:2, mobile:true});
await kirim('Emulation.setTouchEmulationEnabled', {enabled:true});
await bukaGame('jungle-run');
await js(`
  const v = document.querySelector('#cam'), cv = document.createElement('canvas');
  cv.width = 480; cv.height = 360;
  const c = cv.getContext('2d');
  c.fillStyle = '#1d805e';
  setInterval(() => c.fillRect(0, 0, 480, 360), 42);
  let t, hasil;
  const catat = k => { hasil[k] ??= Math.round(performance.now() - t); };
  navigator.mediaDevices.getUserMedia = async () => {
    catat('minta');
    await tidur(600);
    catat('izin');
    return cv.captureStream(24);
  };
  window.Worker = class extends Worker {
    constructor(...args) {
      super(...args);
      catat('pekerja');
      this.addEventListener('message', ({data}) => catat(data.siap ? 'model' : data.gagal ? 'galat' : 'deteksi'));
    }
  };
  v.addEventListener('playing', () => catat('video'));
  const lihat = () => {
    const node = document.querySelector('#find video') || document.querySelector('#mirrorCv');
    if (v.readyState < 2 || !node.getClientRects().length) return false;
    if (node.tagName === 'CANVAS' && !node.getContext('2d').getImageData(5,5,1,1).data[1]) return false;
    catat('pratinjau');
    return true;
  };
  window.ukurKamera = async () => {
    hasil = {}; t = performance.now();
    document.querySelector('#camBtn').click();
    await tunggu(() => (lihat() && hasil.deteksi !== undefined) || hasil.galat !== undefined, 60000);
    const s = v.srcObject;
    pulang();
    if (s?.active || hasil.galat !== undefined) throw Error('Kamera gagal');
    return hasil;
  };
`);
for (const tahap of ['Awal', 'Ulang']) {
  const hasil = await js('return ukurKamera()');
  log(tahap, 'dalam ms', hasil);
  cek(hasil.deteksi > 0 && hasil.pratinjau > 0, tahap + ' video dan deteksi tersedia');
  if (tahap === 'Ulang') cek(hasil.pekerja === undefined, 'pekerja digunakan kembali');
}
