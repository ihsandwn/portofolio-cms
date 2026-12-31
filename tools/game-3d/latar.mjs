// Meringkas latar hasil panggang: titik jadi bilangan 16 bit (KHR_mesh_quantization) dan tekstur jadi WebP.
// Pakai: node latar.mjs <folder berisi nama.gltf dan .jpg> <nama>. Butuh ffmpeg. Berkas lama di folder itu diganti.
import { readFileSync, writeFileSync, readdirSync, rmSync, statSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import path from 'node:path';
const [,, dir, nama] = process.argv, f = path.join(dir, nama + '.gltf'), g = JSON.parse(readFileSync(f)), b = readFileSync(path.join(dir, g.buffers[0].uri));
if (g.extensionsUsed?.includes('KHR_mesh_quantization')) throw new Error('sudah diringkas');
const potong = [], views = [], acc = []; let n = 0;
const tambah = (buf, v) => { const sisa = (4 - buf.length % 4) % 4; views.push({ buffer: 0, byteOffset: n, byteLength: buf.length, ...v }); potong.push(buf, Buffer.alloc(sisa)); n += buf.length + sisa; return views.length - 1; };
const baca = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], k = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType]; if (v.byteStride) throw new Error('byteStride'); const o = b.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0); return new T(b.buffer.slice(o, o + a.count * k * T.BYTES_PER_ELEMENT)); };
g.meshes.forEach((m, mi) => {
  const p = m.primitives[0], P = baca(p.attributes.POSITION), U = baca(p.attributes.TEXCOORD_0), I = baca(p.indices), N = P.length / 3; if (m.primitives.length > 1) throw new Error('lebih dari satu bagian');
  const a = [9e9, 9e9, 9e9], z = [-9e9, -9e9, -9e9]; P.forEach((x, i) => { a[i % 3] = Math.min(a[i % 3], x); z[i % 3] = Math.max(z[i % 3], x); });
  if (U.some(x => x < 0 || x > 1)) throw new Error('uv di luar 0..1');
  const c = a.map((x, i) => (x + z[i]) / 2), s = Math.max(...a.map((x, i) => (z[i] - x) / 2)), V = Buffer.alloc(N * 12), lo = [32767, 32767, 32767], hi = [-32767, -32767, -32767];
  for (let i = 0; i < N; i++) { for (let k = 0; k < 3; k++) { const q = Math.round((P[i * 3 + k] - c[k]) / s * 32767); V.writeInt16LE(q, i * 12 + k * 2); lo[k] = Math.min(lo[k], q); hi[k] = Math.max(hi[k], q); } for (let k = 0; k < 2; k++) V.writeUInt16LE(Math.round(U[i * 2 + k] * 65535), i * 12 + 8 + k * 2); }
  const v = tambah(V, { byteStride: 12, target: 34962 }), iv = tambah(Buffer.from(I.buffer), { target: 34963 }), d = acc.length;
  acc.push({ bufferView: v, componentType: 5122, normalized: true, count: N, type: 'VEC3', min: lo, max: hi }, { bufferView: v, byteOffset: 8, componentType: 5123, normalized: true, count: N, type: 'VEC2' }, { bufferView: iv, componentType: I instanceof Uint16Array ? 5123 : 5125, count: I.length, type: 'SCALAR' });
  p.attributes = { POSITION: d, TEXCOORD_0: d + 1 }; p.indices = d + 2; const node = g.nodes.find(x => x.mesh === mi); if (node.matrix || node.scale || node.translation || node.rotation) throw new Error('node bergeser'); node.translation = c; node.scale = [s, s, s];
});
Object.assign(g, { accessors: acc, bufferViews: views, buffers: [{ byteLength: n, uri: nama + '.bin' }], extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'] });
writeFileSync(path.join(dir, nama + '.bin'), Buffer.concat(potong)); writeFileSync(f, JSON.stringify(g));
for (const j of readdirSync(dir).filter(x => x.endsWith('.jpg'))) { const a = path.join(dir, j), w = a.replace(/jpg$/, 'webp'); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', a, '-c:v', 'libwebp', '-quality', '86', '-compression_level', '6', w]); console.log(j, statSync(a).size, '->', statSync(w).size); rmSync(a); }
