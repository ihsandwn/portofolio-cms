// Alat bantu untuk tes game anak. Halaman dibuka dengan ?uji supaya window.__uji tersedia.
const cek = (lolos, apa) => { log((lolos === true ? 'LOLOS ' : 'GAGAL ') + apa + (lolos === true ? '' : ' -> ' + JSON.stringify(lolos))); if (lolos !== true) process.exitCode = 1; };
const bukaGame = async (nama, level = 0) => {
  await buka(`http://127.0.0.1:8124/games/${nama}.html?uji`); await tidur(1500);
  for (let i = 0; i < 80 && !await js(`return document.readyState === 'complete' && !!window.__uji`); i++) await tidur(250);
  await js(`window.tidur = ms => new Promise(r => setTimeout(r, ms));
    window.tunggu = async (f, ms = 9000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) throw new Error('lewat waktu: ' + f); await tidur(25); } };
    window.key = (k, turun = true) => document.body.dispatchEvent(new KeyboardEvent(turun ? 'keydown' : 'keyup', {key: k, code: k === ' ' ? 'Space' : k, bubbles: true}));
    window.main = async mode => { document.querySelectorAll('#choices button')[mode].click(); (document.querySelector('#keyBtn') || document.querySelector('#mouseBtn')).click(); await tunggu(() => __uji.s.state === 'play'); };
    window.pulang = () => document.querySelector('#homeBtn').click();
    window.target = () => document.querySelector('#target b').textContent.replace('✓ ', '').split('/').map(Number);
    window.ptr = (jenis, x, y) => document.querySelector('#game').dispatchEvent(new PointerEvent(jenis, {clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, bubbles: true}));
    // Catat kalimat yang diucapkan tetapi belum direkam.
    window.__kurang = new Set(); const asli = __uji.coach.say, kata = suara[document.body.dataset.game].kata;
    __uji.coach.say = (t, o) => { if (!kata[t] && !(o?.cue && kata[o.cue])) __kurang.add(t); return asli(t, o); };
    document.querySelector('#lvl${level}').click();`);
};
const cekSuara = async () => cek(await js(`return __kurang.size ? [...__kurang] : true`), 'semua kalimat punya rekaman');
