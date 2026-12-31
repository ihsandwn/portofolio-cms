// Menjalankan halaman di Chrome tanpa jendela lewat CDP. Pakai: node chrome.mjs <skrip.js> [lebar] [tinggi] [argumen chrome...]
import { spawn } from 'node:child_process'; import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'; import path from 'node:path'; import { tmpdir } from 'node:os';
const [,, skrip, L='1280', T='720', ...arg] = process.argv, port = 9300 + Math.floor(Math.random()*500), dir = mkdtempSync(path.join(tmpdir(),'uji-game-'));
const p = spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${dir}`,`--window-size=${L},${T}`,'--no-first-run','--mute-audio','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required',...arg,'about:blank'],{stdio:'ignore'});
const mentah = readFileSync(skrip,'utf8'), sisip = mentah.match(/^\/\/# (\S+)/), isiTes = (sisip ? readFileSync(path.join(import.meta.dirname,sisip[1]),'utf8') : '') + mentah;
const tidur = ms => new Promise(r=>setTimeout(r,ms)); let ws;
try {
  let hal; for(let i=0;i<50&&!hal;i++){ await tidur(200); try{ hal=(await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type==='page'); }catch{} }
  ws = new WebSocket(hal.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r); let id=0; const tunggu=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id){tunggu.get(m.id)?.(m); tunggu.delete(m.id);} else if(m.method==='Runtime.exceptionThrown') console.log('GALAT',m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text); else if(m.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(m.params.type)) console.log(m.params.type,m.params.args.map(a=>a.value||a.description).join(' ').slice(0,300)); else if(m.method==='Log.entryAdded'&&m.params.entry.level==='error') console.log('LOG',m.params.entry.text,m.params.entry.url||'');};
  const kirim=(method,params={})=>new Promise(r=>{const n=++id; tunggu.set(n,r); ws.send(JSON.stringify({id:n,method,params}));});
  await kirim('Runtime.enable'); await kirim('Log.enable'); await kirim('Page.enable');
  const js=async s=>{const r=await kirim('Runtime.evaluate',{expression:`(async()=>{${s}})()`,awaitPromise:true,returnByValue:true,userGesture:true}); if(r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description); return r.result?.result?.value;};
  const foto=async f=>{const r=await kirim('Page.captureScreenshot',{format:'jpeg',quality:88}); writeFileSync(f,Buffer.from(r.result.data,'base64'));};
  const buka=async u=>{await kirim('Page.navigate',{url:u}); await tidur(500);};
  await (new (Object.getPrototypeOf(async()=>{}).constructor)('kirim','js','foto','buka','tidur','log','HASIL','L','T',`{${isiTes}\n}`))(kirim,js,foto,buka,tidur,console.log,process.env.HASIL||tmpdir(),L,T);
} finally { try{ws?.close();}catch{} p.kill(); await tidur(1200); try{rmSync(dir,{recursive:true,force:true});}catch{} }
