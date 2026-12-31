// Suara sintetis bersama untuk game couple dan keluarga. Pilihan nyala atau mati disimpan per game.
export function buatBunyi(kunci) {
  let ac, induk, nyala = true;
  try { nyala = localStorage.getItem(kunci) !== 'mati'; } catch { /* penyimpanan diblokir */ }
  const nada = (f, w = 0, l = .15, jenis = 'sine', v = .2, f2) => {
    if (!ac || !nyala) return; const t = ac.currentTime + w, o = ac.createOscillator(), g = ac.createGain();
    o.type = jenis; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + l);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + l);
    o.connect(g).connect(induk); o.start(t); o.stop(t + l + .02);
  };
  return {
    nada, get nyala() { return nyala; },
    // Browser baru mengizinkan suara setelah ada ketukan, jadi panggil ini dari tombol.
    buka() {
      if (ac) { ac.resume().catch(() => {}); return; }
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      try {
        ac = new A(); induk = ac.createGain(); induk.gain.value = .8; induk.connect(ac.destination);
      } catch { ac = null; return; } // Tetap bisa bermain saat perangkat audio tidak tersedia.
      document.addEventListener('visibilitychange', () => { (document.hidden ? ac.suspend() : ac.resume()).catch(() => {}); });
    },
    ganti() { nyala = !nyala; try { localStorage.setItem(kunci, nyala ? 'hidup' : 'mati'); } catch { /* penyimpanan diblokir */ } },
    ketuk() { nada(620, 0, .08, 'triangle', .14, 760); }, simpan() { nada(520, 0, .12, 'triangle', .16); nada(780, .08, .16, 'triangle', .14); },
    hitung(n) { nada(n ? 660 : 990, 0, n ? .15 : .4, 'triangle', .16); }, buyar() { nada(330, 0, .25, 'sine', .14, 240); nada(247, .18, .35, 'sine', .12, 190); },
    cocok() { [784, 988, 1175, 1568].forEach((f, i) => nada(f, i * .08, .55, 'sine', .15)); }, akhir() { [523, 659, 784, 1047].forEach((f, i) => nada(f, i * .13, .5, 'triangle', .16)); },
  };
}
