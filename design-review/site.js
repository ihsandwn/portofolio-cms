'use strict'
const $ = id => document.getElementById(id)
const pages = ['home','work','portal','jobs','shipping','lab','photo','pdf','reviews','hr','about','services','writing','article','contact','login','profile','admin','editor','reset','account']
const t = (en,id) => language==='id' ? id : en
const icon = (name, size=19) => `<svg aria-hidden="true" width="${size}" height="${size}" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`
const esc = str => String(str).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const go = (key,title,cls='',end='') => `<a class="${cls}" href="#${style}/${key}">${title}${end?icon(end):''}</a>`
const btn = (act,label,cls='') => `<button type="button" class="${cls}" data-act="${act}">${label}</button>`
const icoBtn = (act,name,label) => `<button type="button" class="square" data-act="${act}" aria-label="${label}" title="${label}">${icon(name,20)}</button>`
const groups = (arr,active,act) => `<div class="switches">${arr.map((txt,i)=>`<button type="button" data-act="${act}:${i}" aria-pressed="${active===i}">${txt}</button>`).join('')}</div>`
const eyebrow = text => `<div class="label">${text}</div>`
const chips = arr => `<div class="tags">${arr.map(tag=>`<span>${tag}</span>`).join('')}</div>`
let language='en', style='a', page='home', dark, tools, choice=0, generated=false, camera=1, range=0, signed=false, filter=0, draft={}, messageTimer, profile=''
// ponytail: preview state lasts until refresh. Production counters belong on the server.
const edits={}, samples={}, starts={}, completions={}
let contacts=0
const editKey=()=>[page,['pdf','hr','profile'].includes(page)?'':language,choice].join('/')
const visitor=()=>profile||t('Demo visitor','Pengunjung')
const langButton=()=>`<button type="button" class="lang" data-act="lang" aria-label="${t('Switch to Indonesian','Ganti ke bahasa Inggris')}">${icon('Globe',17)} ${language.toUpperCase()}</button>`
let lastPage=''
const mug = index => `<img class="mug" src="assets/mug${index}.webp" alt="${tools.photo.alt}" width="1000" height="900">`
const mark = () => 'assets/mark-' + (dark ? 'interactive' : 'editorial') + '.svg'
const logo = () => '<img width="39" height="39" src="' + mark() + '" alt="">'
const brand=()=>go('home',logo()+'<span>Ichsan Dwi Nugraha</span>','brand')
function shell(){
  const current = tools[page]?'lab': ['portal','jobs','shipping'].includes(page)?'work':page==='article'?'writing':page
  const nav={work:t('Work','Karya'),lab:'AI Lab',services:t('Services','Layanan'),about:t('About','Profil'),writing:t('Writing','Tulisan')}
  return `<header class="top"><div class="wrap top-inner">${brand()}
    <nav id="navigation" aria-label="${t('Main navigation','Navigasi utama')}">
      ${Object.entries(nav).map(([k,v])=>`<a href="#${style}/${k}" ${current===k?'aria-current="page"':''}>${v}</a>`).join('')}
      ${go('contact',t('Contact','Kontak'),'small-only')}
      ${go(signed?'account':'login', signed?t('Account','Akun'):t('Sign in','Masuk'),'small-only')}
      ${go('admin',t('CMS preview','Pratinjau CMS'),'small-only')}
    </nav>
    <div class="top-actions">${langButton()}
    ${go('contact', t('Let’s talk','Hubungi'),'action head-cta','ArrowUpRight')}
    <button type="button" class="menu" aria-controls="navigation" aria-expanded="false" aria-label="${t('Menu','Menu')}" data-act="menu">${icon('Menu',24)}</button></div>
  </div></header>`
}
function footer(){
 return `<footer class="wrap"><div>${brand()}<span>© 2026</span></div><div>${go('contact',t('Contact','Kontak'),'','ArrowUpRight')} ${go(signed?'account':'login',signed?t('Account','Akun'):t('Sign in','Masuk'))} ${go('admin',t('CMS preview','Pratinjau CMS'))} ${parent===window?`<a href="compare.html#${style}/${page}">${t('Compare designs','Bandingkan desain')}</a>`:''}</div></footer>`
}
function lead(label,title,desc=''){
 return `<div class="lead">${eyebrow(label)}<h1>${title}</h1>${desc?`<p>${desc}</p>`:''}</div>`
}
function cta(){
 return `<section class="outro"><div>${eyebrow(t('Work together','Mari bekerja sama'))}<h2>${t('Have a project or role in mind?','Ada proyek atau posisi yang sesuai?')}</h2></div>${go('contact',t('Get in touch','Hubungi saya'),'action primary','ArrowUpRight')}</section>`
}
function hero(){
 if(!dark) return `<section class="hero editorial">
    <div class="intro">
      ${eyebrow(t('Senior full-stack engineer','Senior full-stack engineer'))}
      <h1>${t('Hi, I’m Ichsan','Halo, saya Ichsan')}<br><em>Dwi Nugraha.</em></h1>
      <p>${t('I build web platforms for public data, hiring and logistics. Try my AI tools for everyday retail work.','Saya membangun platform web untuk data publik, rekrutmen, dan logistik. Coba alat AI saya untuk pekerjaan ritel sehari-hari.')}</p>
      <div class="actions">${go('work', t('Explore my work','Lihat karya'),'action primary','ArrowDownRight')} ${go('lab',icon('FlaskConical',19)+t('Try AI Lab','Coba AI Lab'),'action ghost')}</div>
    </div>
    <figure class="desk"><img src="assets/desk.svg" width="640" height="524" alt="${t('Ink drawing of a vintage computer, keyboard, plant and coffee mug.','Ilustrasi komputer klasik, papan ketik, tanaman, dan cangkir.')}"></figure>
  </section>`
 return `<section class="hero interactive">
    <div class="intro">
      ${eyebrow(t('Senior full-stack engineer','Senior full-stack engineer'))}
      <h1>${t('Web systems.','Sistem web.')}<br><em>${t('Practical AI.','AI praktis.')}</em></h1>
      <p>${t('I’m Ichsan. Try four AI tools for a growing retailer, from checking supplier terms to writing product listings.','Saya Ichsan. Coba empat alat AI untuk toko yang sedang berkembang, mulai dari memeriksa kontrak hingga menulis deskripsi produk.')}</p>
      <div class="actions">${go('lab',icon('FlaskConical')+t('Explore AI Lab','Jelajahi AI Lab'),'action primary','ArrowRight')} ${go('work', t('View work','Lihat karya'),'action ghost','ArrowUpRight')}</div>
    </div>
    <div class="scan-card">
      <div class="scan-head">${icon('ScanLine')} AI Lab <span>/</span> ${t('Image caption','Deskripsi gambar')} <small>${t('Sample','Contoh')}</small></div>
      <div class="scanner"><i></i><i></i><i></i><i></i>
        ${mug(camera)}
        <span class="target first">${t('Glaze','Glasir')}</span><span class="target second">${t('Handle','Gagang')}</span>
        <div class="views">${[1,0,2].map((v,i)=>`<button type="button" data-act="view:${v}" aria-label="${t('View','Sudut')} ${i+1}" aria-pressed="${v===camera}"></button>`).join('')}</div>
      </div>
      <div class="scan-foot"><div><small>Lagoon / 01</small><strong>${t('Sea-green mug','Cangkir hijau laut')}</strong></div>${go('photo',t('Try sample','Coba contoh'),'action mini','ArrowUpRight')}</div>
    </div>
  </section>`
}
function projects(){
 return {
  portal:['Satu Data BKPM',t('Public data portal','Portal data publik'),t('Making investment data easier to find and explore through a single public portal.','Memudahkan penelusuran data investasi melalui satu portal publik.'),['Laravel','PostgreSQL','CKAN'],'PT Mitreka Indonesia','2024',t('Led development of the portal and its content management system. Worked on data visualization and caching for frequently requested information.','Memimpin pengembangan portal dan sistem manajemen kontennya. Menangani visualisasi data dan cache untuk informasi yang sering diminta.'),'https://data.bkpm.go.id'],
  jobs:[t('HRIS & Job Portal','HRIS & Portal Kerja'),t('Recruitment platform','Platform rekrutmen'),t('Bringing hiring workflows and HR records together with role-based access.','Menghubungkan alur rekrutmen dan data SDM dengan akses berbasis peran.'),['Laravel','Vue.js','PostgreSQL'],'PT Elabram Systems','2023',t('Built recruitment tracking and HR management features. Worked on PostgreSQL queries and access controls for team members with different responsibilities.','Membangun pelacakan rekrutmen dan fitur SDM. Menangani kueri PostgreSQL dan kontrol akses untuk anggota tim dengan tugas berbeda.'),'https://job.elabram.com'],
  shipping:[t('Shipping operations','Operasi pengiriman'),t('Logistics backend','Backend logistik'),t('Helping operations teams follow coal orders through the supply chain.','Membantu tim operasional melacak pesanan batu bara di sepanjang rantai pasok.'),['Laravel','Angular','MySQL'],'PT Barito Integra Teknologi','2020',t('Developed the order tracking backend and APIs and optimized MySQL queries used to retrieve shipment information.','Mengembangkan backend pelacakan dan API, serta mengoptimalkan kueri MySQL untuk pengambilan informasi pengiriman.')]
 }
}
function art(key){
 if(key==='portal')return `<img class="project-art" alt="${t('Illustration of layered Indonesian map data','Ilustrasi lapisan data peta Indonesia')}" width="720" height="432" src="assets/portal.svg">`
 const team=key==='jobs'
 return `<svg viewBox="0 0 720 432" aria-hidden="true" class="project-art"><rect width="720" height="432" fill="${team?'#bb4e2d':'#243748'}"/>${Array.from({length:24},(_,i)=>team?`<circle cx="${202+i*13}" cy="216" r="158" fill="none" stroke="#ffd29c" stroke-width="1.4"/>`:`<path d="M-10 ${20*i-100}L370 ${20*i+40}L735 ${20*i-190}" fill="none" stroke="#b6e6dd" stroke-width="3"/>`).join('')}
 ${team?`<g fill="#ffecd4" stroke="#8c301a" stroke-width="4"><circle cx="356" cy="150" r="54"/><path d="M245 319a111 94 0 0 1 222 0Z"/><circle cx="451" cy="204" r="35"/><path d="M384 319a67 65 0 0 1 134 0Z"/></g>`:'<rect x="271" y="121" width="174" height="174" rx="14" fill="#253747" stroke="#b6e6dd" stroke-width="3"/><path fill="none" stroke="#b6e6dd" stroke-width="7" d="M310 236l46 -27 50 28m-98 18 48 -27 51 27m-51 -46v-45m-14 12 14 -14 13 13"/>'}</svg>`
}
function projectCard(key){
 const [title,cat,desc,tags,client,year]=projects()[key]
 return go(key,`<figure>${art(key)}</figure><div class="project-copy"><small>${cat} &nbsp; / &nbsp; ${year}</small><h3>${title} ${icon('ArrowUpRight',27)}</h3><p>${desc}</p>${chips(tags)}</div>`,'project')
}
function sectionHead(title,href,label){
 return `<div class="section-head"><h2>${title}</h2>${go(href,label,'text-link','ArrowRight')}</div>`
}
function featured(){
 return `<section class="band">${sectionHead(t('Selected work','Karya pilihan'),'work',t('All projects','Semua proyek'))}<div class="work-grid">${projectCard('portal')}${projectCard('jobs')}</div></section>`
}
function tiles(){
 return `<div class="tiles">${Object.entries(tools).map(([key,x],i)=>go(key,`<div class="tile-title"><span class="tool-icon">${icon(x.icon,24)}</span>${icon('ArrowUpRight',21)}</div><h3>${x.title}</h3><p>${x.desc}</p>`,'tile '+key)).join('')}</div>`
}
function home(){
 const lab=`<section class="band">${sectionHead(t('Inside AI Lab','Di dalam AI Lab'),'lab',t('Explore all tools','Semua alat'))}${tiles()}</section>`
 return hero()+(dark?lab+featured():featured()+lab)+cta()
}
function back(key,label){return go(key,icon('ArrowLeft',17)+label,'back')}
function work(){
 const categories=[t('All projects','Semua proyek'),t('Public sector','Sektor publik'),t('Business','Bisnis'),'AI Lab']
 const list=Object.keys(projects())
 return lead(t('Portfolio','Portofolio'),t('Selected work','Karya pilihan'),t('A closer look at the projects, my role, and the engineering behind each one.','Lihat proyek, peran saya, dan cara pengembangannya.'))+
 groups(categories,filter,'filter')+`<h2 class="sr-only">${categories[filter]}</h2>`+
 (filter===3?tiles():`<div class="work-grid">${list.filter((k,i)=>!filter||(filter===1?i===0:i>0)).map(projectCard).join('')}</div>`)+cta()
}
function project(){
 const [title,cat,desc,tags,client,year,details,url]=projects()[page]
 const decision={
   portal:t('Caching speeds up repeated requests. When a dataset changes, the portal also needs to refresh cached views so visitors see current figures.','Cache mempercepat permintaan berulang. Ketika data berubah, portal juga perlu memperbarui tampilan yang tersimpan agar pengunjung melihat angka terkini.'),
   jobs:t('Role-based access lets recruiting and HR teams share a platform. Each new role also needs a clear boundary around the records it can read or edit.','Akses berbasis peran memungkinkan tim rekrutmen dan SDM memakai platform yang sama. Setiap peran baru membutuhkan batas jelas pada data yang boleh dibaca atau diubah.'),
   shipping:t('A shipment history is useful for resolving disputes. For routine tracking, the team needs a quick way to see the current status without reading every update.','Riwayat pengiriman berguna untuk menelusuri masalah. Untuk pelacakan rutin, tim perlu melihat status terbaru tanpa membaca semua pembaruan.')
 }
 return back('work',t('All projects','Semua proyek'))+
 `<section class="split case"><div>${lead(cat+' · '+year,title,desc)}${chips(tags)}<div class="actions">${url?`<a href="${url}" target="_blank" rel="noopener noreferrer" class="action primary">${t('Visit site','Buka situs')} ${icon('ArrowUpRight')}</a>`:''}${go('contact',t('Discuss a project','Diskusi proyek'),'action ghost','Mail')}</div></div>
 <figure>${art(page)}<figcaption>${t('Project illustration','Ilustrasi proyek')} &nbsp;/&nbsp; ${client}</figcaption></figure></section>
 <section class="band split"><h2>${t('My contribution','Kontribusi saya')}</h2><div><p>${details}</p>
 <h3>${t('Engineering trade-off','Pertimbangan teknis')}</h3><p>${decision[page]}</p></div></section>`+cta()
}
function lab(){
 if(dark){
  const [key,x]=Object.entries(tools)[choice]
  const preview={
   photo:`<div class="stage-image">${mug(camera)}</div>`,
   pdf:`<h3>${tools.pdf.question[0]}</h3><p>${tools.pdf.evidence[0][2]}</p><small>Lagoon-supply.pdf · ${t('Page 3','Halaman 3')}</small>`,
   reviews:tools.reviews.items.slice(0,3).map(([,i,txt])=>`<p class="quote">“${txt}”</p>`).join(''),
   hr:`<h3>${tools.hr.choices[0]}</h3>${chips(tools.hr.criteria[0].map(([c])=>c))}<p>${tools.hr.resume[0]}</p>`
  }
  return lead('AI Lab / Lagoon',t('Run a retail workflow','Coba alur kerja ritel'),t('Help a fictional shop launch a mug collection. No email or upload needed.','Bantu toko fiktif meluncurkan koleksi cangkir. Tanpa email atau unggahan.'))+
  `<div class="workspace">
   <div class="tools">${Object.entries(tools).map(([k,item],i)=>`<button type="button" data-act="choose:${i}" aria-controls="stage" aria-pressed="${choice===i}" class="${k}"><span class="tool-icon">${icon(item.icon,23)}</span>${item.title}${icon(completions[k]?'CircleCheck':'ChevronRight')}</button>`).join('')}</div>
   <section class="panel stage" id="stage" aria-live="polite">
    <div><small>0${choice+1} / 04</small><h2>${x.task}</h2><p>${x.desc}</p></div>
    <div class="example">${preview[key]}</div>
    <div class="actions">${go(key,completions[key]?t('Reopen sample','Buka contoh'):t('Try sample','Coba contoh'),'action primary','ArrowRight')}<small>${x.result} · ${key==='reviews'?'CSV':'TXT'}</small></div>
   </section>
  </div>`+cta()
 }
 return lead(t('AI Lab / Retail collection','AI Lab / Koleksi ritel'),t('Launch a mug collection.','Luncurkan koleksi cangkir.'),t('Lagoon is a fictional shop expanding its online store. Try four tasks with sample data. No email or upload needed.','Lagoon adalah toko fiktif yang sedang mengembangkan penjualan online. Coba empat tugas dengan data contoh tanpa email atau unggahan.'))+
 `<section class="catalog">${Object.entries(tools).map(([key,x],i)=>go(key,`<figure class="${key}">${key==='photo'?mug(1):`<div class="paper">${icon(x.icon,36)}<hr><hr><hr></div>`}</figure><div><small>0${i+1} &nbsp;/&nbsp; ${x.title}</small><h2>${x.task}</h2><p>${x.desc}</p><span class="text-link">${t('Try sample','Coba contoh')} ${icon('ArrowRight')}</span></div>`,'catalog-card')).join('')}</section>`+cta()
}
const reviews = () => tools.reviews.items.filter(item=>!choice || item[0]===choice)
function sampleSource(x){
 if(page==='photo') return `<div class="photo-back">${mug(camera)}<div class="angles">${[0,1,2].map(i=>`<button aria-pressed="${i===camera}" aria-label="${t('View','Sudut')} ${i+1}" data-act="view:${i}">${mug(i)}</button>`).join('')}</div></div>`
 if(page==='pdf') return `<div role="group" tabindex="0" aria-label="${x.source}" class="doc">${x.evidence.map(([p,num,quote],i)=>`<p class="${choice===i?'picked':''}"><strong>`+num+' '+x.choices[i]+`</strong> &nbsp; · &nbsp; ${t('p.','hal.')} ${p}<br>${quote}</p>`).join('')}</div><strong>${x.question[choice]}</strong>`
 if(page==='reviews')return `<ul tabindex="0" aria-label="${x.source}" class="quotes">${reviews().map(([id,s,msg])=>`<li>“${msg}” <small>${x.choices[id]}</small></li>`).join('')}</ul>`
 return `<div role="group" tabindex="0" aria-label="${x.source}" class="doc"><h3>${t('Customer service associate','Staf layanan pelanggan')}</h3><ul>${x.resume.map(e=>`<li>${e}</li>`).join('')}</ul></div><strong>${t('Role requirements','Kriteria posisi')}</strong>${chips(x.criteria[choice].map(c=>c[0]))}`
}
function editable(label,value){
 return `<label>${label}<textarea rows="3" maxlength="1500">${esc(value)}</textarea></label>`
}
function deadline(){
 const date=$('receipt')
 if(!date)return
 // Date inputs are local wall times. Use UTC for arithmetic without browser time-zone shifts.
 const due=new Date(date.valueAsNumber+tools.pdf.days[choice]*86400000)
 $('due').textContent=date.validity.valid&&Number.isFinite(due.getTime())
   ? new Intl.DateTimeFormat(language==='id'?'id-ID':'en-GB',{dateStyle:'medium',timeStyle:choice===0?'short':undefined,timeZone:'UTC'}).format(due)
   : t('Enter a valid date','Masukkan tanggal yang valid')
}
function results(x){
 if(page==='photo') return `<h3>${x.titles[choice]}</h3>${editable(x.choices[choice],x.copy[choice])}${editable(t('Alt text','Teks alternatif'),x.alt)}${chips(x.tags)}<aside role="note">${icon('TriangleAlert')} ${x.warning}</aside>`
 if(page==='pdf'){
  const e=x.evidence[choice]
  return `<h3>${x.answers[choice]}</h3>${e?`<details><summary>${t('View source','Lihat sumber')} · ${t('Page','Halaman')} ${e[0]}</summary><p>${e[1]} · ${e[2]}</p></details>
  <div class="deadline"><label>${x.dates[choice]}<input type="${choice?'date':'datetime-local'}" id="receipt" required value="2026-12-14${choice?'':'T09:30'}"></label>
  <label>${x.deadlines[choice]}<output id="due" for="receipt"></output></label></div>`:''}<div><h4>${t('Next steps','Langkah berikutnya')}</h4>${x.tasks[choice].map(step=>`<label class="check"><input type="checkbox">${step}</label>`).join('')}</div>`
 }
 if(page==='reviews'){
  let items=reviews()
  return `<h3>${x.findings[choice]}</h3><p>${x.actions[choice]}</p>
  <details><summary>${t('Supporting reviews','Ulasan pendukung')} · ${items.length}</summary>${items.map(([,s,txt])=>`<p>“${txt}” · ${x.sentiments[s]}</p>`).join('')}</details>
  ${x.sentiments.map((label,i)=>{const count=items.filter(e=>e[1]===i).length;return `<div class="bar"><span>${label}</span><meter aria-label="${label}" min="0" max="${items.length}" value="${count}"></meter><b>${count}/${items.length}</b></div>`}).join('')}
  ${editable(t('Suggested reply','Saran balasan'),x.replies[Math.max(0,choice-1)])}`
 }
 return `<p>${t('Select questions to include in your interview worksheet.','Pilih pertanyaan yang akan disertakan dalam panduan wawancara.')}</p>`+
 x.criteria[choice].map(([skill,j,q])=>`<div class="criterion"><h3 class="subhead">${skill}</h3><p>${j<0?t('Not shown in this résumé','Tidak tercantum dalam CV'):`“${x.resume[j]}”`}</p><label class="check"><input type="checkbox" checked> ${q}</label></div>`).join('')+
 `<aside role="note">${icon('Info')} ${t('For human review. Ask about missing evidence before drawing conclusions.','Untuk peninjauan manusia. Klarifikasi bukti yang belum ada melalui wawancara.')}</aside>`
}
function tool(){
 const x=tools[page]
 const keys=Object.keys(tools),next=keys[(keys.indexOf(page)+1)%keys.length]
 return `<nav class="tool-nav" aria-label="AI Lab">${back('lab','AI Lab')}<div>${keys.map(k=>`<a href="#${style}/${k}" ${k===page?'class="active" aria-current="page"':''}>${icon(tools[k].icon,17)}${tools[k].short}</a>`).join('')}</div></nav>
 <section class="tool-heading"><div>${eyebrow(t('Retail sample · Lagoon','Contoh ritel · Lagoon'))}<h1>${x.task}</h1></div>${btn('live',t('Preview live access','Pratinjau akses AI')+icon('ArrowUpRight'),'action ghost')}</section>
 <section class="labgrid">
 <div class="panel source"><h2>${icon(x.icon,22)} ${x.source}</h2>
 <div><h3 class="subhead">${x.label}</h3>${groups(x.choices,choice,'choose')}</div>
 ${sampleSource(x)}
 ${btn('run',(generated?t('View result','Lihat hasil'):x.action)+icon('ArrowRight'),'action primary wide')}</div>
 <section id="output" class="panel output" tabindex="-1" aria-labelledby="result-title"><h2 id="result-title">${icon('ClipboardCheck',22)} ${x.result}</h2>
 ${generated?`<article id="data">${results(x)}</article>
 <div class="actions">${btn('copy',icon('Copy')+t('Copy','Salin'),'action ghost')}${btn('save',icon('Download')+(page==='reviews'?'CSV':t('Download','Unduh')),'action ghost')}${icoBtn('clear','RotateCcw',t('Reset','Ulangi'))}</div>`:`<div class="waiting">${icon(x.icon,50)}<h3>${t('Ready when you are','Siap untuk dicoba')}</h3><p>${x.desc}</p>${btn('run',t('Run sample','Jalankan contoh')+icon('Play',15),'text-link')}</div>`}
 <small>${t('Illustrative results · No live AI or upload','Hasil ilustratif · Tanpa AI langsung atau unggahan')}</small></section>
 </section>
 <div class="section-head next">${go('contact',t('Discuss a similar tool','Diskusikan alat serupa'),'text-link','ArrowUpRight')} ${go(next,t('Next','Berikutnya')+' · '+tools[next].title,'text-link','ArrowRight')}</div>`
}
function live(){
 const x=tools[page]
 const used=starts[page]||0
 $('modal').innerHTML=`<div class="section-head"><span class="label">${x.title}</span>${icoBtn('close','X',t('Close','Tutup'))}</div>
 <h2 id="modal-title">${t('Live access preview','Pratinjau akses')}</h2>
 <aside role="note">${icon('Info')} ${t('Prototype only. No email, file or live request is sent.','Hanya prototipe. Email, berkas, dan permintaan AI tidak dikirim.')}</aside>
 <p>${t('Two 10-minute sessions per tool, per email, each calendar month. Live access records your email and IP address. Gemini processes your inputs.','Dua sesi 10 menit per alat dan email setiap bulan. Akses langsung mencatat email serta alamat IP Anda. Gemini memproses data Anda.')}</p>
 <p>${x.input}</p>
 ${used>=2?`<strong>${t('Monthly limit reached. Try again next month or keep using public samples.','Batas bulanan tercapai. Coba bulan depan atau lanjutkan dengan contoh publik.')}</strong>${btn('close',t('Return to sample','Kembali ke contoh'),'action primary wide')}`:
 `<label>Email<input type="email" readonly value="visitor@example.com"></label>${btn('access',t('Preview session','Pratinjau sesi')+' '+(used+1)+'/2'+icon('ArrowRight'),'action primary wide')}`}`
 $('modal').showModal()
}
function extract(){
 const content=$('data').cloneNode(true)
 const fields=$('data').querySelectorAll('textarea,input')
 content.querySelectorAll('textarea,input').forEach((n,i)=>{
   const field=fields[i]
   if(page==='hr'&&!field.checked)n.closest('label').remove()
   else n.replaceWith(field.type==='checkbox'?(field.checked?'[x] ':'[ ] '):'\n'+(field.type==='datetime-local'?field.value.replace('T',' '):field.value))
 })
 if(page==='hr')content.querySelector(':scope > p').remove()
 content.querySelectorAll('output').forEach(n=>n.prepend('\n'))
 content.querySelectorAll('h3,h4,p,li,summary,div,label,span,br,aside').forEach(n=>n.append('\n'))
 return tools[page].result+' · '+tools[page].choices[choice]+'\n\n'+content.textContent.replace(/\n\s*\n/g,'\n').trim()
}
function save(){
 const x=tools[page],csv=page==='reviews'
 const rows=csv?[[t('Review','Ulasan'),t('Topic','Topik'),t('Sentiment','Sentimen')],...reviews().map(([i,j,txt])=>[txt,x.choices[i],x.sentiments[j]]),[],[t('Finding','Temuan'),t('Action','Tindakan'),t('Suggested reply','Saran balasan')],[x.findings[choice],x.actions[choice],$('data').querySelector('textarea').value]]:[]
 const text=csv?'\uFEFF'+rows.map(row=>row.map(v=>'"'+(/^[=+@\-\s]/.test(v)?"'":'')+v.replaceAll('"','""')+'"').join(',')).join('\r\n'):extract()
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([text],{type:csv?'text/csv;charset=utf-8':'text/plain;charset=utf-8'}))
 a.download='lagoon-'+page+(csv?'.csv':'.txt')
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}

function more(){
 if(page==='contact')return `<div class="split contact">${lead(t('Contact','Kontak'),t('Let’s talk.','Mari bicara.'),t('Hiring for an engineering role or planning a project? Share what you’re working on and where you need help.','Mencari engineer atau merencanakan proyek? Ceritakan kebutuhan Anda.'))}<div>
 <a class="link-row" href="mailto:ichsanworkthings@gmail.com?subject=${encodeURIComponent(t('Full-stack engineering role','Posisi full-stack engineer'))}">${icon('Users')} ${t('Discuss a role','Diskusikan posisi')} ${icon('ArrowUpRight')}</a>
 <a class="link-row" href="mailto:ichsanworkthings@gmail.com?subject=${encodeURIComponent(t('Project inquiry','Diskusi proyek'))}">${icon('Mail')} ${t('Discuss a project','Diskusikan proyek')} ${icon('ArrowUpRight')}</a>
 <a class="link-row" href="https://www.linkedin.com/in/ichsan-dwi-nugraha-694a6a114" target="_blank" rel="noopener noreferrer">${icon('BriefcaseBusiness')} LinkedIn ${icon('ArrowUpRight')}</a>
 <p>ichsanworkthings@gmail.com</p>${btn('email',icon('Copy')+t('Copy email','Salin email'),'action ghost')}</div></div>`
 if(page==='about') return `<section class="split">${lead(t('About','Profil'),'Ichsan Dwi Nugraha',t('I’m a senior full-stack engineer working across web platforms, data systems, and practical applications of AI. My work spans public data, recruitment, and logistics.','Saya senior full-stack engineer di bidang platform web, sistem data, dan penerapan AI. Proyek saya meliputi data publik, rekrutmen, dan logistik.'))}
 <img width="640" height="524" alt="" src="assets/desk.svg"></section>`+featured()+cta()
 if(page==='services') return lead(t('Services','Layanan'),t('How I can help','Layanan saya'))+
 [[t('Enterprise web architecture','Arsitektur web perusahaan'),projects().portal[2],'portal'],[t('AI tools and document search','Alat AI dan pencarian dokumen'),tools.pdf.desc,'pdf'],[t('System optimization','Optimalisasi sistem'),projects().shipping[5],'shipping']].map(([name,desc,key],i)=>go(key,`<small>0${i+1}</small><div><h2>${name}</h2><p>${desc}</p></div>${icon('ArrowUpRight',34)}`,'link-row')).join('')+cta()
 if(page==='writing')return lead(t('Writing','Tulisan'),t('Engineering notes','Catatan rekayasa'))+go('article',`<small>AI Lab</small><div><h2>${draft[language]?.title||t('A visual guide to AI','Panduan visual AI')}</h2><p>${t('Follow a supplier question from PDF to cited answer.','Ikuti pertanyaan pemasok dari PDF ke jawaban dengan rujukan.')}</p></div>${icon('ArrowUpRight',28)}`,'link-row')+cta()
 return back('writing',t('Writing','Tulisan'))+`<article class="prose">${lead('AI Lab',draft[language]?.title||t('A visual guide to AI','Panduan visual AI'))}
 <p>${draft[language]?.body||articleText()}</p>
 <div class="flow"><span>${icon('FileText')} PDF</span>${icon('ArrowRight')}<span>${icon('Search')} ${t('Search','Cari')}</span>${icon('ArrowRight')}<span>${icon('Check')} ${t('Evidence','Bukti')}</span></div>
 <h2>${t('Check the source','Periksa sumber')}</h2><p>${t('When does the 48-hour window start? The sample agreement uses the date the mugs arrive. Open the cited paragraph and test a delivery date to see the deadline.','Kapan batas waktu 48 jam dimulai? Kontrak contoh menggunakan tanggal penerimaan cangkir. Buka pasal terkait dan coba ubah tanggal penerimaan untuk melihat tenggatnya.')}</p>
 ${go('pdf',t('Try supplier terms','Coba ketentuan pemasok'),'action primary','ArrowRight')}</article>`+cta()
}
function articleText(){
 return t('When a box of mugs arrives damaged, the first question is how much time the team has to report it. A document search can find the relevant paragraph and show it beside the answer.','Saat cangkir rusak dalam pengiriman, pertanyaan pertama adalah berapa lama waktu tim untuk melaporkannya. Pencarian dokumen bisa menemukan pasal terkait dan menampilkannya di samping jawaban.')
}
function account(){
 const login=page==='login',reset=page==='reset'
 if(login||reset) return `<div class="auth"><form data-form="${page}" class="panel">
 ${eyebrow(t('Demo account','Akun demo'))}<h1>${reset?t('Reset password','Atur ulang sandi'):t('Welcome back','Selamat datang')}</h1>
 <p>${t('Preview only. Use the example account.','Hanya pratinjau. Gunakan akun contoh.')}</p>
 <label>Email<input type="email" value="visitor@example.com" required readonly></label>
 ${login?`<label>${t('Password','Kata sandi')}<input value="sampleonly" readonly type="password"></label>${go('reset',t('Forgot password?','Lupa kata sandi?'),'text-link')}`:''}
 <button class="action primary wide">${login?t('Sign in','Masuk'):t('Preview reset','Lihat pratinjau')} ${icon('ArrowRight')}</button>
 ${go(login?'home':'login',login?t('Back to site','Kembali ke situs'):t('Back to sign in','Kembali masuk'),'back')}</form></div>`
 if(page==='account') return lead(t('Demo account','Akun demo'),t('Welcome, ','Selamat datang, ')+esc(visitor()))+`<div class="actions">${go('profile',t('Edit profile','Ubah profil'),'action primary','UserRound')}${go('lab','AI Lab','action ghost','FlaskConical')}${btn('logout',t('Sign out','Keluar'),'text-link')}</div>`
 return back('account',t('Account','Akun'))+`<section class="split settings">${lead(t('Demo account','Akun demo'),t('Profile','Profil'),t('Example details stay on this page until you refresh.','Data contoh tersimpan hingga halaman dimuat ulang.'))}<form data-form="profile" class="panel">
 <label>${t('Display name','Nama tampilan')}<input name="name" maxlength="40" value="${esc(visitor())}" required pattern=".*\\S.*"></label>
 <label>Email<input type="email" readonly value="visitor@example.com"></label>
 <button class="action primary">${t('Save preview','Simpan pratinjau')}</button>
 ${go('reset',t('Reset password','Atur ulang sandi'),'text-link','ArrowRight')}</form></section>`
}
function stats(){
 const counts=[Object.keys(tools).map(k=>completions[k]||0),[47,32,28,17],[18,12,10,6]][range]
 const sum=items=>items.reduce((a,b)=>a+b,0)
 const stats=[sum(counts),[sum(Object.values(starts)),63,21][range],[contacts,12,4][range]]
 const names=[t('Samples completed','Contoh selesai'),t('Live starts','Sesi langsung'),t('Contact clicks','Klik kontak')]
 return `<p class="measure-note">${range?t('Illustrative totals for the selected period.','Contoh jumlah untuk periode terpilih.'):t('Anonymous counts for this preview only. Run a sample, preview a live session or open Contact to see totals change. Refresh to clear.','Hitungan anonim selama pratinjau. Jalankan contoh, coba pratinjau sesi atau buka Kontak untuk melihat perubahan. Muat ulang untuk menghapus.')}</p>
 <div class="stats">${names.map((name,i)=>`<div><small>${name}</small><strong>${stats[i]}</strong></div>`).join('')}</div>
 <div class="panel chart"><h2>${t('Samples by tool','Contoh per alat')}</h2>${Object.values(tools).map((x,i)=>{
 const n=counts[i]
 return `<div class="bar"><span>${x.title}</span><meter min="0" max="${stats[0]||1}" value="${n}" aria-label="${x.title}"></meter><b>${n}</b></div>`
 }).join('')}</div>
 <div class="section-head"><h2>${t('Recent content','Konten terkini')}</h2></div>
 ${go('editor',icon('FileText')+(draft[language]?.title||t('A visual guide to AI','Panduan visual AI'))+icon('SquarePen'),'link-row')}
 ${go('portal',icon('FolderOpen')+'Satu Data BKPM'+icon('ArrowUpRight'),'link-row')}`
}
function cms(){
 const edit=page==='editor'
 const title=draft[language]?.title||t('A visual guide to AI','Panduan visual AI'), body=draft[language]?.body||articleText()
 return `<div class="cms"><aside class="sidebar">${brand()}${eyebrow(t('Studio preview','Pratinjau studio'))}
 <nav>${[['admin','LayoutDashboard',t('Overview','Ringkasan')],['editor','FilePenLine',t('Edit article','Sunting artikel')],['profile','UserRound',t('Profile','Profil')],['home','ArrowUpRight',t('View site','Lihat situs')]].map(([k,i,title])=>go(k,icon(i)+title,page===k?'active':'')).join('')}</nav></aside>
 <main id="main" tabindex="-1"><div class="admin-top"><span>${t('Preview · Sample data','Pratinjau · Data contoh')}</span>${langButton()}</div>
 <div class="section-head"><h1>${edit?t('Edit article','Sunting artikel'):t('Engagement','Interaksi')}</h1>${edit?go('article',t('View article','Lihat artikel'),'text-link','ArrowUpRight'):groups([t('This preview','Pratinjau ini'),t('30 days','30 hari'),t('7 days','7 hari')],range,'range')}</div>
 ${!edit?stats():`<form data-form="editor" class="editor"><div class="panel"><label>${t('Article title','Judul artikel')}<input name="title" value="${title}" required maxlength="100"></label>
 <label>${t('Body','Konten')}<textarea name="body" rows="9" required>${body}</textarea></label></div>
 <div class="panel"><h2>${t('Article settings','Pengaturan artikel')}</h2><p>${t('Editing English copy. Preview changes last until refresh.','Mengedit versi Indonesia. Perubahan berlaku hingga pemuatan ulang.')}</p>
 <button class="action primary">${icon('Check')} ${t('Save preview','Simpan pratinjau')}</button>
 ${go('admin',t('Close editor','Tutup editor'),'back')}</div></form>`}</main></div>`
}

const inputs=()=>document.querySelectorAll('#data input,#data textarea,[data-form=editor] [name],[data-form=profile] [name]')
document.addEventListener('input',e=>{
 if(!e.target.closest('#data,[data-form=editor],[data-form=profile]'))return
 edits[editKey()]=Array.from(inputs(),field=>field.type==='checkbox'?field.checked:field.value)
 if(e.target.id==='receipt')deadline()
})
function render(){
 document.documentElement.dataset.design=style
 document.documentElement.lang=language
 dark=style==='b'
 document.querySelector('link[rel=icon]').href=mark()
 tools=retailSamples(t)
 if(page==='admin'||page==='editor') $('app').innerHTML=cms()
 else{
   let content=page==='home'?home():page==='work'?work():page==='lab'?lab():tools[page]?tool():projects()[page]?project():['login','profile','account','reset'].includes(page)?account():more()
   $('app').innerHTML=shell()+`<main class="wrap" id="main" tabindex="-1">${content}</main>`+footer()
 }
 const saved=edits[editKey()]
 if(saved)inputs().forEach((field,i)=>{
   if(field.type==='checkbox')field.checked=saved[i]
   else field.value=saved[i]
 })
 deadline()
 const selected=document.querySelector('.doc .picked')
 if(selected)selected.parentElement.scrollTop=selected.offsetTop-12
 document.title=(document.querySelector('h1')?.innerText.replace(/\n/g,' ')||page)+' · '+(dark?'B':'A')+' · Ichsan Dwi Nugraha'
 $('skip').textContent=t('Skip to content','Langsung ke konten')
 if(parent!==window) parent.postMessage({page,style},location.protocol==='file:'?'*':location.origin)
}
function navigate(){
 const [option,next]=location.hash.slice(1).split('/')
 if(tools?.[page])samples[page]={choice,generated}
 style=option==='b'?'b':'a'
 page=pages.includes(next)?next:'home'
 if($('modal').open)$('modal').close()
 const moved=lastPage!==page
 if(moved){
   lastPage=page
   choice=samples[page]?.choice??0
   filter=0
   generated=samples[page]?.generated??false
 }
 const scroll=window.scrollY
 render()
 window.scrollTo({top:moved?0:scroll,behavior:'instant'})
 if(moved&&document.hasFocus())$('main').focus({preventScroll:true})
}
function notify(text){
 $('notice').textContent=text
 clearTimeout(messageTimer)
 messageTimer=setTimeout(()=>$('notice').textContent='',2750)
}
async function copy(text){
 try {await navigator.clipboard.writeText(text);notify(t('Copied to clipboard','Disalin ke papan klip'))}
 catch{
   $('modal').innerHTML=`<h2 id="modal-title">${t('Copy this text','Salin teks ini')}</h2><textarea aria-labelledby="modal-title" rows="7" readonly>${esc(text)}</textarea>${btn('close',t('Close','Tutup'),'action primary')}`
   $('modal').showModal();$('modal').querySelector('textarea').select()
 }
}
$('skip').onclick=e=>{e.preventDefault();$('main').focus()}
document.addEventListener('submit',e=>{
 e.preventDefault()
 const form=e.target.dataset.form
 const data=new FormData(e.target)
 if(form==='editor'){
   const title=data.get('title').trim(),body=data.get('body').trim()
   if(!title||!body){
     e.target.elements[title?'body':'title'].focus()
     return notify(t('Enter an article title and body.','Masukkan judul dan isi artikel.'))
   }
   draft[language]={title:esc(title),body:esc(body)}
   delete edits[editKey()]
   notify(t('Saved to this preview','Disimpan di pratinjau ini'))
 }else if(form==='profile'){
   profile=data.get('name').trim()
   delete edits[editKey()]
   notify(t('Profile preview updated','Profil pratinjau diperbarui'))
 }else if(form==='login'){signed=true;location.hash=style+'/account'}
 else if(form==='reset'){location.hash=style+'/login'; notify(t('Preview only. No email sent.','Pratinjau. Email tidak dikirim.'))}
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('navigation')?.classList.contains('open')){
  const menu=document.querySelector('.menu');menu.click();menu.focus()
 }
})
document.addEventListener('click',e=>{
 const link=e.target.closest('a')
 if(link?.hash==='#'+style+'/contact')contacts++
 if($('navigation')?.classList.contains('open')&&!e.target.closest('.menu')){
   $('navigation').classList.remove('open')
   const menu=document.querySelector('.menu')
   menu.setAttribute('aria-expanded','false')
   menu.innerHTML=icon('Menu',24)
 }
 const el=e.target.closest('[data-act]')
 if(!el)return
 const [action,num]=el.dataset.act.split(':')
 switch(action){
   case 'lang': language=language==='en'?'id':'en';break
   case 'menu':{
     const open=$('navigation').classList.toggle('open')
     el.setAttribute('aria-expanded',open)
     el.innerHTML=icon(open?'X':'Menu',24)
     if(open)$('navigation').querySelector('a').focus()
     return
   }
   case 'filter': filter=Number(num);break
   case 'choose': choice=Number(num);break
   case 'view': {
     camera=Number(num)
     const picture=document.querySelector('.scanner>.mug,.photo-back>.mug')
     picture.src='assets/mug'+camera+'.webp'
     for(const b of document.querySelectorAll('[data-act^="view:"]'))b.setAttribute('aria-pressed',b===el)
     return
   }
   case 'run':
    if(!generated)completions[page]=(completions[page]||0)+1
    generated=true
    break
   case 'clear':
    for(const key of Object.keys(edits))if(key.startsWith(page+'/'))delete edits[key]
    generated=false
    choice=0
    break
   case 'copy': return copy(extract())
   case 'save':return save()
   case 'email':return copy('ichsanworkthings@gmail.com')
   case 'live':return live()
   case 'close':return $('modal').close()
   case 'access':
    starts[page]=(starts[page]||0)+1
    $('modal').innerHTML=`<h2 id="modal-title">${t('Session ready','Sesi siap')}</h2><p>${t('A live session would open the tool for 10 minutes. This preview uses sample data and leaves your quota untouched.','Sesi langsung akan membuka alat selama 10 menit. Pratinjau memakai data contoh tanpa mengurangi kuota.')}</p>${btn('close',t('Return to sample','Kembali ke contoh'),'action primary')}${btn('expire',t('Preview expiry','Pratinjau kedaluwarsa'),'text-link')}`
    $('modal').querySelector('button').focus()
    return
   case 'expire':
    $('modal').innerHTML=`<h2 id="modal-title">${t('Session expired','Sesi kedaluwarsa')}</h2><p>${t('The 10 minutes are up. Check remaining access or continue with public samples.','Waktu 10 menit sudah habis. Periksa sisa akses atau lanjutkan dengan contoh publik.')}</p>${btn('live',t('Check access','Periksa akses'),'action primary')}${btn('close',t('Return to sample','Kembali ke contoh'),'text-link')}`
    $('modal').querySelector('button').focus()
    return
   case 'logout':signed=false;location.hash=style+'/home';return
   case 'range':range=Number(num);break
   default:return
 }
 const scroll=window.scrollY
 render()
 window.scrollTo({top:scroll,behavior:'instant'})
 const target=action==='run'?$('output'):action==='clear'?document.querySelector('.source .switches button'):document.querySelector('[data-act="'+el.dataset.act+'"]')
 target?.focus({preventScroll:true})
 if(action==='run'||action==='clear')target.scrollIntoView({block:'start'})
})
window.addEventListener('hashchange',navigate)
navigate()
