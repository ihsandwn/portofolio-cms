// Alat bantu di dalam halaman. chrome.mjs menyisipkan berkas ini ke tes yang baris pertamanya "//# awalan.js".
const siap = `while (!document.querySelector('#pesan.selesai')) await new Promise(r => setTimeout(r, 200));
window.tidur = ms => new Promise(r => setTimeout(r, ms));
window.tekan = c => dispatchEvent(new KeyboardEvent('keydown', { code: c }));
window.klik = s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) throw new Error('tidak terlihat: ' + s); e.click(); };
window.tunggu = async (f, ms = 9000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) throw new Error('lewat waktu: ' + f); await tidur(40); } };
window.isi = s => document.querySelector(s).innerText.replace(/\\s+/g, ' ').trim();
window.luber = () => [...document.querySelectorAll('button, #tanya, #kartu, .angka')].filter(e => { const r = e.getBoundingClientRect(); return e.getClientRects().length && !e.closest('.panel') && (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1 || r.top < -1); }).map(e => e.id || e.textContent);`;
const cek = (lolos, apa) => { log((lolos === true ? 'LOLOS ' : 'GAGAL ') + apa + (lolos === true ? '' : ' -> ' + JSON.stringify(lolos))); if (lolos !== true) process.exitCode = 1; };
const kosong = a => a.length === 0 || a;
// Dua pemain palsu untuk Sehati: mau = gaya tiap pemain (0 sampai 3, -1 diam), tuju = letak satu tangan.
const PALSU = `await import('/games/_uji-kamera.js');
const TURUN = { r: [-.75, 1.8], l: [.75, 1.8] }, GAYA = [{ r: [-.7, -1.5] }, { l: [.7, -1.5] }, { r: [-.7, -1.5], l: [.7, -1.5] }, { r: [-.2, .45], l: [.2, .45] }]; window.mau = [-1, -1]; window.tuju = null;
palsu.atur = taruh => ['masak', 'siap'].forEach((n, i) => { const q = { ...TURUN, ...(GAYA[mau[palsu.solo ? 0 : 1 - i]] || {}) }; if (tuju && n === 'siap') q[tuju[0] < 0 ? 'r' : 'l'] = tuju; taruh(n, 'r', ...q.r); taruh(n, 'l', ...q.l); });`;
