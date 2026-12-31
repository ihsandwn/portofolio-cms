import { warung, pembantu, BAHAN, MENU, bintang } from '../../../public/games/warung-aturan.js';
import { bagi } from '../../../public/games/tubuh.js';
import assert from 'node:assert/strict';
let g=warung({benih:5}); const isi=[...g.pesanan.menu.isi]; const salah=Object.keys(BAHAN).find(b=>!isi.includes(b));
assert.equal(g.ambil(salah),'salah'); assert.equal(g.potong(),null); assert.equal(g.oper(),null); assert.equal(g.sajikan(),null); assert.equal(g.aduk(),null);
for(const b of isi){assert.equal(g.ambil(b),'ambil');assert.equal(g.ambil(b),null);while(!g.siapDioper())g.potong();assert.equal(g.oper(),'oper');let m=false;for(let i=0;i<30;i++)m=g.langkah(.05).includes('masuk')||m;assert(m)}
assert.equal(g.wajan.isi.length,3); const nx=g.berikut; const b2=g.butuh()[0]; assert(nx.menu.isi.includes(b2)); g.ambil(b2); while(!g.siapDioper())g.potong(); assert.equal(g.oper(),'tunggu');
for(let i=0;i<14;i++)g.aduk(); assert(g.siapSaji()); assert.equal(g.sajikan(),'saji'); assert(g.skor>=100); assert.equal(g.oper(),'oper'); assert.equal(g.pesanan,nx);
// gosong
g=warung({benih:2}); const c=g.pesanan.menu.isi[0]; g.ambil(c); while(!g.siapDioper())g.potong(); g.oper(); let k=[]; for(let i=0;i<300;i++)k.push(...g.langkah(.05)); assert(k.includes('gosong')); assert.deepEqual([...g.pesanan.sisa].sort(),[...g.pesanan.menu.isi].sort());
// dua bot, banyak benih: tidak macet, pesanan sama untuk benih sama
const hasil=[]; for(let b=1;b<=60;b++){const r=[0,1].map(()=>{const g=warung({benih:b}),p=[pembantu(g,'siap'),pembantu(g,'masak')];let n=0;while(!g.selesai&&n++<1e5){g.langkah(1/30);p.forEach(f=>f(1/30))}return g});assert.equal(r[0].skor,r[1].skor);assert(r[0].saji>=5,'macet '+b);hasil.push(r[0].skor)}
// bot kiri saja lalu gosong terus: tetap tidak macet
for(let b=1;b<=30;b++){const g=warung({benih:b}),p=pembantu(g,'siap');let n=0;while(!g.selesai&&n++<1e5){g.langkah(1/30);p(1/30)}assert(g.gosong>=2,'kiri macet '+b+' '+g.gosong)}
console.log('skor bot',Math.min(...hasil),Math.max(...hasil),'bintang',bintang(hasil[0],180));
// pelacak: dua orang, cermin, angkat, hilang satu
const L=(cx,w,o={})=>{const a=Array.from({length:33},()=>({x:cx,y:.5,visibility:.9}));a[0].y=.3;a[11].x=cx+w/2;a[12].x=cx-w/2;a[11].y=a[12].y=.45;a[15]={x:cx+w,y:.7,visibility:.9};a[16]={x:cx-w,y:.7,visibility:.9};a[19]=a[15];a[20]=a[16];Object.assign(a,o);return a};
const kos=()=>({ada:false,terakhir:0,sejak:0,cx:.5,lebar:.15,tangan:{l:{tempuh:0,turun:0},r:{tempuh:0,turun:0}},angkat:false});
let O=[kos(),kos()]; bagi(O,[L(.25,.15),L(.75,.15)],2,.75,1000); assert(O[0].cx<.5&&O[1].cx>.5); assert(O[0].tangan.l.x>0&&O[0].tangan.r.x<0);
bagi(O,[L(.25,.15)],2,.75,1050); assert.equal(O[1].terakhir,1050); assert.equal(O[0].terakhir,1000); bagi(O,[L(.25,.15)],2,.75,1700); assert(!O[0].ada&&O[1].ada);
const up=L(.5,.2);up[15]={x:.6,y:.1,visibility:.9};up[16]={x:.4,y:.1,visibility:.9}; O=[kos(),kos()]; bagi(O,[up],1,.75,10); assert(O[0].angkat);
console.log('semua tes lolos');
