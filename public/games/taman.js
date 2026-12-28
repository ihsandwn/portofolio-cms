const games = {
  'copy-the-animal':['Copy the Animal','#7543bd','#eee3ff','Tiru pose hewan'],
  'jungle-run':['Jungle Run','#087757','#d4f6d0','Lompati rintangan'],
  'beach-rally':['Beach Rally','#1269b6','#d6f1ff','Balas pukulan Toto'],
  'fruit-tumble':['Fruit Tumble','#bb392a','#ffe6c5','Tangkap buah'],
  'bubble-garden':['Bubble Garden','#ac3068','#ffdfed','Pecahkan gelembung']
};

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
     <path d="M81 145q35 27 70-7" stroke="#ffedab" stroke-width="5" fill="none" stroke-linecap="round"/>`
  ][n];
  const eye = [81,101,85,88,91][n], mouth = [126,121,105,124,114][n];
  return `<svg viewBox="0 0 220 186" aria-hidden="true">
    <g fill="#ffc735" stroke="#fff9df" stroke-width="2" stroke-linejoin="round"><path d="M24 78q1 14 13 15-12 1-13 15-2-14-13-15 11-1 13-15"/><path d="M192 67q1 11 11 12-10 1-11 12-1-11-11-12 10-1 11-12"/></g>
    <g transform="rotate(${[-6,5,-6,4,-8][n]} 110 94)">${art}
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
