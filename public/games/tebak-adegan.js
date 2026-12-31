// Adegan Tebak Gaya: ruang tamu tanpa meja, karpet, dan dua tokoh seluruh badan yang memperagakan contoh gaya.
import { THREE, panggung, muatLatar, muatTokoh, muatGerakan, halus, jepit } from './panggung.js';
import { CONTOH } from './tebak-contoh.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), acak = (a, b) => a + Math.random() * (b - a);
const TENGAH = [-.32, .32], TEPI = [-1.08, 1.08], Z = [.95, .30]; // penampil di tengah depan, temannya di tepi belakang
const ARAH = { a: [0, 1, 0], b: [0, -1, 0], d: [0, 0, 1], m: [0, 0, -1], l: [1, 0, 0], t: [-1, 0, 0] };

function karpet() {
  const L = 1536, T = 896, c = Object.assign(document.createElement('canvas'), { width: L, height: T }), x = c.getContext('2d');
  const W = { krim: '#ead9b6', teal: '#17605e', merah: '#a93a2b', kunyit: '#d99a35' };
  x.fillStyle = W.krim; x.fillRect(0, 0, L, T);
  for (const [i, w] of [[0, W.teal], [46, W.krim], [58, W.merah], [82, W.krim], [92, W.kunyit], [104, W.krim]]) { x.fillStyle = w; x.fillRect(i, i, L - 2 * i, T - 2 * i); }
  const ketupat = (cx, cy, r, w) => { x.fillStyle = w; x.beginPath(); for (let k = 0; k <= 8; k++) for (const s of [0, 1]) { const a = k / 8, b = (k + s) / 8; x.rect(cx - r * (1 - a), cy - r * .8 * a, 2 * r * (1 - a), r * .11); x.rect(cx - r * (1 - b), cy + r * .8 * a, 2 * r * (1 - b), r * .11); } x.fill(); };
  for (let i = 0; i < 5; i++) { const cx = L / 2 + (i - 2) * 262, r = i === 2 ? 168 : 128; ketupat(cx, T / 2, r, i % 2 ? W.merah : W.teal); ketupat(cx, T / 2, r * .68, W.krim); ketupat(cx, T / 2, r * .46, i % 2 ? W.teal : W.merah); ketupat(cx, T / 2, r * .2, W.kunyit); }
  for (let i = 0; i < 12; i++) for (const y of [176, T - 176]) ketupat(L / 2 + (i - 5.5) * 104, y, 36, i % 2 ? W.kunyit : W.teal);
  for (let j = 0; j < T; j += 4) { x.fillStyle = `rgba(50,20,5,${.05 + Math.random() * .12})`; x.fillRect(0, j, L, 2); } // benang tenun
  for (let i = 0; i < 26000; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(255,240,215,.13)' : 'rgba(45,18,5,.13)'; x.fillRect(Math.random() * L, Math.random() * T, 7, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(3.3, .014, 1.92), new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: .8, roughness: .95, envMapIntensity: .5, color: '#b3b3b8' }));
  m.receiveShadow = true; m.position.y = .007; g.add(m);
  const n = 130, rumbai = new THREE.InstancedMesh(new THREE.BoxGeometry(.075, .006, .007), new THREE.MeshStandardMaterial({ color: '#b5a27e', roughness: 1 }), n * 2), q = new THREE.Matrix4();
  for (let i = 0; i < n * 2; i++) { const s = i < n ? -1 : 1; q.makeRotationY(acak(-.22, .22)); q.setPosition(s * 1.684, .004, -.95 + (i % n) / (n - 1) * 1.9); rumbai.setMatrixAt(i, q); } rumbai.receiveShadow = true; g.add(rumbai);
  g.position.set(0, 0, .82); return g;
}

// Di Sehati bagian bawah pot tertutup meja, jadi potnya melayang. Di sini pot itu diberi bangku kayu.
function bangku(x, z, tinggi, r) {
  const g = new THREE.Group(), kayu = new THREE.MeshStandardMaterial({ color: '#6b3d20', roughness: .6, envMapIntensity: .5 }), tambah = (geo, px, py, pz) => { const m = new THREE.Mesh(geo, kayu); m.position.set(px, py, pz); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  tambah(new THREE.LatheGeometry([[0, -.03], [r - .012, -.03], [r, -.02], [r, -.008], [r - .01, 0], [0, 0]].map(q => new THREE.Vector2(...q)), 48), 0, tinggi, 0);
  for (let i = 0; i < 4; i++) { const s = Math.PI / 4 + i * Math.PI / 2, m = tambah(new THREE.CylinderGeometry(.019, .013, tinggi - .02, 14), Math.cos(s) * r * .78, (tinggi - .02) / 2, Math.sin(s) * r * .78); m.rotation.set(Math.sin(s) * .12, 0, -Math.cos(s) * .12); m.rotation.x *= -1; m.rotation.z *= -1; }
  const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), k = c.getContext('2d'), w = k.createRadialGradient(32, 32, 4, 32, 32, 32); w.addColorStop(0, 'rgba(20,8,2,.6)'); w.addColorStop(1, 'rgba(20,8,2,0)'); k.fillStyle = w; k.fillRect(0, 0, 64, 64);
  const teduh = new THREE.Mesh(new THREE.PlaneGeometry(r * 3.2, r * 3.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); teduh.rotation.x = -Math.PI / 2; teduh.position.y = .006; g.add(teduh);
  g.position.set(x, 0, z); return g;
}

// Di game lain bagian bawah badan tertutup meja. Di sini terlihat, jadi cacat kecil di busana dirapikan saat dimuat.
function rapikan(akar, sari) {
  const warnai = (m, kode) => { // titik = letak di pose asal, sebelum tulang bergerak
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 titik;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntitik = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 titik;').replace('#include <map_fragment>', '#include <map_fragment>\n' + kode);
    }; m.customProgramCacheKey = () => kode; m.needsUpdate = true;
  };
  akar.traverse(o => {
    if (!o.isMesh) return; const m = o.material;
    if (m.name === 'celana') warnai(m, `float noda = (1. - smoothstep(.025, .06, abs(titik.x))) * smoothstep(-.06, -.035, titik.y - ${sari ? '.69' : '.76'}) * (1. - smoothstep(.015, .04, titik.y - ${sari ? '.69' : '.76'})); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03, .085, .17), noda);`); // noda cokelat di selangkangan
    if (sari && m.name === 'sepatu') warnai(m, 'diffuseColor.rgb *= min(1., .055 / max(.001, dot(diffuseColor.rgb, vec3(.33))));'); // label putih
    if (sari && m.name === 'kaos') { // ujung kaos sedikit dilebarkan supaya celana tidak menembusnya
      const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const u = halus((.92 - p.getY(i)) / .08), l = 1 + .05 * u; if (u > 0 && Math.abs(p.getX(i)) < .21) p.setXYZ(i, p.getX(i) * l, p.getY(i) - .010 * u, p.getZ(i) * l); }
      p.needsUpdate = true;
    }
  });
}

export async function siapkanAdegan(kanvas) {
  const p = panggung(kanvas), dunia = p.adegan; dunia.background = new THREE.Color('#24403e');
  const G = muatGerakan('aset-1/tokoh/gaya');
  const [ruang, raka, sari] = await Promise.all([muatLatar('aset-1/ruang/ruang.gltf', ['ruang', 'isi', 'depan'], p.layar), muatTokoh('aset-1/tokoh/raka/raka.gltf', G), muatTokoh('aset-1/tokoh/sari/sari.gltf', G), document.fonts.load('700 40px Fredoka')]);
  ruang.traverse(o => { if (o.isMesh && o.name.startsWith('depan')) o.visible = false; }); // meja Sehati disingkirkan
  dunia.add(ruang, karpet(), bangku(-2.4, -1.0, .352, .23), bangku(2.62, -1.05, .152, .21)); p.alas(6.5, 3.6, 0, .003, .9);
  const T = [raka, sari].map((k, i) => {
    k.akar.traverse(o => { if (/^celemek/.test(o.name) || (o.isMesh && [].concat(o.material).some(m => m.name === 'celemek'))) o.visible = false; });
    rapikan(k.akar, i === 1); k.akar.position.set(TEPI[i] * .55, 0, .7); dunia.add(k.akar);
    return { k, peran: 'santai', gaya: null, t: 0, x: TEPI[i] * .55, z: .7, y: 0, naik: 0, putar: 0, sorak: 0, tiru: null };
  });

  // Kertas warna-warni saat tebakan benar.
  const N = 90, kertas = new THREE.InstancedMesh(new THREE.PlaneGeometry(.035, .022), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N), D = Array.from({ length: N }, () => ({ hidup: 0 })), dm = new THREE.Object3D();
  kertas.frustumCulled = false; const WARNA = ['#e8402f', '#ffd36b', '#2fa39b', '#ff8a6b', '#fff6e3'].map(w => new THREE.Color(w)); for (let i = 0; i < N; i++) kertas.setColorAt(i, WARNA[i % 5]); dunia.add(kertas);
  let berikutKertas = 0;
  function tabur(x, z, n = 30) { for (let i = 0; i < n; i++) Object.assign(D[berikutKertas++ % N], { hidup: 2.2, x: x + acak(-.15, .15), y: 1.5, z: z + acak(-.1, .2), vx: acak(-1.2, 1.2), vy: acak(1.4, 3.2), vz: acak(-.5, .8), a: acak(0, 6), b: acak(3, 11) }); }

  /* ----- gaya jadi gerak ----- */
  const pangkal = V(), a = V(), b = V(), q = new THREE.Quaternion();
  const arah = (huruf, sisi, ke) => { ke.set(0, 0, 0); if (typeof huruf !== 'string') return ke.set(huruf[0] * sisi, huruf[1], huruf[2]).normalize(); for (const c of huruf) { const d = ARAH[c]; ke.x += d[0] * sisi; ke.y += d[1]; ke.z += d[2]; } return ke.normalize(); };
  const siku = s => s && V(...s);
  function terapkan(o, f, dt) { // f = hasil CONTOH[...].f(t)
    const k = o.k, r = k.akar.quaternion; k.tulang.upperarm_l.getWorldPosition(pangkal).add(k.tulang.upperarm_r.getWorldPosition(a)).multiplyScalar(.5);
    for (const [s, sisi] of [['l', 1], ['r', -1]]) {
      const h = f[s]; if (!h) { k.tangan(s, null); continue; }
      const titik = V(h.x * sisi, h.y, h.z).multiplyScalar(k.lengan).applyQuaternion(r).add(pangkal);
      titik.y = Math.max(.06, titik.y); k.tangan(s, titik, { jari: arah(h.jari, sisi, a).applyQuaternion(r), telapak: arah(h.telapak, sisi, b).applyQuaternion(r), genggam: h.genggam, kaku: f.kaku || 130, siku: siku(h.siku) });
    }
    k.condong(...(f.condong || [0, 0, 0])); k.geser(f.geser || 0); const l = f.lihat || [0, .3, 4]; k.lihat.set(...l).applyQuaternion(r).add(pangkal);
    for (const n of ['senyum', 'kaget', 'sedih', 'fokus', 'buka']) k.muka(n, f[n] || (n === 'senyum' ? .2 : 0)); o.naik += ((f.naik || 0) - o.naik) * (1 - Math.exp(-30 * dt));
  }
  const TEBAK = [ // sikap penebak, berganti tiap beberapa detik
    t => ({ r: { x: .06, y: .06, z: .32, jari: 'at', telapak: 'm', genggam: .75 }, l: { x: -.1, y: -.38, z: .34, jari: 't', telapak: 'm', genggam: .4 }, fokus: .6, condong: [3, 0, 5 * Math.sin(t)] }),
    t => ({ r: { x: .16, y: .1, z: .85, jari: 'd', telapak: 't', genggam: .1 }, senyum: .7, buka: .4 * Math.abs(Math.sin(t * 7)), condong: [8, 0, 0] }),
    t => ({ r: { x: .62, y: -.28, z: .4, jari: 'ld', telapak: 'a', genggam: .1 }, l: { x: .62, y: -.28, z: .4, jari: 'ld', telapak: 'a', genggam: .1 }, senyum: .5, condong: [-2, 0, 6 * Math.sin(t * 1.4)] }),
  ];
  const SORAK = t => { const u = { x: .34, y: .8 + .12 * Math.sin(t * 14), z: .15, jari: 'a', telapak: 'd', genggam: .85, siku: [1, 0, -.2] }; return { l: u, r: u, senyum: 1, buka: .5, naik: .12 * Math.abs(Math.sin(t * 7)) }; };

  function langkah(dt, t) {
    T.forEach((o, i) => {
      const { k } = o, teman = T[1 - i]; o.t += dt; let f = {}, klip = 'diam', putar = 0, cepat = 1;
      const [tx, tz] = o.peran === 'tampil' ? [TENGAH[i], Z[0]] : o.peran === 'samping' ? [TEPI[i], Z[1]] : [TEPI[i] * .55, .7], jauh = Math.hypot(tx - o.x, tz - o.z);
      if (o.sorak > 0) { o.sorak -= dt; f = SORAK(t + i); }
      else if (o.gaya) { const c = CONTOH[o.gaya]; klip = c.k; putar = c.y * (i ? -1 : 1); f = c.f(o.t); cepat = c.cepat || 1; }
      else if (o.tiru?.ada) f = tiruan(o.tiru);
      else if (o.peran === 'samping') { f = TEBAK[Math.floor(o.t / 3.4 + i) % 3](t); putar = i ? -38 : 38; f.lihat = null; }
      else if (o.santai) klip = o.santai;
      if (jauh > .05) { // pindah tempat dengan berjalan
        const v = Math.min(jauh, 1.35 * dt); o.x += (tx - o.x) / jauh * v; o.z += (tz - o.z) / jauh * v;
        if (jauh > .12 && !(o.sorak > 0)) { klip = 'jalan'; putar = jepit(Math.atan2(tx - o.x, tz - o.z) * 180 / Math.PI, -75, 75); f = {}; }
      }
      k.gerak(klip); o.putar += (putar - o.putar) * (1 - Math.exp(-7 * dt)); k.akar.rotation.y = o.putar * Math.PI / 180; k.akar.position.set(o.x, .014 + o.naik, o.z); k.akar.updateMatrixWorld(true);
      terapkan(o, f, dt); if (f.lihat === null) k.lihat.set(teman.x, 1.35, teman.z); k.langkah(dt * cepat, t);
    });
    let ada = false; D.forEach((d, i) => {
      if (d.hidup > 0) { d.hidup -= dt; d.vy -= 5.2 * dt; const r = Math.exp(-1.7 * dt); d.vx *= r; d.vz *= r; d.vy = Math.max(-.9, d.vy); d.x += d.vx * dt; d.y = Math.max(.02, d.y + d.vy * dt); d.z += d.vz * dt; d.a += d.b * dt; dm.position.set(d.x, d.y, d.z); dm.rotation.set(d.a, d.a * .7, d.a * .4); dm.scale.setScalar(halus(d.hidup * 3)); ada = true; } else dm.scale.setScalar(0);
      dm.updateMatrix(); kertas.setMatrixAt(i, dm.matrix);
    }); kertas.visible = ada; kertas.instanceMatrix.needsUpdate = true;
  }
  function tiruan(o) { // tangan pemain di depan kamera menggerakkan tangan tokoh
    const h = (s, sisi) => { const x = o.tangan[s]; return x.ada ? { x: jepit(x.x * sisi, -1.6, 3) * .36, y: jepit(-x.y * .42, -.95, .95), z: .42, jari: x.y < 1 ? 'a' : 'b', telapak: x.y < 1 ? 'd' : 't', genggam: .15 } : null; };
    return { l: h('l', 1), r: h('r', -1), senyum: .5, kaku: 170 };
  }

  return {
    p, T, langkah, tabur,
    // peran: 'tampil' di tengah, 'samping' di tepi, 'santai' berdiri berdua. santai = nama gerak dasar.
    peran(i, peran, santai = null) { T[i].peran = peran; T[i].santai = santai; if (peran === 'santai') T[i].tiru = null; },
    contoh(i, gaya) { const o = T[i]; if (o.gaya === gaya) return; o.gaya = gaya; o.t = 0; },
    tiru(i, orang) { T[i].tiru = orang; },
    sorak(i, lama = .9) { T[i].sorak = lama; tabur(T[i].x, T[i].z); },
    kepala(i) { return T[i].k.tulang.head.getWorldPosition(V()).add(V(0, .34, 0)); },
  };
}
