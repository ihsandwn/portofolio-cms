const games = {
  'copy-the-animal':['Copy the Animal','#7543bd','#eee3ff','Tiru pose hewan'],
  'jungle-run':['Jungle Run','#087757','#d4f6d0','Lompati rintangan'],
  'beach-rally':['Beach Rally','#1269b6','#d6f1ff','Balas pukulan Toto'],
  'fruit-tumble':['Fruit Tumble','#bb392a','#ffe6c5','Tangkap buah'],
  'bubble-garden':['Bubble Garden','#ac3068','#ffdfed','Pecahkan gelembung'],
  'mosquito-night':['Mosquito Night','#3f4bb0','#dfe3ff','Tepok dan menghindar'],
  'dance-party':['Dance Party','#a12bd0','#f8e0ff','Joget ikuti ketukan']
};

// Pengundi tanpa ulangan: semua isi keluar sekali sebelum ada yang muncul lagi, dan
// yang baru saja keluar tidak langsung diulang. Urutannya berlanjut ke ronde berikutnya.
function kantong(isi) {
  let sisa = [], akhir;
  return (boleh = () => true) => {
    for (let putaran = 0; putaran < 2; putaran++) {
      const pilihan = sisa.filter(x => x !== akhir && boleh(x));
      if (pilihan.length) {
        akhir = pilihan[Math.floor(Math.random() * pilihan.length)];
        sisa.splice(sisa.indexOf(akhir), 1);
        return akhir;
      }
      sisa = [...isi];
    }
    return akhir = isi.find(boleh) ?? isi[0];
  };
}

function mascot(n) {
  const art = [
    `<path fill="#ef9627" d="M82 177l6-101 45 4 9 97"/><path fill="#ffd35e" d="M89 177l4-99h29l7 99"/>
     <g fill="#b46226"><path d="M83 147q25 3 12 17H81m50-15q-22-4-13-18h17"/><circle cx="112" cy="171" r="6"/>
     <path d="M88 58L77 19h11l12 37m30 9 6-42h11l-5 44"/><circle cx="82" cy="20" r="11"/><circle cx="143" cy="22" r="11"/></g>
     <path fill="#ef9627" d="M83 80Q46 98 27 42Q68 34 83 65M137 80Q184 97 194 45Q152 37 138 65"/>
     <path fill="#ffb397" d="M76 76Q51 79 41 52Q66 51 76 76M150 76Q173 78 182 54Q157 52 150 76"/>
     <rect x="56" y="38" width="108" height="109" rx="49" fill="#ffbf39"/>
     <path fill="#bc6321" d="M91 41Q106 71 135 43Q115 32 91 41"/><ellipse cx="110" cy="122" rx="54" ry="31" fill="#ffe4a4"/>
     <g fill="#9d5a28"><ellipse cx="91" cy="112" rx="4" ry="5"/><ellipse cx="129" cy="112" rx="4" ry="5"/></g>`,
    `<path d="M52 175q3-55 58-55t58 55" fill="#f28032"/><path d="M70 144l8 34m70-34-7 34" stroke="#80402e" stroke-width="12"/>
     <circle cx="55" cy="104" r="16" fill="#df8359"/><circle cx="165" cy="104" r="16" fill="#df8359"/>
     <rect x="54" y="48" width="112" height="99" rx="47" fill="#ffb27b"/>
     <path fill="#66352a" d="M53 111Q32 76 55 50L157 48Q192 70 166 115L152 74Q120 94 89 75L66 91L66 75Z"/>
     <path d="M42 69Q49 14 111 14T178 69" fill="#ffc540"/>
     <path fill="#117d57" d="M43 58q67-15 133 0l3 14H40"/>
     <ellipse cx="110" cy="70" rx="88" ry="11" fill="#ffdc71"/><path fill="#28ad5a" d="M115 53Q114 5 173 6Q162 50 115 53"/><path d="M111 55l47-38" stroke="#117d57" stroke-width="4"/>`,
    `<g transform="rotate(28 179 64)"><rect x="172" y="66" width="15" height="99" rx="7" fill="#095890"/><ellipse cx="180" cy="55" rx="30" ry="39" fill="#69cdff" stroke="#0a65af" stroke-width="8"/><path d="M158 39h44m-48 14h52m-50 14h48m-36-43v60m12-62v66m12-63v59" stroke="#fff" stroke-width="2"/></g>
     <path d="M105 116Q51 161 28 108M74 118Q90 154 56 153M100 118Q124 174 87 167M124 133Q148 166 168 149M132 123Q178 139 162 111" fill="none" stroke="#f85856" stroke-width="22" stroke-linecap="round"/>
     <rect x="51" y="34" width="118" height="109" rx="54" fill="#ff7660"/>
     <ellipse cx="103" cy="47" rx="63" ry="12" fill="#f9ab26"/><path fill="#ffe26d" d="M59 42Q66-4 103 6Q145 6 148 43Z"/><path d="M60 35Q104 23 148 35" stroke="#1d9cbc" stroke-width="10" fill="none"/>`,
    `<g fill="#a35533"><circle cx="53" cy="53" r="31"/><circle cx="167" cy="53" r="31"/></g><g fill="#f89e78"><circle cx="53" cy="53" r="18"/><circle cx="167" cy="53" r="18"/></g>
     <rect x="36" y="31" width="148" height="129" rx="64" fill="#c37a43"/><ellipse cx="110" cy="125" rx="42" ry="31" fill="#ffdaa3"/>
     <path d="M99 106q11-6 22 0q4 5-11 13-14-6-11-13" fill="#412528"/>
     <path d="M7 169H214" stroke="#864725" stroke-width="17" stroke-linecap="round"/><ellipse cx="57" cy="158" rx="20" ry="15" fill="#e6a262"/><ellipse cx="163" cy="158" rx="20" ry="15" fill="#e6a262"/>
     <path d="M102 32q-26-8-23-28 27-2 29 29m0 0q7-30 34-21-5 21-34 21" fill="#1aa157"/>`,
    `<defs><radialGradient id="soap" cy=".34"><stop stop-color="#dbffff"/><stop offset=".68" stop-color="#8aedff"/><stop offset=".92" stop-color="#75bdff"/><stop offset="1" stop-color="#df91ef"/></radialGradient></defs>
     <g fill="url(#soap)" stroke="white" stroke-width="4"><circle cx="110" cy="95" r="73"/><circle cx="31" cy="46" r="18"/><circle cx="191" cy="137" r="21"/><circle cx="185" cy="28" r="12"/></g>
     <path d="M57 74q5-21 31-31m11-3 4-1" stroke="white" stroke-width="10" stroke-linecap="round" fill="none"/>
     <path d="M81 145q35 27 70-7" stroke="#ffedab" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    `<g stroke="#3b3157" stroke-width="6" stroke-linecap="round" fill="none"><path d="M82 128q-34 4-38 40M94 140q-22 12-20 38M138 128q34 4 38 40M126 140q22 12 20 38"/></g>
     <g fill="#dcebff" stroke="#8fa9dc" stroke-width="4"><ellipse cx="47" cy="50" rx="45" ry="24" transform="rotate(28 47 50)"/><ellipse cx="173" cy="50" rx="45" ry="24" transform="rotate(-28 173 50)"/></g>
     <ellipse cx="110" cy="134" rx="31" ry="42" fill="#9384c2"/><path d="M81 140q29 11 58 0M86 158q24 9 48 0" stroke="#6b5b95" stroke-width="8" fill="none"/>
     <path d="M92 46Q86 22 70 16M128 46Q134 22 150 16" stroke="#3b3157" stroke-width="5" stroke-linecap="round" fill="none"/>
     <rect x="58" y="40" width="104" height="86" rx="43" fill="#6b5b95"/><circle cx="83" cy="78" r="20" fill="#fff"/><circle cx="137" cy="78" r="20" fill="#fff"/>
     <path d="M110 112v52" stroke="#3b3157" stroke-width="7" stroke-linecap="round"/>`,
    `<path d="M84 152l-13 30m64-30 13 30" stroke="#5b2aa8" stroke-width="19" stroke-linecap="round"/>
     <path d="M76 122Q44 104 36 60M144 122Q178 128 194 92" stroke="#ff4fa3" stroke-width="18" stroke-linecap="round" fill="none"/><circle cx="35" cy="54" r="11" fill="#ffc99b"/><circle cx="196" cy="87" r="11" fill="#ffc99b"/>
     <rect x="72" y="104" width="76" height="58" rx="24" fill="#ff4fa3"/><rect x="58" y="30" width="104" height="92" rx="45" fill="#ffc99b"/>
     <path fill="#4a2b23" d="M57 74Q50 21 110 20T163 74Q150 50 122 49 96 58 57 74"/>
     <path d="M52 78Q50 10 110 9t58 69" stroke="#37d5ff" stroke-width="9" fill="none"/><rect x="42" y="66" width="19" height="34" rx="9" fill="#1b84d1"/><rect x="159" y="66" width="19" height="34" rx="9" fill="#1b84d1"/>
     <path d="M186 47V18l19-5v28" stroke="#a12bd0" stroke-width="5" fill="none" stroke-linejoin="round"/><g fill="#a12bd0"><ellipse cx="180" cy="48" rx="8" ry="6"/><ellipse cx="199" cy="42" rx="8" ry="6"/></g>`
  ][n];
  const eye = [81,101,85,88,91,79,80][n], mouth = [126,121,105,124,114,100,99][n];
  return `<svg viewBox="0 0 220 186" aria-hidden="true">
    <g fill="#ffc735" stroke="#fff9df" stroke-width="2" stroke-linejoin="round"><path d="M24 78q1 14 13 15-12 1-13 15-2-14-13-15 11-1 13-15"/><path d="M192 67q1 11 11 12-10 1-11 12-1-11-11-12 10-1 11-12"/></g>
    <g transform="rotate(${[-6,5,-6,4,-8,5,-4][n]} 110 94)">${art}
    ${[83,137].map(x=>`<ellipse cx="${x}" cy="${eye}" rx="6.2" ry="9" fill="#39243a"/><circle cx="${x-1}" cy="${eye-3}" r="2.2" fill="white"/><ellipse cx="${x<110?71:149}" cy="${eye+13}" rx="9" ry="5" fill="#ff7386" opacity=".78"/>`).join('')}
    <path d="M98 ${mouth}q12 16 24 0" fill="none" stroke="#53273b" stroke-linecap="round" stroke-width="4.5"/></g></svg>`;
}
const shelf = document.getElementById('pilihan');
if (shelf) {
  Object.entries(games).forEach(([key,[name,color,tint,action]],i)=>{
    let won=0;
    try { won=JSON.parse(localStorage.getItem(key))?.won || 0; } catch {}
    const count = [1,2,3,4,5].filter(n=>won & (1<<n)).length;
    shelf.insertAdjacentHTML('beforeend',`<a href="${key}.html" style="--accent:${color};--pastel:${tint};--i:${i}">
      <div class="hero">${mascot(i)}</div><div><h2>${name}</h2><span>${action}</span></div>
      <b>${count ? count+' / 5 selesai' : 'Main'} <svg aria-hidden="true" viewBox="0 0 20 20"><path d="M4 3v14q0 2 2 1l11-7q2-1 0-2L6 2Q4 1 4 3Z" fill="currentColor"/></svg></b></a>`);
  });
}

/* Sepuluh buah yang dipakai Jungle Run dan Fruit Tumble. r = jari-jari kira-kira. */
const BUAH = ['apel', 'pisang', 'jeruk', 'stroberi', 'anggur', 'semangka', 'nanas', 'ceri', 'manggis', 'lemon'];
function gambarBuah(c, nama, x, y, r) {
  c.save(); c.translate(x, y); c.scale(r, r); c.lineCap = c.lineJoin = 'round';
  const oval = (x, y, a, b = a, putar = 0) => { c.beginPath(); c.ellipse(x, y, a, b, putar, 0, 7); };
  const isi = (terang, gelap) => { const g = c.createRadialGradient(-.35, -.4, .1, 0, 0, 1.25); g.addColorStop(0, terang); g.addColorStop(1, gelap); c.fillStyle = g; c.fill(); };
  const polos = warna => { c.fillStyle = warna; c.fill(); };
  const garis = (warna, tebal) => { c.strokeStyle = warna; c.lineWidth = tebal; c.stroke(); };
  const daun = (x, y, putar = -.5) => { oval(x, y, .34, .15, putar); polos('#2f9e4f'); };
  const kilau = (x = -.4, y = -.4) => { oval(x, y, .2, .11, -.7); polos('rgba(255,255,255,.65)'); };
  if (nama === 'apel') { oval(-.33, .08, .62, .82); isi('#ff7b6b', '#c81e2c'); oval(.33, .08, .62, .82); isi('#ff6a5c', '#c81e2c'); c.beginPath(); c.moveTo(0, -.6); c.quadraticCurveTo(.02, -.9, .14, -1.05); garis('#6b4423', .13); daun(.42, -.88); kilau(-.5, -.3); }
  else if (nama === 'pisang') { c.beginPath(); c.moveTo(-.82, -.62); c.quadraticCurveTo(-.7, .75, .85, .55); c.quadraticCurveTo(1, .42, .86, .28); c.quadraticCurveTo(-.05, .3, -.46, -.72); c.closePath(); isi('#fff08a', '#f2b90f'); c.beginPath(); c.moveTo(-.62, -.5); c.quadraticCurveTo(-.4, .5, .74, .46); garis('#d99a0b', .06); oval(-.65, -.74, .16, .12, .3); polos('#6b4f1d'); oval(.9, .41, .09, .11); polos('#6b4f1d'); }
  else if (nama === 'jeruk') { oval(0, .05, .92); isi('#ffc25c', '#f07c0a'); c.fillStyle = '#d9690077'; for (const [a, b] of [[.3, .3], [.5, -.05], [.1, .55], [-.2, .35], [.35, -.4]]) { c.beginPath(); c.arc(a, b, .045, 0, 7); c.fill(); } daun(.24, -.86); oval(0, -.82, .09); polos('#5a7a2a'); kilau(); }
  else if (nama === 'stroberi') { c.beginPath(); c.moveTo(0, 1); c.bezierCurveTo(-1.15, .2, -.95, -.75, 0, -.55); c.bezierCurveTo(.95, -.75, 1.15, .2, 0, 1); isi('#ff7d86', '#d3132f'); c.fillStyle = '#ffe9a6'; for (const [a, b] of [[-.45, -.1], [0, -.15], [.45, -.1], [-.25, .25], [.25, .25], [0, .6]]) { c.beginPath(); c.ellipse(a, b, .045, .08, 0, 0, 7); c.fill(); } for (let i = -2; i <= 2; i++) { oval(i * .2, -.62, .11, .28, i * .5); polos('#36a552'); } }
  else if (nama === 'anggur') { for (const [a, b] of [[-.55, -.3], [0, -.35], [.55, -.3], [-.3, .15], [.3, .15], [0, .6]]) { oval(a, b, .36); isi('#c58cf5', '#6a28b0'); oval(a - .1, b - .12, .09, .06); polos('#ffffffaa'); } c.beginPath(); c.moveTo(0, -.65); c.lineTo(.06, -1.02); garis('#6b4423', .12); daun(.36, -.85); }
  else if (nama === 'semangka') { c.beginPath(); c.arc(0, -.35, 1.05, 0, Math.PI); c.closePath(); polos('#1f8a45'); c.beginPath(); c.arc(0, -.35, .92, 0, Math.PI); c.closePath(); polos('#e9f7cf'); c.beginPath(); c.arc(0, -.35, .82, 0, Math.PI); c.closePath(); isi('#ff8087', '#ea2f49'); for (const [a, b] of [[-.42, -.08], [0, 0], [.42, -.08], [-.2, .22], [.2, .22]]) { oval(a, b, .05, .09); polos('#2a1f1f'); } }
  else if (nama === 'nanas') { for (let i = -3; i <= 3; i++) { oval(i * .14, -.78 + Math.abs(i) * .06, .1, .4, i * .28); polos(i % 2 ? '#2f9e4f' : '#54bd5c'); } oval(0, .22, .62, .78); isi('#ffd95a', '#e08a12'); c.save(); oval(0, .22, .62, .78); c.clip(); c.beginPath(); for (let i = -4; i < 5; i++) { c.moveTo(i * .32 - .8, -.6); c.lineTo(i * .32 + .8, 1.05); c.moveTo(i * .32 + .8, -.6); c.lineTo(i * .32 - .8, 1.05); } garis('#b9660d88', .05); c.restore(); }
  else if (nama === 'ceri') { c.beginPath(); c.moveTo(-.42, .3); c.quadraticCurveTo(-.2, -.6, .25, -.95); c.quadraticCurveTo(.45, -.3, .48, .25); garis('#4d8a35', .09); oval(-.42, .45, .46); isi('#ff6b7e', '#b30c2d'); oval(.48, .42, .46); isi('#ff6b7e', '#b30c2d'); kilau(-.56, .28); kilau(.34, .25); daun(.5, -.88, -.2); }
  else if (nama === 'manggis') { oval(0, .15, .86, .8); isi('#9a4a86', '#4a1545'); for (let i = -1; i <= 1; i++) { oval(i * .36, -.55, .28, .17, i * .5); polos('#6fae4a'); } c.beginPath(); c.moveTo(0, -.6); c.lineTo(0, -.95); garis('#6b4423', .15); kilau(-.42, -.1); }
  else { oval(0, .05, .95, .68, -.2); isi('#fff79a', '#f0c810'); oval(.93, -.14, .15, .12); polos('#f0c810'); oval(-.93, .24, .13, .1); polos('#e2b90c'); daun(-.6, -.62, .5); kilau(-.35, -.2); }
  c.restore();
}
