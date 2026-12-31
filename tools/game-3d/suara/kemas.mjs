// Menggabungkan rekaman terbaik menjadi satu mp3 per game, lalu menulis public/games/suara.js.
// Pakai: node kemas.mjs <folder rekaman> <nilai.json>      (butuh ffmpeg)
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { execFileSync } from 'child_process'; import { kumpul } from './kalimat.mjs';
const [rekaman, fnilai] = process.argv.slice(2), G = path.resolve(import.meta.dirname, '../../../public/games'), SR = 24000;
const terbaik = {}; for (const [f, [t, , v]] of Object.entries(JSON.parse(fs.readFileSync(fnilai, 'utf8')))) if (!terbaik[t] || v > terbaik[t][1]) terbaik[t] = [f, v];
// Tiap kalimat menjadi mp3 pendek yang berdiri sendiri, supaya browser bisa membukanya satu per satu.
const mp3 = {}, isi = t => mp3[t] ??= execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(rekaman, terbaik[t][0]), '-ar', SR, '-ac', 1, '-map_metadata', -1, '-c:a', 'libmp3lame', '-b:a', '64k', '-write_xing', 0, '-id3v2_version', 0, '-f', 'mp3', '-'], {maxBuffer:1e8});
const hasil = {}; let total = 0;
for (const f of fs.readdirSync(G)) if (/^suara-.*\.mp3$/.test(f)) fs.rmSync(path.join(G, f)); // rekaman lama
for (const [slug, daftar] of Object.entries(kumpul())) {
  const kurang = daftar.filter(([t]) => !terbaik[t]); if (kurang.length) throw new Error(slug + ' belum direkam: ' + kurang.map(x => x[0]).join(' | '));
  const bagian = [], kata = {}; let n = 0;
  for (const [t] of daftar) { const b = isi(t); kata[t] = [n, b.length]; bagian.push(b); n += b.length; }
  const d = Buffer.concat(bagian), file = `suara-${slug}-${crypto.createHash('sha256').update(d).digest('hex').slice(0, 10)}.mp3`;
  fs.writeFileSync(path.join(G, file), d); hasil[slug] = {file, kata}; total += n; console.log(file, (n / 1024).toFixed(0) + ' KB');
}
fs.writeFileSync(path.join(G, 'suara.js'), '// Dibuat oleh tools/game-3d/suara/kemas.mjs. Suaranya buatan AI (VoxCPM2), bukan rekaman orang.\n// Tiap kalimat: [mulai, panjang] dalam byte.\nconst suara = ' + JSON.stringify(hasil, null, 1).replace(/\[\s+([\d.]+),\s+([\d.]+)\s+\]/g, '[$1, $2]') + ';\n');
console.log('total', (total / 1024).toFixed(0), 'KB');
