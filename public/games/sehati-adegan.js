// Adegan Sehati: ruang tamu, dua tokoh, dua tudung saji berisi jawaban, dan gerak-gerik mereka.
import { THREE, panggung, muatLatar, muatTokoh, muatGerakan, halus, jepit } from './panggung.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), acak = (a, b) => a + Math.random() * (b - a);
const X = [-.41, .41], MEJA = .915, ZT = .50, TINGGI = .235; // letak tokoh, permukaan meja, letak tudung
export const NAIK = .9; // lama tudung diangkat, dalam detik

/* ---------- tudung saji ---------- */
function anyaman(warna) { // gambar anyaman bambu dengan motif belah ketupat
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 512 }), b = Object.assign(document.createElement('canvas'), { width: 1024, height: 512 }), x = c.getContext('2d'), y = b.getContext('2d'), n = 16;
  for (let i = 0; i < 1024 / n; i++) for (let j = 0; j < 512 / n; j++) {
    const u = i % 16, k = Math.abs(u - 7.5) + Math.abs((j % 16) - 7.5), w = j > 29 || j < 2 ? warna[0] : k < 3 ? warna[1] : k < 5.5 ? warna[2] : k < 7.5 ? warna[0] : k > 12.5 ? warna[1] : '#e9c98a', datar = (i + j) % 2;
    x.fillStyle = w; x.fillRect(i * n, j * n, n, n); x.fillStyle = `rgba(60,25,5,${.04 + Math.random() * .13})`; x.fillRect(i * n, j * n, n, n);
    for (let s = 0; s < 4; s++) { x.fillStyle = `rgba(${Math.random() < .5 ? '255,240,200' : '60,25,5'},.13)`; const o = Math.random() * n; datar ? x.fillRect(i * n, j * n + o, n, 1) : x.fillRect(i * n + o, j * n, 1, n); }
    const g = datar ? y.createLinearGradient(0, j * n, 0, (j + 1) * n) : y.createLinearGradient(i * n, 0, (i + 1) * n, 0); g.addColorStop(0, '#222'); g.addColorStop(.5, datar ? '#fff' : '#bbb'); g.addColorStop(1, '#222'); y.fillStyle = g; y.fillRect(i * n, j * n, n, n);
    x.fillStyle = 'rgba(50,20,4,.35)'; datar ? x.fillRect(i * n, j * n, n, 1.5) : x.fillRect(i * n, j * n, 1.5, n);
  }
  return [c, b].map((k, i) => { const t = new THREE.CanvasTexture(k); t.wrapS = THREE.RepeatWrapping; t.repeat.x = 1; t.anisotropy = 8; if (!i) t.colorSpace = THREE.SRGBColorSpace; return t; });
}
function tudung(warna) {
  const g = new THREE.Group(), [map, bump] = anyaman(warna), P = [[.212, 0], [.210, .03], [.202, .07], [.186, .112], [.160, .152], [.122, .186], [.075, .210], [.03, .222], [.001, .224]].map(p => new THREE.Vector2(...p));
  const kubah = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(P).getPoints(48), 96), new THREE.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 2.2, roughness: .58, clearcoat: .25, clearcoatRoughness: .4, side: THREE.DoubleSide }));
  const kayu = new THREE.MeshPhysicalMaterial({ color: warna[0], roughness: .35, clearcoat: .6, clearcoatRoughness: .2 });
  const bibir = new THREE.Mesh(new THREE.TorusGeometry(.212, .0075, 14, 96).rotateX(Math.PI / 2), kayu); bibir.position.y = .006;
  const kenop = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve([[.001, 0], [.022, .001], [.014, .012], [.019, .026], [.023, .037], [.016, .049], [.001, .052]].map(p => new THREE.Vector2(...p))).getPoints(30), 40), kayu); kenop.position.y = .221;
  g.add(kubah, bibir, kenop); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return g;
}

/* ---------- kartu jawaban ---------- */
function kartu(warna) {
  const g = new THREE.Group(), c = Object.assign(document.createElement('canvas'), { width: 768, height: 480 }), x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const s = new THREE.Shape(), a = .185, b = .1156, r = .022; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5);
  const muka = new THREE.ShapeGeometry(s, 10), p = muka.attributes.position, uv = muka.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + a) / (2 * a), (p.getY(i) + b) / (2 * b));
  const m = new THREE.Mesh(muka, new THREE.MeshStandardMaterial({ map: t, roughness: .75 })); m.position.z = .0085; const tebal = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .006, bevelSize: .002, bevelThickness: .002, bevelSegments: 3 }), new THREE.MeshStandardMaterial({ color: warna, roughness: .6 }));
  g.add(m, tebal); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  g.userData.tulis = (kecil, besar) => {
    x.fillStyle = '#fff8e8'; x.fillRect(0, 0, 768, 480); x.strokeStyle = warna; x.lineWidth = 20; x.beginPath(); x.roundRect(26, 26, 716, 428, 44); x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = warna; x.font = '600 72px Fredoka, sans-serif'; x.fillText(kecil, 384, 108, 660); x.fillStyle = '#3a2114';
    let u = 138, baris; do { x.font = `700 ${u}px Fredoka, sans-serif`; baris = ['']; for (const k of besar.split(' ')) { const j = baris.at(-1) ? baris.at(-1) + ' ' + k : k; if (x.measureText(j).width > 640 && baris.at(-1)) baris.push(k); else baris[baris.length - 1] = j; } u -= 8; } while (u > 50 && (baris.length > 2 || (baris.length > 1 && u > 112) || baris.some(b => x.measureText(b).width > 640)));
    baris.forEach((b, i) => x.fillText(b, 384, (baris.length > 1 ? 302 : 280) + (i - (baris.length - 1) / 2) * (u + 8), 660)); t.needsUpdate = true;
  };
  return g;
}

/* ---------- adegan ---------- */
export async function siapkanAdegan(kanvas) {
  const p = panggung(kanvas), dunia = p.adegan; dunia.background = new THREE.Color('#24403e');
  const G = muatGerakan('aset-1/tokoh/gerakan');
  const [ruang, raka, sari] = await Promise.all([muatLatar('aset-1/ruang/ruang.gltf', ['ruang', 'isi', 'depan'], p.layar), muatTokoh('aset-1/tokoh/raka/raka.gltf', G), muatTokoh('aset-1/tokoh/sari/sari.gltf', G), document.fonts.load('700 40px Fredoka')]);
  const T = [raka, sari], BAWAH = [0, .09], luar = ['r', 'l'], dalam = ['l', 'r'], arahLuar = [-1, 1]; // Sari lebih pendek, jadi berdiri di pijakan
  dunia.add(ruang); p.alas(6, 2, 0, .004, -.3); p.alas(3.2, .64, 0, .9165, .53);
  T.forEach((t, i) => { t.akar.position.set(X[i], BAWAH[i], 0); t.akar.traverse(o => { if (o.isMesh && [].concat(o.material).some(m => m.name === 'celemek')) o.visible = false; if (/^celemek/.test(o.name)) o.visible = false; }); dunia.add(t.akar); });
  const lid = [tudung(['#0f6a68', '#c2371f', '#f0b23c']), tudung(['#b3261b', '#0f6a68', '#f0b23c'])], isi = [kartu('#0d5f5f'), kartu('#b3261b')];
  lid.forEach((l, i) => { l.position.set(X[i], MEJA, ZT); l.rotation.y = i * .7; dunia.add(l, isi[i]); isi[i].visible = false; isi[i].rotation.x = -.30; });

  // Hati kecil yang naik saat jawabannya sama.
  const hatiGbr = (() => { const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), x = c.getContext('2d'); x.translate(64, 60); x.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2; x.lineTo(3.3 * 16 * Math.sin(a) ** 3, -3.3 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))); } x.fillStyle = '#fff'; x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const hati = Array.from({ length: 26 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: hatiGbr, transparent: true, depthWrite: false, opacity: 0, color: ['#e8402f', '#ff8a6b', '#ffd36b'][Math.floor(Math.random() * 3)] })); s.visible = false; dunia.add(s); return s; });

  /* ----- sikap tokoh ----- */
  let sikap = ['diam', 'diam'], tBuka = -1, cocok = null, tHasil = 0, kaget = false; const tiru = [null, null], v = V(), w = V();
  const genggam = (titik, jari, telapak, maju = .085, turun = .035) => v.copy(titik).addScaledVector(jari, -maju).addScaledVector(telapak, -turun);
  const J = V(0, -.42, .91).normalize(), TP = V(0, -.91, -.42).normalize(); // jari ke depan, telapak ke bawah
  const wajah = (i, o) => { for (const n of ['senyum', 'kaget', 'sedih', 'fokus', 'buka']) T[i].muka(n, o[n] || 0); };
  function atur(i, s) { if (sikap[i] === s) return; sikap[i] = s; T[i].gerak(s === 'ngobrol' ? 'ngobrol' : s === 'pesta' ? 'joget' : 'diam'); }
  function letakLid(i, u) { // u: 0 tertutup, 1 sudah diletakkan di samping
    const a = halus(u / .55), b = halus((u - .4) / .6); return w.set(X[i] + arahLuar[i] * .43 * b, MEJA + .27 * a * (1 - b) + .005 * Math.sin(b * Math.PI), ZT - .03 * b);
  }

  function langkah(dt, t) {
    const u = tBuka < 0 ? 0 : jepit((tBuka += dt) / NAIK, 0, 1), selesai = tBuka > NAIK + .25; if (selesai) tHasil += dt;
    T.forEach((k, i) => {
      const y0 = BAWAH[i], s = sikap[i], bx = X[i], l = lid[i]; l.position.copy(letakLid(i, u)); l.rotation.z = -arahLuar[i] * .30 * Math.sin(halus(u) * Math.PI);
      const q = halus((u - .12) / .4); isi[i].visible = q > 0; isi[i].scale.setScalar(Math.max(.001, .55 + .45 * q)); isi[i].position.set(bx, MEJA + .125 * (.55 + .45 * q), ZT + .03);
      // Bawaan: badan tegak, dua tangan mengikuti gerak dasar.
      let kanan = null, kiri = null, x = 0, y = 0, lihat = [0, 1.45, 5];
      if (tBuka >= 0 && !selesai) { // mengangkat tudung dengan tangan luar
        kanan = [genggam(V(l.position.x, l.position.y + .262, l.position.z), J, TP).clone(), { jari: J, telapak: TP, genggam: .75, kaku: 420 }]; x = 9; lihat = [bx, .95, .6]; k.muka('fokus', .3);
      } else if (selesai && cocok && tHasil < 2.0 && s !== 'pesta') { // tos di tengah
        const a = tHasil < .45 ? .10 : tHasil < .75 ? 0 : .012 + .02 * halus((tHasil - .75) / .5); kiri = [V(arahLuar[i] * (.027 + a), 1.36, .30), { jari: V(-arahLuar[i] * .12, 1, .1), telapak: V(-arahLuar[i], 0, .12), genggam: .06, kaku: 260 }];
        x = 5; y = -arahLuar[i] * 12; lihat = [X[1 - i], 1.52, .15]; wajah(i, { senyum: 1, buka: .25 });
      } else if (selesai) { lihat = tHasil < 1.6 ? [X[1 - i], .98, .6] : [X[1 - i], 1.5, 0]; }
      else if (s === 'mata') { // menutup mata dengan dua telapak
        const buat = a => [V(bx + a * .088, y0 + k.tinggi - .118, .225), { jari: V(-a * .62, .78, -.05).normalize(), telapak: V(-a * .05, 0, -1).normalize(), genggam: .12, kaku: 120 }];
        [kiri, kanan] = i ? [buat(-1), buat(1)] : [buat(1), buat(-1)]; x = 4; lihat = [bx, 1.2, 2]; wajah(i, { senyum: .5 });
      } else if (s === 'pikir') { // tangan di dagu, mata ke atas
        const a = arahLuar[i]; kanan = [V(bx + a * .045, y0 + k.tinggi - .165, .175), { jari: V(-a * .45, .88, -.05).normalize(), telapak: V(-a * .25, .1, -.95).normalize(), genggam: .75, kaku: 60 }];
        y = -a * 6; const f = Math.sin(t * .5 + i * 2); lihat = [bx + a * (.7 + f * .4), 2.1 + f * .15, 2.2]; wajah(i, { fokus: .45, senyum: .15 });
      } else if (s === 'sudah') { lihat = [X[1 - i], 1.5, .25]; wajah(i, { senyum: .75 }); }
      else if (s === 'tiru' && tiru[i]?.ada) { // tangan pemain di depan kamera menggerakkan tangan tokoh
        const buat = n => { const h = tiru[i].tangan[n]; return h.ada ? [V(bx + jepit(h.x, -2.1, 2.1) * .30, Math.max(MEJA + .1, y0 + k.bahu.y - jepit(h.y, -2, 1.6) * .28), .28), { jari: V(0, 1, .15), telapak: V(0, 0, 1), genggam: .15, kaku: 160 }] : null; };
        const kr = buat('l'), kn = buat('r'); k.tangan('l', kr?.[0] || null, kr?.[1]); k.tangan('r', kn?.[0] || null, kn?.[1]); k.condong(2); k.lihat.set(...lihat); wajah(i, { senyum: .5 }); k.langkah(dt, t); return;
      }
      if (s === 'pesta' || s === 'ngobrol') { kiri = kanan = null; x = y = 0; }
      k.tangan(luar[i], kanan?.[0] || null, kanan?.[1]); k.tangan(dalam[i], kiri?.[0] || null, kiri?.[1]); k.condong(x, y); k.lihat.set(...lihat); k.langkah(dt, t);
    });
    if (selesai && !kaget) { kaget = true; if (!cocok) T.forEach((k, i) => { wajah(i, { kaget: .7, buka: .3 }); k.sekali(i ? 'tidak' : 'kaget', i ? 1.5 : .8); }); }
    if (kaget === true && !cocok && tHasil > .9) { kaget = 'reda'; T.forEach((_, i) => wajah(i, { senyum: .8 })); }
    for (const s of hati) { const d = s.userData; if (!s.visible) continue; d.t += dt; const a = d.t / d.l; if (a >= 1) { s.visible = false; continue; } if (a < 0) { s.material.opacity = 0; continue; } s.position.set(d.x + Math.sin(d.t * 3 + d.f) * .05, 1.12 + a * 1.0, d.z); s.scale.setScalar(d.s * halus(a * 5)); s.material.opacity = 1 - halus((a - .6) / .4); }
  }

  return {
    p, T, langkah, tiru,
    sikap(a, b) { atur(0, a); atur(1, b); },
    tulis(i, kecil, besar) { isi[i].userData.tulis(kecil, besar); },
    // Tudung mulai diangkat. Hasilnya baru terlihat dari sikap tokoh setelah tudung terbuka.
    buka(sama) { tBuka = 0; tHasil = 0; cocok = sama; kaget = false; },
    rayakan() { hati.forEach((s, i) => { Object.assign(s.userData, { t: -acak(0, .7), l: acak(1.5, 2.5), x: acak(-.75, .75), z: acak(.15, .55), s: acak(.05, .12), f: i }); s.visible = true; }); },
    tutup() { tBuka = -1; cocok = null; kaget = false; [0, 1].forEach(i => wajah(i, { senyum: .4 })); },
  };
}
