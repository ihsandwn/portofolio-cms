// Sehati: masukan (sentuh, mouse, keyboard, kamera) dan alur layar.
// Aturan main ada di sehati-aturan.js, soal di sehati-soal.js, adegan 3D di sehati-adegan.js.
import { THREE, punyaWebGL2 } from './panggung.js';
import { couple, keluarga, julukan, bacaGaya, letakNama, penahan, JANGKAU } from './sehati-aturan.js';
import { siapkanAdegan, NAIK } from './sehati-adegan.js';
import { pelacak, pesanKamera } from './tubuh.js';
import { buatBunyi } from './bunyi.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const teks = (e, t) => { if (e.textContent !== t) e.textContent = t; };
const buat = (tag, isi, kelas) => { const e = document.createElement(tag); if (isi !== undefined) e.textContent = isi; if (kelas) e.className = kelas; return e; };
const dan = a => (a.length < 2 ? a[0] || '' : a.slice(0, -1).join(', ') + ' dan ' + a.at(-1));
const bunyi = buatBunyi('sehati-suara');

const TUTS = [['KeyQ', 'KeyW', 'KeyE', 'KeyR'], ['KeyU', 'KeyI', 'KeyO', 'KeyP']];
// Gambar gaya tubuh seperti di cermin: tangan di kiri gambar adalah tangan yang terlihat di kiri layar.
const LENGAN = [['M24 26 10 8', 'M24 26 38 44'], ['M24 26 38 8', 'M24 26 10 44'], ['M24 26 10 8', 'M24 26 38 8'], ['M24 26 11 36 22 33', 'M24 26 37 36 26 33']], NAIK_GAYA = [[1, 0], [1, 0], [1, 1], [1, 1]];
const NAMA_GAYA = ['Tangan di kiri layar naik', 'Tangan di kanan layar naik', 'Dua tangan naik', 'Dua tangan di dada'];
function gambarGaya(i) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 48 60'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', NAMA_GAYA[i]);
  const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', 24); c.setAttribute('cy', 13); c.setAttribute('r', 7); s.append(c);
  [['M24 26V56', 0], ...LENGAN[i].map((d, k) => [d, NAIK_GAYA[i][k]])].forEach(([d, naik]) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); if (naik) p.classList.add('naik'); s.append(p); }); return s;
}

async function mulai() {
  if (!punyaWebGL2()) { $('#pesan-teks').textContent = 'Browser ini belum mendukung grafis 3D (WebGL2). Coba perbarui browser atau pakai perangkat lain.'; return; }
  const A = await siapkanAdegan($('#layar')), { p } = A, kam = pelacak($('#cam'), kameraPutus), uji = new URLSearchParams(location.search).has('uji');

  /* ----- kamera 3D ----- */
  const k0 = new THREE.PerspectiveCamera(28, 1, .1, 30), T14 = Math.tan(14 * Math.PI / 180); let duduk = null, tegak = false;
  p.saatUkur((w, h) => {
    tegak = h > w * 1.1; document.body.classList.toggle('tegak', tegak); const t = tegak ? .46 : 1, asp = w / (h * t), d = Math.max((tegak ? 1.06 : 1.16) / (T14 * asp), (tegak ? .46 : .67) / T14) + .55;
    k0.position.set(0, 1.34 + d * .10, d); k0.lookAt(0, tegak ? 1.30 : 1.22, .1); duduk = k0.position.clone(); return [{ kamera: k0, x: 0, y: 0, l: 1, t }];
  });

  /* ----- keadaan ----- */
  p.saatDiam(() => jeda);
  function kameraPutus() { keMenu(); teks($('#galat'), 'Kamera terputus. Coba lagi, atau main dengan cara lain.'); }
  const sentuh = matchMedia('(any-pointer: coarse)').matches && !matchMedia('(any-hover: hover)').matches;
  const pilih = { mode: 'couple', cara: sentuh ? 'oper' : 'papan' }, nama = { couple: ['Raka', 'Sari'], keluarga: ['Ayah', 'Ibu', 'Kakak', 'Adik'] };
  let layar = 'menu', g = null, tahap = '', t = 0, siapa = 0, jeda = false, hilang = 0, ketemu = 0, angkaLalu = -1, sudahBuka = false;
  const tahan = [penahan(), penahan()], tahanNama = penahan(.8), isCouple = () => pilih.mode === 'couple', kamera = () => pilih.cara === 'kamera';
  const tampil = n => { layar = n; document.body.dataset.layar = n; (n === 'cari' ? $('#p-cari .ruang') : document.body).append($('#cermin')); };

  /* ----- lembar soal ----- */
  function tulisSoal() {
    teks($('#tanya-teks'), g.tanya()); teks($('#ronde'), `${g.ronde + 1}/${g.jumlah}`); teks($('#skor'), String(g.skor ?? 0)); $('#kotak-skor').hidden = !isCouple();
    if (isCouple()) { const s = g.subjek(); teks($('#tanya-siapa'), `${g.nama[s]} jawab jujur, ${g.nama[1 - s]} menebak`); } else teks($('#tanya-siapa'), 'Pilih satu nama, diam-diam');
  }
  function lembar({ kartu = false, pilihan = false, status = false, soal = true, ganti = false }) {
    $('#tanya').hidden = !soal; $('#ganti').hidden = !ganti; $('#kartu').hidden = !kartu; $('#pilihan').hidden = !pilihan; $('#status').hidden = !status;
    $('#kartu').classList.remove('cocok'); $('#suara-daftar').hidden = true;
  }
  function isiKartu(judul, isi, tombol) { teks($('#kartu-judul'), judul); teks($('#kartu-isi'), isi); $('#kartu-isi').hidden = !isi; teks($('#lanjut'), tombol); if (!kamera()) $('#lanjut').focus({ preventScroll: true }); }
  // Tombol selalu dibuat ulang, supaya tidak ada sisa sorotan dari pemain sebelumnya.
  function isiPilihan() {
    const daftar = isCouple() ? g.soal.pilihan : g.nama; $('#pilihan').style.setProperty('--kolom', daftar.length);
    $('#pilihan').replaceChildren(...daftar.map((x, i) => {
      const b = buat('button', undefined, 'opsi');
      if (pilih.cara === 'papan' && isCouple()) { const s = buat('span', undefined, 'tuts'); s.append(buat('kbd', TUTS[0][i].slice(3)), buat('kbd', TUTS[1][i].slice(3), 'b')); b.append(s); b.disabled = true; }
      else if (kamera() && isCouple()) { b.append(gambarGaya(i)); b.disabled = true; } else if (!sentuh) b.append(buat('kbd', String(i + 1)));
      b.append(buat('span', x)); b.addEventListener('click', () => jawab(siapa, i)); return b;
    }));
  }
  function isiStatus() { $('#status').replaceChildren(...g.nama.map((n, i) => buat('span', g.sudah(i) ? n + ' sudah ✓' : n + ' mikir…', g.sudah(i) ? 'sudah' : ''))); }

  /* ----- tahap demi tahap ----- */
  function ke(n) {
    tahap = n; t = 0; angkaLalu = -1; document.body.classList.toggle('memilih', kamera() && !isCouple() && n === 'jawab');
    teks($('#hitung-angka'), ''); $('#hitung-angka').classList.remove('kata'); hilang = 0; $('#hilang').hidden = true; tahanNama.ulang(); tahan.forEach(x => x.ulang());
    if (n === 'oper') { // layar penutup di antara dua pemain
      const nm = g.nama[siapa]; lembar({ kartu: true, soal: false });
      isiKartu(kamera() ? `Giliran ${nm}` : `Berikan ke ${nm}`, isCouple() ? `${g.nama[1 - siapa]}, tutup mata dulu ya.` : 'Yang lain tutup mata dulu ya.', kamera() ? 'Mulai' : `Saya ${nm}`);
      if (isCouple()) A.sikap(siapa ? 'mata' : 'diam', siapa ? 'diam' : 'mata'); else A.sikap('mata', 'mata');
    }
    if (n === 'jawab') {
      const keyboard = pilih.cara === 'papan' && isCouple(); tulisSoal(); isiPilihan(); isiStatus();
      lembar({ pilihan: !(kamera() && !isCouple()), status: keyboard, ganti: g.jawab.every(x => x === null) });
      if (!isCouple()) A.sikap('mata', 'mata'); else if (keyboard) A.sikap('pikir', 'pikir'); else A.sikap(siapa ? 'mata' : 'pikir', siapa ? 'pikir' : 'mata');
    }
    if (n === 'baca') { tulisSoal(); isiPilihan(); lembar({ pilihan: true, ganti: true }); A.sikap('pikir', 'pikir'); }
    if (n === 'gerak') { lembar({ pilihan: true, status: true }); isiStatus(); A.sikap('tiru', 'tiru'); }
    if (n === 'siap') { lembar({ kartu: true }); isiKartu('Semua sudah menjawab', 'Taruh di tengah, lalu lihat bareng-bareng.', 'Buka bareng!'); A.sikap('sudah', 'sudah'); }
    if (n === 'buka') { lembar({}); sudahBuka = false; A.sikap('sudah', 'sudah'); }
    if (n === 'hasil') hasil();
  }
  function mulaiRonde() {
    A.tutup(); tulisSoal();
    if (isCouple() && pilih.cara === 'papan') ke('jawab'); else if (isCouple() && kamera()) ke('baca');
    else { siapa = isCouple() ? g.subjek() : g.giliran(); ke('oper'); } // yang ditanya menjawab dulu
  }
  function jawab(i, x) {
    // Jeda .3 detik mencegah ketukan ganda dari layar penutup ikut memilih.
    if (layar !== 'main' || jeda || !(tahap === 'jawab' || tahap === 'gerak') || t < .3 || !g.pilih(i, x)) return; bunyi.simpan();
    if (tahap === 'gerak' || (pilih.cara === 'papan' && isCouple())) { // dua-duanya menjawab bersamaan
      $('#ganti').hidden = true; isiStatus(); if (tahap === 'jawab') A.sikap(g.sudah(0) ? 'sudah' : 'pikir', g.sudah(1) ? 'sudah' : 'pikir'); if (g.semua()) ke('buka'); return;
    }
    if (g.semua()) { ke(kamera() ? 'buka' : 'siap'); return; } siapa = isCouple() ? 1 - siapa : g.giliran(); ke('oper');
  }
  function bukaTudung() {
    const h = g.buka(); sudahBuka = true;
    if (isCouple()) g.jawab.forEach((x, i) => A.tulis(i, i === g.subjek() ? g.nama[i] : g.nama[i] + ' menebak', h.isi[i]));
    else { A.tulis(0, h.kompak ? 'Paling banyak dipilih' : 'Suaranya', h.kompak ? dan(h.terpilih.map(i => g.nama[i])) : 'Beda semua!'); A.tulis(1, h.kompak ? 'Gelarnya' : 'Kali ini', h.kompak ? g.soal.gelar : 'Tanpa gelar'); }
    A.buka(isCouple() ? h.cocok : h.kompak); bunyi.ketuk();
  }
  function hasil() {
    const h = g.terbuka, tombol = g.ronde + 1 >= g.jumlah ? 'Lihat hasil' : 'Soal berikutnya', bagus = isCouple() ? h.cocok : h.kompak; lembar({ kartu: true }); teks($('#skor'), String(g.skor ?? 0)); $('#kartu').classList.toggle('cocok', bagus);
    if (isCouple()) {
      const s = g.subjek(); isiKartu(h.cocok ? (g.beruntun > 2 ? `Sehati ${g.beruntun} kali beruntun!` : 'Sehati!') : 'Belum sama!', h.cocok ? `Sama-sama pilih ${h.isi[0]}.` : `${g.nama[s]} pilih ${h.isi[s]}, ${g.nama[1 - s]} menebak ${h.isi[1 - s]}.`, tombol);
    } else {
      isiKartu(h.kompak ? `${dan(h.terpilih.map(i => g.nama[i]))}: ${g.soal.gelar}` : 'Beda semua, tidak ada yang menang', !h.dapat.length ? '' : h.dapat.length === g.nama.length ? 'Semua dapat 1 poin.' : `${dan(h.dapat.map(i => g.nama[i]))} dapat 1 poin.`, tombol);
      $('#suara-daftar').replaceChildren(...g.nama.map((n, i) => { const li = buat('li', undefined, h.terpilih.includes(i) ? 'top' : ''), b = buat('i'); b.style.setProperty('--n', h.suara[i] / g.nama.length); li.append(buat('span', n), b, buat('span', String(h.suara[i]))); return li; })); $('#suara-daftar').hidden = false;
    }
    if (bagus) { A.rayakan(); bunyi.cocok(); } else bunyi.buyar();
  }
  function lanjut() {
    if (layar !== 'main' || jeda || t < .3) return; bunyi.ketuk();
    if (tahap === 'oper') ke('jawab'); else if (tahap === 'siap') ke('buka'); else if (tahap === 'hasil') { if (g.lanjut() === 'selesai') selesai(); else mulaiRonde(); }
  }
  function ganti() { if (layar === 'main' && !jeda && (tahap === 'jawab' || tahap === 'baca') && g.ganti()) { bunyi.ketuk(); ke(tahap); } }

  /* ----- menu ----- */
  function gambarNama() {
    const d = nama[pilih.mode], k = $('#nama'), banyak = pilih.mode === 'keluarga';
    k.replaceChildren(...d.map((n, i) => {
      const l = buat('div', undefined, 'slot'), x = buat('input', undefined, 'isian'); x.value = n; x.maxLength = 10; x.autocomplete = 'off'; x.setAttribute('aria-label', 'Nama pemain ' + (i + 1)); x.addEventListener('input', () => { d[i] = x.value; teks($('#galat'), ''); aturCara(); }); l.append(x);
      if (banyak && d.length > 3) { const b = buat('button', '×'); b.setAttribute('aria-label', 'Hapus pemain ' + (i + 1)); b.addEventListener('click', () => { d.splice(i, 1); gambarNama(); }); l.append(b); } return l;
    }));
    if (banyak && d.length < 6) { const b = buat('button', '+ Tambah pemain'); b.id = 'tambah'; b.addEventListener('click', () => { d.push(''); gambarNama(); k.querySelectorAll('input')[d.length - 1].focus(); }); k.append(b); }
  }
  function aturCara() {
    const c = isCouple(); $('#cara-teks').textContent = pilih.cara === 'papan' ? `${nama.couple[0]} pakai Q W E R, ${nama.couple[1]} pakai U I O P. Tutupi jarimu dengan tangan satunya!`
      : pilih.cara === 'oper' ? 'Oper HP atau gantian di depan layar. Yang tidak menjawab tutup mata.'
      : c ? 'Baca soalnya, lalu bergaya serentak pada hitungan ketiga. Gambar kamera tidak dikirim ke mana pun.' : 'Satu per satu ke depan kamera, tahan tangan di nama pilihanmu. Gambar kamera tidak dikirim ke mana pun.';
  }
  function aturMenu() {
    const c = isCouple(); if (!c && pilih.cara === 'papan') pilih.cara = 'oper'; $('#cara-papan').hidden = !c; $$('[data-pilih]').forEach(b => { const [n, v] = b.dataset.pilih.split(':'); b.setAttribute('aria-pressed', String(pilih[n] === v)); });
    $('#mode-teks').textContent = c ? 'Satu orang menjawab tentang dirinya, pasangannya menebak. 10 soal.' : 'Untuk 3 sampai 6 pemain, 8 soal "siapa yang paling…". Sama dengan suara terbanyak dapat poin.'; aturCara(); gambarNama();
  }
  $$('[data-pilih]').forEach(b => b.addEventListener('click', () => { const [n, v] = b.dataset.pilih.split(':'); pilih[n] = v; teks($('#galat'), ''); aturMenu(); }));
  $('[data-pilih="cara:kamera"]').addEventListener('click', () => kam.hangatkan(isCouple() ? 2 : 1));
  function siapkanNama() {
    const d = nama[pilih.mode].map(n => n.trim().replace(/\s+/g, ' ')); if (d.some(n => !n)) { teks($('#galat'), 'Isi dulu semua nama pemain.'); return null; }
    if (new Set(d.map(n => n.toLowerCase())).size < d.length) { teks($('#galat'), 'Ada nama yang sama. Bedakan supaya tidak tertukar.'); return null; } return d;
  }
  function permainanBaru() {
    g = (isCouple() ? couple : keluarga)(siapkanNama()); if (uji) window.__sehati = { g, A, kam, get tahap() { return tahap; } };
    document.body.classList.toggle('kamera', kamera()); tampil('main'); mulaiRonde();
  }
  function keMenu() { kam.berhenti(); jeda = false; g = null; tahap = ''; document.body.classList.remove('kamera', 'jeda', 'memilih'); tampil('menu'); A.tutup(); A.sikap('ngobrol', 'diam'); teks($('#galat'), ''); aturMenu(); }
  async function tekanMain() {
    if (!siapkanNama()) return; if (!kamera()) { bunyi.buka(); permainanBaru(); return; }
    $('#p-menu').inert = true; // nama dan pilihan tidak boleh berubah selama kamera dibuka
    try {
      const pembukaan = kam.mulai(isCouple() ? 2 : 1, x => teks($('#main'), x), () => {
        ketemu = 0; tampil('cari'); $('#p-menu').inert = false;
      });
      bunyi.buka();
      await pembukaan;
    } catch (e) {
      if (layar === 'cari') keMenu();
      teks($('#galat'), pesanKamera(e) + ' Kamu tetap bisa main dengan cara lain.');
    }
    finally { teks($('#main'), 'Main'); $('#p-menu').inert = false; }
  }
  function selesai() {
    tampil('akhir'); A.tutup(); A.sikap('pesta', 'pesta'); A.rayakan(); bunyi.akhir(); const d = $('#akhir-daftar'); d.hidden = isCouple();
    if (isCouple()) {
      const [a, b] = g.nama, n = g.jumlah; teks($('#akhir-skor'), `${g.skor}/${n}`); teks($('#akhir-judul'), julukan(g.skor, n));
      teks($('#akhir-teks'), `${a} menebak benar ${g.tebakan[0]} kali, ${b} ${g.tebakan[1]} kali.` + (g.terbaik > 1 ? ` Paling panjang ${g.terbaik} soal beruntun.` : ''));
    } else {
      const j = g.juara(); teks($('#akhir-skor'), `${Math.max(...g.poin)}/${g.jumlah}`); teks($('#akhir-judul'), j.length ? `${dan(j.map(i => g.nama[i]))} paling kompak!` : 'Semua punya pendapat sendiri!'); teks($('#akhir-teks'), 'Poin didapat saat pilihanmu sama dengan suara terbanyak.');
      d.replaceChildren(...g.nama.map((_, i) => i).sort((x, y) => g.poin[y] - g.poin[x]).map(i => { const li = buat('li'); li.append(buat('b', g.nama[i]), buat('span', g.poin[i] + ' poin')); if (g.gelar[i].length) li.append(buat('small', g.gelar[i].join(', '))); return li; }));
    }
    $('#p-akhir').scrollTop = 0; $('#lagi').focus({ preventScroll: true });
  }
  function aturJeda(x) { if (layar !== 'main') return; jeda = x; document.body.classList.toggle('jeda', x); if (x) $('#terus').focus(); }
  $('#main').addEventListener('click', tekanMain); $('#lanjut').addEventListener('click', lanjut); $('#ganti').addEventListener('click', ganti); $('#lagi').addEventListener('click', permainanBaru);
  $('#tanpa').addEventListener('click', () => { kam.berhenti(); pilih.cara = 'oper'; permainanBaru(); });
  $$('.ke-menu').forEach(b => b.addEventListener('click', keMenu)); $('#jeda').addEventListener('click', () => aturJeda(true)); $('#terus').addEventListener('click', () => aturJeda(false));
  const suara = $('#suara'), aturSuara = () => { suara.setAttribute('aria-pressed', bunyi.nyala); suara.textContent = bunyi.nyala ? 'Suara nyala' : 'Suara mati'; }; suara.addEventListener('click', () => { bunyi.ganti(); aturSuara(); }); aturSuara();
  document.addEventListener('visibilitychange', () => { if (document.hidden) aturJeda(true); });

  addEventListener('keydown', e => {
    if (layar !== 'main') return; if (e.code === 'Escape') { aturJeda(!jeda); return; } if (jeda || e.repeat || e.ctrlKey || e.metaKey || e.altKey || tahap !== 'jawab' || kamera()) return;
    if (pilih.cara === 'papan' && isCouple()) { TUTS.forEach((d, i) => { const x = d.indexOf(e.code); if (x >= 0) { e.preventDefault(); jawab(i, x); } }); return; }
    const m = e.code.match(/^(?:Digit|Numpad)([1-6])$/); if (m) { e.preventDefault(); jawab(siapa, m[1] - 1); }
  });

  /* ----- kamera ----- */
  const cermin = $('#cermin'), cx = cermin.getContext('2d'), v = $('#cam');
  const tengahBahu = o => (o.titik[11].y + o.titik[12].y) / 2;
  function gambarCermin() {
    if (v.readyState < 2) return; const w = v.videoWidth, h = v.videoHeight; if (cermin.width !== w || cermin.height !== h) { cermin.width = w; cermin.height = h; }
    cx.save(); cx.translate(w, 0); cx.scale(-1, 1); cx.drawImage(v, 0, 0, w, h); cx.restore();
    kam.orang.forEach((o, i) => {
      if (!o.ada || !o.titik) return; cx.fillStyle = cx.strokeStyle = i ? '#ff6b57' : '#3fc1d8'; cx.lineWidth = w / 90; cx.lineCap = 'round'; const q = n => [(1 - o.titik[n].x) * w, o.titik[n].y * h];
      for (const [a, b] of [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12]]) { cx.beginPath(); cx.moveTo(...q(a)); cx.lineTo(...q(b)); cx.stroke(); } for (const n of [15, 16]) { cx.beginPath(); cx.arc(...q(n), w / 45, 0, 7); cx.fill(); }
    });
    const o = kam.orang[0]; if (!document.body.classList.contains('memilih') || !o.ada || layar !== 'main') return;
    const s = o.lebar * w, r = s * JANGKAU * .86, L = letakNama(g.nama.length); L.forEach(([x, y], i) => { // lingkaran nama mengikuti badan
      const px = o.cx * w + x * s, py = tengahBahu(o) * h + y * s; cx.beginPath(); cx.arc(px, py, r, 0, 7); cx.fillStyle = '#fff6e3e8'; cx.fill();
      if (tahanNama.kini === i) { cx.beginPath(); cx.arc(px, py, r, -Math.PI / 2, -Math.PI / 2 + tahanNama.maju * Math.PI * 2); cx.strokeStyle = '#2f7a35'; cx.lineWidth = r * .22; cx.stroke(); }
      cx.fillStyle = '#3a2114'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.font = `700 ${Math.round(r * .5)}px Fredoka, sans-serif`; cx.fillText(g.nama[i], px, py, r * 1.75);
    });
  }
  // Semua lingkaran nama harus masuk gambar. Kalau tidak, pemain diminta mundur.
  function muat(o) { const s = o.lebar, r = v.videoWidth / v.videoHeight || 1; return letakNama(g?.nama.length || nama.keluarga.length).every(([x, y]) => { const a = o.cx + x * s, b = tengahBahu(o) + y * s * r; return a > .03 && a < .97 && b > .03 && b < .98; }); }
  function kabarHilang(kurang, pesan, dt) { hilang = kurang ? hilang + dt : 0; const x = hilang > .9; $('#hilang').hidden = !x; if (x) teks($('#hilang'), pesan); return x; }

  /* ----- putaran utama ----- */
  const LAMA_BACA = 9; // tiga detik terakhir dihitung mundur
  function langkahKamera(dt) {
    const o = kam.orang; A.tiru[0] = o[0]; A.tiru[1] = o[1];
    if (tahap === 'baca' || tahap === 'gerak') {
      const lepas = [0, 1].filter(i => !o[i].ada && !g.sudah(i)); if (kabarHilang(lepas.length > 0, `${dan(lepas.map(i => g.nama[i]))} belum terlihat kamera.`, dt)) { if (tahap === 'baca') t -= dt; return; }
      if (tahap === 'baca') {
        const n = Math.ceil(LAMA_BACA - t); if (n <= 3 && n > 0 && n !== angkaLalu) { angkaLalu = n; teks($('#hitung-angka'), String(n)); $('#ganti').hidden = true; bunyi.hitung(n); }
        if (t >= LAMA_BACA) { ke('gerak'); teks($('#hitung-angka'), 'Gaya!'); $('#hitung-angka').classList.add('kata'); bunyi.hitung(0); } return;
      }
      if (t > .9) teks($('#hitung-angka'), ''); [0, 1].forEach(i => { if (tahap !== 'gerak' || g.sudah(i)) return; const x = tahan[i].langkah(bacaGaya(o[i]), dt); if (x >= 0) jawab(i, x); });
    } else if (tahap === 'jawab') {
      if (kabarHilang(!o[0].ada || !muat(o[0]), o[0].ada ? 'Mundur sedikit sampai semua nama masuk gambar.' : `${g.nama[siapa]} belum terlihat kamera.`, dt)) { tahanNama.ulang(); return; } if (!o[0].ada || t < .8) return;
      let dekat = -1, d = JANGKAU; for (const s of 'lr') { const h = o[0].tangan[s]; if (h.ada) letakNama(g.nama.length).forEach(([x, y], i) => { const q = Math.hypot(h.x - x, h.y - y); if (q < d) { d = q; dekat = i; } }); }
      const x = tahanNama.langkah(dekat, dt); if (x >= 0) jawab(siapa, x);
    }
    // Pemain berdiri jauh dari layar, jadi kartu lanjut sendiri.
    const tunggu = { oper: 4.5, hasil: 7 }[tahap]; if (!tunggu) return;
    teks($('#lanjut'), `${tahap === 'oper' ? 'Mulai' : g.ronde + 1 >= g.jumlah ? 'Lihat hasil' : 'Soal berikutnya'} (${Math.max(1, Math.ceil(tunggu - t))})`); if (t > tunggu) lanjut();
  }
  p.putar((dt, w) => {
    if ((layar === 'cari' || layar === 'main') && kam.gambarBaru()) gambarCermin();
    if (layar === 'cari' && !kam.siap) teks($('#cari-teks'), 'Kamera aktif. Menyiapkan pelacak gerak…');
    else if (layar === 'cari') {
      const perlu = isCouple() ? 2 : 1, o = kam.orang.filter(x => x.ada), cukup = o.length >= perlu && (perlu === 2 || muat(o[0])); ketemu = cukup ? ketemu + dt : 0;
      teks($('#cari-teks'), cukup ? 'Terlihat! Tahan sebentar…' : perlu === 2 ? `Terlihat ${o.length} dari 2 orang. Berdiri berdampingan, ${nama.couple[0]} di kiri layar dan ${nama.couple[1]} di kanan.` : o.length ? 'Mundur sedikit, sisakan ruang di atas kepala dan di samping badan.' : 'Berdiri di depan kamera sampai bahu dan tanganmu terlihat.');
      if (ketemu > 1.2) { ketemu = 0; permainanBaru(); }
    } else if (layar === 'main' && !jeda) {
      t += dt; if (kamera()) langkahKamera(dt);
      if (tahap === 'buka' && !sudahBuka) { const n = 3 - Math.floor(t / .65); if (n !== angkaLalu) { angkaLalu = n; if (n > 0) { teks($('#hitung-angka'), String(n)); bunyi.hitung(n); } else { teks($('#hitung-angka'), ''); bukaTudung(); t = 0; } } }
      else if (tahap === 'buka' && t > NAIK + .55) ke('hasil');
    }
    A.langkah(jeda ? 0 : dt, w); if (duduk) { k0.position.x = duduk.x + Math.sin(w * .23) * .02; k0.position.y = duduk.y + Math.sin(w * .31) * .01; }
  });
  keMenu(); $('#pesan').classList.add('selesai');
}
mulai().catch(e => { console.error(e); $('#pesan-teks').textContent = 'Ruangannya gagal dimuat. Muat ulang halaman untuk mencoba lagi.'; });
