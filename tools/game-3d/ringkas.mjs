// Kecilkan tekstur glTF: yang tembus pandang jadi WebP, sisanya JPEG. Alamat di berkas glTF ikut diganti.
// Pakai: node ringkas.mjs <folder asal> <folder tujuan> [ukuran maks]
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const [asal, ke, maks = '1024'] = process.argv.slice(2); fs.rmSync(ke, { recursive: true, force: true }); fs.mkdirSync(ke, { recursive: true });
const f = fs.readdirSync(asal).find(x => x.endsWith('.gltf')), j = JSON.parse(fs.readFileSync(path.join(asal, f)));
for (const b of j.buffers) fs.copyFileSync(path.join(asal, b.uri), path.join(ke, b.uri));
for (const im of j.images || []) {
  const a = decodeURIComponent(im.uri), nm = a.replace(/\.\w+$/, '').replace('_1k', ''), alfa = /rambut$|eyebrows|eyelashes/.test(nm), besar = /kulit$/.test(nm) ? 2048 : /mata$|sepatu/.test(nm) ? 512 : +maks, n = nm + (alfa ? '.webp' : '.jpg');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(asal, a), '-vf', `scale='min(${besar},iw)':-1`, ...(alfa ? ['-c:v', 'libwebp', '-quality', '86', '-pix_fmt', 'yuva420p'] : ['-q:v', /_n$|_nor_gl$/.test(nm) ? '3' : '4', '-pix_fmt', 'yuvj420p']), path.join(ke, n)], { stdio: ['ignore', 'inherit', 'inherit'] });
  im.uri = n; im.mimeType = alfa ? 'image/webp' : 'image/jpeg'; delete im.name;
}
fs.writeFileSync(path.join(ke, f), JSON.stringify(j)); const uk = fs.readdirSync(ke).map(x => [x, fs.statSync(path.join(ke, x)).size >> 10]); console.log(path.basename(ke), uk.reduce((a, b) => a + b[1], 0), 'KB', uk.map(x => x.join(':')).join(' '));
