//# anak-awal.js
// Pemandu benar-benar memutar rekaman, bukan hening, dan seberapa telat. Jalankan sendirian, karena Chrome lain ikut memperlambat. Pakai: GAME=slug,slug
for (const nama of (process.env.GAME || 'bubble-garden,jungle-run,copy-the-animal,beach-rally,fruit-tumble,mosquito-night,dance-party').split(',')) {
  await bukaGame(nama);
  const a = await js(`const putar = []; let klik = 0; const asli = AudioBufferSourceNode.prototype.start;
    const pantau = new Set(), buka = BaseAudioContext.prototype.decodeAudioData; BaseAudioContext.prototype.decodeAudioData = async function (b) { const r = await buka.call(this, b); if (b.byteLength === 0) pantau.add(r); return r; };
    AudioBufferSourceNode.prototype.start = function () { if (pantau.has(this.buffer)) { const d = this.buffer.getChannelData(0); let e = 0; for (const x of d) e += x * x; putar.push([Math.round(performance.now() - klik), +Math.sqrt(e / d.length).toFixed(3), +this.buffer.duration.toFixed(2)]); } return asli.apply(this, arguments); };
    await tidur(2500); for (const b of document.querySelectorAll('#choices button')) { klik = performance.now(); b.click(); await tidur(1000); } return putar;`);
  cek(a.length === 6 && a.every(x => x[1] > .03 && x[2] > .5) || a, `${nama}: 6 petunjuk diputar, telat ${a.map(x => x[0]).join(" ")} ms`);
}
