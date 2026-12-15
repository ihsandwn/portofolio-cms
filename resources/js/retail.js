const t = (en, id) => document.documentElement.lang === 'id' ? id : en
const chips = (arr) => `<div class="tags">${arr.map((tag) => `<span>${tag}</span>`).join('')}</div>`

// Preview only the local fixtures. No user edits or server data enter this markup.
export function mountWorkspace(root) {
    const tools = retailSamples(t)
    root.querySelectorAll('[data-preview]').forEach((preview) => {
        const key = preview.dataset.preview
        const tool = tools[key]
        if (key === 'pdf') {
            const [page, , excerpt] = tool.evidence[0]
            preview.innerHTML = `<h3>${tool.question[0]}</h3><p>${excerpt}</p><small>${tool.source} · ${t('Page', 'Halaman')} ${page}</small>`
        } else if (key === 'reviews') {
            preview.innerHTML = tool.items.slice(0, 3).map(([, , text]) => `<p class="quote">“${text}”</p>`).join('')
        } else if (key === 'hr') {
            preview.innerHTML = `<h3>${tool.choices[0]}</h3>${chips(tool.criteria[0].map(([c]) => c))}<p>${tool.resume[0]}</p>`
        }
        const actions = preview.nextElementSibling
        actions.querySelector('small').textContent = tool.result + ' · ' + (key === 'reviews' ? 'CSV' : 'TXT')
        const button = root.querySelector('.tools .' + key)
        try {
            if (!sessionStorage.getItem('lagoon.' + key)) return
        } catch { return } // Storage is optional.
        actions.querySelector('span').textContent = t('Reopen sample', 'Buka contoh')
        button.setAttribute('aria-label', button.textContent.trim() + t(' · Completed', ' · Selesai'))
        const icon = button.querySelector(':scope > svg use')
        icon.setAttribute('href', icon.getAttribute('href').replace('#ChevronRight', '#Check'))
    })
}

// Fictional fixtures stay in this tab. Only the first completed run sends a counter.
export function mountSample(root, record) {
    const page = root.dataset.sample
    const lang = document.documentElement.lang
    const tools = retailSamples(t)
    const x = tools[page]
    if (!x) return
    const $ = (id) => root.querySelector('#' + id)
    const assets = root.dataset.assets
    const icon = (name, size = 19) =>
        `<svg aria-hidden="true" width="${size}" height="${size}" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><use href="${assets}/icons.svg#${name}"></use></svg>`
    const esc = (str) =>
        String(str).replace(
            /[&<>"']/g,
            (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
        )
    const btn = (act, label, cls = '') => `<button type="button" class="${cls}" data-act="${act}">${label}</button>`
    const icoBtn = (act, name, label) =>
        `<button type="button" class="square" data-act="${act}" aria-label="${label}" title="${label}">${icon(name, 20)}</button>`
    const groups = (arr, active, act) =>
        `<div class="switches">${arr.map((txt, i) => `<button type="button" data-act="${act}:${i}" aria-pressed="${active === i}">${txt}</button>`).join('')}</div>`
    const mug = (index) =>
        `<img class="mug" src="${assets}/mug${index}.webp" alt="${tools.photo.alt}" width="1000" height="900">`
    const today = new Date()
    const sampleDate = [today.getFullYear(), today.getMonth() + 1, today.getDate()]
        .map((n) => String(n).padStart(2, '0'))
        .join('-')
    let choice = 0,
        camera = 1,
        generated = false,
        counted = false
    const edits = []
    const reviews = () => tools.reviews.items.filter((item) => !choice || item[0] === choice)
    function sampleSource(x) {
        if (page === 'photo')
            return `<div class="photo-back">${mug(camera)}<div class="angles">${[0, 1, 2].map((i) => `<button aria-pressed="${i === camera}" aria-label="${t('View', 'Sudut')} ${i + 1}" data-act="view:${i}">${mug(i)}</button>`).join('')}</div></div>`
        if (page === 'pdf')
            return `<div role="group" tabindex="0" aria-label="${x.source}" class="doc">${x.evidence.map(([p, num, quote], i) => `<p class="${choice === i ? 'picked' : ''}"><strong>` + num + ' ' + x.choices[i] + `</strong> &nbsp; · &nbsp; ${t('p.', 'hal.')} ${p}<br>${quote}</p>`).join('')}</div><strong>${x.question[choice]}</strong>`
        if (page === 'reviews')
            return `<ul tabindex="0" aria-label="${x.source}" class="quotes">${reviews()
                .map(([id, s, msg]) => `<li>“${msg}” <small>${x.choices[id]}</small></li>`)
                .join('')}</ul>`
        return `<div role="group" tabindex="0" aria-label="${x.source}" class="doc"><h3>${t('Customer service associate', 'Staf layanan pelanggan')}</h3><ul>${x.resume.map((e) => `<li>${e}</li>`).join('')}</ul></div><strong>${t('Role requirements', 'Kriteria posisi')}</strong>${chips(x.criteria[choice].map((c) => c[0]))}`
    }
    function editable(label, value) {
        return `<label>${label}<textarea rows="3" maxlength="1500">${esc(value)}</textarea></label>`
    }
    function deadline() {
        const date = $('receipt')
        if (!date) return
        // Date inputs are local wall times. Use UTC for arithmetic without browser time-zone shifts.
        const due = new Date(date.valueAsNumber + tools.pdf.days[choice] * 86400000)
        $('due').textContent =
            date.validity.valid && Number.isFinite(due.getTime())
                ? new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-GB', {
                      dateStyle: 'medium',
                      timeStyle: choice === 0 ? 'short' : undefined,
                      timeZone: 'UTC',
                  }).format(due)
                : t('Enter a valid date', 'Masukkan tanggal yang valid')
    }
    function results(x) {
        if (page === 'photo')
            return `<h3>${x.titles[choice]}</h3>${editable(x.choices[choice], x.copy[choice])}${editable(t('Alt text', 'Teks alternatif'), x.alt)}${chips(x.tags)}<aside role="note">${icon('TriangleAlert')} ${x.warning}</aside>`
        if (page === 'pdf') {
            const e = x.evidence[choice]
            return `<h3>${x.answers[choice]}</h3>${
                e
                    ? `<details><summary>${t('View source', 'Lihat sumber')} · ${t('Page', 'Halaman')} ${e[0]}</summary><p>${e[1]} · ${e[2]}</p></details>
  <div class="deadline"><label>${x.dates[choice]}<input type="${choice ? 'date' : 'datetime-local'}" id="receipt" required value="${sampleDate}${choice ? '' : 'T09:30'}"></label>
  <label>${x.deadlines[choice]}<output id="due" for="receipt"></output></label></div>`
                    : ''
            }<div><h4>${t('Next steps', 'Langkah berikutnya')}</h4>${x.tasks[choice].map((step) => `<label class="check"><input type="checkbox">${step}</label>`).join('')}</div>`
        }
        if (page === 'reviews') {
            let items = reviews()
            return `<h3>${x.findings[choice]}</h3><p>${x.actions[choice]}</p>
  <details><summary>${t('Supporting reviews', 'Ulasan pendukung')} · ${items.length}</summary>${items.map(([, s, txt]) => `<p>“${txt}” · ${x.sentiments[s]}</p>`).join('')}</details>
  ${x.sentiments
      .map((label, i) => {
          const count = items.filter((e) => e[1] === i).length
          return `<div class="bar"><span>${label}</span><meter aria-label="${label}" min="0" max="${items.length}" value="${count}"></meter><b>${count}/${items.length}</b></div>`
      })
      .join('')}
  ${editable(t('Suggested reply', 'Saran balasan'), x.replies[Math.max(0, choice - 1)])}`
        }
        return (
            `<p>${t('Select questions to include in your interview worksheet.', 'Pilih pertanyaan yang akan disertakan dalam panduan wawancara.')}</p>` +
            x.criteria[choice]
                .map(
                    ([skill, j, q]) =>
                        `<div class="criterion"><h3 class="subhead">${skill}</h3><p>${j < 0 ? t('Not shown in this résumé', 'Tidak tercantum dalam CV') : `“${x.resume[j]}”`}</p><label class="check"><input type="checkbox" checked> ${q}</label></div>`,
                )
                .join('') +
            `<aside role="note">${icon('Info')} ${t('For human review. Ask about missing evidence before drawing conclusions.', 'Untuk peninjauan manusia. Klarifikasi bukti yang belum ada melalui wawancara.')}</aside>`
        )
    }
    function extract() {
        const content = $('data').cloneNode(true)
        const fields = $('data').querySelectorAll('textarea,input')
        content.querySelectorAll('textarea,input').forEach((n, i) => {
            const field = fields[i]
            if (page === 'hr' && !field.checked) n.closest('label').remove()
            else
                n.replaceWith(
                    field.type === 'checkbox'
                        ? field.checked
                            ? '[x] '
                            : '[ ] '
                        : '\n' + (field.type === 'datetime-local' ? field.value.replace('T', ' ') : field.value),
                )
        })
        if (page === 'hr') content.querySelector(':scope > p').remove()
        content.querySelectorAll('output').forEach((n) => n.prepend('\n'))
        content.querySelectorAll('h3,h4,p,li,summary,div,label,span,br,aside').forEach((n) => n.append('\n'))
        return (
            tools[page].result +
            ' · ' +
            tools[page].choices[choice] +
            '\n\n' +
            content.textContent.replace(/\n\s*\n/g, '\n').trim()
        )
    }
    function save() {
        const x = tools[page],
            csv = page === 'reviews'
        const rows = csv
            ? [
                  [t('Review', 'Ulasan'), t('Topic', 'Topik'), t('Sentiment', 'Sentimen')],
                  ...reviews().map(([i, j, txt]) => [txt, x.choices[i], x.sentiments[j]]),
                  [],
                  [t('Finding', 'Temuan'), t('Action', 'Tindakan'), t('Suggested reply', 'Saran balasan')],
                  [x.findings[choice], x.actions[choice], $('data').querySelector('textarea').value],
              ]
            : []
        const text = csv
            ? '\uFEFF' +
              rows
                  .map((row) =>
                      row
                          .map(
                              (v) =>
                                  '"' +
                                  (/^[=+@\-\s\u0000-\u001f＝＋－＠]/u.test(v) ? "'" : '') +
                                  v.replaceAll('"', '""') +
                                  '"',
                          )
                          .join(','),
                  )
                  .join('\r\n')
            : extract()
        const a = document.createElement('a')
        a.href = URL.createObjectURL(
            new Blob([text], { type: csv ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8' }),
        )
        a.download = 'lagoon-' + page + (csv ? '.csv' : '.txt')
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 3000)
    }
    function render() {
        root.innerHTML = `<section class="labgrid">
 <div class="panel source"><h2>${icon(x.icon, 22)} ${x.source}</h2>
 <div><h3 class="subhead">${x.label}</h3>${groups(x.choices, choice, 'choose')}</div>
 ${sampleSource(x)}
 ${btn('run', (generated ? t('View result', 'Lihat hasil') : x.action) + icon('ArrowRight'), 'action primary wide')}</div>
 <section id="output" class="panel output" tabindex="-1" aria-labelledby="result-title"><h2 id="result-title">${icon('ClipboardCheck', 22)} ${x.result}</h2>
 ${
     generated
         ? `<article id="data">${results(x)}</article>
 <div class="actions">${btn('copy', icon('Copy') + t('Copy', 'Salin'), 'action ghost')}${btn('save', icon('Download') + (page === 'reviews' ? 'CSV' : t('Download', 'Unduh')), 'action ghost')}${icoBtn('clear', 'RotateCcw', t('Reset', 'Ulangi'))}</div>`
         : `<div class="waiting">${icon(x.icon, 50)}<h3>${t('Ready when you are', 'Siap untuk dicoba')}</h3><p>${x.desc}</p>${btn('run', t('Run sample', 'Jalankan contoh') + icon('Play', 15), 'text-link')}</div>`
 }
 <small>${t('Illustrative results · No live AI or upload', 'Hasil ilustratif · Tanpa AI langsung atau unggahan')}</small></section>
 </section>
        <div id="notice" role="status"></div>
        <label hidden id="manual">${t('Select and copy this text', 'Pilih dan salin teks ini')}<textarea readonly rows="6"></textarea></label>`
        const values = edits[choice]
        if (values)
            fields().forEach((field, i) => {
                field[field.type === 'checkbox' ? 'checked' : 'value'] = values[i]
            })
        deadline()
        const selected = root.querySelector('.picked')
        if (selected) selected.parentElement.scrollTop = selected.offsetTop - 12
    }

    const fields = () => [...root.querySelectorAll('#data input,#data textarea')]
    root.addEventListener('input', (e) => {
        if (!e.target.closest('#data')) return
        edits[choice] = fields().map((n) => (n.type === 'checkbox' ? n.checked : n.value))
        $('manual').hidden = true
        if (e.target.id === 'receipt') deadline()
    })
    root.addEventListener('click', async (e) => {
        const el = e.target.closest('[data-act]')
        if (!el) return
        const [action, index] = el.dataset.act.split(':')
        if (['save', 'copy'].includes(action) && $('receipt') && !$('receipt').reportValidity()) return
        if (action === 'save') return save()
        if (action === 'copy') {
            const text = extract()
            try {
                await navigator.clipboard.writeText(text)
                const notice = $('notice')
                notice.textContent = t('Copied to clipboard', 'Disalin ke papan klip')
                setTimeout(() => (notice.textContent = ''), 2500)
            } catch {
                const box = $('manual')
                box.hidden = false
                box.querySelector('textarea').value = text
                box.querySelector('textarea').select()
                box.scrollIntoView({ block: 'nearest' })
            }
            return
        }
        if (action === 'view') camera = Number(index)
        if (action === 'choose') choice = Number(index)
        if (action === 'clear') {
            generated = false
            edits.length = 0
            choice = 0
            camera = 1
        }
        if (action === 'run') generated = true
        render()
        if (generated && !counted) {
            counted = true
            record('sample', root.dataset.tool)
            if (document.documentElement.dataset.template === 'interactive') {
                try { sessionStorage.setItem('lagoon.' + page, 'done') } catch { /* Storage is optional. */ }
            }
        }
        const target =
            action === 'run'
                ? $('output')
                : root.querySelector(action === 'clear' ? '.source button' : '[data-act="' + el.dataset.act + '"]')
        target?.focus({ preventScroll: true })
        if (action === 'run' || action === 'clear') target?.scrollIntoView({ block: 'start' })
    })
    render()
}

function retailSamples(t) {
    const delivery = t('Delivery', 'Pengiriman')
    const damage = t('Damage claims', 'Klaim kerusakan')
    return {
        photo: {
            icon: 'ScanLine',
            desc: t(
                'Write product copy and alt text. Flag details the photo can’t confirm.',
                'Buat teks produk dan teks alternatif. Tandai detail yang belum pasti.',
            ),
            source: t('Product photo', 'Foto produk'),
            action: t('Create listing', 'Buat deskripsi'),
            label: t('Sales channel', 'Kanal penjualan'),
            choices: [
                t('Storefront', 'Toko online'),
                t('Social post', 'Media sosial'),
                t('Marketplace', 'Lokapasar'),
            ],
            warning: t(
                'Confirm capacity, material, and dishwasher safety with the supplier.',
                'Konfirmasikan kapasitas, bahan, dan keamanan mesin cuci piring dengan pemasok.',
            ),
            result: t('Listing draft', 'Draf produk'),
            titles: [
                t('Lagoon · Sea-green mug', 'Lagoon · Cangkir hijau laut'),
                t('A little green for your morning', 'Hijau untuk mengawali pagi'),
                t('Lagoon mug in sea green with loop handle', 'Cangkir Lagoon hijau laut dengan gagang lengkung'),
            ],
            copy: [
                t(
                    'A sea-green glaze, a pale interior and a warm clay-colored foot. A round handle curves away from the cup.',
                    'Glasir hijau laut, bagian dalam berwarna terang, dan dasar berwarna tanah liat. Gagangnya melengkung di sisi cangkir.',
                ),
                t(
                    'Meet Lagoon. A swirl of sea green and a warm earth-toned base for your first cup of the day. Which brew would you choose?',
                    'Kenalkan Lagoon. Corak hijau laut dan dasar berwarna tanah untuk minuman pertama Anda hari ini. Apa minuman pilihan Anda?',
                ),
                t(
                    'Sea-green mug with a mottled finish, pale lining and curved handle. Contrasting brown base. One mug shown.',
                    'Cangkir hijau laut bercorak dengan lapisan dalam cerah dan gagang lengkung. Dasar cokelat kontras. Foto menampilkan satu cangkir.',
                ),
            ],
            alt: t(
                'Sea-green mug with a cream interior, round handle and narrow brown base.',
                'Cangkir hijau laut dengan bagian dalam krem, gagang bulat, dan dasar cokelat tipis.',
            ),
            tags: [t('Mug', 'Cangkir'), t('Sea green', 'Hijau laut'), t('Loop handle', 'Gagang lengkung')],
        },
        pdf: {
            icon: 'FileSearch',
            desc: t(
                'Find claim deadlines, payment terms and supporting paragraphs.',
                'Temukan tenggat klaim, syarat pembayaran, dan pasal pendukung.',
            ),
            source: 'Lagoon-supply.pdf',
            action: t('Check terms', 'Periksa syarat'),
            label: t('Choose a clause', 'Pilih pasal'),
            dates: [
                t('Goods received', 'Barang diterima'),
                t('Order accepted', 'Pesanan diterima pemasok'),
                t('Invoice date', 'Tanggal faktur'),
            ],
            deadlines: [
                t('Report damage by', 'Laporkan sebelum'),
                t('Delivery due', 'Batas pengiriman'),
                t('Payment due', 'Batas pembayaran'),
            ],
            days: [2, 14, 15],
            choices: [damage, delivery, t('Payment', 'Pembayaran'), t('Warranty', 'Garansi')],
            question: [
                t('How long do we have to report broken mugs?', 'Berapa lama waktu untuk melaporkan kerusakan?'),
                t('When should our order arrive?', 'Kapan pesanan akan tiba?'),
                t('When is the balance due?', 'Kapan pelunasan dilakukan?'),
                t('Does the supplier cover normal wear?', 'Apakah pemakaian normal termasuk garansi?'),
            ],
            evidence: [
                [
                    3,
                    '4.2',
                    t(
                        'Notify the supplier of transit damage within 48 hours of receipt. Attach photos of the packaging and affected pieces, with the purchase order number.',
                        'Beri tahu pemasok tentang kerusakan selama pengiriman dalam 48 jam sejak penerimaan. Lampirkan foto kemasan, barang yang rusak, dan nomor pesanan.',
                    ),
                ],
                [
                    2,
                    '3.1',
                    t(
                        'Delivery to the retailer’s warehouse shall take place within 14 calendar days after acceptance of the purchase order.',
                        'Pengiriman ke gudang peritel dilakukan dalam 14 hari kalender setelah pesanan diterima.',
                    ),
                ],
                [
                    4,
                    '6.3',
                    t(
                        'A deposit of 30% is required at confirmation. The remaining 70% is due within 15 calendar days of invoice.',
                        'Uang muka 30% wajib dibayar saat konfirmasi. Sisa 70% jatuh tempo dalam 15 hari kalender sejak tanggal faktur.',
                    ),
                ],
            ],
            answers: [
                t(
                    'Report damage within 48 hours of delivery.',
                    'Laporkan kerusakan dalam 48 jam sejak barang diterima.',
                ),
                t(
                    'Allow 14 calendar days after order acceptance.',
                    'Perkirakan 14 hari kalender setelah pesanan diterima.',
                ),
                t(
                    'Pay the remaining 70% within 15 days of the invoice.',
                    'Bayar sisa 70% dalam 15 hari sejak tanggal faktur.',
                ),
                t('No warranty terms found.', 'Ketentuan garansi tidak ditemukan.'),
            ],
            tasks: [
                [
                    t('Photograph the damaged mugs and packaging.', 'Foto cangkir rusak dan kemasannya.'),
                    t('Include the purchase order number.', 'Cantumkan nomor pesanan.'),
                    t('Notify the supplier within 48 hours.', 'Hubungi pemasok dalam 48 jam.'),
                ],
                [
                    t('Confirm the order acceptance date.', 'Pastikan tanggal penerimaan pesanan.'),
                    t('Reserve warehouse receiving time.', 'Jadwalkan penerimaan di gudang.'),
                ],
                [
                    t('Confirm the 30% deposit.', 'Konfirmasi uang muka 30%.'),
                    t(
                        'Schedule final payment against the invoice date.',
                        'Jadwalkan pelunasan berdasarkan tanggal faktur.',
                    ),
                ],
                [
                    t(
                        'Request written warranty terms from the supplier.',
                        'Minta ketentuan garansi tertulis dari pemasok.',
                    ),
                ],
            ],
            result: t('Supplier checklist', 'Daftar tugas pemasok'),
        },
        reviews: {
            icon: 'MessagesSquare',
            desc: t(
                'Spot recurring issues in customer reviews and prepare a reply.',
                'Temukan keluhan berulang dan siapkan balasan.',
            ),
            source: t('Customer reviews', 'Ulasan pelanggan'),
            action: t('Analyze reviews', 'Analisis ulasan'),
            label: t('Filter reviews', 'Filter ulasan'),
            choices: [t('All reviews', 'Semua'), t('Packaging', 'Kemasan'), delivery, t('Design', 'Desain')],
            sentiments: [t('Positive', 'Positif'), t('Mixed', 'Campuran'), t('Negative', 'Negatif')],
            items: [
                [
                    1,
                    2,
                    t(
                        'Two mugs arrived chipped. The box had no padding.',
                        'Dua cangkir pecah di bagian tepi. Kotaknya tanpa pelindung.',
                    ),
                ],
                [
                    1,
                    1,
                    t(
                        'Beautiful glaze, but one handle broke in transit.',
                        'Glasirnya indah, tetapi satu gagang patah saat dikirim.',
                    ),
                ],
                [
                    2,
                    2,
                    t(
                        'My order was three days late and I couldn’t track it.',
                        'Pesanan terlambat tiga hari dan tidak bisa dilacak.',
                    ),
                ],
                [
                    3,
                    0,
                    t(
                        'The green looks even better on my kitchen shelf.',
                        'Warna hijaunya makin cantik di rak dapur saya.',
                    ),
                ],
                [
                    1,
                    2,
                    t(
                        'The rim is cracked. Please use thicker wrapping.',
                        'Tepi cangkir retak. Mohon gunakan pembungkus yang lebih tebal.',
                    ),
                ],
                [
                    2,
                    0,
                    t(
                        'Quick delivery and helpful tracking updates.',
                        'Pengiriman cepat dan informasi pelacakan jelas.',
                    ),
                ],
                [3, 0, t('Love the wide handle and the color.', 'Suka gagangnya yang lebar dan warnanya.')],
                [
                    3,
                    1,
                    t(
                        'Lovely finish, though I expected a larger cup.',
                        'Warnanya indah, tetapi saya mengira ukurannya lebih besar.',
                    ),
                ],
            ],
            result: t('Feedback report', 'Laporan ulasan'),
            findings: [
                t('Packaging needs attention', 'Kemasan perlu diperbaiki'),
                t('Three damage reports', 'Tiga laporan kerusakan'),
                t('Inconsistent tracking', 'Pelacakan belum konsisten'),
                t('Shoppers love the finish', 'Pelanggan menyukai warnanya'),
            ],
            actions: [
                t(
                    'Check protective inserts and reply to affected customers first.',
                    'Periksa pelindung kemasan dan prioritaskan pelanggan terdampak.',
                ),
                t(
                    'Test thicker padding around rims and handles before the next shipment.',
                    'Uji pelindung tebal di tepi dan gagang sebelum pengiriman berikutnya.',
                ),
                t(
                    'Check the delayed order and confirm when tracking links are sent.',
                    'Periksa pesanan yang terlambat dan waktu pengiriman tautan pelacakan.',
                ),
                t(
                    'Show verified dimensions alongside the color photos.',
                    'Tampilkan ukuran terverifikasi di samping foto produk.',
                ),
            ],
            replies: [
                t(
                    'We’re sorry your mug arrived damaged. Please send your order number and a photo privately so we can check the next steps.',
                    'Maaf, cangkir Anda tiba dalam kondisi rusak. Kirim nomor pesanan dan foto lewat pesan pribadi agar bisa kami periksa.',
                ),
                t(
                    'We’re sorry about the wait. Please send your order number privately so we can check the tracking status.',
                    'Maaf atas keterlambatannya. Kirim nomor pesanan melalui pesan pribadi agar kami bisa mengecek status pengiriman.',
                ),
                t(
                    'Thanks for sharing how the mug fits your kitchen. We’ll check the sizing details on our listing.',
                    'Terima kasih sudah berbagi pengalaman. Kami akan memeriksa detail ukuran di halaman produk.',
                ),
            ],
        },
        hr: {
            icon: 'UserRoundSearch',
            desc: t(
                'Compare job requirements with résumé evidence and choose follow-up questions.',
                'Cocokkan kriteria pekerjaan dengan bukti di CV dan pilih pertanyaan lanjutan.',
            ),
            source: t('Anonymized résumé', 'CV anonim'),
            action: t('Prepare questions', 'Siapkan pertanyaan'),
            label: t('Open position', 'Posisi'),
            choices: [
                t('Support specialist', 'Staf layanan pelanggan'),
                t('Operations lead', 'Kepala operasional'),
            ],
            resume: [
                t('Handled returns and exchanges by email.', 'Menangani retur dan penukaran lewat email.'),
                t(
                    'Reviewed damaged shipments with the warehouse team.',
                    'Meninjau pengiriman rusak bersama tim gudang.',
                ),
                t(
                    'Updated stock records and prepared weekly inventory reports.',
                    'Memperbarui stok dan menyiapkan laporan persediaan mingguan.',
                ),
            ],
            criteria: [
                [
                    [
                        t('Returns support', 'Layanan retur'),
                        0,
                        t(
                            'How would you handle a customer reporting a chipped mug?',
                            'Bagaimana Anda menangani laporan cangkir yang gompal?',
                        ),
                    ],
                    [
                        t('Warehouse coordination', 'Koordinasi gudang'),
                        1,
                        t(
                            'What details do you pass on when reporting damage?',
                            'Informasi apa yang Anda teruskan saat melaporkan kerusakan?',
                        ),
                    ],
                    [
                        t('Live chat support', 'Layanan obrolan langsung'),
                        -1,
                        t(
                            'How would you prioritize three urgent chats?',
                            'Bagaimana Anda mengatur prioritas tiga percakapan mendesak?',
                        ),
                    ],
                ],
                [
                    [
                        t('Inventory reporting', 'Pelaporan stok'),
                        2,
                        t(
                            'How do you investigate a mismatch in stock counts?',
                            'Bagaimana Anda menelusuri selisih stok?',
                        ),
                    ],
                    [
                        t('Quality checks', 'Pemeriksaan kualitas'),
                        1,
                        t(
                            'What would change in your packing process after several damaged deliveries?',
                            'Apa yang Anda ubah setelah beberapa pengiriman rusak?',
                        ),
                    ],
                    [
                        t('Team leadership', 'Kepemimpinan tim'),
                        -1,
                        t(
                            'Tell us about a time you trained a team member.',
                            'Ceritakan pengalaman Anda melatih anggota tim.',
                        ),
                    ],
                ],
            ],
            result: t('Interview worksheet', 'Panduan wawancara'),
        },
    }
}
