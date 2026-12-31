// Pelacak badan di utas terpisah, supaya game tetap lancar selama kamera dibaca.
import { FilesetResolver, PoseLandmarker } from './mediapipe/tasks-1.5.0/vision_bundle.js';
// Pustaka ini mengirim statistik pemakaian ke server Google tiap menit. Utas ini hanya boleh menghubungi situs sendiri.
// Header CSP untuk berkas ini (public/.htaccess, docker/nginx/app.conf) menjaga hal yang sama.
const ambil = self.fetch.bind(self);
self.fetch = (alamat, isi) => (new URL(alamat?.url ?? alamat, location.href).origin === location.origin ? ambil(alamat, isi) : Promise.reject(new TypeError('Hanya boleh ke situs sendiri')));
const MP = new URL('./mediapipe/tasks-1.5.0/', import.meta.url).href; let model = null;
onmessage = async ({ data }) => {
  if (data.gambar) {
    const awal = performance.now(); let titik = [];
    try { titik = model.detectForVideo(data.gambar, data.t).landmarks; } catch (e) { console.warn(e); } // satu gambar gagal tidak menghentikan game
    data.gambar.close(); postMessage({ titik, t: data.t, giliran: data.giliran, lama: performance.now() - awal });
    return;
  }
  try {
    // Biarkan unduhan model berjalan selagi WASM dimuat dan dikompilasi.
    const [berkas, respons] = await Promise.all([
      FilesetResolver.forVisionTasks(MP + 'wasm', true),
      fetch(MP + 'pose_landmarker_lite.task'),
    ]);
    if (!respons.ok) throw new Error('Model pelacak gagal dimuat');
    const modelAssetBuffer = respons.body?.getReader() ?? new Uint8Array(await respons.arrayBuffer());
    model = await PoseLandmarker.createFromOptions(berkas, {
      baseOptions: { modelAssetBuffer, delegate: data.delegate },
      runningMode: 'VIDEO', numPoses: data.jumlah ?? 2,
      minPoseDetectionConfidence: .5, minPosePresenceConfidence: .5, minTrackingConfidence: .5,
    });
    postMessage({ siap: true });
  } catch (e) { postMessage({ gagal: String(e?.message || e) }); }
};
