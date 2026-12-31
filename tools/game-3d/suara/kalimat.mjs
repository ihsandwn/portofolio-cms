// Mengumpulkan semua kalimat yang diucapkan pemandu di tujuh game anak, lengkap dengan nadanya.
// Pakai: node kalimat.mjs kalimat.json
import fs from 'fs';
const G = new URL('../../../public/games/', import.meta.url), baca = f => fs.readFileSync(new URL(f, G), 'utf8');
export const SLUG = ['bubble-garden', 'jungle-run', 'copy-the-animal', 'beach-rally', 'fruit-tumble', 'mosquito-night', 'dance-party'];
const BUAH = baca('taman.js').match(/const BUAH = \[(.*?)\]/)[1].match(/[a-z]+/g);
const RASI = [...baca('bubble-garden.html').match(/const RASI_BINTANG = \[[\s\S]*?\n\];/)[0].matchAll(/\['([A-Z][^']+)'/g)].map(m => m[1] + '!');
export const PUJIAN = ['Bagus!', 'Hebat!', 'Keren!', 'Mantap!', 'Pintar!', 'Asyik!'], ULANG = ['Coba lagi!', 'Tidak apa-apa, coba lagi!', 'Hampir! Coba lagi, ya!'];
const UMUM = [...PUJIAN, ...ULANG, 'Target tercapai!', 'Hebat! Target tercapai!', 'Usaha yang bagus! Ayo coba lagi!', 'Mundur sedikit, lalu berdiri di tengah.'];
const TAMBAH = {'bubble-garden':RASI, 'jungle-run':BUAH.map(b => `Ambil ${b}!`), 'fruit-tumble':BUAH.map(b => `Bo mau ${b}!`),
  'copy-the-animal':[...baca('copy-the-animal.html').match(/const guide = \{[\s\S]*?\n\};/)[0].matchAll(/: \['([^']+)'/g)].map(m => m[1] + '!')};
// Tulisan di layar yang tidak pernah diucapkan.
const DIAM = /\d|Pelacak gerak|Browser ini|kamera, lalu|Kamera|Mundur sampai (kepala|seluruh tubuhmu terlihat di)|Mundur (dan|sedikit)|^Berdiri di tengah|^Raih gel|^Gerakkan tangan ke|Selesaikan|^(Ayo|Berhasil|Aduh|Sekali lagi|Itu bayangan|Jangan, itu teman|Harusnya diam|Ingatan hebat|Lihat|Lihat aksinya|Lihat bayangannya|Patung|Sempurna|Ingat urutannya|Tirukan jawabannya|Seimbang! Tahan)!$/;
const SIGAP = /^(Awas|Ada |Hindari lebah|Menunduk|Terus men|Lompat!|Belok|Ke (kiri|kanan|tengah)|Pukul!|Ayun cepat!|Biarkan|Sekarang|Tetap|Temukan Raja|Pengawal|Raja)/;
export function kumpul() {
  const hasil = {};
  for (const slug of SLUG) {
    const s = baca(slug + '.html'), kode = s.slice(s.indexOf('<script>\n')), intro = [...kode.matchAll(/intro:'([^']+)'/g)].map(m => m[1]);
    const semua = [...kode.matchAll(/'([A-Z][^'<>]{2,90}[!.])'/g)].map(m => m[1]).filter(t => !DIAM.test(t));
    const daftar = [...new Set([...UMUM, ...intro, ...semua, ...(TAMBAH[slug] || []), ...(slug === 'dance-party' ? ['Kembali ke tengah kamera.'] : [])])];
    hasil[slug] = daftar.map(t => [t, PUJIAN.includes(t) || /^(Target|Hebat! T)/.test(t) ? 'girang' : ULANG.includes(t) || /^Usaha/.test(t) ? 'hangat' : intro.includes(t) ? 'ajak' : /^(Aku|Buluku|Badanku|Leherku|Mataku|Rumahku|Telingaku)/.test(t) ? 'cerita' : SIGAP.test(t) ? 'sigap' : 'ramah']);
  }
  return hasil;
}
if (process.argv[1]?.endsWith("kalimat.mjs") && process.argv[2]) {
  const h = kumpul(), unik = new Map(Object.values(h).flat()); fs.writeFileSync(process.argv[2], JSON.stringify(h, null, 1));
  console.log(SLUG.map(s => s + ' ' + h[s].length).join(', '), '| unik', unik.size);
  for (const n of ['girang', 'hangat', 'ajak', 'cerita', 'sigap', 'ramah']) console.log(n + ':', [...unik].filter(x => x[1] === n).map(x => x[0]).join(' | '));
}
