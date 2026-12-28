/*
 * Bentuk prosedural dan tata letak untuk dunia.js.
 *
 * Tidak ada bentuk kerucut: batang memakai tabung yang melengkung dan bergelombang, tajuk
 * memakai gumpalan daun, atap dan kap lampu memakai kubah atau silinder. Sebagian partikel
 * mengisi bagian dalam, jadi aset tetap berisi saat tersibak.
 */
const BAHAN = {kulit: 0, daun: 1, batu: 2, pasir: 3, kain: 4, kayu: 5, kelopak: 6, logam: 7, rumput: 8, nyala: 9};

// Arah menuju matahari. az = 0 lurus ke depan, 90 di kanan, 180 di belakang kamera.
const arahSurya = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; };

function perajin(benih) {
  let s = benih >>> 0;
  const R = () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const b = {R, n: 0, d: new Float32Array(1 << 18), obj: 0}, TAU = Math.PI * 2, rr = (a, c) => a + (c - a) * R(), mix = (a, c, t) => a + (c - a) * t;
  const warna = {}, lin = h => warna[h] ||= [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
  const pilih = w => { if (typeof w === 'string') return lin(w); const i = R() * (w.length - 1), k = Math.floor(i), a = lin(w[k]), c = lin(w[Math.min(k + 1, w.length - 1)]); return a.map((v, j) => mix(v, c[j], i - k)); };
  const riak = (x, y, z) => Math.sin(x * 1.7 + Math.sin(y * 2.3 + z)) * .5 + Math.sin(y * 2.9 + z * 1.3 + 1.7) * .3 + Math.sin(z * 3.7 + x * 2.1 + 4.1) * .2;
  const acakArah = () => { const y = rr(-1, 1), a = R() * TAU, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  // Deret merata (R2/R3): permukaan tertutup rapat tanpa lubang, tidak seperti titik acak murni.
  const f1 = v => v - Math.floor(v), q2 = i => [f1(.5 + i * .7548776662), f1(.5 + i * .5698402910)], q3 = i => [f1(.5 + i * .8191725134), f1(.5 + i * .6710436067), f1(.5 + i * .5497004779)];
  const arahRata = i => { const [u, v] = q2(i), y = u * 2 - 1, a = v * TAU, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  Object.assign(b, {rr, mix, pilih, riak, acakArah, arahRata, q2});

  // Satu partikel: posisi, ukuran, normal, warna, bahan, {lentur, ao, putar}
  b.titik = (x, y, z, u, nx, ny, nz, w, bahan, lentur = .1, ao = 1, putar = 0) => {
    if ((b.n + 1) * 16 > b.d.length) { const d = new Float32Array(b.d.length * 2); d.set(b.d); b.d = d; }
    const c = pilih(w), g = .88 + R() * .24, i = b.n++ * 16; let p = putar / Math.PI; p = ((p + 1) % 2 + 2) % 2 - 1;
    b.d.set([x, y, z, u, nx, ny, nz, p, c[0] * g, c[1] * g, c[2] * g, bahan, lentur, ao, R(), b.obj], i);
  };
  // Kurva halus melewati titik-titik.
  b.kurva = (P, t) => { const n = P.length - 1, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i, q = k => P[Math.max(0, Math.min(n, k))]; return [0, 1, 2].map(k => { const a = q(i - 1)[k], c = q(i)[k], d = q(i + 1)[k], e = q(i + 2)[k]; return .5 * (2 * c + (d - a) * f + (2 * a - 5 * c + 4 * d - e) * f * f + (3 * c - a - 3 * d + e) * f * f * f); }); };
  // Tabung sepanjang kurva. jari(t, sudut) bebas, jadi bisa jadi batang, tiang, vas, atau kap.
  b.tabung = (P, jari, n, w, bahan, {lentur = .08, ao = 1, alur = 0, rapat = 1.8, isi = .1} = {}) => {
    let L = 0, r0 = 0; for (let i = 0; i < 12; i++) { const a = b.kurva(P, i / 12), c = b.kurva(P, (i + 1) / 12); L += Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]); r0 += jari((i + .5) / 12, 0) / 12; }
    const u = Math.sqrt(TAU * r0 * L / n / Math.PI) * rapat;
    for (let i = 0; i < n; i++) {
      const [t, v] = q2(i), a = v * TAU, p = b.kurva(P, t), q = b.kurva(P, Math.min(1, t + .02)), o = b.kurva(P, Math.max(0, t - .02)); let T = [q[0] - o[0], q[1] - o[1], q[2] - o[2]]; const l = Math.hypot(...T) || 1; T = T.map(v => v / l);
      const h = Math.abs(T[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let U = [T[1] * h[2] - T[2] * h[1], T[2] * h[0] - T[0] * h[2], T[0] * h[1] - T[1] * h[0]]; const k = Math.hypot(...U); U = U.map(v => v / k); const V = [T[1] * U[2] - T[2] * U[1], T[2] * U[0] - T[0] * U[2], T[0] * U[1] - T[1] * U[0]];
      const g = alur ? 1 + alur * Math.sin(a * 7 + riak(t * 6, a, 1) * 3) : 1, dalam = R() < isi ? Math.sqrt(R()) : 1, r = jari(t, a) * g * dalam, dr = (jari(Math.min(1, t + .02), a) - jari(Math.max(0, t - .02), a)) / l, N = [0, 1, 2].map(j => U[j] * Math.cos(a) + V[j] * Math.sin(a) - T[j] * dr);
      b.titik(p[0] + (U[0] * Math.cos(a) + V[0] * Math.sin(a)) * r, p[1] + (U[1] * Math.cos(a) + V[1] * Math.sin(a)) * r, p[2] + (U[2] * Math.cos(a) + V[2] * Math.sin(a)) * r, u * rr(.8, 1.2), ...N, w, bahan, lentur, ao * (alur ? .75 + .25 * g : 1) * (dalam < 1 ? .5 : 1));
    }
  };
  // Gumpalan daun yang mengisi volume, bukan hanya kulitnya.
  b.rimbun = (x, y, z, rx, ry, rz, n, w, u, {bahan = BAHAN.daun, lentur = .7, ao = 1} = {}) => {
    const f = R() * 20;
    for (let i = 0; i < n; i++) {
      const d = acakArah(), r = Math.cbrt(rr(.12, 1)) * (.82 + .3 * riak(d[0] * 2.4 + f, d[1] * 2.4, d[2] * 2.4 + f)), j = acakArah();
      b.titik(x + d[0] * r * rx, y + d[1] * r * ry, z + d[2] * r * rz, u * rr(.7, 1.3), d[0] + j[0] * .55, d[1] + .25 + j[1] * .55, d[2] + j[2] * .55, w, bahan, lentur * rr(.7, 1.2), ao * mix(.28, 1, r * r) * (.72 + .28 * d[1]), rr(-1.2, 1.2) + (d[0] < 0 ? Math.PI : 0) - .5 * Math.sign(d[0]));
    }
  };
  // Batu: bola yang dipahat riak dan beberapa bidang potong.
  b.batu = (x, y, z, rx, ry, rz, n, w, {kasar = .16, bahan = BAHAN.batu, lentur = .03, lumut = null, potong = 7} = {}) => {
    const f = R() * 30, B = Array.from({length: potong}, () => [acakArah(), rr(.72, .95)]), u = Math.sqrt(4 * Math.PI * (rx * ry + ry * rz + rx * rz) / 3 / n / Math.PI) * 1.85;
    const jari = d => { let r = 1 + kasar * riak(d[0] * 2.2 + f, d[1] * 2.2, d[2] * 2.2); for (const [k, h] of B) { const c = d[0] * k[0] + d[1] * k[1] + d[2] * k[2]; if (c > .2) r = Math.min(r, h / c); } return r; };
    for (let i = 0; i < n; i++) {
      const d = arahRata(i), r = jari(d), e = .06, N = d.slice(); for (let k = 0; k < 3; k++) { const q = d.slice(); q[k] += e; const l = Math.hypot(...q); N[k] -= (jari(q.map(v => v / l)) - r) / e * .8; }
      const isi = R() < .1 ? rr(.4, .9) : 1, hijau = lumut && N[1] > .35 + riak(d[0] * 5, d[1], d[2] * 5) * .4;
      b.titik(x + d[0] * r * rx * isi, y + d[1] * r * ry * isi, z + d[2] * r * rz * isi, u * rr(.8, 1.2), N[0] / rx, N[1] / ry, N[2] / rz, hijau ? lumut : w, hijau ? BAHAN.pasir : bahan, lentur, (.55 + .45 * Math.min(1, (d[1] + 1) * .9)) * (isi < 1 ? .5 : 1));
    }
  };
  // Kotak bersudut bulat, boleh diputar terhadap sumbu z.
  b.kotak = (x, y, z, w, h, d, r, n, c, bahan, {lentur = .04, miring = 0, ao = 1, bantal = 0} = {}) => {
    const A = [h * d, w * d, w * h], S = A[0] + A[1] + A[2], u = Math.sqrt(2 * S / n / Math.PI) * 1.8, H = [w / 2, h / 2, d / 2], ca = Math.cos(miring), sa = Math.sin(miring); r = Math.min(r, ...H);
    for (let i = 0; i < n; i++) {
      const [k0, k1, k2] = q3(i); let k = k0 * S; const s = k < A[0] ? 0 : k < A[0] + A[1] ? 1 : 2, p = [0, 0, 0], j1 = (s + 1) % 3, j2 = (s + 2) % 3; k = s ? k - A[0] - (s > 1 ? A[1] : 0) : k; p[s] = H[s] * (k < A[s] / 2 ? -1 : 1); p[j1] = H[j1] * (k1 * 2 - 1); p[j2] = H[j2] * (k2 * 2 - 1);
      const q = p.map((v, j) => Math.max(-H[j] + r, Math.min(H[j] - r, v))), N = p.map((v, j) => v - q[j]), l = Math.hypot(...N) || 1, o = q.map((v, j) => v + N[j] / l * r); if (bantal) { const t = (1 - (p[0] / H[0]) ** 2) * (1 - (p[2] / H[2]) ** 2); o[1] *= 1 + bantal * t; N[0] += p[0] / H[0] * .3 * l; }
      const isi = R() < .06 ? rr(.5, .95) : 1; b.titik(x + (o[0] * ca - o[1] * sa) * isi, y + (o[0] * sa + o[1] * ca) * isi, z + o[2] * isi, u * rr(.85, 1.15), N[0] * ca - N[1] * sa, N[0] * sa + N[1] * ca, N[2], c, bahan, lentur, ao * (isi < 1 ? .5 : .75 + .25 * (o[1] / h + .5)));
    }
  };
  // Helai rumput: potongan bilah yang bertumpuk sepanjang lengkungan.
  b.helai = (x, y, z, t, w, {ruas = 4, rebah = .35, ao = 1, tebal = 1} = {}) => {
    const a = R() * TAU, k = rebah * rr(.3, 1.3), dx = Math.cos(a) * k, dz = Math.sin(a) * k;
    for (let i = 0; i < ruas; i++) { const f = (i + .55) / ruas, g = 2 * f * t; b.titik(x + dx * f * f * t, y + f * t * (1 - k * .25 * f), z + dz * f * f * t, t / ruas * 1.05 * tebal, dx * .6, .55, dz * .6 - .5, w, BAHAN.rumput, .2 + .8 * f, ao * (.35 + .65 * f), Math.atan2(t, dx * g)); }
  };
  // Pelepah: daun kecil berpasangan di sepanjang tulang yang melengkung.
  b.pelepah = (P, panjang, n, w, {lentur = .8, ao = 1, jatuh = .3, u = 1, bahan = BAHAN.daun, tulang = '#5c6b2a'} = {}) => {
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, p = b.kurva(P, t), q = b.kurva(P, Math.min(1, t + .03)), dx = q[0] - p[0], dy = q[1] - p[1], arah = Math.atan2(dy, dx), l = panjang * Math.sin(Math.PI * Math.min(1, t * .86 + .12)) ** .7;
      b.titik(p[0], p[1], p[2], panjang * .14, 0, .5, -1, tulang, BAHAN.kulit, lentur * t, ao);
      for (const s of [-1, 1]) { const a = arah + s * rr(.85, 1.15), c = Math.cos(a), k = Math.sin(a) - jatuh; b.titik(p[0] + c * l * .5, p[1] + k * l * .5, p[2] + rr(-.4, .4) * l * .5, l * .56 * u, rr(-.3, .3), .8, -.6 + s * .2, w, bahan, lentur * (.35 + .65 * t), ao * rr(.75, 1), Math.atan2(k, c)); }
    }
  };
  b.bunga = (x, y, z, t, besar, w, tengah, {kelopak = 9, daun = '#3f7a2c'} = {}) => {
    const lx = rr(-.12, .12) * t, lz = rr(-.1, .1) * t; b.tabung([[x, y, z], [x + lx * .3, y + t * .5, z], [x + lx, y + t, z + lz]], () => .011 + besar * .03, 26, ['#2f6b25', '#5b8f35'], BAHAN.kulit, {lentur: .45, rapat: 1.6});
    for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1, f = rr(.15, .6); b.titik(x + lx * f + s * t * .13, y + t * (f + .06), z - .01, t * .15, s * .3, .8, -.5, daun, BAHAN.daun, .4, .8, s > 0 ? .5 : 2.6); }
    for (let k = 0; k < 2; k++) for (let i = 0; i < kelopak; i++) { const a = (i + k * .5) / kelopak * TAU, r = besar * (k ? .42 : .62); b.titik(x + lx + Math.cos(a) * r, y + t + Math.sin(a) * r * .86, z + lz - k * besar * .16, besar * (k ? .42 : .52), Math.cos(a) * .5, .35 + Math.sin(a) * .4, -1, w, BAHAN.kelopak, .75, k ? 1 : .82, Math.atan2(Math.sin(a) * .86, Math.cos(a))); }
    for (let i = 0; i < 34; i++) { const d = acakArah(); b.titik(x + lx + d[0] * besar * .24, y + t + d[1] * besar * .22, z + lz - besar * .24 - Math.abs(d[2]) * besar * .12, besar * .075, d[0], d[1], -Math.abs(d[2]), tengah, BAHAN.pasir, .75, .85 + .15 * d[1]); }
  };
  // Pohon berdahan: batang meliuk, akar melebar, dahan bercabang, gumpalan daun di ujungnya.
  b.pohon = (t, {batang = ['#4a3324', '#7c5a3e'], daun, u = .1, n = 2600, lebar = .42, r = .05, akar = 5, buah = null, tajuk = 7} = {}) => {
    const l1 = rr(-.09, .09) * t, l2 = rr(-.09, .09) * t, P = [[0, -.05 * t, 0], [l1, t * .2, 0], [l1 * .2 + l2, t * .4, rr(-.03, .03) * t], [l2, t * .62, 0]], nb = Math.round(n * .26);
    b.tabung(P, (f, a) => t * r * (1.05 - .4 * f + .75 * Math.exp(-f * 14) * (1 + .4 * Math.sin(a * akar))), nb, batang, BAHAN.kulit, {alur: .1, rapat: 1.9});
    const ujung = [];
    for (let i = 0; i < tajuk; i++) { const a = i / tajuk * TAU + rr(-.3, .3), f = rr(.55, .98), o = b.kurva(P, f), k = lebar * t * rr(.55, 1), e = [o[0] + Math.cos(a) * k, t * rr(.62, .9), o[2] + Math.sin(a) * k * .8]; b.tabung([o, [(o[0] + e[0]) / 2, mix(o[1], e[1], .35), (o[2] + e[2]) / 2], e], g => t * r * (.42 - .22 * g), Math.round(n * .025), batang, BAHAN.kulit, {alur: .08, rapat: 1.9}); ujung.push(e); }
    ujung.push([l2, t * .98, 0], [l2 * .5, t * .8, -.1 * t]);
    for (const e of ujung) { const k = t * rr(.17, .24), m = Math.round(n * .68 / ujung.length); b.rimbun(e[0], e[1], e[2], k * 1.25, k * .82, k * 1.1, m, daun, u * rr(.85, 1.1)); if (buah) for (let j = 0; j < 2; j++) b.batu(e[0] + rr(-.8, .8) * k, e[1] - k * rr(.3, .8), e[2] - k * .8, t * .021, t * .022, t * .021, 90, buah, {kasar: .03, potong: 0, bahan: BAHAN.kayu, lentur: .7}); }
  };
  b.semak = (r, w, u, n, bunga = null) => { for (let i = 0; i < 5; i++) b.rimbun(rr(-.6, .6) * r, r * rr(.3, .55), rr(-.35, .35) * r, r * .55, r * .42, r * .5, Math.round(n / 5), w, u, {lentur: .75}); if (bunga) for (let i = 0; i < 16; i++) { const x = rr(-.95, .95) * r, y = r * rr(.35, .95), z = -r * rr(.35, .65); for (let k = 0; k < 5; k++) { const a = k * 1.257; b.titik(x + Math.cos(a) * u * .4, y + Math.sin(a) * u * .4, z, u * .42, 0, .4, -1, bunga, BAHAN.kelopak, .8, 1, a); } } };
  b.pakis = (r, w, n = 9) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + rr(-.2, .2), c = Math.cos(a), k = Math.sin(a) * .7, h = rr(.7, 1.1) * r; b.pelepah([[0, 0, 0], [c * r * .3, h * .62, k * r * .3], [c * r * .75, h * .74, k * r * .75], [c * r * 1.1, h * .4, k * r * 1.1]], r * .3, 20, w, {jatuh: .15, ao: .9}); } };
  // Untaian lampu yang menggantung, satuan lebar -1..1
  b.untaian = () => { const y = x => .16 * x * x * (1 + .1 * Math.sin(x * 9)); for (let k = 0; k < 620; k++) { const x = (k + .5) / 310 - 1; b.titik(x, y(x), 0, .0034, 0, .4, -1, '#2a2028', BAHAN.kulit, .5, 1); } for (let k = 0; k < 17; k++) { const x = (k + .5) / 8.5 - 1, c = ['#ffd58a', '#ffb0c8', '#a8e4ff', '#ffe9b0'][k % 4]; for (let j = 0; j < 60; j++) { const d = b.arahRata(j); b.titik(x + d[0] * .0115, y(x) - .02 + d[1] * .0145, d[2] * .0115, .0085, ...d, c, BAHAN.nyala, .5, 1); } } };
  b.rumpun = (lebar, dalam, n, t, w, opsi) => { for (let i = 0; i < n; i++) b.helai(rr(-.5, .5) * lebar, -.02, rr(-.5, .5) * dalam, t * rr(.55, 1.25), w, opsi); };
  return b;
}

const HIJAU = {taman: ['#2f6e1f', '#5d9e2e', '#a3cc4a'], hutan: ['#14431f', '#2b6b2c', '#69a238'], zaitun: ['#3b5a22', '#6f8b34', '#b6bd58'], palem: ['#2a5f22', '#5c9331', '#b5c353'], rumput: ['#3e7f22', '#74ad35', '#bcd563']};
// Menebar petak rumput di seluruh lantai yang terlihat, dari depan ke belakang.
function tebarPetak(w, id, n, {dekat, jauh, kosong = () => false, s = 1, acak = perajin(5).R}) {
  let k = 0; const kira = []; for (let D = dekat; D < jauh; D *= 1.24) { const kiri = w.X(-20, D), kanan = w.X(w.W + 20, D), l = s * (.9 + D * .05); for (let x = kiri + l * acak(); x < kanan; x += l * .92) kira.push([x, D + acak() * .3, l]); }
  for (const [x, D, l] of kira) { if (k >= n) break; if (!kosong(x, D)) w.taruh(id + k++, x, 0, D, l, acak() * 6.28); }
}

const DUNIA_ADEGAN = {
  /* ===== Bubble Garden: kebun bunga. Matahari berjalan melintasi langit. ===== */
  taman: {
    tanah: 0, kabut: .009, eksposur: .52, angin: .16, bayang: [0, 1, 6, 8.5], berkas: .55, isi: 1.5, langit: {awan: .5, bukit: .13, cakram: 1.7},
    lepas: [{n: 150, besar: .011, warna: [[1, .95, .72], [1, 1, .95]], hanyut: [.12, .03, 0], kotak: [14, 3.4, 9], pekat: .75, ayun: .16}, {n: 26, besar: .035, warna: [[1, .62, .74], [1, .86, .9]], hanyut: [.5, -.28, -.05], kotak: [14, 4, 8], pekat: .9, ayun: .2}],
    bangun(b) {
      for (let i = 0; i < 3; i++) { b.obj = i; b.pohon(4.2, {daun: i ? HIJAU.taman : HIJAU.zaitun, n: 6800, u: .105, lebar: .36, r: .042}); }
      for (let i = 3; i < 6; i++) { b.obj = i; b.pohon(3.4, {daun: HIJAU.zaitun, n: 2200, u: .15, r: .05}); }
      for (let i = 6; i < 10; i++) { b.obj = i; b.semak(.62, HIJAU.taman, .055, 2600, i % 2 ? ['#ffd9e6', '#ff7fae'] : ['#fff6d8', '#ffd257']); }
      for (let i = 10; i < 13; i++) { b.obj = i; b.batu(0, .16, 0, .42, .27, .34, 1500, ['#77716a', '#b3aca0'], {lumut: ['#4c6b27', '#7f9a3b']}); b.batu(.42, .07, -.12, .17, .13, .15, 420, ['#77716a', '#a69f94']); }
      const K = [['#ff6f9f', '#ffd0dd'], ['#ffc531', '#ffe99a'], ['#8d6be8', '#d2c2ff'], ['#ff7a45', '#ffc194'], ['#fff3f6', '#ffffff']];
      for (let i = 13; i < 31; i++) { b.obj = i; for (let k = 0; k < 3; k++) b.bunga((k - 1) * .17 + b.rr(-.05, .05), 0, b.rr(-.12, .12), b.rr(.34, .62), b.rr(.075, .115), K[(i + k) % 5], ['#7a4312', '#e09a28'], {kelopak: 8 + (i + k) % 4}); b.rumpun(.5, .3, 26, .24, HIJAU.taman); }
      for (let i = 31; i < 71; i++) { b.obj = i; b.rumpun(1.1, 1, 190, .17, HIJAU.rumput, {ruas: 3}); }
    },
    tata(w) {
      const L = w.W, X = (f, D) => w.X(L * f, D), sempit = L < w.H; w.taruh(0, X(-.01, 6.4), 0, 6.4, 1, .4); w.taruh(1, X(1.02, 7.2), 0, 7.2, 1.05, 2.1); w.taruh(2, X(sempit ? 1.3 : .8, 12.5), 0, 12.5, .9, 4);
      [[.24, 17], [.47, 23], [.66, 19]].forEach(([f, D], i) => w.taruh(3 + i, X(f, D), 0, D, 1, i * 2)); [[.12, 5.2], [.9, 5.6], [.33, 9.5], [.63, 8.4]].forEach(([f, D], i) => w.taruh(6 + i, X(f, D), 0, D, 1 + i * .12, i));
      [[.27, 5.6], [.76, 5.1], [.52, 11]].forEach(([f, D], i) => w.taruh(10 + i, X(f, D), 0, D, 1, i * 2.2)); const lebar = w.X(L, 2.6) - w.X(0, 2.6), n = Math.min(18, Math.max(7, Math.round(lebar / .42) + 6));
      for (let i = 0; i < n; i++) { const depan = i % 3 < 2, D = depan ? w.D0 * (.92 + i % 4 * .07) : 4.2 + i % 5 * .5; w.taruh(13 + i, X((i + .5) / n + (i % 2 ? .02 : -.02), D), 0, D, depan ? 1 : 1.15, (i * .7) % .6 - .3); } tebarPetak(w, 31, 40, {dekat: 2.5, jauh: 12});
    }
  },

  /* ===== Jungle Run: hutan hujan yang benar-benar dilewati, termasuk rintangannya. ===== */
  rimba: {
    tanah: 1, kabut: .0105, eksposur: .5, angin: .1, bayang: [0, 1.5, 9, 9], berkas: .85, isi: 1.5, pantul: [.2, .3, .1], langit: {awan: .42, bukit: .2, cakram: 1.5},
    lepas: [{n: 130, besar: .012, warna: [[1, .93, .6], [.8, 1, .55]], hanyut: [.1, .04, 0], kotak: [9, 3.4, 13], pekat: .8, ayun: .18, dari: 1}, {n: 34, besar: .034, warna: [[.55, .72, .18], [.95, .72, .2]], hanyut: [.25, -.4, 0], kotak: [9, 5, 13], pekat: .95, ayun: .25, dari: 1}],
    bangun(b) {
      for (let i = 0; i < 14; i++) { b.obj = i; b.pohon(b.rr(4.2, 5.4), {daun: HIJAU.hutan, n: 5200, u: .125, r: .046, lebar: .32, batang: ['#3f2e20', '#7d6245'], buah: i % 3 ? null : '#e8542a'}); for (let k = 0; k < 3; k++) { const x = b.rr(-1.2, 1.2), z = b.rr(-.5, .5); b.pelepah([[x, 3.6, z], [x + .1, 2.6, z], [x - .08, 1.7, z], [x + .05, b.rr(.8, 1.4), z]], .14, 16, HIJAU.hutan, {lentur: .95}); } }
      for (let i = 14; i < 28; i++) { b.obj = i; b.pakis(b.rr(.5, .72), HIJAU.hutan, 10); if (i % 2) for (let k = 0; k < 6; k++) { const a = k * 1.05, c = Math.cos(a); b.titik(c * .24, .3 + .1 * Math.sin(a * 2), Math.sin(a) * .2 - .1, .24, c * .5, .7, -.6, ['#2f7d34', '#8cc04a'], BAHAN.daun, .7, .95, c > 0 ? .7 : 2.4); } b.rumpun(.7, .6, 46, .3, HIJAU.hutan); for (let k = 0; k < 5; k++) b.rimbun(1.3 + k * 1.15, b.rr(.3, .75), b.rr(-.9, .9), .85, b.rr(.55, .95), .75, 260, HIJAU.hutan, .15, {lentur: .75}); }
      // batang tumbang selebar jalan
      for (let i = 28; i < 32; i++) { b.obj = i; b.tabung([[-1, .066, .01], [-.35, .07, -.015], [.3, .064, .012], [1, .07, 0]], (f, a) => .064 * (1 + .07 * Math.sin(f * 19 + a * 2)), 2500, ['#4a3222', '#8a6442'], BAHAN.kulit, {alur: .08, lentur: .25, rapat: 1.85}); for (const s of [-1, 1]) for (let k = 0; k < 150; k++) { const a = b.R() * 6.28, r = Math.sqrt(b.R()) * .06; b.titik(s * 1.004, .068 + Math.sin(a) * r, Math.cos(a) * r, .008, s, 0, -.35, Math.sin(r * 420) > 0 ? '#c99a62' : '#93673a', BAHAN.kayu, .25, 1); } for (let k = 0; k < 9; k++) b.rimbun(b.rr(-.85, .85), .135, b.rr(-.03, .02), .07, .017, .04, 60, ['#4f7d25', '#94b341'], .014, {lentur: .5}); }
      // batu berlumut
      for (let i = 32; i < 42; i++) { b.obj = i; b.batu(0, .52, 0, .98, .78, .8, 1500, ['#6a6d72', '#a9a9a6'], {lentur: .2, lumut: ['#3d6424', '#7ea03a']}); b.batu(.72, .16, -.45, .32, .26, .3, 260, ['#6a6d72', '#97999a'], {lentur: .25}); b.rumpun(2, .5, 26, .32, HIJAU.hutan); }
      // gapura sulur: pemain menunduk di bawahnya
      for (let i = 42; i < 48; i++) { b.obj = i; const P = [[-1, 0, 0], [-1.02, .5, 0], [-.94, .86, 0], [-.45, .5, 0], [0, .4, 0], [.45, .5, 0], [.94, .86, 0], [1.02, .5, 0], [1, 0, 0]]; for (const k of [0, 1]) b.tabung(P.map(([x, y, z], j) => [x + (k ? .02 * Math.sin(j * 2) : 0), y + (k ? .025 : 0), z + (k ? .03 * Math.cos(j * 2.4) : 0)]), () => k ? .013 : .024, 800, ['#54371f', '#8a6338'], BAHAN.kulit, {alur: .14, lentur: .4}); for (let k = 0; k < 760; k++) { const f = b.rr(.2, .8), p = b.kurva(P, f), j = b.rr(-.16, .05); b.titik(p[0] + b.rr(-.03, .03), p[1] + j, p[2] + b.rr(-.05, .05), b.rr(.028, .05), b.rr(-.4, .4), .5, -1, HIJAU.hutan, BAHAN.daun, .9, b.mix(1, .6, -j * 4), b.rr(-2.3, -.8)); } for (let k = 0; k < 9; k++) { const p = b.kurva(P, .22 + k * .07); for (let j = 0; j < 6; j++) { const a = j * 1.047; b.titik(p[0] + Math.cos(a) * .022, p[1] + Math.sin(a) * .022, p[2] - .07, .024, 0, .3, -1, ['#ff4f74', '#ffb3c0'], BAHAN.kelopak, .9, 1, a); } } }
      for (let i = 48; i < 72; i++) { b.obj = i; b.rumpun(1, 1, 80, .2, HIJAU.hutan, {ruas: 3}); }
    },
    tata() {}
  },

  /* ===== Copy the Animal: tanah lapang di hutan, panggung dari potongan kayu. ===== */
  lapang: {
    tanah: 0, kabut: .009, jenuh: 1.08, eksposur: .43, angin: .12, bayang: [0, 1.2, 6, 7.5], berkas: .7, isi: 1.5, langit: {awan: .4, bukit: .16, cakram: 1.6},
    lepas: [{n: 130, besar: .012, warna: [[1, .9, .55], [1, 1, .85]], hanyut: [.07, .04, 0], kotak: [13, 3.6, 9], pekat: .85, ayun: .2, kedip: 1}, {n: 18, besar: .035, warna: [[.95, .66, .2], [.7, .8, .25]], hanyut: [.25, -.32, 0], kotak: [13, 4.5, 8], pekat: .95, ayun: .25}],
    bangun(b) {
      for (let i = 0; i < 4; i++) { b.obj = i; b.pohon(5, {daun: i % 2 ? HIJAU.zaitun : HIJAU.taman, n: 6600, u: .12, r: .05, lebar: .35, akar: 6}); }
      for (let i = 4; i < 10; i++) { b.obj = i; b.pohon(4.2, {daun: i % 2 ? HIJAU.hutan : HIJAU.zaitun, n: 2300, u: .17, r: .045}); }
      for (let i = 10; i < 14; i++) { b.obj = i; b.semak(.7, HIJAU.taman, .06, 2300, ['#fff2c9', '#ffb84a']); }
      for (let i = 14; i < 19; i++) { b.obj = i; b.pakis(.6, HIJAU.taman, 10); b.batu(.35, .1, .12, .24, .17, .2, 420, ['#7b756c', '#b2aa9c'], {lumut: ['#4f7027', '#86a03f']}); }
      // potongan batang raksasa dengan lingkar tahun, lalu gundukan rumput
      b.obj = 19; b.tabung([[0, -.1, 0], [0, -.03, 0], [0, 0, 0]], (f, a) => 1 + .02 * Math.sin(a * 9), 1500, ['#4b3322', '#7d5a3c'], BAHAN.kulit, {alur: .015, rapat: 1.85}); for (let k = 0; k < 6500; k++) { const [q0, q1] = b.q2(k), r = Math.sqrt(q0), a = q1 * 6.283, g = Math.sin((r + .02 * Math.sin(a * 3)) * 75); b.titik(Math.cos(a) * r, .002, Math.sin(a) * r, .021, b.rr(-.06, .06), 1, b.rr(-.06, .06), r > .95 ? '#5e4029' : g > .35 ? '#a9713c' : '#d6a466', BAHAN.kayu, .03, 1); }
      b.obj = 20; for (let k = 0; k < 2600; k++) { const r = Math.sqrt(b.R()), a = b.R() * 6.28; b.helai(Math.cos(a) * r, -.03 + .05 * (1 - r * r), Math.sin(a) * r, .09 * (1.1 - r * .4), HIJAU.rumput, {ruas: 2, rebah: .6}); }
      for (let i = 21; i < 29; i++) { b.obj = i; for (let k = 0; k < 3; k++) b.bunga((k - 1) * .2, 0, b.rr(-.1, .1), b.rr(.24, .42), b.rr(.055, .08), [['#fff7e8', '#ffffff'], ['#ffb52e', '#ffe08a'], ['#e06ad0', '#ffc4f2']][(i + k) % 3], ['#8a4d14', '#eaa62f']); b.rumpun(.5, .3, 22, .2, HIJAU.taman); }
      b.obj = 71; b.untaian();
      for (let i = 29; i < 71; i++) { b.obj = i; b.rumpun(1.1, 1, 160, .16, HIJAU.rumput, {ruas: 3}); }
    },
    tata(w) {
      const L = w.W, d = w.data, X = (f, D) => w.X(L * f, D), F = w.cam[2], Dh = w.cam[3] * F / (d.lantaiHewan - w.cam[1]), sH = d.ukuran * 1.2 * Dh / F, sA = d.ukuran * 1.2 * w.D0 / F, sempit = L < w.H;
      [[-.03, 1.35], [1.03, 1.5], [.13, 2.3], [.88, 2.5]].forEach(([f, k], i) => w.taruh(i, X(f, w.D0 * k), 0, w.D0 * k, 1, i * 1.7)); [[.02, 3.6], [.24, 4.1], [.4, 5.2], [.58, 4.8], [.76, 4], [.98, 3.7]].forEach(([f, k], i) => w.taruh(4 + i, X(f, w.D0 * k), 0, w.D0 * k, 1, i));
      [[sempit ? -.22 : .03, sempit ? 1.7 : 1.2], [sempit ? 1.22 : .97, sempit ? 1.75 : 1.25], [.5, sempit ? 4.6 : 1.9], [.3, 3]].forEach(([f, k], i) => w.taruh(10 + i, X(f, w.D0 * k), 0, w.D0 * k, 1, i)); [[.0, .84], [1, .86], [.49, 1.35], [.17, 1.8], [.83, 1.75]].forEach(([f, k], i) => { if (!(sempit && i === 2)) w.taruh(14 + i, X(f, w.D0 * k), 0, w.D0 * k, i < 2 ? (sempit ? .32 : .8) : 1, i); });
      w.taruh(19, w.X(d.xHewan, Dh), .012, Dh, sH, .3); w.taruh(20, w.X(d.xAnak, w.D0), .01, w.D0, sA);
      for (let i = 0; i < 8; i++) { const f = [.06, .94, .44, .56, .14, .86, .35, .67][i], D = w.D0 * [.86, .88, 1.1, 1.15, 1.3, 1.4, 1.6, 1.55][i]; if (!(sempit && i > 1 && i < 4)) w.taruh(21 + i, X(f, D), 0, D, sempit && i < 2 ? .55 : 1, i * .4); }
      const Dl = w.D0 * 1.7; w.taruh(71, w.X(L / 2, Dl), w.Y(d.lampuY, Dl), Dl, (w.X(L, Dl) - w.X(0, Dl)) / 2 * 1.04);
      const dalam = (x, D) => Math.hypot((x - w.X(d.xHewan, Dh)) / sH, (D - Dh) / sH) < 1.35 || Math.hypot((x - w.X(d.xAnak, w.D0)) / sA, (D - w.D0) / sA) < 1.3; tebarPetak(w, 29, 42, {dekat: w.D0 * (sempit ? 1 : .8), jauh: w.D0 * 3.2, kosong: dalam});
    }
  },

  /* ===== Beach Rally: pantai tropis. Net juga partikel, jadi bola menggoyangnya. ===== */
  pantai: {
    tanah: 2, kabut: .004, eksposur: .46, angin: .2, bayang: [0, 1.5, 8, 9.5], berkas: 0, isi: 1.45, pantul: [.42, .34, .22], langit: {awan: .43, bukit: 0, cakram: 1.6},
    lepas: [{n: 90, besar: .008, warna: [[1, .93, .75], [1, 1, .95]], hanyut: [1.3, .02, -.1], kotak: [16, 1.2, 12], pekat: .7, ayun: .08}],
    bangun(b) {
      for (let i = 0; i < 6; i++) { b.obj = i; const t = b.rr(4.4, 5.4), l = (i % 2 ? -1 : 1) * b.rr(.5, 1), P = [[0, -.1, 0], [l * .15, t * .3, 0], [l * .55, t * .68, .1], [l, t, 0]];
        b.tabung(P, f => .125 + .09 * Math.exp(-f * 12) - .03 * f + .012 * Math.sin(f * 190), 2300, ['#6d5640', '#a98d6b'], BAHAN.kulit, {rapat: 1.85}); for (let k = 0; k < 15; k++) { const a = k / 15 * 6.283 + b.rr(-.15, .15), c = Math.cos(a), z = Math.sin(a), g = b.rr(1.5, 2), naik = b.rr(.15, .75); b.pelepah([[l, t, 0], [l + c * g * .38, t + naik * .8, z * g * .38], [l + c * g * .8, t + naik * .35, z * g * .8], [l + c * g * 1.08, t - .75 - b.R() * .3, z * g * 1.08]], .62, 46, HIJAU.palem, {jatuh: .55, u: 1.25, lentur: .85, bahan: BAHAN.rumput}); }
        for (let k = 0; k < 5; k++) b.batu(l + Math.cos(k * 1.26) * .15, t - .13, Math.sin(k * 1.26) * .15, .1, .12, .1, 130, ['#5a4326', '#8a6d3b'], {kasar: .05, potong: 0}); }
      // payung: kubah berusuk, bukan kerucut
      b.obj = 6; b.tabung([[0, -.1, 0], [.02, 1, 0], [.05, 2.05, 0]], () => .028, 420, ['#cfc6b8', '#f2ece0'], BAHAN.kayu); for (let k = 0; k < 5200; k++) { const [q0, q1] = b.q2(k), a = q0 * 6.283, v = Math.sqrt(q1), rusuk = Math.abs(Math.sin(a * 4)), r = v * 1.25 * (1 - .06 * (1 - rusuk) * v), y = 2.1 - .62 * (1 - Math.sqrt(1 - v * v * .86)) - .05 * v * v * rusuk; b.titik(.05 + Math.cos(a) * r, y, Math.sin(a) * r, .034, Math.cos(a) * v * .8, 1 - v * .35, Math.sin(a) * v * .8, Math.floor(a / .7854) % 2 ? ['#f3ead9', '#fffaf0'] : ['#e0403f', '#ff6f5b'], BAHAN.kain, .35 * v, 1); }
      b.kotak(-.1, .06, -.75, 1.5, .05, .72, .025, 1600, ['#2d9fb0', '#8fdbe0'], BAHAN.kain, {lentur: .2}); for (let i = -2; i < 3; i++) b.kotak(-.1 + i * .28, .088, -.75, .07, .012, .72, .006, 170, '#fff6e6', BAHAN.kain, {lentur: .2});
      // istana pasir berkubah
      b.obj = 7; b.kotak(0, .2, 0, 1, .42, .8, .08, 2600, ['#c39a5c', '#e6c68c'], BAHAN.pasir, {lentur: .12}); for (const [x, z] of [[-.5, -.36], [.5, -.36], [-.5, .36], [.5, .36], [0, 0]]) { const t = x ? .62 : .95; b.tabung([[x, 0, z], [x, t / 2, z], [x, t, z]], f => .17 + (f > .82 ? .035 : 0), 800, ['#c39a5c', '#e6c68c'], BAHAN.pasir, {lentur: .12}); b.batu(x, t, z, .17, .16, .17, 420, ['#cda668', '#ecd09a'], {kasar: .03, potong: 0, bahan: BAHAN.pasir, lentur: .12}); } b.tabung([[0, 1, 0], [0, 1.25, 0], [0, 1.45, 0]], () => .009, 60, '#8a6a45', BAHAN.kayu); for (let k = 0; k < 160; k++) { const x = b.R() * .26; b.titik(x, 1.37 + b.rr(-.07, .07) + .02 * Math.sin(x * 20), .015 * Math.sin(x * 20), .016, .2 * Math.cos(x * 20), .1, -1, ['#ff4f6d', '#ff8a7a'], BAHAN.kain, .4 + x * 2, 1); }
      // net: satuan lebar -1..1, tinggi 1
      b.obj = 8; for (const x of [-1, 1]) b.tabung([[x, 0, 0], [x, .5, 0], [x, 1.08, 0]], () => .018, 420, ['#e2702a', '#ffa056'], BAHAN.logam, {rapat: 1.6}); for (let i = 0; i <= 46; i++) for (let k = 0; k < 26; k++) { const f = (k + .5) / 26; b.titik(i / 23 - 1, f * .95, 0, .0042, 0, .2, -1, ['#dfe6e6', '#ffffff'], BAHAN.kain, .75 * Math.sin(Math.PI * i / 46), .9); } for (let i = 0; i <= 9; i++) for (let k = 0; k < 230; k++) { const x = (k + .5) / 115 - 1; b.titik(x, i / 9 * .95, 0, .0045, 0, .2, -1, ['#dfe6e6', '#ffffff'], BAHAN.kain, .75 * Math.cos(x * 1.57), .9); } for (let k = 0; k < 1500; k++) { const x = b.rr(-1, 1); b.titik(x, .98 + b.rr(-.035, .035), b.rr(-.006, .006), .0105, 0, .3, -1, '#ffffff', BAHAN.kain, .4 * Math.cos(x * 1.57), 1); }
      for (let i = 9; i < 15; i++) { b.obj = i; b.batu(0, .1, 0, .34, .24, .28, 700, ['#7d736a', '#b9aea2']); for (let k = 0; k < 90; k++) b.helai(b.rr(-.55, .55), 0, b.rr(-.3, .3), b.rr(.25, .55), ['#7d8f3b', '#c3c26a'], {rebah: .7, ruas: 7}); }
      // bintang laut dan kerang
      for (let i = 15; i < 21; i++) { b.obj = i; if (i % 2) for (let k = 0; k < 420; k++) { const l = Math.floor(b.R() * 5) * 1.2566, f = b.R(), r = f * .16, t = (1 - f) * .045 + .012, o = b.rr(-1, 1); b.titik(Math.cos(l) * r - Math.sin(l) * o * t, .035 * (1 - f * .6) * Math.sqrt(1 - o * o * .8), Math.sin(l) * r + Math.cos(l) * o * t, .012, -Math.sin(l) * o * .7, 1, Math.cos(l) * o * .7, ['#e0633a', '#ff9f68'], BAHAN.pasir, .1, 1); } else for (let k = 0; k < 340; k++) { const a = b.rr(.15, 2.99), f = Math.sqrt(b.R()), r = f * .14; b.titik(Math.cos(a) * r, .02 + .045 * Math.sin(f * 3.1) + .006 * Math.sin(a * 22), -Math.sin(a) * r, .011, .5 * Math.cos(a * 22), 1, -.3, ['#f3cfc0', '#fff5ea'], BAHAN.kayu, .1, 1); } }
    },
    tata(w) {
      const s = w.data.setengah, D = z => w.D0 * (1 + 4 * z), sempit = w.W < w.H, tepi = sempit ? 1.3 : 1.45, k = sempit ? .62 : 1;
      [[-1, .3, 0], [1, .24, .1], [-1, .86, .25], [1, .95, .15], [-1, 1.7, .9], [1, 1.9, 1.3]].forEach(([a, z, j], i) => w.taruh(i, a * s * (tepi + j), 0, D(z), k, a > 0 ? 3.14 * (i % 2) : 0));
      w.taruh(6, -s * (tepi + .42), 0, D(.6), k * .95, .3); w.taruh(7, s * (tepi + .25), 0, D(.42), k * .72, -.3); w.taruh(8, 0, 0, D(.5), s * 1.12, 0, w.data.net / (s * 1.12));
      [[-1, .12, .15], [1, .62, .6], [-1, 1.25, .5], [1, 1.35, .1], [-1, .5, .9], [1, 1.1, 1.2]].forEach(([a, z, j], i) => w.taruh(9 + i, a * s * (tepi + j), 0, D(z), k, i)); [[-1, .06, -.08], [1, .1, -.05], [-1, .4, 0], [1, .2, .05], [1, .75, 0], [-1, .8, .1]].forEach(([a, z, j], i) => w.taruh(15 + i, a * s * (tepi + j - .1), 0, D(z), k * 1.1, i));
    }
  },

  /* ===== Fruit Tumble: di bawah tajuk pohon buah. ===== */
  kebun: {
    tanah: 0, kabut: .008, jenuh: 1.1, eksposur: .41, angin: .1, bayang: [0, 1.7, 5.5, 7], berkas: .8, isi: 1.6, langit: {awan: .48, bukit: .14, cakram: 1.5},
    lepas: [{n: 110, besar: .011, warna: [[1, .93, .65], [1, 1, .9]], hanyut: [.08, .02, 0], kotak: [12, 3.4, 8], pekat: .75, ayun: .16}, {n: 30, besar: .036, warna: [[.6, .75, .2], [.98, .75, .25]], hanyut: [.2, -.42, 0], kotak: [12, 4, 7], pekat: .95, ayun: .28}],
    bangun(b) {
      // dua batang besar di sisi
      for (let i = 0; i < 2; i++) { b.obj = i; const s = i ? -1 : 1; b.tabung([[-s * .1, -.1, 0], [s * .06, .8, 0], [-s * .05, 1.7, 0], [s * .12, 2.6, 0], [s * .5, 3.5, 0]], (f, a) => .22 - .05 * f + .2 * Math.exp(-f * 16) * (1 + .5 * Math.sin(a * 5)), 5200, ['#4d3524', '#8a6748'], BAHAN.kulit, {alur: .1, rapat: 1.85}); b.tabung([[0, 1.9, 0], [s * .4, 2.35, -.05], [s * .85, 2.7, 0], [s * 1.5, 2.95, 0]], f => .095 - .05 * f, 1100, ['#4d3524', '#8a6748'], BAHAN.kulit, {alur: .1}); for (let k = 0; k < 260; k++) { const a = b.R() * 6.28, r = Math.sqrt(b.R()) * .085; b.titik(Math.cos(a) * r * .8, 1.35 + Math.sin(a) * r * 1.2, -.2 - .02 * (r > .06 ? 1 : -1), .016, 0, 0, -1, r > .06 ? '#6b4a30' : '#1d120b', BAHAN.kulit, .05, r > .06 ? 1 : .4); } }
      // tajuk
      for (let i = 2; i < 14; i++) { b.obj = i; for (let k = 0; k < 5; k++) b.rimbun(b.rr(-.55, .55), b.rr(.1, .75), b.rr(-.25, .25), .5, .36, .4, 620, i % 2 ? HIJAU.taman : HIJAU.zaitun, .068, {lentur: .75}); for (let k = 0; k < 5; k++) { const x = b.rr(-.7, .7), y = b.rr(-.12, .3), c = ['#d8352a', '#f39a1f', '#a9c23a'][(i + k) % 3]; b.batu(x, y, -.46, .072, .07, .072, 420, c, {kasar: .04, potong: 0, bahan: BAHAN.kayu, lentur: .8}); b.titik(x + .03, y + .085, -.47, .05, .3, .8, -.5, HIJAU.taman, BAHAN.daun, .8, 1, .7); } }
      // juntaian daun di depan beruang
      for (let i = 14; i < 20; i++) { b.obj = i; for (let k = 0; k < 3; k++) b.rimbun(b.rr(-.5, .5), b.rr(-.06, .16), 0, .42, .11, .14, 240, HIJAU.taman, .066, {lentur: .9}); }
      for (let i = 20; i < 24; i++) { b.obj = i; b.pohon(3.8, {daun: HIJAU.zaitun, n: 2400, u: .15, r: .05, buah: '#dd4526'}); }
      for (let i = 24; i < 28; i++) { b.obj = i; b.semak(.55, HIJAU.taman, .055, 1900, ['#fff', '#ffd0dc']); }
      for (let i = 28; i < 36; i++) { b.obj = i; for (let k = 0; k < 3; k++) b.bunga((k - 1) * .18, 0, b.rr(-.1, .1), b.rr(.2, .36), b.rr(.05, .072), [['#ffffff', '#fff6f0'], ['#ffc531', '#ffe99a'], ['#ff7fae', '#ffd0dd']][(i + k) % 3], ['#8a4d14', '#eaa62f']); b.rumpun(.5, .3, 24, .2, HIJAU.taman); }
      for (let i = 36; i < 71; i++) { b.obj = i; b.rumpun(1.1, 1, 180, .16, HIJAU.rumput, {ruas: 3}); }
    },
    tata(w) {
      const L = w.W, X = (f, D) => w.X(L * f, D), D = w.D0 + .45, y = w.Y(w.data.tajuk, D), sempit = L < w.H, k = y / 2.75; w.taruh(0, X(.07, D), 0, D, k); w.taruh(1, X(.93, D), 0, D, k); const lebar = w.X(L, D) - w.X(0, D), n = Math.max(4, Math.min(12, Math.ceil(lebar / .82) + 1)), s = Math.max(1, lebar / (n - 1) / .95);
      for (let i = 0; i < n; i++) w.taruh(2 + i, w.X(0, D) + lebar * i / (n - 1), y - .2 + (i % 2) * .1, D + (i % 3) * .15, s); const Dd = w.D0 - .12, nd = Math.min(6, Math.max(3, Math.ceil((w.X(L, Dd) - w.X(0, Dd)) / 1.05))); for (let i = 0; i < nd; i++) w.taruh(14 + i, X((i + .5) / nd, Dd), w.Y(w.data.tajuk + w.data.S * 64, Dd), Dd, sempit ? .8 : 1.15);
      [[.2, 13], [.42, 18], [.62, 15], [.84, 12]].forEach(([f, d], i) => w.taruh(20 + i, X(f, d), 0, d, 1, i)); [[.0, 5.6], [1, 5.9], [.3, 8.5], [.72, 9]].forEach(([f, d], i) => w.taruh(24 + i, X(f, d), 0, d, 1, i));
      for (let i = 0; i < 8; i++) { const d = i % 2 ? w.D0 * .9 : w.D0 * 1.35; w.taruh(28 + i, X((i + .5) / 8, d), 0, d, i % 2 ? .75 : 1, i * .3); } tebarPetak(w, 36, 35, {dekat: w.D0 * .86, jauh: 11});
    }
  },

  /* ===== Mosquito Night: kamar tidur. Cahaya bulan masuk lewat jendela. ===== */
  kamar: {
    tanah: 4, kabut: .0008, eksposur: 1.15, angin: .035, bayang: [0, .8, 3.6, 2.6], berkas: 0, terang: 1.7, isi: 2.9, pantul: [.22, .2, .3], jenuh: 1.05, langit: {awan: .26, bukit: .05, cakram: 2.6, bintang: 1.6},
    lepas: [{n: 70, besar: .0035, warna: [[1, .85, .6], [.8, .85, 1]], hanyut: [.02, .012, 0], kotak: [5, 2, 2], pekat: .55, ayun: .06, dari: 2.4}],
    bangun(b) {
      const kayu = ['#5a3420', '#9a6238'], krem = ['#c9b79c', '#f1e4cc'];
      // bingkai jendela, satuan -1..1
      b.obj = 0; for (const s of [-1, 1]) { b.kotak(s * 1.06, 0, 0, .13, 2.3, .16, .03, 900, krem, BAHAN.kayu); b.kotak(0, s * 1.08, 0, 2.3, .13, .16, .03, 900, krem, BAHAN.kayu); } b.kotak(0, 0, 0, .06, 2.1, .07, .015, 420, krem, BAHAN.kayu); b.kotak(0, 0, 0, 2.1, .06, .07, .015, 420, krem, BAHAN.kayu); b.kotak(0, -1.19, -.12, 2.55, .08, .34, .03, 900, krem, BAHAN.kayu);
      // tirai dan relnya
      for (let i = 1; i < 3; i++) { b.obj = i; const s = i === 1 ? -1 : 1; for (let k = 0; k < 7200; k++) { const [u, v] = b.q2(k), l = .34 + .5 * Math.exp(-((v - .1) ** 2) * 5) * .3 + .12 * v, f = u * 30 + s, g = Math.sin(f) * .06 * (1 + .4 * Math.sin(v * 5)); b.titik(s * (1.32 - u * l * 1.6), 1.32 - v * 2.75, -.16 + g, .025, -s * Math.cos(f) * .75, .06, -1, Math.sin(u * 60) > .86 ? ['#ffe6d6', '#fff6ec'] : ['#b23a5c', '#e8708a'], BAHAN.kain, .15 + .85 * v, .68 + .32 * Math.sin(f + 3.14) * .9); } }
      b.obj = 3; b.tabung([[-1.65, 1.4, -.16], [0, 1.4, -.16], [1.65, 1.4, -.16]], () => .028, 700, ['#8a6a3a', '#d8b06a'], BAHAN.logam); for (const s of [-1, 1]) b.batu(s * 1.7, 1.4, -.16, .07, .07, .07, 200, ['#8a6a3a', '#d8b06a'], {kasar: 0, potong: 0, bahan: BAHAN.logam});
      // tempat tidur, satuan panjang 1 (x -0.5..0.5)
      b.obj = 4; b.kotak(.485, .2, 0, .05, .42, .44, .025, 1700, kayu, BAHAN.kayu); b.kotak(-.485, .12, 0, .045, .26, .44, .022, 1100, kayu, BAHAN.kayu); b.kotak(0, .085, 0, .95, .08, .42, .015, 1900, kayu, BAHAN.kayu); b.kotak(0, .15, 0, .93, .08, .4, .035, 2100, ['#d8cdbb', '#fff8ea'], BAHAN.kain, {lentur: .15}); b.kotak(.35, .218, 0, .2, .07, .32, .034, 1500, ['#e9e4dc', '#ffffff'], BAHAN.kain, {lentur: .3, bantal: .5});
      for (let k = 0; k < 7500; k++) { const [u, v] = b.q2(k), x = -.47 + u * .66, sisi = v < .42, z = sisi ? -.215 - .008 * Math.sin(u * 40) : -.2 + (v - .42) / .58 * .4, y = sisi ? .2 - (.42 - v) * .33 : .205 + .012 * Math.sin(u * 17 + z * 20) + .008 * Math.sin(z * 34 + u * 9), q = Math.abs((u * 9) % 1 - .5) < .06 || Math.abs((v * 9) % 1 - .5) < .06; b.titik(x, y, z, .0095, .3 * Math.cos(u * 40) * (sisi ? 1 : .4), sisi ? .25 : 1, sisi ? -1 : .15 * Math.cos(z * 34), u > .95 ? ['#d6efe6', '#ffffff'] : q ? ['#6fc7bb', '#a9e2d6'] : ['#137a78', '#2ba79d'], BAHAN.kain, .35, .8 + .2 * v); }
      // meja kecil dan lampu berkap silinder
      b.obj = 5; b.kotak(0, .2, 0, .4, .36, .34, .025, 2000, kayu, BAHAN.kayu); b.kotak(0, .39, 0, .46, .035, .4, .015, 800, ['#7a4a2c', '#b67a48'], BAHAN.kayu); b.kotak(0, .26, -.175, .31, .12, .02, .008, 420, ['#7a4a2c', '#b67a48'], BAHAN.kayu); b.batu(0, .26, -.2, .018, .018, .018, 60, '#d8b06a', {kasar: 0, potong: 0, bahan: BAHAN.logam});
      b.obj = 6; b.tabung([[0, .4, 0], [0, .5, 0], [0, .64, 0]], f => .03 + .05 * Math.exp(-((f - .3) ** 2) * 22), 700, ['#2d6f86', '#6db7c4'], BAHAN.logam); b.tabung([[0, .62, 0], [0, .75, 0], [0, .88, 0]], f => .155 + .012 * Math.sin(f * 3.14), 2100, ['#ffd79a', '#fff0cc'], BAHAN.kain, {lentur: .2, isi: .02});
      // gambar berbingkai
      b.obj = 7; for (const [x, y, p, t] of [[0, .4, 1.08, .09], [0, -.4, 1.08, .09], [-.52, 0, .09, .84], [.52, 0, .09, .84]]) b.kotak(x, y, 0, p, t, .07, .02, 420, ['#a8742e', '#e2b355'], BAHAN.kayu); for (let k = 0; k < 2600; k++) { const [q0, q1] = b.q2(k), x = q0 * .96 - .48, y = q1 * .72 - .36, h = -.1 + .07 * Math.sin(x * 7), m = Math.hypot(x - .2, y - .16) < .09; b.titik(x, y, .01, .0165, 0, 0, -1, m ? '#ffb45a' : y < h - .1 ? ['#2f7a52', '#57a566'] : y < h ? ['#5a9a72', '#8cc48c'] : y > .12 ? '#8fcbd8' : '#cfe3dc', BAHAN.kain, .02, 1); }
      // karpet bulu berbentuk oval
      b.obj = 8; for (let k = 0; k < 8500; k++) { const [q0, q1] = b.q2(k), r = Math.sqrt(q0), a = q1 * 6.283, x = Math.cos(a) * r, z = Math.sin(a) * r * .36; let c = r > .9 ? ['#c4476a', '#e8748f'] : ['#e79aac', '#ffd5dc']; for (const s of [-1, 0, 1]) { const q = Math.hypot((x - s * .617) / .222, z / .2); if (q < 1) c = q > .8 ? ['#fff0e0', '#ffffff'] : ['#d0607e', '#f08aa2']; } b.titik(x, .008, z, .016, b.rr(-.5, .5), 1, b.rr(-.5, .5) - .2, c, BAHAN.rumput, .5, b.rr(.65, 1), b.rr(.9, 2.2)); }
      // tanaman pot, boneka beruang, tumpukan buku
      b.obj = 9; b.tabung([[0, 0, 0], [0, .12, 0], [0, .24, 0]], f => .12 + .025 * Math.sin(f * 2.6) + (f > .88 ? .015 : 0), 1000, ['#a14d2c', '#d9825a'], BAHAN.pasir); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, c = Math.cos(a), h = b.rr(.45, .75); b.pelepah([[0, .22, 0], [c * .1, .22 + h * .55, Math.sin(a) * .08], [c * .25, .22 + h * .85, Math.sin(a) * .18], [c * .42, .22 + h * .7, Math.sin(a) * .28]], .15, 13, HIJAU.taman, {jatuh: .2, lentur: .95}); }
      b.obj = 10; const bulu = ['#8a5a34', '#c08a58']; b.batu(0, .16, 0, .14, .16, .12, 900, bulu, {kasar: .03, potong: 0, bahan: BAHAN.kain, lentur: .3}); b.batu(0, .38, -.01, .115, .105, .1, 700, bulu, {kasar: .03, potong: 0, bahan: BAHAN.kain, lentur: .35}); for (const s of [-1, 1]) { b.batu(s * .09, .47, 0, .042, .042, .025, 160, bulu, {kasar: 0, potong: 0, bahan: BAHAN.kain, lentur: .35}); b.batu(s * .15, .2, -.05, .045, .09, .05, 240, bulu, {kasar: 0, potong: 0, bahan: BAHAN.kain, lentur: .35}); b.batu(s * .09, .05, -.12, .055, .055, .09, 260, bulu, {kasar: 0, potong: 0, bahan: BAHAN.kain}); b.batu(s * .04, .4, -.105, .012, .013, .01, 40, '#1c120c', {kasar: 0, potong: 0, bahan: BAHAN.logam}); } b.batu(0, .355, -.1, .045, .035, .03, 150, ['#e2bf95', '#f7dfbe'], {kasar: 0, potong: 0, bahan: BAHAN.kain});
      b.obj = 11; [['#2f5f9e', '#5b8fd0'], ['#c8492f', '#f07a50'], ['#d9a02c', '#ffd06a']].forEach((c, i) => b.kotak(.02 * (i - 1), .03 + i * .055, 0, .3 - i * .03, .05, .22, .008, 420, c, BAHAN.kayu, {lentur: .1}));
    },
    tata(w) {
      const d = w.data, D = d.dinding, F = w.cam[2], m = (px, z) => px * z / F, [jx, jy, jw, jh] = d.jendela; w.taruh(0, jx, jy, D - .05, jw, 0, jh / jw); w.taruh(1, jx, jy, D - .06, jw, 0, jh / jw); w.taruh(2, jx, jy, D - .06, jw, 0, jh / jw); w.taruh(3, jx, jy, D - .06, jw, 0, jh / jw);
      const Dk = w.cam[3] * F / (d.kasurY - w.cam[1]), pk = m(d.kasurW, Dk); w.taruh(4, w.X(d.kasurX, Dk), 0, Dk + .02, pk, 0, d.kasurT); const Dm = Dk + .04, s = m(d.v * 175, Dm) / .8; w.taruh(5, w.X(d.lampuX, Dm), 0, Dm, s); w.taruh(6, w.X(d.lampuX, Dm), 0, Dm, s); w.lampu = [w.X(d.lampuX, Dm), .76 * s, Dm - .02, s];
      w.taruh(7, w.X(d.gambarX, D), w.Y(d.gambarY, D), D - .04, m(d.v * 104, D)); const kl = m(d.jalur * 1.62, w.D0); w.taruh(8, w.X(w.W / 2, w.D0), 0, w.D0, kl, 0, 1); if (w.W > w.H * 1.15) { w.taruh(9, w.X(w.W * .055, D - .3), 0, D - .3, s * 1.15); w.taruh(10, w.X(w.W * .13, D - .28), 0, D - .28, s * .72, .25); w.taruh(11, w.X(w.W * .2, D - .22), 0, D - .22, s, .3); }
    }
  },

  /* ===== Dance Party: panggung kayu di taman, dari matahari terbenam sampai malam. ===== */
  panggung: {
    tanah: 5, kabut: .007, eksposur: .5, angin: .09, bayang: [0, 1.2, 6, 6.5], berkas: .5, isi: 1.9, keruh: 1.5, pantul: [.25, .18, .2], jenuh: 1.18, langit: {awan: .56, bukit: .13, cakram: 2.1, bintang: .35},
    lepas: [{n: 90, besar: .013, warna: [[1, .75, .3], [1, .95, .55]], hanyut: [.05, .05, 0], kotak: [13, 3.4, 9], pekat: .95, ayun: .28, kedip: 1}, {n: 70, besar: .018, warna: [[1, .35, .6], [.3, .8, 1]], hanyut: [.1, -.35, 0], kotak: [13, 4.5, 8], pekat: .9, ayun: .22}],
    bangun(b) {
      // batang irama: tabung kaca berujung bulat, tingginya mengikuti musik (tinggi asli 1)
      const W = [['#c2175f', '#ff4fa3'], ['#0c7fae', '#37d5ff'], ['#c9860a', '#ffd23f'], ['#1f9a4c', '#8cff9e']];
      for (let i = 0; i < 20; i++) { b.obj = i; b.kotak(0, .5, 0, .3, 1, .22, .1, 900, W[i % 4], BAHAN.logam, {lentur: .3}); }
      for (let i = 20; i < 24; i++) { b.obj = i; b.pohon(5.2, {daun: HIJAU.hutan, n: 5600, u: .125, r: .044, lebar: .36}); }
      for (let i = 24; i < 28; i++) { b.obj = i; b.pohon(4, {daun: HIJAU.hutan, n: 1900, u: .17}); }
      for (let i = 28; i < 32; i++) { b.obj = i; b.semak(.6, HIJAU.taman, .055, 2000, ['#ffb1cf', '#ff5f98']); }
      // pengeras suara
      for (let i = 32; i < 34; i++) { b.obj = i; b.kotak(0, .72, 0, .74, 1.4, .56, .05, 3000, ['#1c1a24', '#3b3748'], BAHAN.kayu); for (const [y, r] of [[.45, .27], [1.06, .18]]) for (let k = 0; k < 800; k++) { const [q0, q1] = b.q2(k), a = q0 * 6.283, f = Math.sqrt(q1), z = -.29 + .06 * Math.sin(f * 3.1); b.titik(Math.cos(a) * r * f, y + Math.sin(a) * r * f, z, .014, Math.cos(a) * Math.cos(f * 3.1), Math.sin(a) * Math.cos(f * 3.1), -1, f > .88 ? ['#c9c3d6', '#ffffff'] : f < .3 ? ['#8f1f56', '#ff4fa3'] : ['#2a2733', '#565064'], f > .88 ? BAHAN.logam : BAHAN.kain, .3, 1); } }
      // untaian lampu, satuan -1..1
      for (let i = 34; i < 37; i++) { b.obj = i; b.untaian(); }
      for (let i = 37; i < 41; i++) { b.obj = i; b.tabung([[0, 0, 0], [0, .2, 0], [0, .42, 0]], f => .17 + .05 * Math.sin(f * 3.1) + (f > .9 ? .02 : 0), 1100, ['#6b5a86', '#a08fc0'], BAHAN.batu); for (let k = 0; k < 5; k++) b.bunga(b.rr(-.13, .13), .38, b.rr(-.1, .05), b.rr(.2, .4), b.rr(.07, .1), [['#ff5a96', '#ffc0d6'], ['#ffc042', '#ffe9a8'], ['#8f7bff', '#d8d0ff']][k % 3], ['#7a4312', '#e09a28']); }
      for (let i = 41; i < 66; i++) { b.obj = i; b.rumpun(1.2, 1, 150, .26, HIJAU.hutan, {ruas: 3}); }
    },
    tata(w) {
      const L = w.W, X = (f, D) => w.X(L * f, D), Db = w.D0 * 1.42, sempit = L < w.H, n = sempit ? 9 : 20; w.nBatang = n; w.Db = Db; w.lebarBatang = (w.X(L, Db) - w.X(0, Db)) / n;
      [[-.02, 1.75], [1.02, 1.8], [.16, 2.5], [.85, 2.6]].forEach(([f, k], i) => w.taruh(20 + i, X(f, w.D0 * k), 0, w.D0 * k, 1, i * 1.3)); [[.06, 4.4], [.34, 5.2], [.63, 4.8], [.95, 4.2]].forEach(([f, k], i) => w.taruh(24 + i, X(f, w.D0 * k), 0, w.D0 * k, 1, i)); [[.08, 1.62], [.92, 1.62], [.3, 1.9], [.7, 1.9]].forEach(([f, k], i) => w.taruh(28 + i, X(f, w.D0 * k), 0, w.D0 * k, 1, i));
      if (!sempit) { w.taruh(32, X(.1, w.D0 * 1.16), 0, w.D0 * 1.16, .85, -.25); w.taruh(33, X(.9, w.D0 * 1.16), 0, w.D0 * 1.16, .85, .25); } [[1.5, .25], [2, .17], [2.7, .11]].forEach(([k, a], i) => { const D = w.D0 * k, s = (w.X(L, D) - w.X(0, D)) / 2 * 1.05; w.taruh(34 + i, w.X(L / 2, D), w.Y(w.data.atas + w.H * (.02 + i * .035), D), D, s); });
      [[.02, .93], [.98, .93], [.24, 1.3], [.76, 1.3]].forEach(([f, k], i) => { if (!(sempit && i > 1)) w.taruh(37 + i, X(f, w.D0 * k), 0, w.D0 * k, sempit ? .6 : .85, i); }); tebarPetak(w, 41, 25, {dekat: w.D0 * 1.5, jauh: w.D0 * 3.4, s: 1.2});
    }
  }
};
