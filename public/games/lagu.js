// Musik untuk Dance Party. Semua lagu di sini orisinal dan disintesis langsung di browser.
// Pola ditulis per 1/16 ketukan, 16 karakter per bar: x = bunyi, angka = nada pada tangga nada, . = diam.
const MINOR = [0, 2, 3, 5, 7, 8, 10], MAYOR = [0, 2, 4, 5, 7, 9, 11];
const LAGU = [
  {
    judul: 'Goyang Pasar Malam', gaya: 'DJ koplo', bpm: 132, akar: 57, tangga: MINOR, kord: [0, 5, 6, 0], bagian: 'iaabdadd',
    kick: 'x.......x.......', dung: '..x..xx...x..xx.', tak: 'x..x....x..x..x.', hat: '..x...x...x...x.', clap: '....x.......x...',
    bass: '0..0..4.0..0..4.', alat: 'suling',
    lead: {a: ['4...5.4.2...4...', '2...1.0.1.2.1...', '3...4.3.1...3...', '2.1.0...0.......'], b: ['7...7.6.4...6...', '5...4.5.4.2.4...', '6...5.4.3...1...', '2...1...0.......']}
  },
  {
    judul: 'Jedag-Jedug Senja', gaya: 'Jedag-jedug', bpm: 136, akar: 53, tangga: MINOR, kord: [0, 5, 2, 6], bagian: 'iabdadbd',
    kick: 'x...x...x...x...', dung: '...x..x....x..x.', tak: '................', hat: '..x...x...x...x.', clap: '....x.......x...',
    bass: '..0...0...0..00.', alat: 'petik',
    lead: {a: ['0.2.4.2.0.2.4...', '0.2.5.4.2.....1.', '2.4.6.4.2.4.6...', '1.3.4.3.1.......'], b: ['7..7..4.7..4..2.', '7..5..4.2.......', '6..6..4.6..4..2.', '8..7..6.4.......']}
  },
  {
    judul: 'Phonk Tengah Malam', gaya: 'Phonk', bpm: 124, akar: 50, tangga: MINOR, kord: [0, 0, 5, 4], bagian: 'iaadbddd',
    kick: 'x.....x...x.....', dung: '................', tak: '..............xx', hat: 'x.x.x.x.x.x.x.x.', clap: '....x.......x...',
    bass: '0.....0...0..0..', alat: 'lonceng',
    lead: {a: ['0.0..2..0..3.2..', '0.0..2..0..-1...', '2.2..3..2..0.2..', '1.1..0..1.......'], b: ['4.4..5..4..2.4..', '4.4..5..7.......', '5.5..4..2..4.2..', '1..2..1.0.......']}
  },
  {
    judul: 'Pop Langit Cerah', gaya: 'Dance pop', bpm: 112, akar: 60, tangga: MAYOR, kord: [0, 4, 5, 3], bagian: 'iaabdad',
    kick: 'x...x...x...x...', dung: '................', tak: '................', hat: '..x...x...x...x.', clap: '....x.......x...',
    bass: '0..0..0.0..0..0.', alat: 'petik',
    lead: {a: ['4...2.4.....5.4.', '1...1.2.4.......', '2...4.5.....4.2.', '3...2.1.0.......'], b: ['7.7.6.4.....4.5.', '6...4.6.8.......', '7.7.5.4.....2.4.', '5...4.3.2.......']}
  }
];
// Setiap huruf pada `bagian` berisi 4 bar: i = pembuka, a = bait, b = jeda pelan, d = puncak.
for (const l of LAGU) { l.tik = 15 / l.bpm; l.langkah = l.bagian.length * 64; l.durasi = l.langkah * l.tik; }

const hertz = m => 440 * 2 ** ((m - 69) / 12);
function nada(lagu, derajat) {
  const n = lagu.tangga.length;
  return lagu.akar + lagu.tangga[((derajat % n) + n) % n] + 12 * Math.floor(derajat / n);
}
// Pola lead boleh memuat -1, jadi pecah per langkah dulu.
function baca(pola) { return pola.match(/-\d|./g).reduce((out, c) => (out.push(c), c.length > 1 && out.push(''), out), []).slice(0, 16); }

const derau = new WeakMap();
function bunyiDerau(ac, out, t, dur, vol, jenis, hz) {
  let buf = derau.get(ac);
  if (!buf) {
    buf = ac.createBuffer(1, ac.sampleRate / 2, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    derau.set(ac, buf);
  }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = buf; f.type = jenis; f.frequency.value = hz;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.2, dur + 0.02);
}
function bunyi(ac, out, t, f, dur, vol, jenis, {ke, lewat, getar} = {}) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = jenis; o.frequency.setValueAtTime(f, t);
  if (ke) o.frequency.exponentialRampToValueAtTime(ke, t + Math.min(dur, 0.12));
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let akhir = o;
  if (lewat) {
    const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = 3;
    fl.frequency.setValueAtTime(lewat, t); fl.frequency.exponentialRampToValueAtTime(Math.max(180, lewat * 0.25), t + dur);
    o.connect(fl); akhir = fl;
  }
  if (getar) {
    const v = ac.createOscillator(), vg = ac.createGain();
    v.frequency.value = 6; vg.gain.value = f * 0.012; v.connect(vg).connect(o.frequency); v.start(t); v.stop(t + dur);
  }
  akhir.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
}
// Menjadwalkan satu langkah 1/16 dari lagu pada waktu t.
function mainkanLangkah(ac, out, lagu, n, t) {
  const s = n % 16, bar = Math.floor(n / 16), bagian = lagu.bagian[Math.floor(bar / 4)], ke = bar % 4;
  if (!bagian) return;
  const ada = p => p[s] === 'x', tik = lagu.tik, puncak = bagian === 'd', jeda = bagian === 'b', buka = bagian === 'i';
  const akar = lagu.kord[ke];
  if (jeda ? s === 0 : ada(lagu.kick)) bunyi(ac, out, t, 155, 0.26, puncak ? 0.85 : 0.7, 'sine', {ke: 46});
  if (!buka && !jeda && ada(lagu.clap)) { bunyiDerau(ac, out, t, 0.14, 0.3, 'bandpass', 1700); if (puncak) bunyiDerau(ac, out, t, 0.2, 0.12, 'highpass', 4000); }
  if (!jeda && ada(lagu.hat)) bunyiDerau(ac, out, t, 0.05, 0.12, 'highpass', 7500);
  if (!buka && !jeda && ada(lagu.dung)) bunyi(ac, out, t, 215, 0.2, 0.34, 'sine', {ke: 98});
  if (!buka && ada(lagu.tak)) { bunyi(ac, out, t, 470, 0.07, 0.16, 'triangle', {ke: 330}); bunyiDerau(ac, out, t, 0.04, 0.1, 'bandpass', 2600); }
  // Gulungan snare menjelang puncak.
  if (jeda && ke === 3 && (s >= 8 || s % 2 === 0)) bunyiDerau(ac, out, t, 0.07, 0.05 + s * 0.012, 'bandpass', 1900);
  const b = lagu.bass[s];
  if (b !== '.' && !buka && !(jeda && s)) bunyi(ac, out, t, hertz(nada(lagu, akar + Number(b)) - 24), tik * (jeda ? 14 : 2.4), 0.36, 'sawtooth', {lewat: puncak ? 900 : 520});
  if ((jeda || buka) ? s === 0 : puncak && s % 4 === 2) {
    [0, 2, 4].forEach(k => bunyi(ac, out, t, hertz(nada(lagu, akar + k)), tik * (jeda || buka ? 15 : 1.7), jeda || buka ? 0.05 : 0.07, 'sawtooth', {lewat: jeda || buka ? 1100 : 2600}));
  }
  if (buka && bar % 4 < 2) return;
  const c = baca(lagu.lead[puncak || jeda ? 'b' : 'a'][ke])[s];
  if (!c || c === '.') return;
  const f = hertz(nada(lagu, Number(c)) + 12);
  if (lagu.alat === 'suling') { bunyi(ac, out, t, f, tik * 3.4, 0.17, 'triangle', {getar: true}); bunyi(ac, out, t, f * 2, tik * 2, 0.03, 'sine'); }
  else if (lagu.alat === 'lonceng') { bunyi(ac, out, t, f, 0.24, 0.1, 'square', {lewat: 3200}); bunyi(ac, out, t, f * 1.5, 0.16, 0.05, 'square', {lewat: 4200}); }
  else { bunyi(ac, out, t, f, tik * 2.6, 0.13, 'sawtooth', {lewat: 3600}); if (puncak) bunyi(ac, out, t, f * 1.006, tik * 2.6, 0.08, 'square', {lewat: 2600}); }
}

// Mencari tempo dan ketukan pertama dari rekaman mono. Menganggap temponya tetap.
// Lagu yang sangat sinkopasi (misalnya phonk) bisa terbaca bergeser setengah ketukan.
// Hasil: {bpm, mulai}, dengan mulai = detik ketukan pertama.
function cariKetukan(x, rate) {
  const hop = Math.round(rate / 100), fps = rate / hop, n = Math.floor(x.length / hop);
  const k = 1 - Math.exp(-2 * Math.PI * 150 / rate), mentah = new Float32Array(n);
  let lp = 0, rendah0 = 0, tinggi0 = 0;
  for (let i = 0, p = 0; i < n; i++) {
    let rendah = 0, tinggi = 0;
    for (let j = 0; j < hop; j++, p++) { lp += k * (x[p] - lp); rendah += lp * lp; const h = x[p] - lp; tinggi += h * h; }
    rendah = Math.log(1e-4 + rendah / hop); tinggi = Math.log(1e-4 + tinggi / hop);
    if (i) mentah[i] = Math.max(0, rendah - rendah0) + 0.4 * Math.max(0, tinggi - tinggi0);
    rendah0 = rendah; tinggi0 = tinggi;
  }
  // Buang rata-rata setempat supaya hanya hentakan yang tersisa.
  const on = new Float32Array(n), lebar = 25;
  let jumlah = 0, total = 0;
  for (let i = 0; i < n + lebar; i++) {
    if (i < n) jumlah += mentah[i];
    if (i >= 2 * lebar + 1) jumlah -= mentah[i - 2 * lebar - 1];
    const c = i - lebar;
    if (c >= 0) total += on[c] = Math.max(0, mentah[c] - jumlah / (2 * lebar + 1));
  }
  if (n < fps * 4 || total < 1) return {bpm: 120, mulai: 0};
  const mirip = lag => {
    const a = Math.floor(lag), sisa = lag - a, m = n - a - 1;
    if (m < 1) return 0;
    let s = 0;
    for (let i = 0; i < m; i++) s += on[i] * (on[i + a] * (1 - sisa) + on[i + a + 1] * sisa);
    return s / m;
  };
  let kasar = 120, nilai = -1;
  for (let bpm = 70; bpm <= 180; bpm += 0.5) {
    const lag = 60 * fps / bpm;
    const s = (mirip(lag) + 0.6 * mirip(lag * 2) + 0.5 * mirip(lag * 4)) * Math.exp(-0.5 * (Math.log2(bpm / 122) / 0.55) ** 2);
    if (s > nilai) { nilai = s; kasar = bpm; }
  }
  // Pertajam: cocokkan deretan ketukan sepanjang rekaman.
  let hasil = {bpm: kasar, mulai: 0}; nilai = -1;
  for (let bpm = kasar - 1.5; bpm <= kasar + 1.5; bpm += 0.05) {
    const jarak = 60 * fps / bpm;
    for (let awal = 0; awal < jarak; awal++) {
      let s = 0, c = 0;
      for (let q = awal; q < n - 1; q += jarak, c++) { const i = Math.round(q); s += Math.max(on[i], 0.7 * on[i + 1], i ? 0.7 * on[i - 1] : 0); }
      if (s / c > nilai) { nilai = s / c; hasil = {bpm: Math.round(bpm * 100) / 100, mulai: awal / fps}; }
    }
  }
  return hasil;
}
