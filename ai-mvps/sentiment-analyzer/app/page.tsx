'use client';

import { useState } from 'react';
import { ChartColumn, MessagesSquare } from 'lucide-react';
import { Empty, Lab, Message, post, useLab } from '../../shared/Lab';
import { analyzeApiResponseSchema, matchesInput, splitReviews, type AnalyzeApiResponse } from '@/lib/schemas';
import TextInput from '@/components/TextInput';
import ResultsDashboard from '@/components/ResultsDashboard';

export default function Home() {
  const lab = useLab();
  const { t, language, busy } = lab;
  const [text, setText] = useState('');
  const [result, setResult] = useState<AnalyzeApiResponse | null>(null);
  const lines = splitReviews(text);

  function analyze() {
    lab.run(async () => {
      const response = await post('/api/analyze', { text, language });
      const data = analyzeApiResponseSchema.parse(await response.json());
      if (!matchesInput(data, lines)) throw new Error('Missing review');
      setResult(data);
    });
  }

  return <Lab lab={lab} title={t('Customer feedback', 'Ulasan pelanggan')} note={t(
    'Gemini processes the submitted reviews. Remove names and order numbers. Check every reply before sending it.',
    'Teks dikirim untuk diproses AI Gemini. Hapus nama dan nomor pesanan. Periksa setiap balasan sebelum mengirimnya.'
  )}>
    <section className="panel">
      <h2><MessagesSquare aria-hidden />{t('Customer reviews', 'Ulasan pelanggan')}</h2>
      <TextInput lab={lab} text={text} count={lines.length} onChange={value => {
        setText(value); setResult(null); lab.setError(0);
      }} analyze={analyze} />
      <Message lab={lab} invalid={t('Check the number and length of reviews.', 'Periksa jumlah dan panjang ulasan.')} />
    </section>
    <section className="panel" id="output" tabIndex={-1} aria-labelledby="plan" aria-busy={busy}>
      <h2 id="plan"><ChartColumn aria-hidden />{t('Action plan', 'Rencana tindakan')}</h2>
      {result ? <ResultsDashboard key={result.analyzedAt} result={result} lines={lines} t={t} />
        : <Empty lab={lab}>{t('See recurring issues, prioritize negative feedback and edit a reply for each review.',
          'Temukan masalah berulang, prioritaskan keluhan, dan ubah balasan untuk setiap ulasan.')}</Empty>}
    </section>
  </Lab>;
}
