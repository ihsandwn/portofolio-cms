// Pemain palsu untuk menguji mode kamera tanpa orang. csp.mjs menyajikannya di /games/_uji-kamera.js. Jangan taruh di public/.
import { THREE, muatTokoh, muatGerakan } from './panggung.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z), c=document.createElement('canvas'); c.width=640; c.height=480;
const r=new THREE.WebGLRenderer({canvas:c,antialias:true}), s=new THREE.Scene(), k=new THREE.PerspectiveCamera(42,4/3,.1,20); s.background=new THREE.Color('#8c9aa6'); s.add(new THREE.HemisphereLight('#fff','#998',2.6)); const l=new THREE.DirectionalLight('#fff',2); l.position.set(1,3,3); s.add(l);
k.position.set(0,1.35,3.0); k.lookAt(0,1.3,0);
const G=await muatGerakan('aset-1/tokoh/gerakan'); const T={siap:await muatTokoh('aset-1/tokoh/raka/raka.gltf',G),masak:await muatTokoh('aset-1/tokoh/sari/sari.gltf',G)};
T.siap.akar.position.x=.62; T.masak.akar.position.x=-.62; T.masak.akar.position.y=.1; s.add(T.siap.akar,T.masak.akar);
const LET=[[-1.65,-.95],[0,-2.05],[1.65,-.95]]; window.palsu={hilang:false,mati:false,solo:false,c};
const taruh=(n,h,x,y)=>{const t=T[n],px=t.akar.position.x,sw=.33; t.tangan(h==='l'?'r':'l',V(px-x*sw,t.akar.position.y+t.bahu.y-y*sw,.28),{jari:V(0,1,.1),telapak:V(0,0,1),genggam:.1,kaku:220});};
let dulu=performance.now(); setInterval(()=>{const n=performance.now(),dt=Math.min(.05,(n-dulu)/1000),t=n/1000; dulu=n; const g=window.__warung?.g;
 T.masak.akar.visible=!palsu.hilang&&!palsu.solo; T.siap.akar.position.x=palsu.tengah?0:.62; taruh('siap','l',.9,1.2); taruh('siap','r',-.9,1.2); taruh('masak','l',.9,1.2); taruh('masak','r',-.9,1.2);
 if(palsu.atur) palsu.atur(taruh); // gerak khusus dari tes, dipakai Sehati
 else if(g&&document.body.dataset.layar==='main'&&!palsu.mati){
  if(g.siapDioper()) taruh('siap','l',1.9,.1); else if(g.siap.bahan) taruh('siap','l',.35,.35+.55*Math.sin(t*7)); else {const B=[...document.querySelectorAll('.balon')],b=g.butuh(); const i=B.findIndex(e=>!e.hidden&&b.includes(e.dataset.b)); if(i>=0) taruh('siap',i===2?'l':'r',...LET[i]); if(i===2)taruh('siap','r',-.9,1.2);}
  if(g.siapSaji()){taruh('masak','l',.7,-1.7);taruh('masak','r',-.7,-1.7);} else if(g.wajan.isi.length) taruh('masak','l',.5+.6*Math.cos(t*6),.5+.6*Math.sin(t*6));
 }
 T.siap.langkah(dt,t); T.masak.langkah(dt,t); r.render(s,k);},33);
navigator.mediaDevices.getUserMedia=async()=>c.captureStream(30);
window.palsu.siap=true;
