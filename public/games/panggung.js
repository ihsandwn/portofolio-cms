/*
 * Panggung 3D bersama untuk game couple dan keluarga: layar, cahaya, latar, dan tokoh.
 *
 * Latar sudah menyimpan cahayanya di tekstur, jadi hanya tokoh dan alat yang diterangi langsung.
 * Gerak dasar tokoh berasal dari gerakan manusia (tokoh/gerakan.bin). Di atasnya, tangan bisa dituju
 * ke titik mana pun, badan ikut condong, kepala dan mata mengikuti arah pandang.
 * Tekstur harus berupa berkas terpisah. CSP game melarang pengambilan alamat blob:.
 */
import * as THREE from './three-0.188.0/three.module.js';
import { GLTFLoader } from './three-0.188.0/GLTFLoader.js';

export { THREE };
const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), RAD = Math.PI / 180;
const muat = new GLTFLoader();
const laju = (k, dt) => 1 - Math.exp(-k * dt);
export const jepit = (x, a, b) => Math.min(b, Math.max(a, x));
export const halus = x => { x = jepit(x, 0, 1); return x * x * (3 - 2 * x); };
export async function muatAlat(alamat) {
  const g = await muat.loadAsync(alamat), alat = {};
  for (const o of [...g.scene.children]) { alat[o.name] = o; o.removeFromParent(); o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); }
  return alat;
}

export function punyaWebGL2() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

/* ---------- panggung ---------- */
export function panggung(kanvas) {
  const layar = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: 'high-performance' });
  layar.toneMapping = THREE.NeutralToneMapping;
  layar.shadowMap.enabled = true; layar.shadowMap.type = THREE.PCFShadowMap; layar.localClippingEnabled = true; layar.autoClear = false;
  const adegan = new THREE.Scene(); adegan.background = new THREE.Color('#d8c09a');

  // Pantulan lembut untuk mata, rambut, kulit, dan logam.
  const studio = new THREE.Scene(), kotak = new THREE.BoxGeometry();
  const bidang = (w, kuat, s, p) => {
    const m = new THREE.Mesh(kotak, new THREE.MeshBasicMaterial({ color: new THREE.Color(w).multiplyScalar(kuat), side: THREE.DoubleSide }));
    m.scale.set(...s); m.position.set(...p); studio.add(m);
  };
  bidang('#a88c70', .5, [12, 8, 12], [0, 2, 0]); bidang('#fff1da', 5, [3.4, 2, .1], [-3, 4.6, 4.5]);
  bidang('#cfe3ff', 2.4, [2, 3, .1], [4.6, 3, 3.6]); bidang('#ffdcae', 3, [4, 1.4, .1], [0, 3.6, -5]);
  const pmrem = new THREE.PMREMGenerator(layar);
  adegan.environment = pmrem.fromScene(studio, .04).texture; adegan.environmentIntensity = .85; pmrem.dispose();

  const utama = new THREE.DirectionalLight('#fff0dd', 2.5);
  utama.position.set(-2.2, 4.4, 4.4); utama.target.position.set(0, .9, .2);
  utama.castShadow = true; utama.shadow.mapSize.set(2048, 2048); utama.shadow.radius = 4; utama.shadow.bias = -.0006; utama.shadow.normalBias = .018;
  Object.assign(utama.shadow.camera, { left: -2.6, right: 2.6, top: 1.7, bottom: -1.5, near: 1, far: 11 });
  const tepi = new THREE.DirectionalLight('#ffd9a8', 1.6); tepi.position.set(1.5, 3.2, -3);
  const isi = new THREE.DirectionalLight('#e6ecff', .8); isi.position.set(4, 2, 3);
  const bawah = new THREE.HemisphereLight('#fff4e4', '#d9a883', .75); // pantulan meja, supaya wajah yang menunduk tidak gelap
  adegan.add(utama, utama.target, tepi, isi, bawah);

  // Penerima bayangan. Latarnya sendiri tidak menghitung cahaya.
  const alas = (p, l, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(p, l), new THREE.ShadowMaterial({ opacity: .38, color: '#2a1206' }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; adegan.add(m);
  };

  let skala = Math.min(devicePixelRatio || 1, 2), lebar = 0, tinggi = 0, saatUkur = null, pandangan = [], perlu = true, diam = () => false;
  function ukur() {
    if (!saatUkur) return;
    lebar = kanvas.clientWidth || innerWidth; tinggi = kanvas.clientHeight || innerHeight;
    layar.setPixelRatio(skala); layar.setSize(lebar, tinggi, false);
    // Tiap pandangan: { kamera, x, y, l, t } dalam pecahan layar, y dihitung dari atas.
    pandangan = saatUkur(lebar, tinggi);
    perlu = true;
    for (const p of pandangan) { p.kamera.aspect = p.l * lebar / (p.t * tinggi); p.kamera.updateProjectionMatrix(); }
  }
  addEventListener('resize', ukur); kanvas.addEventListener('webglcontextrestored', () => { perlu = true; });
  function gambar() {
    layar.setScissorTest(pandangan.length > 1);
    pandangan.forEach((p, i) => {
      const k = [p.x * lebar, (1 - p.y - p.t) * tinggi, p.l * lebar, p.t * tinggi];
      layar.setViewport(...k); layar.setScissor(...k); layar.shadowMap.autoUpdate = i === 0; layar.clear(); layar.render(adegan, p.kamera);
    });
  }
  // Titik dunia ke piksel layar, di pandangan nomor i.
  const tv = V();
  function keLayar(titik, i = 0) {
    const p = pandangan[Math.min(i, pandangan.length - 1)]; tv.copy(titik).project(p.kamera);
    return [(p.x + (tv.x + 1) / 2 * p.l) * lebar, (p.y + (1 - tv.y) / 2 * p.t) * tinggi];
  }

  let lalu = 0, hitung = 0, mulai = 0, coba = null, tetap = false, lambat = 0;
  function putar(langkah) {
    layar.setAnimationLoop(t => {
      const dt = Math.min(.05, (t - lalu) / 1000 || 0); lalu = t;
      langkah(dt, t / 1000);
      if (diam() && !perlu) { mulai = t; hitung = 0; return; } // gambar yang sama tidak digambar ulang, supaya hemat baterai
      perlu = false; gambar();
      // Perangkat lambat mendapat resolusi lebih rendah, bukan gerak patah-patah.
      // Kalau resolusi rendah tidak menolong (browser membatasi laju gambar), kembali ke gambar tajam.
      // Seretan sesaat waktu memuat tidak dihitung: tunggu 3 detik, lalu harus lambat dua kali berturut-turut.
      if (!mulai) mulai = t + 3000; if (t < mulai) return; hitung++;
      if (t - mulai > 2000) {
        const fps = hitung * 1000 / (t - mulai); mulai = t; hitung = 0;
        if (tetap || document.visibilityState !== 'visible') return;
        if (coba && fps < coba.fps * 1.12) { skala = coba.skala; tetap = true; ukur(); }
        else if (fps < 40 && skala > .7 && (coba || ++lambat > 1)) { lambat = 0; coba = { fps, skala }; skala = Math.max(.7, skala * .75); ukur(); }
        else { coba = null; if (fps >= 40) lambat = 0; }
      }
    });
  }
  return { layar, adegan, alas, ukur, putar, saatDiam(f) { diam = f; }, gambar, keLayar, saatUkur(f) { saatUkur = f; ukur(); }, get skala() { return skala; }, get pandangan() { return pandangan; } };
}

/* ---------- latar ---------- */
export async function muatLatar(alamat, nama, layar) {
  const dasar = alamat.slice(0, alamat.lastIndexOf('/') + 1), gambar = new THREE.TextureLoader();
  // HP dan perangkat dengan batas tekstur kecil memakai gambar setengah ukuran.
  const kecil = matchMedia('(max-width: 900px), (max-height: 500px)').matches || layar.capabilities.maxTextureSize < 8192 || (navigator.deviceMemory || 8) < 4;
  const [g, ...tekstur] = await Promise.all([muat.loadAsync(alamat), ...nama.map(n => gambar.loadAsync(`${dasar}${n}${kecil ? '-kecil' : ''}.webp`))]);
  g.scene.traverse(o => {
    if (!o.isMesh) return;
    const t = tekstur[nama.findIndex(n => o.name.startsWith(n))];
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    o.material = new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
  });
  return g.scene;
}

/* ---------- gerakan ---------- */
const g0 = Q(), g1 = Q(), g2 = V();
export async function muatGerakan(alamat) {
  const [meta, b] = await Promise.all([fetch(alamat + '.json').then(r => r.json()), fetch(alamat + '.bin').then(r => r.arrayBuffer())]);
  const data = new Int16Array(b), n = meta.tulang.length, dasarPos = meta.total * n * 4;
  return {
    ...meta,
    // Putaran semua tulang pada waktu t dicampur ke "ke" dengan bobot w. "saring" memberi bobot per tulang.
    ambil(nama, t, ulang, ke, pos, w, saring) {
      const k = meta.klip[nama], f = (ulang ? t % k.dur : Math.min(t, k.dur)) / k.dur * (k.n - 1), i = Math.min(Math.floor(f), k.n - 2), u = f - i;
      const a = (k.mulai + i) * n * 4, c = a + n * 4;
      for (let j = 0; j < n; j++) {
        const x = j * 4, bobot = w * (saring ? saring[j] : 1); if (bobot <= 0) continue;
        g0.set(data[a + x], data[a + x + 1], data[a + x + 2], data[a + x + 3]).normalize();
        g1.set(data[c + x], data[c + x + 1], data[c + x + 2], data[c + x + 3]).normalize(); g0.slerp(g1, u);
        if (bobot >= 1) ke[j].copy(g0); else ke[j].slerp(g0, bobot);
      }
      const p = dasarPos + (k.mulai + i) * 3, m = q => data[p + q] + (data[p + q + 3] - data[p + q]) * u;
      pos.lerp(g2.set(m(0), m(1), m(2)).divideScalar(16383), w * (saring ? saring[0] : 1));
    },
  };
}

/* ---------- tokoh ---------- */
const mb = new THREE.Matrix4(), bx = V(), by = V(), bz = V();
function basis(jari, telapak, ke) { // sumbu tangan: y = arah jari, z = arah telapak menghadap
  by.copy(jari).normalize(); bz.copy(telapak).addScaledVector(by, -telapak.dot(by)).normalize(); bx.crossVectors(by, bz);
  return ke.setFromRotationMatrix(mb.makeBasis(bx, by, bz));
}
const JARI = ['index', 'middle', 'ring', 'pinky', 'thumb'];

function bahanTokoh(o) {
  const m = o.material, nm = m.name;
  for (const k of ['map', 'normalMap']) if (m[k]) m[k].anisotropy = 4;
  if (nm.startsWith('kulit')) // Rona hangat tipis di tepi membuat kulit terlihat hidup, tidak seperti plastik.
    o.material = new THREE.MeshPhysicalMaterial({ map: m.map, roughness: .52, bumpMap: m.map, bumpScale: .5, sheen: .3, sheenRoughness: .55, sheenColor: '#ff8f6a', specularIntensity: .6 });
  else if (nm.startsWith('mata')) {
    o.material = new THREE.MeshPhysicalMaterial({ map: m.map, roughness: .25, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.1 }); o.castShadow = false;
  } else if (nm.startsWith('rambut')) {
    o.material = new THREE.MeshPhysicalMaterial({ map: m.map, normalMap: m.normalMap, roughness: .68, envMapIntensity: .6, alphaTest: .42, alphaToCoverage: true, side: THREE.DoubleSide, sheen: .35, sheenRoughness: .6, sheenColor: '#7a5038' }); o.receiveShadow = false;
  } else if (/^(alis|bulu)/.test(nm)) { m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; o.castShadow = false; o.renderOrder = 2; }
  else { m.side = THREE.DoubleSide; m.envMapIntensity = .7; }
}

// gerakan boleh berupa janji, jadi tokoh dan gerakannya diunduh bersamaan.
export async function muatTokoh(alamat, gerakan) {
  const [g, G] = await Promise.all([muat.loadAsync(alamat), gerakan]), akar = new THREE.Group(); akar.add(g.scene);
  const tulang = {}, wajah = [];
  g.scene.traverse(o => {
    if (o.isBone) tulang[o.name] = o;
    if (!o.isMesh) return;
    o.frustumCulled = false; o.castShadow = o.receiveShadow = true; bahanTokoh(o);
    if (o.morphTargetDictionary) wajah.push(o);
  });
  akar.updateMatrixWorld(true);

  // Selisih sikap diam kerangka ini dengan pose T sumber gerakan, dihitung sekali saat dimuat.
  const nama = G.tulang, no = Object.fromEntries(nama.map((x, i) => [x, i])), arah = G.arah[1], diam = Q();
  const P = n => tulang[n].getWorldPosition(V()), W0 = {}, W0b = {}, L0 = {}, letak = {}, A = {}, S = {}, sisi = {}, sisiB = {};
  for (const [n, b] of Object.entries(tulang)) { W0[n] = b.getWorldQuaternion(Q()); W0b[n] = W0[n].clone().invert(); L0[n] = b.quaternion.clone(); letak[n] = b.position.clone(); }
  const selaras = (n, anak, dasar) => Q().setFromUnitVectors(P(anak).sub(P(n)).normalize().applyQuaternion(dasar), V(...arah[n])).multiply(dasar);
  for (const s of 'lr') {
    A['clavicle_' + s] = selaras('clavicle_' + s, 'upperarm_' + s, diam); A['upperarm_' + s] = selaras('upperarm_' + s, 'lowerarm_' + s, A['clavicle_' + s]);
    A['lowerarm_' + s] = selaras('lowerarm_' + s, 'hand_' + s, A['upperarm_' + s]);
    const hadap = (jari, lebar) => V().crossVectors(jari, lebar).multiplyScalar(s === 'l' ? 1 : -1);
    const j = P('middle_01_' + s).sub(P('hand_' + s)).normalize(), l = P('index_01_' + s).sub(P('pinky_01_' + s)).normalize();
    const js = V(...arah['hand_' + s]), ls = V(...arah['lebar_' + s]);
    sisiB[s] = basis(j, hadap(j, l), Q()); sisi[s] = sisiB[s].clone().invert(); A['hand_' + s] = basis(js, hadap(js, ls), Q()).multiply(sisi[s]);
    for (const f of JARI) { let d = A['hand_' + s]; for (const i of [1, 2, 3]) { const n = `${f}_0${i}_${s}`; if (i < 3) d = selaras(n, `${f}_0${i + 1}_${s}`, d); A[n] = d; } }
    A['thigh_' + s] = selaras('thigh_' + s, 'calf_' + s, diam); A['calf_' + s] = selaras('calf_' + s, 'foot_' + s, A['thigh_' + s]);
  }
  for (const n of nama) S[n] = (A[n] || diam).clone().multiply(W0[n]);
  const urut = [], turunan = {};
  tulang.pelvis.traverse(b => { if (b.name in no) urut.push(b.name); });
  for (const n of ['spine_01', 'spine_02', 'spine_03']) { turunan[n] = []; tulang[n].traverse(b => { if (b.name in no) turunan[n].push(no[b.name]); }); }
  const kaki = P('thigh_l').y - P('foot_l').y, induk = tulang.pelvis.parent, indukBalik = induk.getWorldQuaternion(Q()).invert(), skalaInduk = induk.getWorldScale(V()).x;
  const panjang = {}; for (const s of 'lr') panjang[s] = [P('upperarm_' + s).distanceTo(P('lowerarm_' + s)), P('lowerarm_' + s).distanceTo(P('hand_' + s))];
  const tinggi = P('head').y, bahu = P('upperarm_l'), lengan = panjang.l[0] + panjang.l[1];
  const ATAS = nama.map(n => /thigh|calf|foot|ball|pelvis/.test(n) ? 0 : n === 'spine_01' ? .4 : 1);

  const D = nama.map(Q), posP = V(), dunia = Object.fromEntries(nama.map(n => [n, Q()]));
  const q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q(), putarAkar = Q(), e = new THREE.Euler(), p1 = V(), p2 = V(), p3 = V(), v1 = V(), v2 = V(), v3 = V();
  const sudut = (x, y, z, ke) => ke.setFromEuler(e.set(x * RAD, y * RAD, z * RAD, 'YXZ'));
  const setDunia = (b, q) => { b.quaternion.copy(b.parent.getWorldQuaternion(q3).invert().multiply(q)); b.updateMatrixWorld(true); };
  function arahkan(b, dari, ke) { q1.setFromUnitVectors(dari, ke); setDunia(b, b.getWorldQuaternion(q2).premultiply(q1)); }

  // Dua ruas lengan menuju satu titik (ruang dunia). Siku jatuh ke bawah dan sedikit keluar.
  const ka = V(), uj = V();
  function raih(s, titik, siku) {
    const atas = tulang['upperarm_' + s], bawah = tulang['lowerarm_' + s], tangan = tulang['hand_' + s], [a, b] = panjang[s];
    atas.getWorldPosition(p1); v1.copy(titik).sub(p1);
    const d = jepit(v1.length(), .12, (a + b) * .992); v1.normalize(); v2.copy(siku).addScaledVector(v1, -siku.dot(v1)).normalize();
    const cos = (a * a + d * d - b * b) / (2 * a * d), sin = Math.sqrt(Math.max(0, 1 - cos * cos));
    ka.copy(p1).addScaledVector(v1, a * cos).addScaledVector(v2, a * sin); uj.copy(p1).addScaledVector(v1, d);
    bawah.getWorldPosition(p2); arahkan(atas, p2.sub(p1).normalize(), ka.sub(p1).normalize());
    bawah.getWorldPosition(p2); tangan.getWorldPosition(p3); arahkan(bawah, p3.sub(p2).normalize(), uj.sub(p2).normalize());
  }

  // Pegas teredam: posisi menyusul target dengan percepatan halus, jadi gerak tidak pernah loncat.
  const pegas = kaku => ({
    p: V(), v: V(),
    langkah(ke, dt, k = kaku) {
      const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n, r = 1.84 * Math.sqrt(k);
      for (let i = 0; i < n; i++) { this.v.addScaledVector(v3.copy(ke).sub(this.p).multiplyScalar(k).addScaledVector(this.v, -r), h); this.p.addScaledVector(this.v, h); }
    },
  });
  const SIKU = V(.75, -1, -.35), tangan = {}; for (const s of 'lr') tangan[s] = { siku: SIKU, tuju: V(), pakai: false, w: 0, pg: pegas(90), jari: V(0, 0, 1), telapak: V(0, -1, 0), q: Q(), genggam: 0, kini: 0, kaku: 90 };
  const bobot = {}, tuju = { kaget: .12, senyum: .35 }, condong = V(), condongKe = V(), fase = Math.random() * 9;
  let klip = 'diam', waktu = Math.random() * 2, dulu = null, campur = 1, sekali = null, geser = 0, geserKe = 0;
  let kedip = 1.5 + Math.random() * 3, jedaLirik = 1; const lirikan = V();
  const lihat = V(0, 1.4, 5), pandang = pegas(26); pandang.p.copy(lihat);
  const ekor = ['ekor_1', 'ekor_2', 'ekor_3'].filter(n => tulang[n]), ayun = { a: V(), v: V(), kepala: V(), siap: false };

  function arahKe(p) { // sudut dari kepala ke satu titik, dalam derajat
    const m = akar.worldToLocal(v1.copy(p)).sub(v2.set(geser + Math.sin(condong.y * RAD) * .1, tinggi + .08, .1 + Math.sin(condong.x * RAD) * .4));
    return [Math.atan2(m.x, m.z) / RAD, -Math.atan2(m.y, Math.hypot(m.x, m.z)) / RAD];
  }
  // Arah tangan sekarang: y = jari, z = telapak.
  const arahTangan = (s, ke) => tulang['hand_' + s].getWorldQuaternion(ke).multiply(W0b['hand_' + s]).multiply(sisiB[s]);

  function langkahTangan(s, k, dt) {
    const h = tangan[s], b = tulang['hand_' + s], lb = tulang['lowerarm_' + s];
    if (h.pakai && h.w < .01) { b.getWorldPosition(h.pg.p); h.pg.v.set(0, 0, 0); b.getWorldQuaternion(h.q); }
    h.w += ((h.pakai ? 1 : 0) - h.w) * laju(h.pakai ? 9 : 6, dt); h.kini += ((h.pakai ? h.genggam : 0) - h.kini) * laju(12, dt);
    if (h.w < .01) return;
    if (h.pakai) h.pg.langkah(h.tuju, dt, h.kaku);
    const w = halus(h.w), titik = b.getWorldPosition(V()).lerp(h.pg.p, w);
    raih(s, titik, V(k * h.siku.x, h.siku.y, h.siku.z).applyQuaternion(putarAkar));
    h.q.slerp(basis(h.jari, h.telapak, q4).multiply(sisi[s]).multiply(W0['hand_' + s]), laju(14, dt));
    // Sebagian putaran pergelangan dibagi ke lengan bawah, seperti tulang hasta manusia.
    const beda = b.getWorldQuaternion(q1).invert().premultiply(h.q); if (beda.w < 0) beda.set(-beda.x, -beda.y, -beda.z, -beda.w);
    const sumbu = b.getWorldPosition(p1).sub(lb.getWorldPosition(p2)).normalize(), puntir = 2 * Math.atan2(v1.set(beda.x, beda.y, beda.z).dot(sumbu), beda.w);
    const tujuan = b.getWorldQuaternion(Q());
    setDunia(lb, lb.getWorldQuaternion(q2).premultiply(q1.setFromAxisAngle(sumbu, jepit(puntir, -1.6, 1.6) * .5 * w)));
    setDunia(b, tujuan.slerp(h.q, w));
    arahTangan(s, q4); const lipat = V(1, 0, 0).applyQuaternion(q4);
    for (const f of JARI) for (const i of [1, 2, 3]) {
      const n = `${f}_0${i}_${s}`, r = tulang[n]; r.parent.getWorldQuaternion(q2).invert(); v1.copy(lipat).applyQuaternion(q2);
      const a = (f === 'thumb' ? [14, 20, 24] : [50, 62, 40])[i - 1] * h.kini;
      r.quaternion.slerp(q1.setFromAxisAngle(v1, a * RAD).multiply(L0[n]), w); r.updateMatrixWorld(true);
    }
  }

  return {
    akar, tulang, tinggi, bahu, lengan, lihat, arahTangan,
    get geseran() { return geser; },
    muka(n, w) { tuju[n] = w; },
    gerak(n) { if (n === klip) return; dulu = { klip, waktu }; klip = n; waktu = 0; campur = 0; },
    sekali(n, cepat = 1) { sekali = { n, t: 0, cepat, dur: G.klip[n].dur }; },
    condong(x, y = 0, z = 0) { condongKe.set(x, y, z); }, // derajat: maju, putar, miring
    geser(x) { geserKe = x; },                            // langkah kecil ke samping, dalam meter
    // Titik pergelangan di dunia, atau null supaya tangan kembali ke gerak dasar.
    tangan(s, titik, { jari, telapak, genggam = .35, kaku = 90, siku = SIKU } = {}) {
      const h = tangan[s]; h.pakai = !!titik; if (!titik) return;
      h.tuju.copy(titik); if (jari) h.jari.copy(jari); if (telapak) h.telapak.copy(telapak); h.genggam = genggam; h.kaku = kaku; h.siku = siku; // siku: arah siku jatuh, x positif = keluar
    },
    // Titik di dalam genggaman, untuk menempelkan benda.
    letakTangan(s, ke, maju = .08, turun = .035) { arahTangan(s, q4); return tulang['hand_' + s].getWorldPosition(ke).add(v3.set(0, maju, turun).applyQuaternion(q4)); },

    langkah(dt, t) {
      // 1. gerak dasar dari manusia, berganti dengan peralihan halus
      waktu += dt; campur = Math.min(1, campur + dt / .4); posP.set(0, 0, 0);
      if (dulu && campur < 1) { dulu.waktu += dt; G.ambil(dulu.klip, dulu.waktu, true, D, posP, 1); G.ambil(klip, waktu, true, D, posP, halus(campur)); }
      else G.ambil(klip, waktu, true, D, posP, 1);
      if (sekali) {
        sekali.t += dt * sekali.cepat;
        if (sekali.t >= sekali.dur) sekali = null;
        else G.ambil(sekali.n, sekali.t, false, D, posP, halus(sekali.t / .22) * halus((sekali.dur - sekali.t) / .3), ATAS);
      }

      // 2. badan condong ke arah kerja dan melangkah kecil
      condong.lerp(condongKe, laju(6, dt)); const lama = geser; geser += (geserKe - geser) * laju(5, dt); g.scene.position.x = geser;
      const cepat = jepit((geser - lama) / Math.max(dt, .001), -1, 1), w = t + fase;
      const badan = (n, x, y, z) => { sudut(x, y, z, q1); for (const i of turunan[n]) D[i].premultiply(q1); };
      badan('spine_01', condong.x * .45, condong.y * .3, -condong.z * .4 - cepat * 5); badan('spine_02', condong.x * .35, condong.y * .35, -condong.z * .35);
      badan('spine_03', condong.x * .2, condong.y * .35, -condong.z * .25 + Math.sin(w * .7) * .5);

      // 3. kepala dan mata: mata lebih dulu, kepala menyusul
      pandang.langkah(lihat, dt); jedaLirik -= dt;
      if (jedaLirik < 0) { jedaLirik = .7 + Math.random() * 2.2; lirikan.set((Math.random() - .5) * 5, (Math.random() - .5) * 3, 0); }
      akar.updateMatrixWorld(true); akar.getWorldQuaternion(putarAkar);
      const [ky, kx] = arahKe(pandang.p), [my, mx] = arahKe(lihat), ty = jepit(ky, -70, 70), tx = jepit(kx, -30, 42);
      sudut(tx * .8, ty * .82, Math.sin(w * .43) * 1.6 - ty * .05, q2);
      D[no.neck_01].slerp(q1.copy(D[no.spine_03]).slerp(q2, .5), .8); D[no.head].slerp(q2, .86);

      // 4. tulis ke tulang
      tulang.pelvis.position.copy(v1.copy(posP).multiplyScalar(kaki / skalaInduk).applyQuaternion(indukBalik)).add(letak.pelvis);
      for (const n of urut) {
        const b = tulang[n], ind = dunia[b.parent.name]; dunia[n].copy(D[no[n]]).multiply(S[n]);
        b.quaternion.copy(ind ? q1.copy(ind).invert() : indukBalik).multiply(dunia[n]);
      }
      akar.updateMatrixWorld(true);

      // 5. tangan menuju titik kerja
      langkahTangan('l', 1, dt); langkahTangan('r', -1, dt);

      // 6. mata dan wajah
      const ey = jepit(my - ty * .82 + lirikan.x, -26, 26), ex = jepit(mx - tx * .8 + lirikan.y, -16, 18);
      const kpl = tulang.head.getWorldQuaternion(Q()).multiply(W0b.head);
      for (const s of 'lr') setDunia(tulang['mata_' + s], sudut(ex, ey, 0, q2).premultiply(kpl).multiply(W0['mata_' + s]));
      kedip -= dt; const kd = kedip < .17 ? Math.sin(Math.max(0, kedip) / .17 * Math.PI) : 0; if (kedip < 0) kedip = Math.random() < .15 ? .3 : 1.8 + Math.random() * 3.4;
      for (const n in tuju) bobot[n] = (bobot[n] || 0) + (tuju[n] - (bobot[n] || 0)) * laju(8, dt);
      for (const o of wajah) for (const [n, i] of Object.entries(o.morphTargetDictionary)) o.morphTargetInfluences[i] = n === 'kedip' ? Math.max(kd, jepit(mx / 45, 0, .28)) : bobot[n] || 0;

      // 7. ekor kuda berayun mengikuti kepala
      if (!ekor.length) return;
      tulang.head.getWorldPosition(p1); if (!ayun.siap) { ayun.kepala.copy(p1); ayun.siap = true; }
      v1.copy(p1).sub(ayun.kepala).divideScalar(Math.max(dt, .008)).clampLength(0, 2); ayun.kepala.copy(p1);
      const h = dt / 3; for (let i = 0; i < 3; i++) { ayun.v.addScaledVector(v1, -h * 26).addScaledVector(ayun.a, -h * 70).multiplyScalar(1 - 5 * h); ayun.a.addScaledVector(ayun.v, h).clampLength(0, .55); }
      const jatuh = kpl.clone().slerp(putarAkar, .75); // rambut jatuh ke bawah, tidak ikut miring penuh
      ekor.forEach((n, i) => setDunia(tulang[n], q2.setFromEuler(e.set(-ayun.a.z * (.6 + i * .3) - .02, 0, ayun.a.x * (.6 + i * .3))).multiply(q1.copy(kpl).slerp(jatuh, i ? 1 : .6)).multiply(W0[n])));
    },
  };
}
