// Mesin bersama untuk game gerak badan (Mosquito Night dan Dance Party):
// kamera, suara, tombol, alur layar, dan tokoh. Aturan mainnya ada di tiap game.
//
// gerak({slug, modes, controls, stars, findText, ...}) menerima fungsi dari game:
//   reset()        ronde baru disiapkan, sebelum hitungan mundur
//   begin()        hitungan mundur selesai (opsional)
//   play(dt)       satu langkah permainan
//   draw(dt)       menggambar seluruh layar
//   resize()       ukuran layar berubah
//   move(dir,down) panah, WASD, atau tombol layar: 'left' 'right' 'up' 'down'
//   tap(x,y)       klik atau sentuhan di kanvas (opsional)
//   left()         sisa waktu dalam detik (opsional, bawaan 60 detik)
//   stop()         ronde berhenti karena selesai atau kembali ke menu (opsional)
//   hold(), release()  jeda dan lanjut (opsional)
function gerak(o) {
  const MP = 'mediapipe/0.5.1675469404/';
  const $ = id => document.getElementById(id);
  const cv = $('game'), ctx = cv.getContext('2d');
  const video = $('cam'), mcv = $('mirrorCv'), mctx = mcv.getContext('2d');
  const R = Math.random, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const save = {level: 0, best: [0, 0], sound: true};
  try { Object.assign(save, JSON.parse(localStorage.getItem(o.slug) || '{}')); } catch (e) {}
  function store() { try { localStorage.setItem(o.slug, JSON.stringify(save)); } catch (e) {} }

  // input: 'none' | 'camera' | 'keys'. pad: tinggi tombol layar di bawah kanvas.
  const g = {ctx, save, store, W: 0, H: 0, S: 1, Q: 1, DPR: 1, now: 0, state: 'menu', input: 'none',
    score: 0, tLeft: 0, pad: 0, mouse: {x: 0, y: 0, in: false, touch: false}, calm, clamp, lerp, ac: null, master: null};

  /* ---------- suara ---------- */
  function audioOn() {
    try {
      if (!g.ac) {
        g.ac = new (window.AudioContext || window.webkitAudioContext)();
        g.master = g.ac.createGain(); g.master.connect(g.ac.destination); g.coach.mix(g.master);
      }
      if (g.ac.state === 'suspended') g.ac.resume();
      g.master.gain.value = save.sound ? 0.9 : 0;
    } catch (e) { g.ac = null; }
  }
  g.audioOn = audioOn;
  g.tone = (f, wait, dur, type = 'sine', vol = 0.2, f2) => {
    if (!g.ac || !save.sound) return;
    const t = g.ac.currentTime + wait, osc = g.ac.createOscillator(), gain = g.ac.createGain();
    osc.type = type; osc.frequency.setValueAtTime(f, t);
    if (f2) osc.frequency.exponentialRampToValueAtTime(f2, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(g.master); osc.start(t); osc.stop(t + dur + 0.02);
  };

  g.coach = teman(o.modes, save, store, o.slug, o.controls, audioOn);

  /* ---------- pelacak badan (gambar kamera tetap di perangkat ini) ---------- */
  // Jarak diukur dalam lebar bahu, jadi jauh dekatnya pemain tidak berpengaruh.
  const body = g.body = {ok: false, side: 0, dx: 0, up: false, duck: false, clap: null,
    hands: ['#ff5fa2', '#11b5a4'].map(col => ({col, x: 0, y: 0, x0: 0, y0: 0, speed: 0, vis: false}))};
  const base = {x: 0.5, y: null, w: 0.2, duckSince: 0, apart: false, last: 0};
  const trk = {pose: null, stream: null, busy: false, on: false, seen: 0, seenSince: 0};

  function loadScript(src) {
    return new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = src; s.crossOrigin = 'anonymous';
      s.onload = ok; s.onerror = () => no(new Error('load'));
      document.head.appendChild(s);
    });
  }
  function withTimeout(p, ms) { return Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]); }
  function startMsg(t) { const m = $('startMsg'); m.textContent = t; m.classList.toggle('hidden', !t); }
  g.startMsg = startMsg;

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      startMsg('Kamera tidak tersedia di sini. Gunakan tombol atau layar sentuh.');
      return false;
    }
    if ($('camBtn').disabled) return false;
    const request = trk.request = {};
    $('camBtn').disabled = true;
    $('camLabel').textContent = 'Membuka kamera…';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({video: {width: {ideal: 640}, height: {ideal: 480}, facingMode: 'user'}, audio: false});
      if (request !== trk.request) { stream.getTracks().forEach(t => t.stop()); return false; }
      trk.stream = stream;
    } catch (e) {
      if (request !== trk.request) return false;
      stopCamera();
      startMsg(e.name === 'NotFoundError' || e.name === 'OverconstrainedError'
        ? 'Kamera tidak ditemukan. Gunakan tombol atau layar sentuh.'
        : 'Periksa izin kamera, lalu coba lagi. Kamu juga bisa memakai tombol atau layar sentuh.');
      return false;
    }
    let p;
    try {
      video.srcObject = trk.stream;
      await video.play();
      if (request !== trk.request) return false;
      $('camLabel').textContent = 'Menyiapkan pelacak gerak…';
      if (!trk.pose) {
        if (!window.Pose) await withTimeout(loadScript(MP + 'pose.js'), 20000);
        if (request !== trk.request) return false;
        p = new window.Pose({locateFile: f => MP + f});
        p.setOptions({modelComplexity: 0, smoothLandmarks: true, enableSegmentation: false, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5});
        p.onResults(r => { if (trk.on && trk.busy === trk.request) onPose(r.poseLandmarks); });
        await withTimeout(p.initialize(), 45000);
        if (request !== trk.request) { p.close?.(); return false; }
        trk.pose = p;
      }
    } catch (e) {
      p?.close?.();
      if (request !== trk.request) return false;
      stopCamera();
      startMsg('Pelacak gerak gagal dimuat. Periksa koneksi internet atau gunakan tombol atau layar sentuh.');
      return false;
    }
    $('camLabel').textContent = 'Main dengan kamera';
    $('camBtn').disabled = false;
    trk.on = true; g.input = 'camera'; $('mirror').classList.remove('hidden');
    feed(request);
    return true;
  }
  function stopCamera() {
    trk.request = null; trk.on = false;
    $('camBtn').disabled = false;
    $('camLabel').textContent = 'Main dengan kamera';
    if (trk.stream) trk.stream.getTracks().forEach(t => t.stop());
    trk.stream = null; video.srcObject = null; $('mirror').classList.add('hidden');
    lose();
  }
  async function feed(request) {
    if (!trk.on || request !== trk.request) return;
    if (!trk.busy && video.readyState >= 2) {
      trk.busy = request;
      try { await trk.pose.send({image: video}); } catch (e) {}
      trk.busy = false;
    }
    if (request === trk.request) requestAnimationFrame(() => feed(request));
  }
  function lose() {
    Object.assign(body, {ok: false, side: 0, dx: 0, up: false, duck: false, clap: null});
    body.hands.forEach(h => { h.vis = false; h.speed = 0; });
  }
  const sees = (p, v = 0.5) => p && p.visibility > v;
  // Dari titik kamera ke layar, dicerminkan, dengan sedikit bantuan jangkauan.
  function toScreen(p) {
    return [clamp((0.5 - p.x) * 1.35 + 0.5, 0, 1) * g.W, clamp((p.y - 0.5) * 1.25 + 0.5, 0, 1) * g.H];
  }
  function onPose(L) {
    const t = performance.now();
    drawMirror(L);
    if (!L || !sees(L[11]) || !sees(L[12])) { if (t - base.last > 400) lose(); return; }
    const dt = clamp((t - base.last) / 1000, 0.01, 0.4); base.last = t;
    const tall = (video.videoHeight / video.videoWidth) || 0.75;
    const x = 1 - (L[11].x + L[12].x) / 2, y = (L[11].y + L[12].y) / 2, w = Math.max(0.05, Math.abs(L[11].x - L[12].x));
    if (base.y === null) { base.x = x; base.y = y; base.w = w; }
    if (g.state === 'find') { base.x = lerp(base.x, x, 0.2); base.y = lerp(base.y, y, 0.2); base.w = lerp(base.w, w, 0.2); }
    const dx = (x - base.x) / base.w, dy = (y - base.y) * tall / base.w;
    body.ok = true; body.dx = dx;
    if (g.state !== 'find') {
      // Titik tengah ikut bergeser pelan kalau pemain tidak kembali tepat ke tempat semula.
      if (Math.abs(dx) < 0.25) base.x = lerp(base.x, x, 0.01);
      if (Math.abs(dy) < 0.25) base.y = lerp(base.y, y, 0.02);
      const out = 0.5, back = 0.3;
      if (body.side === 0) body.side = dx > out ? 1 : dx < -out ? -1 : 0;
      else if (body.side * dx < back) body.side = 0;
      const duck = dy > (body.duck ? 0.28 : 0.48);
      if (duck && !body.duck) base.duckSince = t;
      body.duck = duck;
      // Jongkok terlalu lama biasanya berarti pemain mundur atau duduk, jadi ukur ulang.
      if (duck && t - base.duckSince > 3500) base.y = lerp(base.y, y, 0.08);
    }
    const lw = L[15], rw = L[16];
    body.up = sees(lw, 0.4) && sees(rw, 0.4) && lw.y < L[0].y && rw.y < L[0].y;
    [[lw, L[19]], [rw, L[20]]].forEach(([wrist, finger], i) => {
      const h = body.hands[i];
      if (!sees(wrist, 0.45)) { h.vis = false; h.speed = 0; return; }
      const [sx, sy] = toScreen(sees(finger, 0.3)
        ? {x: wrist.x + (finger.x - wrist.x) * 1.4, y: wrist.y + (finger.y - wrist.y) * 1.4} : wrist);
      if (!h.vis) { h.x = sx; h.y = sy; }
      h.x0 = h.x; h.y0 = h.y;
      h.x += (sx - h.x) * 0.7; h.y += (sy - h.y) * 0.7;
      h.speed = Math.hypot(h.x - h.x0, h.y - h.y0) / dt / g.Q; h.vis = true;
    });
    const [a, b] = body.hands;
    if (a.vis && b.vis) {
      const gap = Math.hypot(lw.x - rw.x, (lw.y - rw.y) * tall) / base.w;
      if (gap > 0.95) base.apart = true;
      else if (gap < 0.6 && base.apart) { base.apart = false; body.clap = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, t}; }
    }
    if (sees(L[0])) { if (!trk.seen || t - trk.seen > 400) trk.seenSince = t; trk.seen = t; }
  }
  function drawMirror(L) {
    const w = mcv.width, h = mcv.height;
    mctx.save(); mctx.translate(w, 0); mctx.scale(-1, 1);
    if (video.readyState >= 2) mctx.drawImage(video, 0, 0, w, h); else { mctx.fillStyle = '#000'; mctx.fillRect(0, 0, w, h); }
    mctx.restore();
    if (!L) return;
    [[0, '#ffc533'], [11, '#fff'], [12, '#fff'], [15, '#ff5fa2'], [16, '#11b5a4']].forEach(([i, c]) => {
      if (!sees(L[i], 0.45)) return;
      mctx.fillStyle = c; mctx.beginPath(); mctx.arc((1 - L[i].x) * w, L[i].y * h, 7, 0, 7); mctx.fill();
    });
  }

  /* ---------- efek ---------- */
  let parts = [], floats = [];
  g.star = (x, y, r, rot, col) => {
    ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
  };
  g.burst = (x, y, col, n = 14) => {
    if (calm.matches) return;
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, v = (120 + R() * 260) * g.S;
      parts.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * g.S, life: 0.6 + R() * 0.4, t: 0, col: col || `hsl(${R() * 360},90%,70%)`, r: (4 + R() * 6) * g.S});
    }
  };
  g.float = (txt, x, y, col, size = 44) => {
    // Pesan di tempat yang sama saling menggantikan supaya tetap terbaca.
    floats = floats.filter(f => Math.hypot(f.x - x, f.y - y) > 30);
    floats.push({txt, x, y, col, t: 0, size: Math.max(22, size * g.S)});
  };
  g.label = (txt, x, y, size, col, edge = '#fff', line = size * 0.16) => {
    ctx.font = `700 ${size}px Fredoka, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = line; ctx.strokeStyle = edge; ctx.strokeText(txt, x, y);
    ctx.fillStyle = col; ctx.fillText(txt, x, y);
  };
  function drawFx(dt) {
    parts = parts.filter(q => (q.t += dt) < q.life);
    parts.forEach((q, i) => {
      q.vy += 500 * g.S * dt; q.x += q.vx * dt; q.y += q.vy * dt;
      ctx.globalAlpha = 1 - q.t / q.life;
      if (i % 3) { ctx.fillStyle = q.col; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 7); ctx.fill(); } else g.star(q.x, q.y, q.r * 1.7, q.t * 4, '#fff');
    });
    floats = floats.filter(f => (f.t += dt) < 0.95);
    floats.forEach(f => { ctx.globalAlpha = Math.min(1, (0.95 - f.t) * 2.5); g.label(f.txt, f.x, f.y - f.t * 70 * g.S, f.size, f.col); });
    ctx.globalAlpha = 1;
  }

  /* ---------- layar ---------- */
  let countT = 0, lastCount = -1, held = false;
  function show(id) { ['start', 'find', 'end'].forEach(s => $(s).classList.toggle('hidden', s !== id)); }
  function measure() {
    g.DPR = Math.min(2, window.devicePixelRatio || 1);
    g.W = window.innerWidth; g.H = window.innerHeight;
    g.S = Math.min(g.W, g.H) / 800; g.Q = Math.sqrt(g.W * g.H);
    const pads = $('pads');
    pads.hidden = g.input !== 'keys' || !document.body.classList.contains('sentuh') || !['count', 'play'].includes(g.state);
    g.pad = pads.hidden ? 0 : pads.offsetHeight + 14;
    cv.width = Math.round(g.W * g.DPR); cv.height = Math.round(g.H * g.DPR);
    ctx.setTransform(g.DPR, 0, 0, g.DPR, 0, 0);
    if (!g.mouse.in) { g.mouse.x = g.W / 2; g.mouse.y = g.H * 0.4; }
    o.resize();
  }
  function setTime() { const s = Math.max(0, Math.ceil(g.tLeft)) + ' dtk'; if ($('seconds').textContent !== s) $('seconds').textContent = s; }
  g.addScore = n => { g.score = Math.max(0, g.score + n); $('scoreN').textContent = g.score; };
  function goMenu() {
    o.stop?.(); g.coach.menu(); g.state = 'menu'; show('start'); startMsg(''); stopCamera(); g.input = 'none'; measure();
    $('lvl0').setAttribute('aria-pressed', save.level === 0); $('lvl1').setAttribute('aria-pressed', save.level === 1);
  }
  function goFind() { g.coach.find(); g.state = 'find'; show('find'); trk.seen = 0; base.y = null; lose(); measure(); }
  function goCount() {
    g.coach.reset(); g.state = 'count'; show(null); countT = 3.99; lastCount = -1; parts = []; floats = [];
    g.score = 0; g.addScore(0); measure(); o.reset();
    g.tLeft = o.left ? o.left() : 60; setTime();
  }
  function starIcon(on) {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
    svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', 'M50 6l13 28 30 3-23 20 7 30-27-16-27 16 7-30L7 37l30-3z');
    path.setAttribute('fill', on ? '#ffc533' : '#e6e1d6'); path.setAttribute('stroke', on ? '#e09a00' : '#cfc8b8');
    path.setAttribute('stroke-width', '5'); path.setAttribute('stroke-linejoin', 'round');
    svg.append(path);
    return svg;
  }
  g.end = () => {
    if (g.state !== 'play') return;
    o.stop?.(); g.state = 'end'; show('end'); stopCamera(); measure();
    const n = g.coach.finish() || o.stars[save.level].filter(t => g.score >= t).length || 1;
    save.best[save.level] = Math.max(save.best[save.level] || 0, g.score); store();
    $('endN').textContent = g.score;
    const box = $('stars'), icons = [0, 1, 2].map(i => starIcon(i < n));
    box.replaceChildren(...icons);
    box.setAttribute('role', 'img'); box.setAttribute('aria-label', n + ' dari 3 bintang');
    icons.forEach((s, i) => setTimeout(() => {
      if (g.state !== 'end' || !s.isConnected) return;
      s.classList.add('show');
      if (i < n) { g.tone(880 + i * 220, 0, 0.5, 'sine', 0.25); g.tone(1320 + i * 330, 0.05, 0.4, 'triangle', 0.1); }
    }, 350 + i * 420));
  };
  function playKeys() { audioOn(); stopCamera(); g.input = 'keys'; goCount(); }
  $('camBtn').onclick = async () => { audioOn(); startMsg(''); if (trk.on || await startCamera()) goFind(); };
  $('keyBtn').onclick = $('findKeys').onclick = playKeys;
  $('lvl0').onclick = () => { save.level = 0; store(); goMenu(); };
  $('lvl1').onclick = () => { save.level = 1; store(); goMenu(); };
  $('againBtn').onclick = () => { audioOn(); if (g.input === 'camera') { goMenu(); $('camBtn').click(); } else goCount(); };
  $('menuBtn').onclick = $('homeBtn').onclick = goMenu;
  $('fsBtn').onclick = () => {
    try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {}
  };

  /* ---------- tombol, mouse, dan sentuhan ---------- */
  const KEYS = {ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down'};
  const live = () => g.input === 'keys' && g.state === 'play' && !g.coach.paused;
  addEventListener('keydown', e => {
    const dir = KEYS[e.code];
    if (!dir || e.ctrlKey || e.metaKey || e.altKey || !live()) return;
    e.preventDefault();
    if (!e.repeat) o.move(dir, true);
  });
  // Lepas tombol selalu diteruskan, juga saat jeda, supaya tidak ada gerakan yang tersangkut.
  addEventListener('keyup', e => { if (KEYS[e.code]) o.move(KEYS[e.code], false); });
  for (const btn of $('pads').querySelectorAll('button')) {
    const dir = btn.dataset.move, up = () => { btn.classList.remove('on'); o.move(dir, false); };
    btn.onpointerdown = e => { e.preventDefault(); if (live()) { btn.classList.add('on'); o.move(dir, true); } };
    btn.onpointerup = btn.onpointercancel = btn.onpointerleave = up;
    btn.oncontextmenu = e => e.preventDefault();
  }
  if (matchMedia('(any-pointer: coarse)').matches) document.body.classList.add('sentuh');
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') document.body.classList.add('sentuh'); }, true);
  const track = e => { g.mouse.x = e.clientX; g.mouse.y = e.clientY; g.mouse.in = true; g.mouse.touch = e.pointerType !== 'mouse'; };
  cv.addEventListener('pointermove', track);
  cv.addEventListener('pointerdown', e => { track(e); if (live()) o.tap?.(e.clientX, e.clientY); });
  cv.addEventListener('pointerleave', () => { g.mouse.in = false; });
  addEventListener('resize', measure);
  addEventListener('pagehide', stopCamera);
  function hold() { if (!held) { held = true; o.hold?.(); } }
  document.addEventListener('visibilitychange', () => { if (document.hidden) hold(); });

  /* ---------- putaran utama ---------- */
  let last = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    if (g.coach.paused || document.hidden) { last = t; hold(); return; }
    if (held) { held = false; o.release?.(); }
    const dt = clamp((t - last) / 1000, 0, 0.05); last = t; g.now = t / 1000;
    if (g.state === 'find') {
      const since = trk.seen && performance.now() - trk.seen < 400 ? performance.now() - trk.seenSince : 0;
      $('findMsg').textContent = since > 0 ? 'Terlihat! Tahan sebentar…' : o.findText;
      if (since > 1200) goCount();
    } else if (g.state === 'count') {
      countT -= dt;
      const n = Math.floor(countT);
      if (n >= 0 && n !== lastCount) { lastCount = n; g.tone(n ? 660 : 990, 0, n ? 0.15 : 0.35, 'triangle', 0.13); }
      if (countT <= 0) { g.state = 'play'; o.begin?.(); }
    } else if (g.state === 'play') {
      o.play(dt);
      g.tLeft = o.left ? o.left() : g.tLeft - dt; setTime();
      if (g.tLeft <= 0) g.end();
    }
    o.draw(dt);
    drawFx(dt);
    if (g.state === 'count') {
      const n = Math.floor(countT);
      if (n >= 0) g.label(n ? String(n) : 'Ayo!', g.W / 2, g.H * 0.45, (150 + (countT - n) * 60) * Math.max(g.S, 0.6), games[o.slug][1]);
    }
  }
  g.start = () => { measure(); goMenu(); requestAnimationFrame(t => { last = t; frame(t); }); };
  return g;
}

// Tokoh yang bisa miring, mengangkat tangan, dan jongkok. Tingginya sekitar 185 satuan u.
function tokoh(c, {x, ground, u, side = 0, up = 0, duck = 0, sway = 0, baju = '#5a8dee', celana = '#3c5fb5', rambut = '#4a2b23', kulit = '#ffc99b', wajah = 'senang', bentol = 0}) {
  const mix = (a, b, k) => a + (b - a) * k;
  const line = (pts, w, col) => {
    c.strokeStyle = col; c.lineWidth = w * u; c.lineCap = c.lineJoin = 'round';
    c.beginPath(); pts.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py)); c.stroke();
  };
  const dot = (px, py, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(px, py, rx * u, ry * u, 0, 0, 7); c.fill(); };
  const hx = x + (side * 12 + sway * 6) * u, hip = ground - (68 - 34 * duck) * u;
  const nx = hx + side * 18 * u, neck = hip - (62 - 8 * duck) * u;
  dot(x, ground + 3 * u, 50, 9, '#00000038');
  for (const s of [-1, 1]) {
    const foot = x + s * (19 + 15 * duck + 7 * Math.abs(side)) * u, top = hx + s * 11 * u;
    line([[top, hip], [(top + foot) / 2 + s * (3 + 22 * duck) * u, (hip + ground) / 2 - 4 * u], [foot, ground - 6 * u]], 19, celana);
    dot(foot + s * 6 * u, ground - 4 * u, 15, 8, '#fff');
  }
  const hands = [-1, 1].map(s => {
    const out = Math.max(0, s * side), a = mix(mix(mix(0.35, 1, duck), 1.55, out), 2.8, up);
    const sx = nx + s * 23 * u, sy = neck + 17 * u, ex = sx + s * Math.sin(a) * 27 * u, ey = sy + Math.cos(a) * 27 * u;
    const b = mix(a - 0.15, a + 0.25, Math.max(up, out));
    const px = ex + s * Math.sin(b) * 25 * u, py = ey + Math.cos(b) * 25 * u;
    line([[ex, ey], [px, py]], 13, kulit); line([[sx, sy], [ex, ey]], 17, baju);
    return [px, py];
  });
  line([[hx, hip - 8 * u], [nx, neck + 23 * u]], 50, baju);
  hands.forEach(([px, py]) => dot(px, py, 9, 9, kulit));
  const fx = nx + side * 5 * u, fy = neck - 21 * u;
  dot(fx, fy - 4 * u, 35, 34, rambut);
  dot(fx - 31 * u, fy + 3 * u, 6, 8, kulit); dot(fx + 31 * u, fy + 3 * u, 6, 8, kulit);
  dot(fx, fy + 4 * u, 30, 27, kulit);
  c.fillStyle = rambut; c.beginPath(); c.arc(fx, fy - 2 * u, 31 * u, Math.PI * 1.05, Math.PI * 1.95); c.quadraticCurveTo(fx + 4 * u, fy - 8 * u, fx - 30 * u, fy - 9 * u); c.fill();
  dot(fx - 19 * u, fy + 13 * u, 6, 4, '#ff8a86aa'); dot(fx + 19 * u, fy + 13 * u, 6, 4, '#ff8a86aa');
  c.strokeStyle = '#3a2430'; c.lineWidth = 3 * u;
  if (wajah === 'sakit') {
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(fx + s * 15 * u, fy - 1 * u); c.lineTo(fx + s * 8 * u, fy + 4 * u); c.lineTo(fx + s * 15 * u, fy + 8 * u); c.stroke(); }
    c.beginPath(); c.arc(fx, fy + 22 * u, 6 * u, Math.PI, 0); c.stroke();
  } else {
    dot(fx - 11 * u, fy + 4 * u, 3.6, 5, '#3a2430'); dot(fx + 11 * u, fy + 4 * u, 3.6, 5, '#3a2430');
    c.beginPath(); c.arc(fx, fy + 12 * u, 7 * u, 0.2, Math.PI - 0.2); c.stroke();
  }
  [[-22, -3], [20, 21], [3, -9], [-10, 25], [25, 2]].slice(0, bentol).forEach(([bx, by]) => {
    dot(fx + bx * u, fy + by * u, 5.5, 5, '#f0524f'); dot(fx + (bx - 1) * u, fy + (by - 1.5) * u, 2, 1.6, '#ffc1b5');
  });
}
