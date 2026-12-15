import { useState } from 'react';
import { Export, type LabState } from '../../shared/Lab';
import type { ScreeningApiResponse } from '@/lib/schemas';

export default function ScreeningResults({ result, t }: { result: ScreeningApiResponse; t: LabState['t'] }) {
  const [selected, setSelected] = useState(result.criteria.map(() => true));
  const evidence = t('Résumé evidence', 'Bukti di CV');
  const gap = t('To clarify', 'Perlu diklarifikasi');
  const question = t('Interview question', 'Pertanyaan wawancara');
  const unknown = t('No matching excerpt found. Ask for an example.', 'Kutipan terkait belum ditemukan. Minta contoh.');
  const guidance = t('Verify every quote in the original PDF. Missing evidence leaves a question open.',
    'Periksa tiap kutipan di PDF asli. Jika bukti belum ada, tanyakan saat wawancara.');
  const text = [t('Interview worksheet', 'Panduan wawancara'), guidance, ...result.criteria.map((row, i) => [
    `${i + 1}. ${row.criterion}`,
    `${evidence} — ${row.evidence || unknown}`,
    row.gap && `${gap} — ${row.gap}`,
    selected[i] && `${question} — ${row.question}`,
  ].filter(Boolean).join('\n'))].join('\n\n');

  return <>
    <p role="status">{guidance}</p>
    {result.criteria.map((row, i) => <article className="stack criterion" key={row.criterion}>
      <h3>{i + 1}. {row.criterion}</h3>
      <strong>{evidence}</strong>
      {row.evidence ? <blockquote>{row.evidence}</blockquote> : <p className="warning">{unknown}</p>}
      {row.gap && <p><strong>{gap}</strong> · {row.gap}</p>}
      <label className="check">
        <input type="checkbox" checked={selected[i]} onChange={() => setSelected(prev => prev.map((value, j) => j === i ? !value : value))} />
        <span><strong>{question}</strong><br />{row.question}</span>
      </label>
    </article>)}
    <small>{t('Only checked questions appear in the export.', 'Hanya pertanyaan yang dicentang yang disertakan saat ekspor.')}</small>
    <Export text={text} file="interview-worksheet" t={t} />
  </>;
}
