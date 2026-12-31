// Unduh model dan tekstur Poly Haven (CC0). Yang sudah ada dilewati.
// Pakai: node unduh.mjs <folder ph> m:<model> ... t:<tekstur> ...
import fs from 'node:fs'; import path from 'node:path';
const [D, ...daftar] = process.argv.slice(2), H = { headers: { 'User-Agent': 'asset-fetch/1.0' } };
async function ambil(u, f) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  for (let i = 0; i < 3; i++) try { const r = await fetch(u, H); if (!r.ok) throw r.status; fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); return; }
  catch (e) { if (i === 2) { console.log('GAGAL', u, e); process.exitCode = 1; } }
}
await Promise.all(daftar.map(async x => {
  const [jenis, id] = x.split(':'), ke = path.join(D, jenis, id); if (fs.existsSync(ke)) return;
  const j = await (await fetch('https://api.polyhaven.com/files/' + id, H)).json();
  if (jenis === 'm') { const g = j.gltf['1k'].gltf; await Promise.all([ambil(g.url, path.join(ke, id + '.gltf')), ...Object.entries(g.include).map(([p, q]) => ambil(q.url, path.join(ke, p)))]); }
  else for (const [k, n] of [['Diffuse', 'diff'], ['nor_gl', 'nor'], ['Rough', 'rough']]) { const q = j[k]?.['1k']?.jpg; if (q) await ambil(q.url, path.join(ke, n + '.jpg')); }
  console.log('ok', id);
}));
