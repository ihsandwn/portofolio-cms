'use client';

import { useState } from 'react';
import { ArrowRight, ClipboardCheck, FileSearch, RotateCcw } from 'lucide-react';
import { z } from 'zod';
import { Empty, Export, Lab, Message, post, useLab } from '../../shared/Lab';
import { UploadField } from '../../shared/UploadField';
import { calculateDeadline } from '@/lib/rag';

const uploadResult = z.object({
  document: z.object({ id: z.string().uuid(), filename: z.string(), chunkCount: z.number().int().positive() }),
});
const answerSchema = z.object({
  answer: z.string(),
  sources: z.array(z.object({ index: z.number().int(), page: z.number().int().positive(), text: z.string() })),
});
type Answer = z.infer<typeof answerSchema> & { question: string };

async function readAnswer(response: Response, preview: (s: string) => void) {
  if (!response.body) throw new Error('Empty response');
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = '';
  let text = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) throw new Error('Incomplete answer');
    pending += value;
    const lines = pending.split('\n');
    pending = lines.pop() || '';
    for (const line of lines) {
      const event = JSON.parse(line);
      if (typeof event.delta !== 'string') return answerSchema.parse(event);
      text += event.delta;
      preview(text);
    }
  }
}

export default function ChatInterface({ maxBytes, ttlMinutes }: { maxBytes: number; ttlMinutes: number }) {
  const lab = useLab();
  const { t, busy, language, setError } = lab;
  const [file, setFile] = useState<File | null>(null);
  const [doc, setDoc] = useState<z.infer<typeof uploadResult>['document'] | null>(null);
  const [question, setQuestion] = useState('');
  const [preview, setPreview] = useState('');
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [checked, setChecked] = useState<boolean[]>([]);
  const [start, setStart] = useState('');
  const [amount, setAmount] = useState('');
  const [unit, setUnit] = useState<'hours' | 'days'>('days');
  const due = calculateDeadline(start, amount, unit);
  const presets = [
    [t('Damage', 'Kerusakan'), t('How soon must we report damaged goods and what evidence is required?', 'Kapan kerusakan barang harus dilaporkan dan bukti apa yang diperlukan?')],
    [t('Delivery', 'Pengiriman'), t('Which delivery dates are binding and what happens if a shipment is late?', 'Tanggal pengiriman mana yang mengikat dan bagaimana jika barang terlambat?')],
    [t('Payment', 'Pembayaran'), t('When is payment due and which event starts the payment period?', 'Kapan pembayaran jatuh tempo dan peristiwa apa yang memulai periode pembayaran?')],
    [t('Warranty', 'Garansi'), t('Does the agreement specify a warranty period and exclusions?', 'Apakah kontrak menyebutkan masa garansi dan pengecualian?')],
  ];
  const tasks = [
    t('Compare the cited pages with the signed agreement.', 'Cocokkan halaman rujukan dengan kontrak yang ditandatangani.'),
    t('Confirm dates, time zone and exceptions with the supplier.', 'Konfirmasi tanggal, zona waktu, dan pengecualian dengan pemasok.'),
    t('Assign a team member to follow up on missing terms.', 'Tunjuk anggota tim untuk menindaklanjuti ketentuan yang belum jelas.'),
  ];
  const deadline = t('Estimated deadline', 'Perkiraan tenggat');
  const caveat = t('Use the agreement’s local time. Calendar days only. Check business days, clock changes and exceptions manually.',
    'Gunakan waktu setempat sesuai kontrak. Hanya hari kalender. Periksa hari kerja, perubahan waktu, dan pengecualian secara manual.');
  const brief = [
    doc?.filename,
    ...answers.map(row => [row.question, row.answer,
      ...row.sources.map(s => `[p. ${s.page}] ${s.text}`)].join('\n')),
    due && `${deadline} — ${start.replace('T', ' ')} + ${amount} ${unit === 'days' ? t('days', 'hari') : t('hours', 'jam')} = ${due}\n${caveat}`,
    tasks.map((task, i) => (checked[i] ? '[x] ' : '[ ] ') + task).join('\n'),
  ].filter(Boolean).join('\n\n');

  function reset() {
    setDoc(null); setFile(null); setAnswers([]); setError(0); setQuestion('');
    setChecked([]); setStart(''); setAmount(''); setUnit('days'); setPreview('');
  }

  function upload() {
    if (!file) return;
    lab.run(async () => {
      const data = new FormData();
      data.set('file', file);
      const response = await post('/api/upload', data);
      setDoc(uploadResult.parse(await response.json()).document);
      setFile(null);
    }, false);
  }

  function ask(e: React.FormEvent) {
    e.preventDefault();
    if (!doc || !question.trim()) return;
    lab.run(async () => {
      setPreview('');
      try {
        const response = await post('/api/chat', { documentId: doc.id, question, language, includeSources: true });
        const answer = await readAnswer(response, setPreview);
        setAnswers(prev => [...prev, { question, ...answer }]);
        setQuestion('');
      } finally {
        setPreview('');
      }
    });
  }

  return <Lab lab={lab} title={t('Supplier terms', 'Kontrak pemasok')} note={t(
    'Gemini processes PDF text and questions. Use a non-confidential document. Check each clause in the original before acting.',
    'Isi PDF dan pertanyaan dikirim ke Gemini. Gunakan dokumen tanpa data rahasia. Periksa setiap ketentuan di dokumen asli.'
  )}>
    <section className="panel">
      <h2><FileSearch aria-hidden />{t('Agreement', 'Perjanjian')}</h2>
      {!doc ? <>
        <UploadField lab={lab} file={file} onChange={setFile} maxBytes={maxBytes} />
        <small>{t('Extracted text and embeddings expire after', 'Teks dan vektor kedaluwarsa setelah')} {ttlMinutes} {t('minutes. Cleanup runs on later uploads.', 'menit. Pembersihan dilakukan saat ada unggahan berikutnya.')}</small>
        <button className="primary" type="button" disabled={!file || busy} onClick={upload}>
          {busy ? t('Reading PDF…', 'Membaca PDF…') : t('Read agreement', 'Baca kontrak')} <ArrowRight size={18} aria-hidden />
        </button>
      </> : <>
        <div className="row">
          <strong role="status">{doc.filename}</strong>
          <button className="plain" type="button" disabled={busy} onClick={() => {
            if (!answers.length || confirm(t('Clear this brief and choose another PDF?', 'Hapus ringkasan ini dan pilih PDF lain?'))) reset();
          }}><RotateCcw size={16} aria-hidden /> {t('Start over', 'Mulai ulang')}</button>
        </div>
        <div className="actions">
          {presets.map(([name, prompt]) => <button type="button" key={name} disabled={busy} aria-pressed={question === prompt}
            onClick={() => setQuestion(prompt)}>{name}</button>)}
        </div>
        <form className="stack" onSubmit={ask}>
          <label>{t('Ask about this document', 'Tanyakan isi dokumen')}
            <textarea rows={3} required disabled={busy} maxLength={2000} value={question} onChange={e => setQuestion(e.target.value)}
              placeholder={t('Choose a topic or write a question…', 'Pilih topik atau tulis pertanyaan…')} />
          </label>
          <button className="primary" disabled={busy || !question.trim()}>
            {busy ? t('Checking clauses…', 'Memeriksa klausul…') : t('Find answer', 'Cari jawaban')} <ArrowRight size={18} aria-hidden />
          </button>
        </form>
      </>}
      <Message lab={lab} invalid={t('Check PDF size and make sure text can be selected.', 'Periksa ukuran PDF dan pastikan teks dapat disalin.')} />
      {doc && <details className="calculator">
        <summary>{t('Calculate a deadline', 'Hitung tenggat')}</summary>
        <div className="stack">
          <p>{t('Enter the start and interval from a verified clause.', 'Masukkan waktu mulai dan jangka waktu dari klausul yang telah diperiksa.')}</p>
          <label>{t('Start date and time', 'Tanggal dan waktu mulai')}
            <input type="datetime-local" value={start} onChange={e => setStart(e.target.value)} />
          </label>
          <div className="interval">
            <label>{t('Interval', 'Jangka waktu')}
              <input type="number" min={1} max={9999} value={amount} onChange={e => setAmount(e.target.value)} />
            </label>
            <label>{t('Unit', 'Satuan')}
              <select value={unit} onChange={e => setUnit(e.target.value === 'days' ? 'days' : 'hours')}>
                <option value="days">{t('Days', 'Hari')}</option><option value="hours">{t('Hours', 'Jam')}</option>
              </select>
            </label>
          </div>
          <output>{deadline} · {due || '—'}</output><small>{caveat}</small>
        </div>
      </details>}
    </section>
    <section className="panel" id="output" tabIndex={-1} aria-labelledby="brief">
      <h2 id="brief"><ClipboardCheck aria-hidden />{t('Session brief', 'Ringkasan sesi')}</h2>
      {preview ? <div className="stack">
        <small>{t('Draft · Checking page references…', 'Draf · Memeriksa halaman rujukan…')}</small>
        <p className="answer">{preview}</p>
      </div> : answers.length === 0 && <Empty lab={lab}>{doc
        ? t('Choose a topic or ask your own question.', 'Pilih topik atau tulis pertanyaan sendiri.')
        : t('Upload a PDF to check delivery, damage claims, payments and warranty terms.', 'Unggah PDF untuk memeriksa pengiriman, klaim kerusakan, pembayaran, dan garansi.')}</Empty>}
      {answers.slice().reverse().map((row, i) => <article className="stack response" key={answers.length - i}>
        <h3>{row.question}</h3>
        <p className={row.sources.length ? 'answer' : 'warning'} role={i === 0 ? 'status' : undefined}>{row.answer}</p>
        {row.sources.map(source => <details key={source.index}>
          <summary>{t('View excerpt', 'Lihat kutipan')} · {t('Page', 'Halaman')} {source.page} · #{source.index}</summary>
          <blockquote>{source.text}</blockquote>
        </details>)}
      </article>)}
      {answers.length > 0 && <>
        <div>
          <h3>{t('Next steps', 'Langkah berikutnya')}</h3>
          {tasks.map((task, i) => <label key={i} className="check">
            <input type="checkbox" checked={!!checked[i]} onChange={() => setChecked(prev => tasks.map((_, j) => i === j ? !prev[j] : !!prev[j]))} />
            {task}
          </label>)}
        </div>
        {due && <strong>{deadline} · {due}</strong>}
        <Export text={brief} file="supplier-brief" t={t} />
      </>}
    </section>
  </Lab>;
}
