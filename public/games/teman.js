// Pendamping bermain. Status permainan tetap dikelola oleh masing-masing game.
function teman(modes, save, store, game, controls, audioOn) {
  const $ = id => document.getElementById(id);
  const start = $('start').querySelector('.card'), tools = $('tools');
  const body = document.body, motion = matchMedia('(prefers-reduced-motion: reduce)');
  const icon = d => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
  const voiceIcon = icon('M3 10v4M7.5 6v12M12 3v18M16.5 7v10M21 10v4');
  const backIcon = icon('M4 12h16M11 5l-7 7 7 7');
  const playIcon = icon('M6 4l13 8-13 8Z');
  const id = Object.keys(games).indexOf(game);
  body.dataset.game = game;
  body.style.setProperty('--accent', games[game][1]);
  body.style.setProperty('--pastel', games[game][2]);
  save.level = save.level === 1 ? 1 : 0;
  if (!Array.isArray(save.best)) save.best = [0,0];
  if (!Number.isInteger(save.mode) || !modes[save.mode]) save.mode = 0;
  save.won = Number.isInteger(save.won) ? save.won : 0;
  save.voice = save.voice !== false;
  let round = false, points = 0, spoken = '', lastTip = '', lastCue, camera = false, master;
  let expires = 0, rank = -1, lastTime = 0, clearTimer, voiceTimer, token = 0;
  const synth = window.speechSynthesis;
  let voice, bank, current, unduhan, siap = false;
  // Rekaman suara diunduh setelah menu tampil, supaya tidak menahan halaman.
  function unduh() {
    return unduhan ??= fetch(rekaman).then(r=>r.ok ? r.arrayBuffer() : Promise.reject())
      .then(data=>{ siap=true; return data; }).catch(()=>{ unduhan=undefined; });
  }
  if (save.sound && save.voice) window.addEventListener('load', ()=>setTimeout(unduh, 0));
  // Petunjuk singkat untuk perangkat tanpa suara bahasa Indonesia.
  const short = {
    'Mundur sedikit, lalu berdiri di tengah.':'Kembali ke tengah kamera.',
    'Mundur sampai seluruh tubuhmu terlihat.':'Kembali ke tengah kamera.',
    'Rentangkan tangan seperti sayap!':'Rentangkan tangan!',
    'Tahan posenya seperti patung es!':'Tahan!',
    'Tunggu lampu hijau untuk bergerak!':'Tunggu hijau!',
    'Ikuti arah kiri atau kanan!':'Pilih kiri atau kanan!',
    'Kedua tangan di atas kepala!':'Angkat kedua tangan tinggi-tinggi!',
    'Buka kedua tangan setinggi bahu!':'Rentangkan tangan!',
    'Tekuk lutut, lalu turun sedikit!':'Jongkok perlahan!',
    'Satu tangan di tiap telinga!':'Letakkan tangan di samping telinga!',
    'Satu tangan di atas, satu di bawah!':'Angkat satu tangan!',
    'Turunkan satu bahu sedikit!':'Miringkan badan!',
    'Rentangkan tangan, lalu angkat satu kaki!':'Angkat satu kaki!',
    'Hindari rintangan dan kumpulkan buah.':'Hindari rintangan!',
    'Lompati batang kayu untuk mengambil emas.':'Lompat!',
    'Menunduklah sampai melewati daun terakhir.':'Menunduk!',
    'Ikuti jalur hijau di antara bebatuan.':'Pilih kiri atau kanan!',
    'Tangkap buah emas di jalur bercahaya.':'Ambil yang emas!',
    'Lewati tiga rintangan berturut-turut.':'Hindari rintangan!',
    'Ikuti lingkaran yang bergerak.':'Ikuti lingkarannya!',
    'Pukul saat lingkaran berubah hijau.':'Tunggu hijau!',
    'Geser keranjang untuk menangkap buah.':'Tangkap buahnya!',
    'Tangkap lima buah berturut-turut.':'Tangkap buahnya!',
    'Sentuh gelembung sebelum menyentuh bunga.':'Pecahkan gelembung!',
    'Pecahkan gelembung yang berbintang.':'Pecahkan yang bercahaya!',
    'Ikuti angka satu, dua, tiga.':'Pecahkan yang bercahaya!',
    'Tahan tangan sampai lingkaran penuh.':'Tahan!',
    'Tahan sampai penuh!':'Tahan!',
    'Sekarang!':'Giliranmu!'
  };
  function selectVoice() {
    const matches = synth?.getVoices().filter(v=>/^(id|in)(-|_|$)/i.test(v.lang)) || [];
    voice = matches.find(v=>v.localService) || matches[0];
  }
  selectVoice();
  synth?.addEventListener('voiceschanged', selectVoice);
  function duck(talking) {
    if (!master) return;
    const t = master.context.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(save.sound ? (talking ? .26 : .84) : 0, t, talking ? .025 : .11);
  }
  function stopAudio() {
    token++; clearTimeout(voiceTimer);
    if (current) { current.stop(); current=null; }
    synth?.cancel(); duck(false);
  }
  function stop() {
    stopAudio(); clearTimeout(clearTimer);
    rank = -1; expires = 0;
    $('tip').hidden = true;
  }
  async function say(text, {priority = 1, ttl = 2400, force = false, cue} = {}) {
    const now = performance.now();
    if (!text || document.hidden || (coach.paused && !force)) return;
    if (!force && ((now < expires && priority < rank) ||
        (text === spoken && now - lastTime < (priority === 2 ? 650 : 1750)))) return;
    stop();
    const mine = token;
    spoken = text; lastTime = now; rank = priority;
    if (priority > 0 && round && !coach.paused) { lastTip=text; lastCue=cue; }
    expires = now + ttl;
    const tip = $('tip');
    if (round && !coach.paused) {
      tip.textContent = text; tip.hidden = false;
      tip.dataset.level = priority;
      clearTimer = setTimeout(()=>{ tip.hidden = true; }, ttl);
    }
    if (!save.sound || !save.voice) return;
    if (!master) audioOn();
    const phrase = cue || short[text] || text;
    const full = typeof suara !== 'undefined' && suara[text];
    const clip = full || (typeof suara !== 'undefined' && suara[phrase]);
    async function playClip() {
      const ac = master.context;
      bank ??= unduh().then(data=>data && ac.decodeAudioData(data)).catch(()=>null);
      const decoded = await bank;
      if (!decoded) bank = undefined;
      if (mine !== token || document.hidden || performance.now()>expires) return;
      if (decoded) {
        const node = ac.createBufferSource();
        current=node; node.buffer=decoded;
        const side = /kiri!$/i.test(phrase) ? -.28 : /kanan!$/i.test(phrase) ? .28 : 0;
        if (side && ac.createStereoPanner) {
          const pan=ac.createStereoPanner();
          pan.pan.value=side; node.connect(pan).connect(ac.destination);
        } else node.connect(ac.destination);
        node.onended=()=>{ if (mine===token) { current=null; duck(false); } };
        duck(true);
        node.start(0,clip[0],clip[1]);
        return true;
      }
    }
    if (clip && master && (siap ? full || !voice || cue : !voice)) {
      if (await playClip() || mine!==token || document.hidden || performance.now()>expires) return;
    }
    if (!synth || !window.SpeechSynthesisUtterance) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'id-ID'; if (voice) u.voice = voice;
    u.rate = priority === 2 ? 1.08 : .97; u.pitch = 1.08;
    u.onstart = ()=>{ if (mine === token) duck(true); };
    u.onend = ()=>{ if (mine === token) duck(false); };
    function fallback(){
      if (mine!==token) return;
      duck(false);
      if (clip && master && !full) playClip();
    }
    u.onerror=fallback;
    try { synth.speak(u); } catch { fallback(); return; }
    voiceTimer = setTimeout(()=>{ if (mine === token) { synth.cancel(); duck(false); } }, Math.max(ttl, 1350));
  }
  start.insertAdjacentHTML('afterbegin', `<header id="cover">
    <div class="hero">${mascot(id)}</div>
  </header><div id="setup">
    <div class="row selectAge"><strong>Usia</strong></div>
    <h2>Pilih tantangan</h2>
    <div id="choices" role="group" aria-label="Pilih tantangan"></div>
    <div class="mission"><button id="listen" aria-label="Dengarkan petunjuk" title="Dengarkan petunjuk">${playIcon}</button><span id="rule" aria-live="polite"></span></div>
  </div>`);
  for (const link of document.querySelectorAll('.back')) link.insertAdjacentHTML('afterbegin', backIcon);
  $('cover').prepend(start.querySelector('.back'));
  $('cover').append(start.querySelector('h1'), start.querySelector('.sub'));
  start.querySelector('.selectAge').append(start.querySelector('.seg'));
  const alt = $('keyBtn') || $('mouseBtn');
  $('setup').append($('startMsg'), $('camBtn'), alt, start.querySelector('.note'));
  const choices = modes.map((m,i)=>{
    const btn = document.createElement('button');
    btn.innerHTML = '<b aria-hidden="true"></b>'+m.name;
    btn.onclick = ()=>{ select(i); say(m.intro,{ttl:3900,force:true}); };
    $('choices').append(btn); return btn;
  });
  function select(i) {
    if (i !== save.mode) { save.mode = i; store(); }
    choices.forEach((btn,j)=>{
      const won = save.won & (1 << j);
      btn.setAttribute('aria-pressed', i===j);
      btn.setAttribute('aria-label', modes[j].name + (won ? ', target tercapai' : ''));
      btn.firstChild.textContent = won ? '✓' : j || '∞';
    });
    $('rule').textContent = modes[i].desc;
  }
  tools.insertAdjacentHTML('afterbegin', `<button id="helpBtn" class="icon" title="Jeda dan bantuan (P)" aria-label="Jeda dan bantuan">${icon('M8 5v14M16 5v14')}</button>
    <button id="voiceBtn" class="icon" title="Panduan suara" aria-label="Panduan suara">${voiceIcon}</button>`);
  body.insertAdjacentHTML('beforeend', `<div id="target" hidden><span></span><b></b><i></i></div>
    <div id="tip" role="status" hidden></div>
    <dialog id="help" aria-labelledby="helpTitle" class="card">
      <h2 id="helpTitle"></h2><p id="goal"></p><p id="how"></p>
      <button class="big" id="resume" autofocus>${playIcon} Lanjut main</button>
      <button class="big alt" id="repeat">${voiceIcon} Ulangi petunjuk</button>
      <button id="leave">Kembali ke menu</button>
    </dialog>`);
  $('stars').insertAdjacentHTML('beforebegin','<h2 id="result"></h2><p id="record"></p>');
  const help = $('help');
  function preview(text) {
    if (!save.sound) $('soundBtn').click();
    save.voice = true; updateVoice(); store();
    say(text, {force:true,ttl:4600,cue:round && text===lastTip ? lastCue : undefined});
  }
  $('listen').onclick = ()=>preview(modes[save.mode].intro);
  $('repeat').onclick = ()=>preview(lastTip || modes[save.mode].intro);
  function updateVoice() {
    $('soundBtn').setAttribute('aria-pressed',save.sound);
    $('voiceBtn').setAttribute('aria-pressed', save.voice && save.sound);
    $('voiceBtn').title = 'Panduan suara ' + (save.voice && save.sound ? 'aktif' : 'nonaktif');
  }
  $('voiceBtn').onclick = ()=>{
    if (!save.voice || !save.sound) preview(round ? lastTip : modes[save.mode].intro);
    else { save.voice = false; updateVoice(); store(); stopAudio(); }
  };
  $('soundBtn').onclick = ()=>{
    save.sound = !save.sound; store();
    if (!save.sound) stopAudio();
    audioOn(); updateVoice();
  };
  $('soundBtn').title = 'Semua suara';
  $('homeBtn').title = 'Kembali ke menu';
  $('fsBtn').title = 'Layar penuh';
  updateVoice();
  function pause() {
    if (!round || help.open) return;
    if (performance.now() > expires || rank===0) { lastTip=modes[save.mode].intro; lastCue=undefined; }
    stop();
    const m = modes[save.mode];
    $('helpTitle').textContent = m.name + ' · ' + points + '/' + m.goal;
    $('goal').textContent = m.desc;
    $('how').textContent = camera ? controls.camera : controls.other;
    help.showModal();
  }
  function resume() {
    help.close(); $('game').focus({preventScroll:true}); stop();
    if (round && lastTip) say(lastTip, {priority:1, ttl:3000, force:true, cue:lastCue});
  }
  $('game').tabIndex = -1;
  $('helpBtn').onclick = pause;
  $('resume').onclick = resume;
  $('leave').onclick = ()=>{ help.close(); $('homeBtn').click(); };
  help.oncancel = e=>{ e.preventDefault(); resume(); };
  document.addEventListener('keydown', e=>{
    if (!e.repeat && round && e.code==='KeyP') { e.preventDefault(); help.open ? resume() : pause(); }
  });
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) { pause(); stop(); } });
  window.addEventListener('pagehide',stop);
  function screen(name) {
    stop(); body.dataset.screen = name;
    round = name === 'round';
    $('helpBtn').hidden = !round; $('target').hidden = !round;
    $('homeBtn').hidden = name === 'menu';
  }
  function progress(n) {
    const {name,goal} = modes[save.mode], el = $('target');
    const done = points >= goal;
    points = Math.min(goal,Math.max(points,n));
    el.firstChild.textContent = name;
    el.children[1].textContent = (points>=goal ? '✓ ' : '') + points + '/' + goal;
    el.lastChild.style.width = points/goal*100 + '%';
    if (!done && points >= goal) {
      save.won |= 1 << save.mode; store();
      say('Target tercapai!',{priority:0,ttl:1800});
      if (!motion.matches) {
        el.animate([{transform:'scale(1.14)'},{transform:'scale(1)'}], 440);
        for(let k=0;k<18;k++) {
          const dot=document.createElement('i');
          dot.className='confetti';
          dot.style.background=['#ffd035','#ee5e8c','#63dbcd','#fff'][k%4];
          body.append(dot);
          const dx=(k%2?1:-1)*(85+Math.random()*170), dy=60+Math.random()*110;
          dot.animate([{transform:'translate(0,0)'},{transform:'translate('+dx*.6+'px,-'+dy+'px) rotate(160deg)',offset:.4},
            {transform:'translate('+dx+'px,140px) rotate(440deg)',opacity:0}],{duration:900+Math.random()*430}).onfinish=()=>dot.remove();
        }
      }
    }
  }
  const coach = {
    get paused(){ return help.open; },
    get mode(){ return save.mode; },
    mix(node){ master=node; },
    say, progress,
    noise(hz,duration,volume) {
      if (!master || !save.sound) return;
      const ac=master.context, n=ac.createBufferSource(), filter=ac.createBiquadFilter();
      n.buffer=ac.createBuffer(1,Math.ceil(duration*ac.sampleRate),ac.sampleRate);
      const data=n.buffer.getChannelData(0);
      for(let i=0;i<data.length;i++) data[i]=(Math.random()*2-1)*volume*Math.sin(Math.PI*i/data.length);
      filter.type='bandpass'; filter.frequency.value=hz;
      filter.frequency.exponentialRampToValueAtTime(hz*.48,ac.currentTime+duration);
      n.connect(filter).connect(master); n.start();
    },
    menu(){ screen('menu'); select(save.mode); },
    find(){ screen('find'); say('Mundur sedikit, lalu berdiri di tengah.',{ttl:3500,force:true}); },
    reset(){
      camera = !$('mirror').classList.contains('hidden');
      screen('round'); points=0; progress(0);
      $('game').focus({preventScroll:true});
      say(modes[save.mode].intro,{ttl:3800,force:true});
    },
    finish(){
      screen('end');
      const m = modes[save.mode], win = points>=m.goal;
      $('result').textContent = win ? 'Target tercapai!' : 'Usaha yang bagus!';
      $('record').textContent = m.name + '  ·  ' + points + ' dari ' + m.goal;
      say(win ? 'Hebat! Target tercapai!' : 'Usaha yang bagus! Ayo coba lagi!',{ttl:3600,force:true});
      if (save.mode) return win ? 3 : points >= m.goal/2 ? 2 : 1;
    },
    fx(x,y,color='#fff') {
      if (motion.matches) return;
      const ring = document.createElement('div');
      ring.className='ripple';
      Object.assign(ring.style,{left:x+'px',top:y+'px',color});
      body.append(ring);
      ring.onanimationend=()=>ring.remove();
    }
  };
  return coach;
}
