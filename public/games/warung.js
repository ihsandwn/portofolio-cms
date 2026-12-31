// Warung Berdua: adegan, masukan (sentuh, mouse, keyboard, kamera), dan alur layar. Aturan mainnya ada di warung-aturan.js.
import { THREE, panggung, muatLatar, muatTokoh, muatGerakan, muatAlat, punyaWebGL2, halus, jepit } from './panggung.js';
import { warung, pembantu, bintang, BAHAN, LAMA_OPER } from './warung-aturan.js';
import { pelacak, pesanKamera } from './tubuh.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const V = (x, y, z) => new THREE.Vector3(x, y, z), acak = (a, b) => a + Math.random() * (b - a);
const SISI = ['siap', 'masak'], NAMA = { siap: 'Raka', masak: 'Sari' };
const URUT = ['cabai', 'bawang', 'jahe', 'jeruk', 'telur'];
// Letak benda di meja, sama dengan yang dipanggang di tools/game-3d/dapur2.py.
const WADAH = { cabai: V(-1.84, .97, .70), bawang: V(-1.56, .97, .70), jahe: V(-1.28, .97, .70), jeruk: V(-1.70, .97, .43), telur: V(-1.42, .97, .43) };
const TALENAN = V(-.86, .952, .47), TIKAR = V(0, .925, .50), WAJAN = V(.74, 1.008, .50), BAKI = V(1.42, .925, .48);
const BERDIRI = { siap: -1.10, masak: .95 };

/* ---------- suara ---------- */
const bunyi = (() => {
  let ac, induk, desis, nyala = true; try { nyala = localStorage.getItem('warung-berdua-suara') !== 'mati'; } catch { /* penyimpanan diblokir */ }
  const nada = (f, w = 0, l = .15, jenis = 'sine', v = .2, f2) => {
    if (!ac || !nyala) return; const t = ac.currentTime + w, o = ac.createOscillator(), g = ac.createGain();
    o.type = jenis; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + l);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + l); o.connect(g).connect(induk); o.start(t); o.stop(t + l + .02);
  };
  return {
    get nyala() { return nyala; },
    ganti() { nyala = !nyala; try { localStorage.setItem('warung-berdua-suara', nyala ? 'hidup' : 'mati'); } catch { /* penyimpanan diblokir */ } if (induk) induk.gain.value = nyala ? .8 : 0; },
    buka() {
      if (ac) { ac.resume().catch(() => {}); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      try { ac = new A(); } catch { return; }
      induk = ac.createGain(); induk.gain.value = nyala ? .8 : 0; induk.connect(ac.destination);
      const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .02 ? 1 : .35);
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = .6; desis = ac.createGain(); desis.gain.value = 0; s.connect(f).connect(desis).connect(induk); s.start(); document.addEventListener('visibilitychange', () => { (document.hidden ? ac.suspend() : ac.resume()).catch(() => {}); });
    },
    desis(v) { if (desis) desis.gain.setTargetAtTime(v, ac.currentTime, .15); },
    ambil() { nada(520, 0, .1, 'triangle', .18, 760); }, potong() { nada(190, 0, .07, 'square', .07, 90); nada(1500, 0, .03, 'triangle', .06); },
    oper() { nada(420, 0, .22, 'sine', .14, 700); }, masuk() { nada(240, 0, .18, 'sine', .2, 120); }, salah() { nada(210, 0, .16, 'sawtooth', .07, 150); nada(160, .14, .2, 'sawtooth', .07, 110); },
    matang() { nada(880, 0, .3, 'sine', .16); nada(1320, .1, .35, 'sine', .14); }, saji() { [1568, 2093, 2637].forEach((f, i) => nada(f, i * .07, .7, 'sine', .15)); },
    gosong() { nada(300, 0, .5, 'sawtooth', .08, 70); }, hitung(n) { nada(n ? 660 : 990, 0, n ? .15 : .4, 'triangle', .16); }, akhir() { [523, 659, 784, 1047].forEach((f, i) => nada(f, i * .13, .5, 'triangle', .16)); },
  };
})();

/* ---------- adegan ---------- */
async function siapkan() {
  const p = panggung($('#layar')), kabar = $('#pesan-teks');
  const G = muatGerakan('aset-1/tokoh/gerakan');
  const [dapur, raka, sari, alat] = await Promise.all([muatLatar('aset-1/dapur/dapur.gltf', ['ruang', 'isi', 'depan'], p.layar), muatTokoh('aset-1/tokoh/raka/raka.gltf', G), muatTokoh('aset-1/tokoh/sari/sari.gltf', G), muatAlat('aset-1/dapur/alat/alat.gltf')]);
  kabar.textContent = 'Menyalakan kompor…';
  const tokoh = { siap: raka, masak: sari }, dunia = p.adegan;
  dunia.add(dapur, raka.akar, sari.akar); p.alas(6.4, 2.2, 0, .004, -.5); p.alas(4.4, .64, 0, .9115, .54);
  for (const s of SISI) { tokoh[s].akar.position.set(BERDIRI[s], s === 'masak' ? .09 : 0, 0); } // Sari lebih pendek, jadi berdiri di pijakan

  alat.jahe.traverse(m => { if (m.isMesh) m.material.color.setRGB(1.75, 1.12, .50); }); // pindaiannya kelabu, jadi dihangatkan
  // Gambar kecil tiap bahan untuk kartu pesanan, difoto dari model yang sama.
  const ikon = {}; {
    const s = new THREE.Scene(), k = new THREE.PerspectiveCamera(24, 1, .01, 5); s.environment = dunia.environment; const l = new THREE.DirectionalLight('#fff4e4', 3); l.position.set(-1, 2, 2); s.add(l);
    p.layar.setPixelRatio(1); p.layar.setSize(128, 128, false); p.layar.setViewport(0, 0, 128, 128); p.layar.setClearColor(0, 0);
    // Kanvas utama tidak tembus pandang, jadi latarnya disamakan dengan kartu.
    s.background = new THREE.Color('#fff6e3');
    for (const b of URUT) {
      const o = alat[b].clone(); o.position.set(0, 0, 0); o.rotation.set(.35, .6, b === 'cabai' ? .5 : 0); s.add(o); const bola = new THREE.Box3().setFromObject(o).getBoundingSphere(new THREE.Sphere());
      k.position.copy(bola.center).add(V(0, bola.radius * 1.2, bola.radius * 4.9)); k.lookAt(bola.center); p.layar.clear(); p.layar.render(s, k); ikon[b] = p.layar.domElement.toDataURL('image/png'); s.remove(o);
    }
  }

  /* ----- alat ----- */
  const { wajan, centong, pisau, mangkuk, bel } = alat;
  wajan.position.copy(WAJAN); wajan.rotation.y = -.87; bel.position.set(1.10, .912, .70); dunia.add(wajan, centong, pisau, bel);
  const bahanDi = {}; for (const b of URUT) { const o = bahanDi[b] = alat[b]; o.visible = false; dunia.add(o); }
  // Bahan dan pisau diputar sedikit supaya mata pisau terlihat dari depan.
  const SERONG = .55, SUMBU = V(Math.cos(SERONG), 0, -Math.sin(SERONG)), BILAH = V(Math.sin(SERONG), -.12, Math.cos(SERONG)).normalize();
  const irisBidang = new THREE.Plane(V(1, 0, 0), 9); for (const b of URUT) bahanDi[b].traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.side = THREE.DoubleSide; m.material.clippingPlanes = [irisBidang]; } });
  const mangkukOper = mangkuk.clone(); mangkukOper.scale.setScalar(.82); mangkuk.visible = false; dunia.add(mangkuk, mangkukOper);

  // Irisan bahan: keping kecil dengan kulit dan daging yang warnanya beda.
  const bahanWarna = (w, kasar = .45) => new THREE.MeshPhysicalMaterial({ color: w, roughness: kasar, clearcoat: .3, clearcoatRoughness: .3 });
  const keping = (r, t, kulit, daging, sisi = 28) => { const g = new THREE.CylinderGeometry(r, r * .97, t, sisi), m = [bahanWarna(kulit), bahanWarna(daging), bahanWarna(daging)]; return () => new THREE.Mesh(g, m); };
  const cincin = (() => { const g = new THREE.TorusGeometry(.021, .0042, 10, 30).rotateX(Math.PI / 2).scale(1, 1.3, 1), g2 = new THREE.TorusGeometry(.011, .0036, 10, 26).rotateX(Math.PI / 2).scale(1, 1.3, 1), m = bahanWarna('#f3dccb', .3), m2 = bahanWarna('#e9c3c4', .3); return () => { const a = new THREE.Group(); a.add(new THREE.Mesh(g, m), new THREE.Mesh(g2, m2)); return a; }; })();
  const ceplok = (() => {
    const g = new THREE.SphereGeometry(1, 40, 18), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), k = 1 + .10 * Math.sin(a * 3 + 1) + .06 * Math.sin(a * 5); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); } g.computeVertexNormals();
    const putih = bahanWarna('#fffaf0', .3), kuning = bahanWarna('#ffa51f', .2), k = new THREE.SphereGeometry(.0165, 28, 18);
    return () => { const a = new THREE.Group(), w = new THREE.Mesh(g, putih), y = new THREE.Mesh(k, kuning); w.scale.set(.046, .007, .046); y.scale.y = .62; y.position.y = .006; a.add(w, y); return a; };
  })();
  const IRIS = { cabai: [8, keping(.0115, .007, '#b80f0b', '#ee5a3a')], bawang: [8, cincin], jahe: [6, keping(.019, .006, '#b08a5c', '#f0d47c')], jeruk: [6, keping(.029, .006, '#5f9a1c', '#d3e57e')], telur: [1, ceplok] };
  let potongan = []; // semua irisan yang sedang ada di talenan, mangkuk, atau wajan
  const buatIris = (b, di) => { const m = IRIS[b][1](); m.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); dunia.add(m); const i = potongan.filter(x => x.b === b && x.di === di).length; const o = { m, b, di, i, p: V(), a: acak(0, 6.28), r: Math.sqrt(Math.random()) * .085, putar: acak(0, 6.28), miring: acak(-.5, .5) }; potongan.push(o); return o; };
  const hapusIris = f => { potongan = potongan.filter(o => { if (!f(o)) return true; dunia.remove(o.m); return false; }); };

  // Isi wajan: butir nasi atau saus.
  const N = 420, nasiGeo = new THREE.CapsuleGeometry(.0034, .0085, 4, 8), gundukan = R => { const m = new THREE.InstancedMesh(nasiGeo, new THREE.MeshPhysicalMaterial({ color: '#fff7e6', roughness: .42, clearcoat: .25 }), N), o = new THREE.Object3D(); for (let i = 0; i < N; i++) { const r = Math.sqrt(i / N) * R, a = i * 2.39996; o.position.set(Math.cos(a) * r, .030 * (1 - (r / R) ** 2) + .012 + acak(0, .005) + (r / R) ** 3 * .014, Math.sin(a) * r); o.rotation.set(acak(-.6, .6), acak(0, 6), 1.57 + acak(-.5, .5)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; };
  const nasi = gundukan(.118), saus = new THREE.Mesh(new THREE.CircleGeometry(.128, 56).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#a3240c', roughness: .16, clearcoat: 1, clearcoatRoughness: .08 })); saus.position.y = .024; saus.receiveShadow = true; wajan.add(nasi, saus);
  const nasiSaji = gundukan(.080), sausSaji = saus.clone(); nasiSaji.position.y = .045; sausSaji.scale.setScalar(.70); sausSaji.position.y = .066; const hiasan = new THREE.Group(); mangkuk.add(nasiSaji, sausSaji, hiasan);
  const putih = new THREE.Color('#fff7e6'), matangW = new THREE.Color('#e39a45');

  // Uap dan asap: gumpalan lembut yang naik dan memudar.
  const uapGbr = (() => { const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.5, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const uap = Array.from({ length: 16 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: uapGbr, transparent: true, depthWrite: false, opacity: 0 })); s.userData = { u: i / 16, x: acak(-.09, .09), z: acak(-.08, .08), s: acak(.8, 1.3) }; dunia.add(s); return s; });
  const api = new THREE.PointLight('#5a8cff', 0, .5); api.position.set(WAJAN.x, .98, WAJAN.z + .1); dunia.add(api);

  /* ----- keadaan tampilan ----- */
  let g = null, sudut = 0, sudutKe = 0, pukul = 0, ambilDari = null, sajian = null, asap = 0, goyangBel = 0, tarian = false;
  const gerakAduk = V(), tmp = V(), tmp2 = V(), qa = new THREE.Quaternion(), mt = new THREE.Matrix4();
  const BAWAH = V(0, -1, 0), cermin = { siap: null, masak: null }; // data tangan dari kamera, kalau dipakai
  let tunda = []; const nanti = (d, f) => tunda.push({ d, f }), batalkan = () => { tunda = []; for (const t of [raka, sari]) { t.muka('kaget', .12); t.muka('buka', 0); } };
  function jalankanTunda(dt) { if (!tunda.length) return; const jadi = []; tunda = tunda.filter(x => (x.d -= dt) > 0 || (jadi.push(x), false)); for (const x of jadi) x.f(); }
  const kejadian = {
    ambil(b) { ambilDari = { b, t: 0 }; raka.muka('fokus', .2); bunyi.ambil(); },
    potong() { pukul = 1; const b = g.siap.bahan; if (b !== 'telur') for (let k = 0; k < Math.round(IRIS[b][0] / BAHAN[b].potong); k++) { const o = buatIris(b, 'talenan'); titikIris(o.p).y += .03; } bunyi.potong(); },
    terpotong() { kejadian.potong(); const b = g.siap.bahan; if (b === 'telur') buatIris('telur', 'talenan').p.copy(TALENAN).setY(TALENAN.y + .05); else while (potongan.filter(o => o.di === 'talenan').length < IRIS[b][0]) buatIris(b, 'talenan').p.copy(TALENAN).setY(TALENAN.y + .03); },
    oper() { for (const o of potongan) if (o.di === 'talenan') o.di = 'mangkuk'; bunyi.oper(); },
    masuk() { let n = 0; for (const o of potongan) if (o.di === 'mangkuk') { o.di = 'wajan'; o.lahir = -n++ * .03; } asap = Math.max(asap, .7); bunyi.masuk(); },
    aduk(n = 1) { sudutKe += n * 1.9; },
    salah() { raka.sekali('tidak', 1.6); raka.muka('kaget', .6); nanti(.7, () => raka.muka('kaget', .12)); bunyi.salah(); },
    matang() { bunyi.matang(); },
    gosong() { hapusIris(o => o.di === 'wajan'); asap = 3; sari.sekali('kaget', .8); for (const t of [raka, sari]) { t.muka('kaget', 1); t.muka('buka', .5); nanti(1.1, () => { t.muka('kaget', .12); t.muka('buka', 0); }); } bunyi.gosong(); },
    saji(menu) {
      hiasan.clear(); potongan.filter(o => o.di === 'wajan').forEach(o => { const m = o.m.clone(), a = o.a, r = o.b === 'telur' ? 0 : Math.min(o.r, .055); m.position.set(Math.cos(a) * r, .092 - r * .25 + (o.b === 'telur' ? .006 : 0), Math.sin(a) * r); hiasan.add(m); }); hapusIris(o => o.di === 'wajan');
      nasiSaji.visible = menu.dasar === 'nasi'; sausSaji.visible = !nasiSaji.visible; nasiSaji.material.color.copy(matangW); sajian = { t: 0 }; mangkuk.visible = true; bunyi.masuk();
      nanti(.65, () => { goyangBel = 1; bunyi.saji(); for (const t of [raka, sari]) { t.muka('senyum', 1); nanti(1.5, () => t.muka('senyum', .4)); } raka.sekali('iya', 1.5); });
    },
  };
  const irisX = () => { const b = g.siap.bahan, L = { cabai: .072, bawang: .036, jahe: .062, jeruk: .040, telur: .03 }[b], k = b === 'telur' ? 0 : g.siap.potongan / BAHAN[b].potong; return -L + 2 * L * k; }; // jarak dari tengah bahan, sepanjang SUMBU
  const POTONG = V(TALENAN.x + .03, TALENAN.y, TALENAN.z), titikIris = ke => ke.copy(POTONG).addScaledVector(SUMBU, irisX());
  // Pergelangan yang membuat genggaman tepat di satu titik.
  const genggam = (titik, jari, telapak, maju = .08, turun = .035) => V().copy(titik).addScaledVector(jari.clone().normalize(), -maju).addScaledVector(telapak.clone().normalize(), -turun);
  const GAGANG = V(WAJAN.x + .367, 1.082, WAJAN.z - .310), GJ = V(.55, -.35, .70), GT = V(.2, -.9, -.3), pegangGagang = () => sari.tangan('l', genggam(GAGANG, GJ, GT), { jari: GJ, telapak: GT, genggam: .85, kaku: 200 });
  const pegang = (o, t, s, dy = 0) => { t.letakTangan(s, o.position, .09, .045); o.position.y += dy; };

  /* ----- satu langkah tampilan ----- */
  function langkah(dt, t) {
    jalankanTunda(dt); const main = g && !tarian;
    pukul = Math.max(0, pukul - dt * 5.5); asap = Math.max(0, asap - dt); sudut += (sudutKe - sudut) * (1 - Math.exp(-7 * dt)); goyangBel = Math.max(0, goyangBel - dt * 1.6); bel.rotation.z = Math.sin(t * 40) * .06 * goyangBel;
    const k = main ? g.kirim : null, u = k ? k.t / LAMA_OPER : -1, ada = main && g.siap.bahan;
    if (ambilDari && ((ambilDari.t += dt) > .75 || !ada)) ambilDari = null;

    /* Raka: ambil, potong, oper */
    for (const b of URUT) bahanDi[b].visible = false;
    irisBidang.constant = 9; let cr = cermin.siap;
    if (!main) { raka.tangan('l', null); raka.tangan('r', null); raka.condong(0); raka.geser(0); pisau.position.set(-.86, .962, .35); pisau.rotation.set(Math.PI / 2, 0, Math.PI / 2); }
    else {
      const bl = ada ? bahanDi[g.siap.bahan] : null, dariWadah = ambilDari ? halus((ambilDari.t - .28) / .42) : 1;
      let pisauDi = false;
      if (ambilDari && ambilDari.t < .32) { // tangan kanan menjulur ke wadah
        const w = WADAH[ambilDari.b]; raka.geser(jepit((w.x + 1.35) * .5 - .12, -.3, .1)); raka.condong(16 + (w.z - .4) * 34, -14, 0);
        raka.tangan('r', tmp.set(w.x + .02, w.y + .11, w.z - .09), { jari: V(-.1, -.55, .8), telapak: BAWAH, genggam: ambilDari.t > .2 ? .75 : .15, kaku: 260 }); raka.tangan('l', null); raka.lihat.copy(w);
      } else if (u >= 0 && u < .62) { // dorong mangkuk ke tikar tengah
        raka.geser(.30); raka.condong(9, 18, 0); tmp.copy(mangkukOper.position); raka.tangan('l', tmp2.set(tmp.x - .02, tmp.y + .10, tmp.z - .13), { jari: V(.35, -.25, .9), telapak: V(.2, -.9, .3), genggam: .3, kaku: 200 }); raka.tangan('r', tmp2.set(tmp.x - .15, tmp.y + .07, tmp.z - .06), { jari: V(.3, -.1, .9), telapak: V(1, 0, .1), genggam: .35, kaku: 200 }); raka.lihat.set(.2, 1.2, .5);
      } else if (ada) {
        raka.geser(.22); raka.condong(12, 0, 0); const c = titikIris(V()), x = c.x, telur = g.siap.bahan === 'telur', tangkup = g.siapDioper();
        pisauDi = !telur; const naik = tangkup ? .05 : .035 + .03 * Math.sin(t * 3) * .3 - .045 * Math.sin(Math.min(1, pukul) * Math.PI);
        raka.tangan('l', tmp.set(Math.max(x + .135, POTONG.x + .10), 1.035, TALENAN.z - .11), { jari: V(-.55, -.45, .70), telapak: V(-.45, -.85, -.1), genggam: .5, kaku: 180 });
        raka.tangan('r', telur ? tmp.set(x - .13, 1.10 - .06 * Math.sin(Math.min(1, pukul) * Math.PI), .40) : tmp.set(c.x - BILAH.x * .27 - .035, 1.045 + naik, c.z - BILAH.z * .27), { jari: V(BILAH.x + .1, -.25, BILAH.z), telapak: V(.75, -.6, -.35), genggam: .9, kaku: 420 });
        raka.lihat.copy(TALENAN);
      } else { raka.geser(0); raka.condong(3, 0, 0); raka.tangan('l', null); raka.tangan('r', null); raka.lihat.set(cr ? 0 : .3, 1.35, 3); }
      if (cr && !ada && u < 0) for (const s of 'lr') { const h = cr.tangan[s]; if (h.ada) raka.tangan(s, tmp.set(BERDIRI.siap + h.x * .33, raka.bahu.y - h.y * .33, .34), { jari: V(0, 1, .25), telapak: V(0, -.2, 1), genggam: .12, kaku: 260 }); }
      if (bl) {
        const bhn = g.siap.bahan; bl.visible = bhn === 'telur' ? !g.siapDioper() : !g.siapDioper(); const r = { cabai: .013, bawang: .036, jahe: .016, jeruk: .032, telur: .028 }[bhn];
        tmp.copy(POTONG).y += r; bl.rotation.set(0, SERONG, bhn === 'bawang' || bhn === 'jeruk' || bhn === 'telur' ? Math.PI / 2 : 0);
        if (dariWadah < 1) { if (ambilDari.t > .2) raka.letakTangan('r', tmp2, .10, .05); else tmp2.copy(WADAH[bhn]).y += .02; bl.position.lerpVectors(tmp2, tmp, dariWadah); bl.position.y += Math.sin(dariWadah * Math.PI) * .10; } else { bl.position.copy(tmp); if (bhn === 'telur') bl.rotation.x = Math.sin(pukul * 9) * .25; }
        if (bhn !== 'telur' && g.siap.potongan) irisBidang.normal.copy(SUMBU), irisBidang.constant = -(SUMBU.dot(POTONG) + irisX());
      }
      if (pisauDi && !ambilDari) { raka.letakTangan('r', pisau.position, .075, .03); const bz = V().crossVectors(V(0, -1, 0), BILAH).normalize(); mt.makeBasis(V().crossVectors(BILAH, bz), BILAH, bz); qa.setFromRotationMatrix(mt); pisau.quaternion.slerp(qa, .5); pisau.position.add(tmp.set(0, .09, 0).applyQuaternion(pisau.quaternion)); }
      else { pisau.position.lerp(tmp.set(-.62, .962, .33), .25); pisau.quaternion.slerp(qa.setFromEuler(new THREE.Euler(Math.PI / 2, 0, .35)), .25); }
    }

    /* mangkuk oper: dari talenan ke tikar, lalu dituang Sari ke wajan */
    const diam = V(-.50, .912, .42);
    if (u < 0) { mangkukOper.position.lerp(diam, 1 - Math.exp(-9 * dt)); mangkukOper.rotation.z *= 1 - Math.min(1, 9 * dt); }
    else {
      const a = halus(u / .5), b = halus((u - .55) / .32), tu = halus((u - .82) / .16); mangkukOper.position.lerpVectors(diam, TIKAR, a); if (b > 0) mangkukOper.position.lerp(tmp.set(WAJAN.x - .13, WAJAN.y + .17, WAJAN.z), b); mangkukOper.position.y += Math.sin(b * Math.PI) * .05; mangkukOper.rotation.z = -tu * 1.5;
    }

    /* Sari: terima mangkuk, aduk, sajikan */
    const adaIsi = main && g.wajan.isi.length > 0, cs = cermin.masak;
    gerakAduk.set(Math.cos(sudut) * .062, 0, Math.sin(sudut) * .05); const tengah = tmp2.copy(WAJAN).add(gerakAduk); tengah.y += .035;
    let centongDi = false;
    if (!main) { sari.tangan('l', null); sari.tangan('r', null); sari.condong(0); sari.geser(0); }
    else if (sajian && sajian.t < .85) {
      sari.geser(.22); sari.condong(9, 8, 0); const m = mangkuk.position; sari.tangan('l', V(m.x + .12, m.y + .06, m.z - .07), { jari: V(-.3, 0, .95), telapak: V(-1, .15, .1), genggam: .35, kaku: 260 }); sari.tangan('r', V(m.x - .12, m.y + .06, m.z - .07), { jari: V(.3, 0, .95), telapak: V(1, .15, .1), genggam: .35, kaku: 260 }); sari.lihat.copy(m);
    } else if (u > .42) {
      sari.geser(-.24 + .12 * halus((u - .5) / .4)); sari.condong(10, -16 * (1 - halus((u - .5) / .4)), 0); const m = mangkukOper.position; sari.tangan('r', V(m.x - .115, m.y + .075, m.z - .075), { jari: V(.45, -.05, .9), telapak: V(.9, -.25, -.3), genggam: .35, kaku: 700 }); sari.lihat.copy(m); pegangGagang();
    } else {
      centongDi = true; sari.geser(0); sari.condong(adaIsi ? 9 : 5, 0, 0); const cx = cs && cs.tangan.r.ada && adaIsi ? 1 : 0;
      if (cx) { const h = cs.tangan.r.ada && cs.tangan.l.ada && cs.tangan.l.y < cs.tangan.r.y ? cs.tangan.l : cs.tangan.r; tengah.x = WAJAN.x + jepit(h.x * .09, -.085, .085); tengah.z = WAJAN.z + jepit((h.y - .4) * .09, -.07, .07); }
      sari.tangan('r', V(tengah.x * .6 + (WAJAN.x + .02) * .4, WAJAN.y + .215, tengah.z * .6 + (WAJAN.z - .10) * .4 - .06), { jari: V(-.15, -.45, .85), telapak: V(.75, -.6, .1), genggam: .85, kaku: 200 });
      pegangGagang(); sari.lihat.copy(adaIsi ? WAJAN : V(-.2, 1.3, 3));
    }
    if (cs && centongDi && g.siapSaji()) for (const s of 'lr') { const h = cs.tangan[s]; if (h.ada && h.y < -.4) sari.tangan(s, V(BERDIRI.masak + h.x * .33, sari.bahu.y - h.y * .33, .3), { jari: V(0, 1, .1), telapak: V(0, 0, 1), genggam: .1, kaku: 260 }); }
    tengah.y = WAJAN.y + .042; // ujung sutil, tepat di atas dasar wajan
    if (centongDi) { sari.letakTangan('r', centong.position, .07, .03); mt.lookAt(tengah, centong.position, V(0, 1, 0)); qa.setFromRotationMatrix(mt); centong.quaternion.slerp(qa, .6); centong.position.copy(tengah).add(tmp.set(0, 0, -.155).applyQuaternion(centong.quaternion)); }
    else { centong.position.lerp(tmp.set(WAJAN.x + .06, WAJAN.y + .07, WAJAN.z + .02), .2); centong.quaternion.slerp(qa.setFromEuler(new THREE.Euler(.35, 2.2, 0)), .2); }

    /* isi wajan */
    const dasar = main ? g.pesanan.menu.dasar : 'nasi', isi = main ? g.wajan.isi.length / 3 : 0;
    nasi.visible = dasar === 'nasi' && isi > 0; saus.visible = dasar === 'saus' && isi > 0; const sk = .55 + .45 * isi; nasi.scale.set(sk, .7 + .3 * isi, sk); saus.scale.setScalar(sk); nasi.rotation.y = -sudut * .35;
    const hangus = main ? jepit((g.wajan.panas - .6) / .4, 0, 1) : 0; nasi.material.color.lerpColors(putih, matangW, main ? g.wajan.matang : 0).multiplyScalar(1 - .75 * hangus); saus.material.color.set('#a3240c').multiplyScalar(1 - .75 * hangus);
    for (const o of potongan) {
      let ke; if (o.di === 'talenan') { const n = o.i; ke = tmp.set(TALENAN.x - .13 + (n % 4) * .033 + (o.b === 'telur' ? .14 : 0), TALENAN.y + .006 + (n >> 2) * .004, TALENAN.z - .035 + (n >> 2) * .045 + (n % 2) * .014); }
      else if (o.di === 'mangkuk') ke = tmp.set(Math.cos(o.a) * o.r * .5, .045 + (o.i % 3) * .010, Math.sin(o.a) * o.r * .5).applyQuaternion(mangkukOper.quaternion).add(mangkukOper.position);
      else { const a = o.a - sudut * .35, r = o.b === 'telur' ? .035 : o.r + .01; ke = tmp.set(WAJAN.x + Math.cos(a) * r, WAJAN.y + .052 - r * .22 + (dasar === 'saus' ? -.022 + r * .2 : 0) + (o.b === 'telur' ? .004 : 0), WAJAN.z + Math.sin(a) * r); }
      const cepat = 1 - Math.exp(-(o.di === 'mangkuk' ? 24 : 13) * dt); o.p.lerp(ke, cepat); o.m.position.copy(o.p); const mir = o.di === 'talenan' ? .08 : o.b === 'telur' ? .04 : o.miring; o.m.rotation.set(mir, o.putar - (o.di === 'wajan' ? sudut * .35 : 0), mir * .6);
    }

    /* sajian ke baki lalu keluar layar */
    if (sajian) { sajian.t += dt; const a = halus(sajian.t / .6), b = halus((sajian.t - 1.5) / .5); mangkuk.position.lerpVectors(tmp.copy(WAJAN).setY(1.03), BAKI, a); mangkuk.position.y += Math.sin(a * Math.PI) * .12 + b * .25; mangkuk.position.z += b * .5; mangkuk.scale.setScalar((.6 + .4 * a) * (1 - b)); if (sajian.t > 2.1) { sajian = null; mangkuk.visible = false; } }

    /* uap, api, desis */
    const kuat = adaIsi ? .5 + g.wajan.matang * .4 : 0, gelap = asap > .8 || hangus > .1;
    for (const s of uap) { const d = s.userData; d.u += dt * .42; if (d.u > 1) { d.u -= 1; d.x = acak(-.09, .09); d.z = acak(-.08, .08); d.k = Math.min(1, kuat + hangus + asap * .6); } const n = d.u; s.position.set(WAJAN.x + d.x + Math.sin(t * 1.3 + d.x * 40) * .03 * n, WAJAN.y + .06 + n * .62, WAJAN.z + d.z); s.scale.setScalar((.09 + n * .22) * d.s); s.material.opacity = (d.k || 0) * .5 * Math.sin(Math.min(1, n * 1.15) * Math.PI); s.material.color.set(gelap ? '#4a4038' : '#ffffff'); }
    api.intensity = main ? .25 + .05 * Math.sin(t * 23) : 0; bunyi.desis(adaIsi && !berhenti() ? .05 + .05 * g.wajan.panas : 0);
    raka.langkah(dt, t); sari.langkah(dt, t);
  }

  let berhenti = () => false;
  return {
    p, ikon, tokoh, kejadian, langkah, cermin,
    aturBerhenti(f) { berhenti = f; },
    mulai(x) { batalkan(); g = x; tarian = false; hapusIris(() => true); sajian = null; mangkuk.visible = false; ambilDari = null; for (const s of SISI) { tokoh[s].gerak('diam'); tokoh[s].muka('senyum', .4); tokoh[s].akar.rotation.y = 0; } },
    santai(n) { batalkan(); tarian = true; hapusIris(() => true); for (const s of SISI) { tokoh[s].gerak(n === 'pesta' ? 'joget' : s === 'siap' ? 'ngobrol' : 'diam'); tokoh[s].muka('senyum', n === 'pesta' ? 1 : .6); } raka.lihat.set(n === 'pesta' ? 0 : .7, 1.38, n === 'pesta' ? 5 : .6); sari.lihat.set(n === 'pesta' ? 0 : -.8, 1.45, n === 'pesta' ? 5 : .6); },
  };
}

/* ---------- permainan ---------- */
async function mulai() {
  const pesan = $('#pesan');
  if (!punyaWebGL2()) { $('#pesan-teks').textContent = 'Browser ini belum mendukung grafis 3D (WebGL2). Coba perbarui browser atau pakai perangkat lain.'; return; }
  const A = await siapkan(), { p, kejadian } = A, kam = pelacak($('#cam'), kameraPutus);

  /* ----- kamera 3D: satu layar lebar, atau dua susun di layar tegak ----- */
  const k0 = new THREE.PerspectiveCamera(28, 1, .1, 30), k1 = new THREE.PerspectiveCamera(28, 1, .1, 30), T14 = Math.tan(14 * Math.PI / 180);
  const pasang = (k, x, l, asp, y, tuju) => { const d = Math.max(l / (T14 * asp), .78 / T14) + .55; k.position.set(x, y + d * .20, d); k.lookAt(x, tuju, .1); k.userData.duduk = k.position.clone(); };
  let tegak = false;
  p.saatUkur((w, h) => {
    tegak = h > w * 1.1; document.body.classList.toggle('tegak', tegak);
    if (tegak) { const a = w / (h / 2); pasang(k0, -1.10, .93, a, 1.24, 1.32); pasang(k1, 1.02, .76, a, 1.24, 1.32); return [{ kamera: k0, x: 0, y: 0, l: 1, t: .5 }, { kamera: k1, x: 0, y: .5, l: 1, t: .5 }]; }
    pasang(k0, -.15, 1.88, w / h, 1.36, 1.38); return [{ kamera: k0, x: 0, y: 0, l: 1, t: 1 }];
  });
  const pandang = s => (s === 'siap' ? 0 : 1), ke = (v, s) => p.keLayar(v, pandang(s));

  /* ----- keadaan ----- */
  const pilih = { mode: 'couple', orang: 2, peran: 'siap' }; let layar = 'menu', g = null, bot = null, hitung = 0, hitungLalu = 9, jeda = false, tim = 0, skorTim = [], benih = 1, pakaiKamera = false, kursor = 1;
  A.aturBerhenti(() => jeda || layar !== 'main'); p.saatDiam(() => jeda);
  function kameraPutus() { keMenu(); $('#galat').textContent = 'Kamera terputus. Coba lagi, atau main tanpa kamera.'; }
  const dipegang = s => pilih.orang === 2 || pilih.peran === s; // apakah sisi ini dimainkan orang
  const pemainKamera = s => (pilih.orang === 2 ? kam.orang[pandang(s)] : kam.orang[0]);
  const tampil = n => { layar = n; document.body.dataset.layar = n; (n === 'cari' ? $('#p-cari .ruang') : document.body).append($('#cermin')); };

  /* ----- papan pesanan dan tombol di atas dapur ----- */
  const ikonEl = b => { const i = new Image(); i.src = A.ikon[b]; i.alt = BAHAN[b].nama; return i; };
  const label = {}; for (const b of URUT) { const d = document.createElement('div'); d.className = 'label'; d.textContent = BAHAN[b].nama.split(' ')[0]; $('#lapis').append(d); label[b] = d; }
  const pilihan = [0, 1, 2].map(() => { const d = document.createElement('div'); d.className = 'balon'; d.hidden = true; $('#lapis').append(d); return d; });
  const tKiri = $('#aksi-siap'), tKanan = $('#aksi-masak'), teks = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  let pesananTampil = '';
  function gambarPesanan() {
    const q = g.pesanan, status = b => (g.wajan.isi.includes(b) ? 'masuk' : q.sisa.includes(b) ? '' : 'jalan'), kunci = q.menu.nama + q.menu.isi.map(status) + g.berikut.menu.nama; if (kunci === pesananTampil) return; pesananTampil = kunci;
    $('#menu-nama').textContent = q.menu.nama; $('#menu-isi').replaceChildren(...q.menu.isi.map(b => { const s = document.createElement('span'); s.className = 'bahan ' + status(b); s.append(ikonEl(b)); return s; })); $('#menu-lanjut').textContent = 'Lalu: ' + g.berikut.menu.nama;
  }
  const taruh = (e, v, s, dy = 0) => { const [x, y] = ke(v, s); e.style.transform = `translate(${x.toFixed(1)}px,${(y + dy).toFixed(1)}px) translate(-50%,-50%)`; };
  function kata(t, v, s, jenis = '') { const e = document.createElement('div'); e.className = 'kata ' + jenis; const i = document.createElement('span'); i.textContent = t; e.append(i); $('#lapis').append(e); taruh(e, v, s); setTimeout(() => e.remove(), 1100); }

  /* ----- satu pintu untuk semua perintah, dari masukan apa pun ----- */
  function perintah(apa, x) {
    if (layar !== 'main' || jeda) return null; let k;
    if (apa === 'ambil') { k = g.ambil(x); if (k === 'ambil') kejadian.ambil(x); if (k === 'salah') { kejadian.salah(); kata('Bukan itu!', WADAH[x], 'siap', 'salah'); } }
    if (apa === 'potong') { k = g.potong(); if (k) kejadian[k](); }
    if (apa === 'oper') { k = g.oper(); if (k === 'oper') kejadian.oper(); if (k === 'tunggu') kata('Tunggu wajan kosong', TALENAN, 'siap'); }
    if (apa === 'aduk') { k = g.aduk(x); if (k) kejadian.aduk(x); }
    if (apa === 'sajikan') { const m = g.pesanan.menu; k = g.sajikan(); if (k) { kejadian.saji(m); kata('+' + g.terakhir, BAKI, 'masak', 'untung'); } }
    return k;
  }
  // Satu tombol untuk sisi kiri: ambil, potong, atau oper sesuai keadaan.
  const aksiKiri = () => (g.siapDioper() ? perintah('oper') : g.siap.bahan ? perintah('potong') : perintah('ambil', URUT_X[kursor]));
  const URUT_X = ['cabai', 'jeruk', 'bawang', 'telur', 'jahe']; // urut dari kiri ke kanan di meja

  /* ----- keyboard ----- */
  let adukLalu = '';
  addEventListener('keydown', e => {
    if (e.code === 'Escape' && layar === 'main') { aturJeda(!jeda); return; }
    if (layar !== 'main' || jeda || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code, sendiri = pilih.orang === 1;
    const kiri = c === 'KeyA' || (sendiri && c === 'ArrowLeft'), kanan = c === 'KeyD' || (sendiri && c === 'ArrowRight');
    if (dipegang('siap') && (kiri || kanan || c === 'Space' || (sendiri && c === 'Enter'))) { e.preventDefault(); if (e.repeat) return; papan = true; if (kiri || kanan) kursor = (kursor + (kanan ? 1 : 4)) % 5; else aksiKiri(); }
    else if (dipegang('masak') && (/^Arrow/.test(c) || c === 'Enter' || (sendiri && /^(Key[AD]|Space)$/.test(c)))) {
      e.preventDefault(); if (e.repeat) return; papan = true; if (c === 'Enter' || c === 'Space') { perintah('sajikan'); return; }
      const arah = { KeyA: 'ArrowLeft', KeyD: 'ArrowRight' }[c] || c; if (arah !== adukLalu) perintah('aduk', 1); adukLalu = arah; // bergantian kiri dan kanan
    }
  });
  let papan = false; // pilihan keyboard hanya disorot kalau keyboard dipakai

  /* ----- sentuh dan mouse ----- */
  const jari = new Map(), jarak = (a, x, y) => Math.hypot(a[0] - x, a[1] - y);
  $('#layar').addEventListener('pointerdown', e => {
    if (layar !== 'main' || jeda) return; papan = false; const x = e.clientX, y = e.clientY, satuan = jarak(ke(V(-.86, .95, .5), 'siap'), ...ke(V(-.36, .95, .5), 'siap')) * 2; // piksel per meter
    const calon = []; if (dipegang('siap')) { if (!g.siap.bahan) for (const b of URUT) calon.push([jarak(ke(WADAH[b], 'siap'), x, y) / .15, 'ambil', b]); else { calon.push([jarak(ke(TALENAN, 'siap'), x, y) / .32, 'papan']); calon.push([jarak(ke(TIKAR, 'siap'), x, y) / .2, 'oper']); } }
    if (dipegang('masak')) { calon.push([jarak(ke(WAJAN, 'masak'), x, y) / .28, 'wajan']); calon.push([jarak(ke(BAKI, 'masak'), x, y) / .3, 'sajikan']); }
    calon.sort((a, b) => a[0] - b[0]); const c = calon[0]; if (!c || c[0] / satuan > 1) return; try { e.target.setPointerCapture(e.pointerId); } catch { /* jari sudah terangkat */ }
    if (c[1] === 'ambil') perintah('ambil', c[2]); else if (c[1] === 'papan') { g.siapDioper() ? perintah('oper') : perintah('potong'); } else if (c[1] === 'wajan') { perintah('aduk', .5); jari.set(e.pointerId, { x, y, satuan }); } else perintah(c[1]);
  });
  $('#layar').addEventListener('pointermove', e => { const j = jari.get(e.pointerId); if (!j) return; const d = Math.hypot(e.clientX - j.x, e.clientY - j.y) / j.satuan; if (d > .06) { perintah('aduk', Math.min(1, d / .24)); j.x = e.clientX; j.y = e.clientY; } });
  for (const n of ['pointerup', 'pointercancel']) $('#layar').addEventListener(n, e => jari.delete(e.pointerId));
  tKiri.addEventListener('pointerdown', e => { e.preventDefault(); if (dipegang('siap') && g?.siap.bahan) aksiKiri(); }); tKanan.addEventListener('pointerdown', e => { e.preventDefault(); if (dipegang('masak')) g?.siapSaji() ? perintah('sajikan') : perintah('aduk', 1); });

  /* ----- kamera ----- */
  const LETAK = [{ x: -1.65, y: -.95 }, { x: 0, y: -2.05 }, { x: 1.65, y: -.95 }], kamera = { pilihan: null, tahan: [0, 0, 0], tempuh: 0, tunda: 0 };
  function bacaKamera(dt) {
    A.cermin.siap = A.cermin.masak = null;
    if (dipegang('siap')) {
      const o = pemainKamera('siap'); if (o.ada) {
        A.cermin.siap = o; kamera.tunda -= dt;
        if (!g.siap.bahan) {
          if (!kamera.pilihan) { const b = g.butuh(); if (b.length && !g.kirim) { const benar = b[0], lain = URUT.filter(x => !b.includes(x)).sort(() => Math.random() - .5).slice(0, 2); kamera.pilihan = [benar, ...lain].sort(() => Math.random() - .5); kamera.tahan = [0, 0, 0]; kamera.tunda = .3; } }
          else if (kamera.tunda < 0) kamera.pilihan.forEach((b, i) => { const kena = ['l', 'r'].some(s => o.tangan[s].ada && Math.hypot(o.tangan[s].x - LETAK[i].x, o.tangan[s].y - LETAK[i].y) < .62); kamera.tahan[i] = Math.max(0, kamera.tahan[i] + (kena ? dt / .4 : -dt * 3)); if (kamera.tahan[i] >= 1 && kamera.pilihan) { if (perintah('ambil', b) === 'ambil') { kamera.pilihan = null; kamera.tunda = .7; for (const s of 'lr') o.tangan[s].turun = 0; } else kamera.tahan[i] = -1; } });
        } else if (kamera.tunda < 0) {
          for (const s of 'lr') { const h = o.tangan[s]; if (!h.ada) continue; if (g.siapDioper()) { if (h.x > 1.35) { perintah('oper'); kamera.tunda = .5; break; } } else if (h.turun > .38) { perintah('potong'); h.turun = 0; kamera.tunda = .16; if (g.siapDioper()) kamera.tunda = .45; break; } }
        }
      } else kamera.pilihan = null;
    }
    if (dipegang('masak')) {
      const o = pemainKamera('masak'); if (o.ada) { A.cermin.masak = o; const j = Math.max(o.tangan.l.tempuh, o.tangan.r.tempuh); if (j > .75) { perintah('aduk', Math.min(1, j / 1.1)); o.tangan.l.tempuh = o.tangan.r.tempuh = 0; } if (o.angkat && g.siapSaji()) perintah('sajikan'); }
    }
  }
  const cermin = $('#cermin'), cx = cermin.getContext('2d');
  function gambarCermin() {
    const w = cermin.width, h = cermin.height, v = $('#cam'); if (v.readyState < 2) return; cx.save(); cx.translate(w, 0); cx.scale(-1, 1); cx.drawImage(v, 0, 0, w, h); cx.restore();
    kam.orang.forEach((o, i) => { if (!o.ada || !o.titik) return; cx.fillStyle = cx.strokeStyle = (pilih.orang === 2 ? i : pandang(pilih.peran)) ? '#ff6b57' : '#3fc1d8'; cx.lineWidth = 4; const q = n => [(1 - o.titik[n].x) * w, o.titik[n].y * h]; for (const [a, b] of [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12]]) { cx.beginPath(); cx.moveTo(...q(a)); cx.lineTo(...q(b)); cx.stroke(); } for (const n of [15, 16]) { cx.beginPath(); cx.arc(...q(n), 7, 0, 7); cx.fill(); } });
  }

  /* ----- alur ----- */
  const lama = () => (pilih.mode === 'keluarga' ? 90 : 180);
  function keMenu() { tampil('menu'); kam.berhenti(); jeda = false; if (g) kejadianAkhir(); g = null; pakaiKamera = false; document.body.classList.remove('kamera', 'jeda'); skorTim = []; tim = 0; A.santai('ngobrol'); $('#galat').textContent = ''; }
  function mulaiRonde() {
    g = warung({ lama: lama(), benih }); if (new URLSearchParams(location.search).has('uji')) window.__warung = { g, A, kam }; A.mulai(g); bot = pilih.orang === 1 ? pembantu(g, pilih.peran === 'siap' ? 'masak' : 'siap') : null; pesananTampil = ''; kamera.pilihan = null; papan = false; adukLalu = '';
    hitung = 3.6; hitungLalu = 9; tampil('hitung'); $('#tim').textContent = pilih.mode === 'keluarga' ? 'Tim ' + 'AB'[tim] : ''; for (const e of $$('.aksi')) e.classList.toggle('bot', !dipegang(e.dataset.sisi)); document.body.classList.toggle('kamera', pakaiKamera); gambarPesanan();
  }
  async function mulaiKamera() {
    $('#galat').textContent = ''; $('#p-menu').inert = true; // pilihan tidak boleh berubah selama kamera dibuka
    try {
      await kam.mulai(pilih.orang, t => teks($('#kamera-teks'), t), () => {
        pakaiKamera = true; ketemu = 0; tampil('cari'); $('#p-menu').inert = false;
      });
    } catch (e) {
      if (layar === 'cari') keMenu();
      $('#galat').textContent = pesanKamera(e) + ' Kamu tetap bisa main dengan layar sentuh atau keyboard.';
    }
    finally { $('#kamera-teks').textContent = 'Main dengan kamera'; $('#p-menu').inert = false; }
  }
  function selesai() {
    kejadianAkhir(); const lagi = pilih.mode === 'keluarga' && tim === 0; if (pilih.mode === 'keluarga') skorTim[tim] = g.skor; tampil('akhir'); A.santai('pesta'); bunyi.akhir();
    const n = bintang(g.skor, lama()); $('#bintang').textContent = '★'.repeat(n) + '☆'.repeat(3 - n); $('#bintang').setAttribute('aria-label', n + ' dari 3 bintang');
    if (pilih.mode === 'couple') { let b = 0; try { b = +localStorage.getItem('warung-berdua-terbaik') || 0; localStorage.setItem('warung-berdua-terbaik', Math.max(b, g.skor)); } catch { /* penyimpanan diblokir */ } $('#akhir-judul').textContent = g.saji ? 'Warungnya ramai!' : 'Coba lagi, yuk!'; $('#akhir-teks').textContent = `${g.skor} poin dari ${g.saji} pesanan.` + (g.skor > b ? ' Rekor baru!' : ` Rekor kalian ${b}.`); $('#lagi').textContent = 'Main lagi'; }
    else if (lagi) { $('#akhir-judul').textContent = 'Giliran Tim B'; $('#akhir-teks').textContent = `Tim A dapat ${g.skor} poin. Tim B mendapat pesanan yang sama persis.`; $('#lagi').textContent = 'Tim B mulai'; }
    else { const [a, b] = skorTim; $('#akhir-judul').textContent = a === b ? 'Seri!' : `Tim ${a > b ? 'A' : 'B'} menang!`; $('#akhir-teks').textContent = `Tim A ${a} poin, Tim B ${b} poin.`; $('#lagi').textContent = 'Main lagi'; }
    $('#lagi').focus();
  }
  function kejadianAkhir() { $$('.kata').forEach(e => e.remove()); pilihan.forEach(e => { e.hidden = true; }); $('#hilang').hidden = true; A.cermin.siap = A.cermin.masak = null; }
  function aturJeda(x) { if (layar !== 'main') return; jeda = x; document.body.classList.toggle('jeda', x); if (x) $('#lanjut').focus(); }

  $$('[data-pilih]').forEach(b => b.addEventListener('click', () => { const [n, v] = b.dataset.pilih.split(':'); pilih[n] = n === 'orang' ? +v : v; aturMenu(); }));
  function aturMenu() {
    $$('[data-pilih]').forEach(b => { const [n, v] = b.dataset.pilih.split(':'); b.setAttribute('aria-pressed', String(pilih[n]) === v); }); $('#peran').hidden = pilih.orang !== 1;
    $('#mode-teks').textContent = pilih.mode === 'couple' ? 'Satu tim, 3 menit. Raka menyiapkan bahan, Sari memasak.' : 'Dua tim bergantian, 90 detik per tim, pesanannya sama. Skor tertinggi menang.';
  }
  const baru = () => { benih = Math.floor(Math.random() * 1e6); tim = 0; skorTim = []; };
  $('#main').addEventListener('click', () => { bunyi.buka(); kam.berhenti(); pakaiKamera = false; baru(); mulaiRonde(); });
  $('#kamera').addEventListener('click', () => { baru(); mulaiKamera(); bunyi.buka(); });
  $('#tanpa').addEventListener('click', () => { kam.berhenti(); pakaiKamera = false; mulaiRonde(); });
  $('#lagi').addEventListener('click', () => { if (pilih.mode === 'keluarga' && tim === 0 && skorTim.length === 1) tim = 1; else baru(); if (pakaiKamera) tampil('cari'); else mulaiRonde(); });
  $$('.ke-menu').forEach(b => b.addEventListener('click', keMenu)); $('#jeda').addEventListener('click', () => aturJeda(true)); $('#lanjut').addEventListener('click', () => aturJeda(false));
  const suara = $('#suara'), aturSuara = () => { suara.setAttribute('aria-pressed', bunyi.nyala); suara.textContent = bunyi.nyala ? 'Suara nyala' : 'Suara mati'; }; suara.addEventListener('click', () => { bunyi.ganti(); aturSuara(); }); aturSuara();
  document.addEventListener('visibilitychange', () => { if (document.hidden) { aturJeda(true); bunyi.desis(0); } });

  /* ----- putaran utama ----- */
  let ketemu = 0, hilang = 0;
  p.putar((dt, t) => {
    if (['cari', 'hitung', 'main'].includes(layar) && kam.gambarBaru()) gambarCermin();
    if (layar === 'cari' && !kam.siap) teks($('#cari-teks'), 'Kamera aktif. Menyiapkan pelacak gerak…');
    else if (layar === 'cari') {
      const n = kam.orang.filter(o => o.ada).length; ketemu = n >= pilih.orang ? ketemu + dt : 0; teks($('#cari-teks'), n >= pilih.orang ? 'Terlihat! Tahan sebentar…' : pilih.orang === 2 ? `Terlihat ${n} dari 2 orang. Berdiri berdampingan, bahu dan tangan masuk gambar.` : 'Mundur sedikit sampai bahu dan tanganmu masuk gambar.'); if (ketemu > 1.2) { ketemu = 0; mulaiRonde(); }
    } else if (layar === 'hitung') { hitung -= dt; const n = Math.ceil(hitung - .6); if (n !== hitungLalu && n >= 0) { hitungLalu = n; bunyi.hitung(n); teks($('#hitung-angka'), n ? String(n) : 'Masak!'); } if (hitung <= 0) tampil('main'); }
    else if (layar === 'main' && !jeda) {
      if (pakaiKamera) {
        const lepas = SISI.filter(s => dipegang(s) && !pemainKamera(s).ada); hilang = lepas.length ? hilang + dt : 0; const tunggu = hilang > 1; $('#hilang').hidden = !tunggu;
        if (tunggu) teks($('#hilang'), `${lepas.map(s => NAMA[s]).join(' dan ')} tidak terlihat kamera. Waktu berhenti dulu.`);
        bacaKamera(dt); if (tunggu) { A.langkah(dt, t); lapis(); return; }
      }
      const k = bot?.(dt); if (k) { const [apa, , b] = k, h = k[1]; if (apa === 'ambil' && h === 'ambil') kejadian.ambil(b); else if (h === 'saji') { kejadian.saji(g.menuTadi); kata('+' + g.terakhir, BAKI, 'masak', 'untung'); } else if (h && h !== 'ambil') kejadian[h]?.(1); }
      g.menuTadi = g.pesanan.menu; for (const e of g.langkah(dt)) { if (e === 'habis') { selesai(); break; } kejadian[e]?.(); if (e === 'gosong') kata('Gosong!', WAJAN, 'masak', 'salah'); }
    }
    A.langkah(jeda ? 0 : dt, t);
    // Kamera bergerak sangat pelan supaya ruangnya terasa dalam.
    [k0, k1].forEach((k, i) => { const d = k.userData.duduk; if (d) { k.position.x = d.x + Math.sin(t * .23 + i) * .025; k.position.y = d.y + Math.sin(t * .31 + i) * .012; } });
    if (g && (layar === 'main' || layar === 'hitung')) lapis();
  });
  function lapis() {
    const s = Math.ceil(g.sisa); teks($('#waktu'), `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); $('#waktu').classList.toggle('dekat', s <= 15); teks($('#skor'), String(g.skor)); gambarPesanan();
    const kamKiri = pakaiKamera && dipegang('siap'), kosong = !g.siap.bahan;
    for (const b of URUT) { const l = label[b]; const blk = WADAH[b].z < .5; taruh(l, tmpL.copy(WADAH[b]).setY(blk ? 1.06 : .90), 'siap', blk ? -8 : 10); l.classList.toggle('pilih', papan && kosong && dipegang('siap') && URUT_X[kursor] === b); l.hidden = kamKiri; }
    pilihan.forEach((e, i) => { const b = kamKiri && kosong && kamera.pilihan?.[i]; e.hidden = !b; if (!b) return; if (e.dataset.b !== b) { e.dataset.b = b; e.replaceChildren(ikonEl(b)); } e.style.setProperty('--n', Math.max(0, kamera.tahan[i])); taruh(e, tmpL.set(BERDIRI.siap + LETAK[i].x * .33, 1.36 - LETAK[i].y * .33, .34), 'siap'); });
    const siap = g.siapDioper(), sentuh = document.body.classList.contains('sentuh'), K = pakaiKamera ? 2 : sentuh ? 1 : 0, solo = pilih.orang === 1;
    taruh(tKiri, tmpL.copy(TALENAN).setY(.86), 'siap', 26); tKiri.hidden = kosong; tKiri.classList.toggle('ayo', siap);
    if (!kosong) teks(tKiri, siap ? ['Oper (spasi)', 'Oper', 'Geser tangan ke kanan →'][K] : `${g.siap.bahan === 'telur' ? 'Pecahkan' : 'Potong'} ${g.siap.potongan}/${BAHAN[g.siap.bahan].potong}` + [' (spasi)', '', ' ↓ ayun tangan'][K]);
    const isi = g.wajan.isi.length, saji = g.siapSaji(); taruh(tKanan, tmpL.copy(WAJAN).setY(.86), 'masak', 26); tKanan.hidden = !isi; tKanan.classList.toggle('ayo', saji); tKanan.classList.toggle('awas', !saji && g.wajan.panas > .62);
    if (isi) teks(tKanan, saji ? ['Sajikan (enter)', 'Sajikan', 'Angkat dua tangan!'][K] : g.wajan.panas > .62 ? 'Awas gosong! Aduk!' : [solo ? 'Aduk (← → bergantian)' : 'Aduk (← →)', 'Aduk', 'Aduk, putar tangan'][K]);
    const m = $('#ukur'); m.hidden = !isi; taruh(m, tmpL.set(1.30, 1.13, .45), 'masak'); m.style.setProperty('--m', g.wajan.matang); m.style.setProperty('--p', Math.min(1, g.wajan.panas));
  }
  const tmpL = V(); if (matchMedia('(any-pointer: coarse)').matches && !matchMedia('(any-hover: hover)').matches) document.body.classList.add('sentuh');
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') document.body.classList.add('sentuh'); }, true);
  aturMenu(); keMenu(); pesan.classList.add('selesai');
}
mulai().catch(e => { console.error(e); $('#pesan-teks').textContent = 'Dapurnya gagal dimuat. Muat ulang halaman untuk mencoba lagi.'; });
