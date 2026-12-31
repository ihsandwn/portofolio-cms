// Tebak Gaya: masukan (sentuh, keyboard, HP di dahi, kamera) dan alur layar.
// Aturan main ada di tebak-aturan.js, kata di tebak-kata.js, contoh gaya di tebak-contoh.js, adegan 3D di tebak-adegan.js.
import { THREE, punyaWebGL2 } from './panggung.js';
import { permainan, julukan, hadap, pembacaMiring, isyarat, penahanIsyarat } from './tebak-aturan.js';
import { pilihKata } from './tebak-kata.js';
import { siapkanAdegan } from './tebak-adegan.js';
import { pelacak, pesanKamera } from './tubuh.js';
import { buatBunyi } from './bunyi.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const teks = (e, t) => { if (e.textContent !== t) e.textContent = t; };
const buat = (tag, isi, kelas) => { const e = document.createElement(tag); if (isi !== undefined) e.textContent = isi; if (kelas) e.className = kelas; return e; };
const bunyi = buatBunyi('tebak-gaya-suara');

async function mulai() {
  if (!punyaWebGL2()) { $('#pesan-teks').textContent = 'Browser ini belum mendukung grafis 3D (WebGL2). Coba perbarui browser atau pakai perangkat lain.'; return; }
  const A = await siapkanAdegan($('#layar')), { p } = A, kam = pelacak($('#cam'), kameraPutus), uji = new URLSearchParams(location.search).has('uji');

  /* ----- kamera 3D: dua tokoh terlihat dari kepala sampai kaki ----- */
  const k0 = new THREE.PerspectiveCamera(28, 1, .1, 30), T14 = Math.tan(14 * Math.PI / 180); let duduk = null, tegak = false;
  p.saatUkur((w, h) => {
    tegak = h > w * 1.1; document.body.classList.toggle('tegak', tegak); A.p.adegan.background.set(tegak ? '#dcebe4' : '#24403e'); const t = tegak ? .54 : 1, asp = w / (h * t);
    // Di layar rebah, papan kata menutup bagian atas, jadi tokoh diberi ruang di bawahnya.
    const atas = tegak ? 2.3 : 2.62, bawah = tegak ? .04 : -.32, d = Math.max((atas - bawah) / 2 / T14, (tegak ? 1.4 : 1.5) / (T14 * asp)) + .7, tengah = (atas + bawah) / 2;
    k0.position.set(0, tengah + d * .05, d); k0.lookAt(0, tengah, .7); duduk = k0.position.clone(); pasKata(); return [{ kamera: k0, x: 0, y: 0, l: 1, t }];
  });
  function pasKata() { // kata sebesar mungkin, tetap satu baris
    const e = $('#kata'), maks = tegak ? 96 : innerHeight < 520 ? 60 : 92; let u = maks; e.style.fontSize = u + 'px'; const ruang = $('#papan').clientWidth - 36;
    if (ruang > 0 && e.scrollWidth > 0) { const r = document.createRange(); r.selectNodeContents(e); const k = $('#papan'), l = r.getBoundingClientRect().width * k.offsetWidth / k.getBoundingClientRect().width; /* ukuran sebelum animasi masuk */ if (l > ruang) { u = Math.max(22, Math.floor(maks * ruang / l)); e.style.fontSize = u + 'px'; } }
  }

  /* ----- keadaan ----- */
  p.saatDiam(() => jeda);
  function kameraPutus() { keMenu(); teks($('#galat'), 'Kamera terputus. Coba lagi, atau main dengan cara lain.'); }
  const sentuh = matchMedia('(any-pointer: coarse)').matches && !matchMedia('(any-hover: hover)').matches;
  const pilih = { mode: 'couple', tingkat: 'mudah', contoh: 'ya', cara: sentuh ? 'dahi' : 'layar' }, nama = { couple: ['Raka', 'Sari'], keluarga: ['Tim Ayah', 'Tim Ibu'] };
  let layar = 'menu', g = null, t = 0, kunci = 0, jeda = false, hilang = 0, ketemu = 0, angkaLalu = -1, detikLalu = 99, wLalu = 0, bangun = null, perluBangun = false, memintaBangun = false;
  const couple = () => pilih.mode === 'couple', kamera = () => pilih.cara === 'kamera', dahi = () => pilih.cara === 'dahi', miring = pembacaMiring(), tahan = penahanIsyarat(1);
  const tampil = n => { layar = n; t = 0; document.body.dataset.layar = n; (n === 'cari' ? $('#p-cari .ruang') : document.body).append($('#cermin')); tahan.ulang(); $('#isyarat').hidden = true; $('#hilang').hidden = true; $('#menunggu').hidden = true; hilang = 0; const el = $(`#p-${n}`); if (el) el.scrollTop = 0; };
  if (!sentuh) document.body.classList.add('pakai-mouse'); $$('#aksi kbd').forEach(e => { e.hidden = sentuh; });

  /* ----- tokoh ----- */
  // Tanpa kamera, tokoh milik yang memperagakan memberi contoh. Dengan kamera, ia meniru pemain dan temannya yang memberi contoh.
  const pencontoh = () => (kamera() ? 1 - g.pemain : g.pemain);
  function aturTokoh() {
    [0, 1].forEach(i => { A.contoh(i, null); A.tiru(i, null); }); const i = g.pemain; A.peran(i, 'tampil', 'ngobrol'); A.peran(1 - i, 'samping'); if (kamera()) A.tiru(i, kam.orang[0]);
  }
  const contohkan = () => { if (pilih.contoh === 'ya' && g.kata) A.contoh(pencontoh(), g.kata.gaya); };

  /* ----- tahap demi tahap ----- */
  function siap() {
    tampil('siap'); aturTokoh(); const [a, b] = couple() ? [g.nama[g.pemain], g.nama[1 - g.pemain]] : [], tim = g.nama[g.pemain];
    teks($('#siap-giliran'), `Giliran ${g.giliran + 1} dari ${g.jumlah}`); teks($('#siap-judul'), couple() ? `${a} bergaya, ${b} menebak` : `${tim} main`);
    const penebak = couple() ? b : 'Satu orang penebak', L = dahi() ? [`${penebak} menempelkan HP di dahi, layar menghadap ${couple() ? a : 'timnya'}.`, `${couple() ? a : 'Yang lain'} bergaya tanpa bicara.`, 'Tebakan benar: mengangguk sampai layar menghadap lantai. Lewat: mendongak. Bisa juga lewat tombol di layar.']
      : kamera() ? [`${couple() ? a : 'Satu orang yang bergaya'} berdiri di depan kamera, tanpa bicara.`, `${penebak} berdiri di samping layar dan membelakanginya.`, 'Benar: dua tangan lurus ke atas sebentar. Lewat: tangan menyilang di dada.']
      : [`${penebak} duduk membelakangi layar.`, `${couple() ? a : 'Yang lain'} melihat kata di layar, lalu bergaya tanpa bicara.`, sentuh ? 'Ketuk Benar atau Lewat.' : 'Tekan spasi kalau tebakannya benar, panah kiri untuk lewat.'];
    $('#siap-langkah').replaceChildren(...L.map(x => buat('li', x))); teks($('#siap'), kamera() ? 'Siap (atau angkat dua tangan)' : 'Siap'); if (!kamera()) $('#siap').focus({ preventScroll: true });
  }
  function hitungMundur() {
    if (layar !== 'siap' || t < .3) return; document.activeElement?.blur(); bunyi.buka(); tampil('hitung'); angkaLalu = -1; miring.ulang(); tulisAngka(); teks($('#aba'), dahi() ? 'Tempelkan HP di dahi' : 'Penebak, jangan lihat layar!'); jagaLayar();
  }
  const LAMA = () => (dahi() ? 4 : 3);
  function mulaiGiliran() { teks($('#hitung-angka'), ''); g.mulai(); detikLalu = 99; tampil('main'); tulisKata(); bunyi.hitung(0); }
  function tulisAngka() {
    const s = Math.ceil(g.sisa); teks($('#sisa'), String(s)); $('#waktu').classList.toggle('tipis-waktu', g.tahap === 'main' && s <= 10);
    teks($('#skor'), String(g.skor)); teks($('#skor-label'), couple() ? `target ${g.target}` : g.nama[g.pemain]);
  }
  function tulisKata() {
    teks($('#kata'), g.kata.kata); teks($('#kategori'), g.kata.kategori); const e = $('#papan'); e.classList.remove('masuk'); void e.offsetWidth; e.classList.add('masuk'); pasKata(); tulisAngka();
    teks($('#lewat-sisa'), g.lewat ? `sisa ${g.lewat} kali` : 'sudah habis'); $('#lewat').disabled = !g.lewat; contohkan(); foto.ulang();
  }
  function jawab(x) {
    // Jeda setengah detik mencegah satu gerakan terbaca dua kali.
    if (layar !== 'main' || jeda || t < .5 || kunci > 0) return; const kata = g.kata; if (!(x === 'benar' ? g.benar() : g.lewati())) { if (x === 'lewat') kilat('lewat', 'Lewat habis'); return; } kunci = .5;
    if (x === 'benar') { bunyi.cocok(); A.sorak(g.pemain); A.sorak(1 - g.pemain); if (kamera()) foto.simpan(kata.kata); } else bunyi.buyar();
    kilat(x, x === 'benar' ? 'Benar!' : 'Lewat'); tulisKata();
  }
  function kilat(k, isi) { const e = $('#kilat'); e.className = ''; teks(e, isi); void e.offsetWidth; e.className = k; }
  function rekap() {
    tampil('rekap'); $('#kilat').className = ''; bunyi.akhir(); [0, 1].forEach(i => A.contoh(i, null)); if (g.catatan.some(x => x.hasil === 'benar')) { A.sorak(0, 1.6); A.sorak(1, 1.6); } gambarRekap(); lepasLayar();
  }
  function gambarRekap() {
    const n = g.catatan.filter(x => x.hasil === 'benar').length; teks($('#rekap-skor'), String(n)); teks($('#rekap-judul'), n ? 'kata tertebak' : 'Belum ada yang tertebak');
    $('#rekap-daftar').replaceChildren(...g.catatan.map((x, i) => { const ya = x.hasil === 'benar', b = buat('button', (ya ? '✓ ' : '') + x.kata.kata + (x.hasil === 'habis' ? ' (waktu habis)' : '')); b.setAttribute('aria-pressed', String(ya)); b.addEventListener('click', () => { if (!g.ubah(i)) return; bunyi.ketuk(); gambarRekap(); $('#rekap-daftar').children[i]?.focus(); }); return b; }));
    teks($('#lanjut'), (g.giliran + 1 >= g.jumlah ? 'Lihat hasil' : couple() ? 'Tukar peran' : `Giliran ${g.nama[1 - g.pemain]}`) + (kamera() ? ' (atau angkat dua tangan)' : ''));
  }
  // Ketukan yang terlambat dari ronde tadi tidak boleh melompati rekap.
  function lanjut() { if (layar !== 'rekap' || t < .8) return; bunyi.ketuk(); if (g.lanjut() === 'selesai') selesai(); else siap(); }
  function selesai() {
    tampil('akhir'); kam.berhenti(); document.body.classList.remove('kamera'); [0, 1].forEach(i => { A.contoh(i, null); A.peran(i, 'santai', 'joget'); A.sorak(i, 1.8); }); bunyi.akhir(); const [a, b] = g.poin;
    if (couple()) {
      teks($('#akhir-skor'), `${g.skor}/${g.target}`); teks($('#akhir-judul'), julukan(g.skor, g.target)); teks($('#akhir-teks'), g.skor >= g.target ? 'Coba tingkat Campur atau matikan contohnya.' : 'Coba lagi, gayanya dilebih-lebihkan saja.');
      $('#akhir-daftar').replaceChildren(...g.nama.map((n, i) => { const l = buat('li'); l.append(buat('span', `Gaya ${n}`), buat('b', `${g.poin[i]} tertebak`)); return l; }));
    } else {
      const m = g.pemenang(); teks($('#akhir-skor'), `${a} : ${b}`); teks($('#akhir-judul'), m < 0 ? 'Seri!' : `${g.nama[m]} menang!`); teks($('#akhir-teks'), m < 0 ? 'Main sekali lagi untuk menentukan juaranya.' : 'Yang kalah cuci piring.');
      $('#akhir-daftar').replaceChildren(...g.nama.map((n, i) => { const l = buat('li'); l.append(buat('span', n), buat('b', `${g.poin[i]} kata`)); return l; }));
    }
    foto.tampilkan(); $('#lagi').focus({ preventScroll: true }); $('#p-akhir').scrollTop = 0;
  }

  /* ----- foto lucu dari mode kamera, hanya disimpan di memori ----- */
  const v = $('#cam'), foto = (() => {
    let album = [], bagus = null, nilai = -1, jarak = 0; const L = 320;
    const ambil = () => { const c = bagus || Object.assign(document.createElement('canvas'), { width: L }); c.height = Math.round(L * v.videoHeight / v.videoWidth); const x = c.getContext('2d'); x.save(); x.translate(L, 0); x.scale(-1, 1); x.drawImage(v, 0, 0, L, c.height); x.restore(); bagus = c; };
    return {
      kosongkan() { album = []; bagus = null; nilai = -1; $('#album').replaceChildren(); $('#album-kotak').hidden = true; }, ulang() { nilai = -1; jarak = .4; }, get isi() { return album; },
      // Dipilih saat tangan paling jauh dari posisi santai, dan bukan saat memberi isyarat.
      langkah(o, dt) {
        jarak -= dt; if (jarak > 0 || !o.ada || v.readyState < 2) return; jarak = .25; if (isyarat(o)) return;
        const n = 'lr'.split('').reduce((s, k) => { const h = o.tangan[k]; return s + (h.ada ? Math.min(2.5, Math.hypot(Math.abs(h.x) - .7, h.y - 1.8)) : 0); }, 0); if (n > nilai) { nilai = n; ambil(); }
      },
      simpan(kata) { if (bagus && nilai >= 0) { album.push({ kata, c: bagus }); bagus = null; } nilai = -1; },
      tampilkan() {
        const n = Math.min(9, album.length), pilihan = Array.from({ length: n }, (_, i) => album[Math.floor(i * album.length / n)]); $('#album-kotak').hidden = !n;
        $('#album').replaceChildren(...pilihan.map(({ kata, c }) => { const f = buat('figure'); f.append(c, buat('figcaption', kata)); return f; })); album = pilihan;
      },
      async unduh() {
        if (!album.length) return; const K = Math.min(3, album.length), B = Math.ceil(album.length / K), h = album[0].c.height, s = 20, W = K * (L + s) + s, H = 84 + B * (h + 52) + s, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d');
        x.fillStyle = '#dcebe4'; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#b3261b'; x.font = '700 44px Fredoka, sans-serif'; x.fillText('Tebak Gaya', W / 2, 46, W - 20);
        album.forEach((a, i) => { const px = s + (i % K) * (L + s), py = 84 + Math.floor(i / K) * (h + 52); x.fillStyle = '#fff'; x.fillRect(px - 7, py - 7, L + 14, h + 46); x.drawImage(a.c, px, py); x.fillStyle = '#3a2114'; x.font = '600 24px Fredoka, sans-serif'; x.fillText(a.kata, px + L / 2, py + h + 20, L); });
        const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)), l = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: 'tebak-gaya.jpg' }); l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 5000);
      },
    };
  })();

  /* ----- menu ----- */
  function aturMenu() {
    const c = couple(); $$('[data-pilih]').forEach(b => { const [n, x] = b.dataset.pilih.split(':'); b.setAttribute('aria-pressed', String(pilih[n] === x)); }); $('#cara-dahi').hidden = !sentuh;
    $('#mode-teks').textContent = c ? 'Bergantian bergaya, kejar target bersama dalam 4 giliran.' : 'Dua tim, masing-masing 3 giliran. Kata terbanyak menang.';
    $('#cara-teks').textContent = dahi() ? 'Penebak menempelkan HP di dahi, yang lain bergaya.' : kamera() ? 'Yang bergaya berdiri di depan kamera, jadi tidak perlu menyentuh layar. Gambar kamera tidak dikirim ke mana pun.' : 'Penebak membelakangi layar, yang bergaya melihat katanya.';
    $('#nama').replaceChildren(...nama[pilih.mode].map((n, i) => { const x = buat('input', undefined, 'isian'); x.value = n; x.maxLength = 12; x.autocomplete = 'off'; x.setAttribute('aria-label', (c ? 'Nama pemain ' : 'Nama tim ') + (i + 1)); x.addEventListener('input', () => { nama[pilih.mode][i] = x.value; teks($('#galat'), ''); }); return x; }));
  }
  $$('[data-pilih]').forEach(b => b.addEventListener('click', () => { const [n, x] = b.dataset.pilih.split(':'); pilih[n] = x; teks($('#galat'), ''); aturMenu(); }));
  $('[data-pilih="cara:kamera"]').addEventListener('click', () => kam.hangatkan(1));
  function siapkanNama() {
    const d = nama[pilih.mode].map(n => n.trim().replace(/\s+/g, ' ')); if (d.some(n => !n)) { teks($('#galat'), 'Isi dulu kedua namanya.'); return null; }
    if (d[0].toLowerCase() === d[1].toLowerCase()) { teks($('#galat'), 'Namanya sama. Bedakan supaya tidak tertukar.'); return null; } return d;
  }
  function permainanBaru() {
    foto.kosongkan(); const mudah = pilih.tingkat === 'mudah'; g = permainan({ mode: pilih.mode, nama: siapkanNama(), kata: pilihKata(mudah), mudah });
    if (uji) window.__tebak = { g, A, kam, foto, get layar() { return layar; } }; document.body.classList.toggle('kamera', kamera()); siap();
  }
  function keMenu() { kam.berhenti(); foto.kosongkan(); lepasLayar(); jeda = false; g = null; document.body.classList.remove('kamera', 'jeda'); teks($('#hitung-angka'), ''); $('#kilat').className = ''; tampil('menu'); [0, 1].forEach(i => { A.contoh(i, null); A.peran(i, 'santai', i ? 'diam' : 'ngobrol'); }); teks($('#galat'), ''); aturMenu(); }
  async function tekanMain() {
    if (!siapkanNama()) return;
    if (!kamera()) bunyi.buka();
    $('#p-menu').inert = true; // nama dan pilihan tidak boleh berubah selama izin diminta dan kamera dibuka
    try {
      if (dahi()) { try { await window.DeviceOrientationEvent?.requestPermission?.(); } catch { /* ditolak: tombol di layar tetap bisa dipakai */ } }
      if (!kamera()) { permainanBaru(); return; }
      const pembukaan = kam.mulai(1, x => teks($('#main'), x), () => {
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
  async function mainLagi() { if (kamera()) { tampil('menu'); aturMenu(); await tekanMain(); } else permainanBaru(); }
  function aturJeda(x) { if (layar !== 'main' && !(x && layar === 'hitung')) return; if (layar === 'hitung') { teks($('#hitung-angka'), ''); siap(); return; } jeda = x; document.body.classList.toggle('jeda', x); miring.ulang(); tahan.ulang(); if (x) $('#terus').focus(); else document.activeElement?.blur(); }
  // Layar tidak boleh mati selama HP menempel di dahi.
  async function jagaLayar() {
    perluBangun = true; if (bangun || memintaBangun) return; memintaBangun = true;
    try {
      const b = await navigator.wakeLock?.request('screen'); if (!b) return; if (!perluBangun) { await b.release(); return; } // giliran selesai sebelum kuncinya datang
      bangun = b; b.addEventListener('release', () => { if (bangun === b) bangun = null; }, { once: true });
    } catch { /* tidak didukung */ } finally { memintaBangun = false; }
  }
  function lepasLayar() { perluBangun = false; bangun?.release().catch(() => {}); bangun = null; }
  $('#main').addEventListener('click', tekanMain); $('#siap').addEventListener('click', hitungMundur); $('#lanjut').addEventListener('click', lanjut); $('#lagi').addEventListener('click', mainLagi); $('#simpan').addEventListener('click', () => foto.unduh());
  $('#benar').addEventListener('click', () => jawab('benar')); $('#lewat').addEventListener('click', () => jawab('lewat'));
  $('#tanpa').addEventListener('click', () => { kam.berhenti(); pilih.cara = sentuh ? 'dahi' : 'layar'; permainanBaru(); });
  $$('.ke-menu').forEach(b => b.addEventListener('click', keMenu)); $('#jeda').addEventListener('click', () => aturJeda(true)); $('#terus').addEventListener('click', () => aturJeda(false));
  const suara = $('#suara'), aturSuara = () => { suara.setAttribute('aria-pressed', bunyi.nyala); suara.textContent = bunyi.nyala ? 'Suara nyala' : 'Suara mati'; }; suara.addEventListener('click', () => { bunyi.ganti(); aturSuara(); }); aturSuara();
  document.addEventListener('visibilitychange', () => { if (document.hidden) aturJeda(true); else if (perluBangun) jagaLayar(); }); // browser melepas kunci layar saat tab disembunyikan
  addEventListener('keydown', e => {
    if (e.code === 'Escape') { aturJeda(!jeda); return; } if (layar !== 'main' || jeda || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const x = { Space: 'benar', Enter: 'benar', ArrowRight: 'benar', ArrowLeft: 'lewat', Backspace: 'lewat' }[e.code]; if (x && !(e.target.id === 'jeda' && x === 'benar' && e.code !== 'ArrowRight')) { e.preventDefault(); jawab(x); }
  });
  addEventListener('deviceorientation', e => { if (!dahi() || layar !== 'main' || jeda || e.beta === null || e.gamma === null) return; const x = miring.baca(hadap(e.beta, e.gamma)); if (x) jawab(x); });

  /* ----- kamera ----- */
  const cermin = $('#cermin'), cx = cermin.getContext('2d');
  function gambarCermin() {
    if (v.readyState < 2) return; const w = v.videoWidth, h = v.videoHeight, o = kam.orang[0]; if (cermin.width !== w || cermin.height !== h) { cermin.width = w; cermin.height = h; }
    cx.save(); cx.translate(w, 0); cx.scale(-1, 1); cx.drawImage(v, 0, 0, w, h); cx.restore(); if (!o.ada || !o.titik) return;
    cx.fillStyle = cx.strokeStyle = tahan.kini ? '#ffd36b' : '#3fc1d8'; cx.lineWidth = w / 90; cx.lineCap = 'round'; const q = n => [(1 - o.titik[n].x) * w, o.titik[n].y * h];
    for (const [a, b] of [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12]]) { cx.beginPath(); cx.moveTo(...q(a)); cx.lineTo(...q(b)); cx.stroke(); } for (const n of [15, 16]) { cx.beginPath(); cx.arc(...q(n), w / 45, 0, 7); cx.fill(); }
  }
  // Harus ada ruang di atas kepala untuk isyarat dua tangan.
  const cukupJauh = o => { const y = (o.titik[11].y + o.titik[12].y) / 2, r = v.videoWidth / v.videoHeight || 1; return y - 1.55 * o.lebar * r > .02 && y + .9 * o.lebar * r < 1; };
  function langkahKamera(dt) {
    const o = kam.orang[0], main = layar === 'main', x = main || (t > 1 && (layar === 'siap' || layar === 'rekap')) ? tahan.langkah(main || isyarat(o) === 'benar' ? isyarat(o) : '', dt) : '';
    const kini = tahan.kini; $('#isyarat').hidden = !kini || !!x; if (kini) { teks($('#isyarat-teks'), layar === 'siap' ? 'Mulai…' : layar === 'rekap' ? 'Lanjut…' : kini === 'benar' ? 'Benar…' : 'Lewat…'); $('#isyarat').style.setProperty('--n', tahan.maju); }
    if (main) { foto.langkah(o, dt); hilang = o.ada ? 0 : hilang + dt; $('#hilang').hidden = hilang < 1.5; if (hilang >= 1.5) teks($('#hilang'), 'Kembali ke depan kamera, atau pakai tombol di layar.'); }
    if (!x) return; if (main) jawab(x); else if (layar === 'siap') hitungMundur(); else lanjut();
  }

  /* ----- putaran utama ----- */
  p.putar((dt, w) => {
    // dt gambar dibatasi supaya gerak tidak loncat. Waktu main memakai jam asli, jadi tetap 60 detik di HP yang lambat.
    const nyata = Math.min(.5, Math.max(0, w - wLalu)); wLalu = w;
    if ((layar === 'cari' || layar === 'main') && kam.gambarBaru()) gambarCermin();
    t += jeda ? 0 : nyata; kunci -= nyata;
    if (layar === 'cari' && !kam.siap) teks($('#cari-teks'), 'Kamera aktif. Menyiapkan pelacak gerak…');
    else if (layar === 'cari') {
      const o = kam.orang[0], ok = o.ada && o.titik && cukupJauh(o); ketemu = ok ? ketemu + nyata : 0;
      teks($('#cari-teks'), ok ? 'Terlihat! Tahan sebentar…' : o.ada ? 'Mundur sedikit, sisakan ruang di atas kepala untuk mengangkat tangan.' : 'Yang bergaya duluan berdiri di depan kamera, dari kepala sampai pinggang terlihat.'); if (ketemu > 1.2) { ketemu = 0; permainanBaru(); }
    } else if (layar === 'hitung') {
      const n = Math.ceil(LAMA() - t); if (n !== angkaLalu && n > 0) { angkaLalu = n; teks($('#hitung-angka'), String(n)); bunyi.hitung(n); } if (t >= LAMA()) mulaiGiliran();
    } else if (layar === 'main' && !jeda) {
      const habis = g.langkah(nyata), s = Math.ceil(g.sisa); if (s !== detikLalu) { detikLalu = s; tulisAngka(); if (s <= 5 && s > 0) bunyi.ketuk(); } if (habis) rekap();
    }
    if (kam.hidup && !jeda) langkahKamera(nyata);
    A.langkah(jeda ? 0 : dt, w);
    const label = kamera() && layar === 'main' && pilih.contoh === 'ya'; $('#menunggu').hidden = !label; if (label) { const [x, y] = p.keLayar(A.kepala(pencontoh())); $('#menunggu').style.left = x + 'px'; $('#menunggu').style.top = y + 'px'; }
    if (duduk) { k0.position.x = duduk.x + Math.sin(w * .23) * .03; k0.position.y = duduk.y + Math.sin(w * .31) * .015; }
  });
  keMenu(); $('#pesan').classList.add('selesai');
}
mulai().catch(e => { console.error(e); $('#pesan-teks').textContent = 'Ruangannya gagal dimuat. Muat ulang halaman untuk mencoba lagi.'; });
