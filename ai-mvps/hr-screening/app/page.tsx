'use client';

import { useState } from 'react';
import { ArrowRight, ClipboardList, Files, RotateCcw } from 'lucide-react';
import { Empty, Lab, Message, post, useLab } from '../../shared/Lab';
import { UploadField } from '../../shared/UploadField';
import { screeningApiResponseSchema, type ScreeningApiResponse } from '@/lib/schemas';
import ScreeningResults from '@/components/ScreeningResults';

export default function Home() {
  const lab = useLab();
  const { t, language, busy, setError } = lab;
  const [job, setJob] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ScreeningApiResponse | null>(null);
  const example = t(
    'Retail support associate at Lagoon\n• Resolve damaged orders and returns.\n• Document customer issues in a ticketing system.\n• Coordinate replacements with the warehouse.',
    'Staf layanan pelanggan Lagoon\n• Tangani barang rusak dan retur.\n• Catat keluhan di sistem tiket.\n• Koordinasikan penggantian dengan gudang.'
  );

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !job.trim()) return;
    lab.run(async () => {
      const form = new FormData();
      form.set('file', file);
      form.set('jobDescription', job);
      form.set('language', language);
      const response = await post('/api/screen', form);
      setResult(screeningApiResponseSchema.parse(await response.json()));
    });
  }

  return <Lab lab={lab} title={t('Interview prep', 'Persiapan wawancara')} note={t(
    'Gemini processes the résumé and job description. Use fictional or anonymized data. Interviewers check the evidence and make all hiring decisions.',
    'Isi resume dan deskripsi pekerjaan dikirim ke Gemini. Gunakan data fiktif atau anonim. Pewawancara memeriksa bukti dan mengambil keputusan rekrutmen.'
  )}>
    <form className="panel" onSubmit={submit}>
      <h2><Files aria-hidden />{t('Role and résumé', 'Posisi dan CV')}</h2>
      <div>
        <label>{t('Job description', 'Deskripsi pekerjaan')}
          <textarea required rows={6} maxLength={20000} disabled={busy} value={job} onChange={e => {
            setJob(e.target.value); setResult(null); setError(0);
          }} placeholder={t('Paste job duties and requirements…', 'Tempel tugas dan persyaratan…')} />
        </label>
        <div className="row">
          <small>{job.length} / 20,000</small>
          {!job && <button className="plain" type="button" onClick={() => setJob(example)}>{t('Use Lagoon role', 'Gunakan posisi Lagoon')}</button>}
        </div>
      </div>
      <div className="stack">
        <strong>{t('Anonymized résumé', 'CV anonim')}</strong>
        <UploadField lab={lab} file={file} onChange={next => { setFile(next); setResult(null); }} />
        <small>{t('Use a searchable PDF with 50–50,000 characters.', 'Gunakan PDF berisi 50–50.000 karakter yang bisa disalin.')}</small>
      </div>
      <Message lab={lab} invalid={t('Check the role and PDF text length.', 'Periksa posisi dan panjang teks PDF.')} />
      <button className="primary" disabled={busy || !job.trim() || !file}>
        {busy ? t('Preparing…', 'Menyiapkan…') : t('Prepare interview', 'Siapkan wawancara')} <ArrowRight size={18} aria-hidden />
      </button>
      {(file || job) && <button className="plain" type="button" disabled={busy} onClick={() => {
        setJob(''); setFile(null); setResult(null); setError(0);
      }}><RotateCcw size={16} aria-hidden /> {t('Start over', 'Mulai ulang')}</button>}
    </form>
    <section className="panel" id="output" tabIndex={-1} aria-labelledby="sheet" aria-busy={busy}>
      <h2 id="sheet"><ClipboardList aria-hidden /> {t('Interview worksheet', 'Panduan wawancara')}</h2>
      {result ? <ScreeningResults key={result.screenedAt} result={result} t={t} />
        : <Empty lab={lab}>{t('Check each job criterion against résumé excerpts, then pick questions for the interview.',
          'Periksa setiap kriteria berdasarkan kutipan CV, lalu pilih pertanyaan wawancara.')}</Empty>}
    </section>
  </Lab>;
}
