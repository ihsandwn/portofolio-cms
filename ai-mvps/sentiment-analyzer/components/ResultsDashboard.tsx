import { useState } from 'react';
import { Export, type LabState } from '../../shared/Lab';
import { csvCell, sentiments, topics, type SentimentResult } from '@/lib/schemas';

export default function ResultsDashboard({ result, lines, t }: {
  result: SentimentResult; lines: string[]; t: LabState['t'];
}) {
  const [topic, setTopic] = useState('');
  const [sentiment, setSentiment] = useState('');
  const [edits, setEdits] = useState<Record<number, string>>({});
  const labels = {
    Positive: t('Positive', 'Positif'), Negative: t('Negative', 'Negatif'), Neutral: t('Neutral', 'Netral'),
    Delivery: t('Delivery', 'Pengiriman'), Packaging: t('Packaging', 'Kemasan'), Price: t('Price', 'Harga'),
    Product: t('Product', 'Produk'), Service: t('Service', 'Layanan'), Other: t('Other', 'Lainnya'),
  };
  const emotions = {
    joy: t('Joy', 'Senang'), sadness: t('Sadness', 'Sedih'), anger: t('Anger', 'Marah'),
    fear: t('Fear', 'Takut'), surprise: t('Surprise', 'Terkejut'),
  };
  const counts = topics.map(key => {
    const matches = result.reviews.filter(row => row.topic === key);
    return { key, total: matches.length, complaints: matches.filter(row => row.sentiment === 'Negative').length };
  }).filter(row => row.total).sort((a, b) => b.complaints - a.complaints || b.total - a.total);
  const rows = result.reviews.filter(row =>
    (!topic || row.topic === topic) && (!sentiment || row.sentiment === sentiment)
  ).sort((a, b) => sentiments.indexOf(b.sentiment) - sentiments.indexOf(a.sentiment) || a.id - b.id);
  const action = t('Next step', 'Langkah berikutnya');
  const reply = t('Reply draft', 'Draf balasan');
  const header = ['ID', t('Review', 'Ulasan'), t('Topic', 'Topik'), t('Sentiment', 'Sentimen'), action, reply];
  const values = rows.map(row => [String(row.id), lines[row.id - 1], labels[row.topic], labels[row.sentiment], row.action, edits[row.id] ?? row.reply]);
  const csv = [header, ...values].map(row => row.map(csvCell).join(',')).join('\r\n');
  const text = values.map(row => row.map((value, i) => header[i] + ' — ' + value).join('\n')).join('\n\n');

  return <>
    <div className="distribution">
      {sentiments.map(key => <div key={key}>
        <strong>{result.reviews.filter(row => row.sentiment === key).length}</strong>{labels[key]}
      </div>)}
    </div>
    <p role="status">{result.explanation}</p>
    <details>
      <summary>{t('Model estimates', 'Perkiraan model')} · {labels[result.sentiment]}</summary>
      <p>{t('Confidence', 'Keyakinan')} · {result.confidence}%</p>
      {Object.entries(emotions).map(([key, label]) => {
        const value = result.emotions[key as keyof typeof emotions];
        return <label className="emotion" key={key}>{label} <meter value={value} max={100} /> {value}%</label>;
      })}
    </details>
    <div className="stack">
      <h3>{t('Topics by complaint count', 'Topik menurut jumlah keluhan')}</h3>
      {counts.map(({ key, total, complaints }) => <div key={key} className="row">
        <strong>{labels[key]}</strong>
        <small>{complaints} {t('negative of', 'negatif dari')} {total}</small>
      </div>)}
    </div>
    <div className="filters">
      <label>{t('Topic', 'Topik')}
        <select value={topic} onChange={e => setTopic(e.target.value)}>
          <option value="">{t('All topics', 'Semua topik')}</option>
          {counts.map(({ key }) => <option key={key} value={key}>{labels[key]}</option>)}
        </select>
      </label>
      <label>{t('Sentiment', 'Sentimen')}
        <select value={sentiment} onChange={e => setSentiment(e.target.value)}>
          <option value="">{t('All', 'Semua')}</option>
          {sentiments.map(key => <option key={key} value={key}>{labels[key]}</option>)}
        </select>
      </label>
    </div>
    <small role="status">{rows.length} / {result.reviews.length} · {t('Export includes visible reviews only.', 'Hanya ulasan yang tampil yang diekspor.')}</small>
    {rows.length === 0 && <p>{t('No reviews match. Change a filter.', 'Tidak ada ulasan yang cocok. Ubah filter.')}</p>}
    {rows.length > 0 && <Export text={text} csv={csv} file="customer-feedback" t={t} />}
    {rows.map(row => <article key={row.id} className="stack feedback">
      <h3>#{row.id} · {labels[row.topic]} · {labels[row.sentiment]}</h3>
      <blockquote>{lines[row.id - 1]}</blockquote>
      <p><strong>{action}</strong> · {row.action}</p>
      <label>{reply} #{row.id}
        <textarea rows={3} maxLength={1200} value={edits[row.id] ?? row.reply}
          onChange={e => setEdits({ ...edits, [row.id]: e.target.value })} />
      </label>
    </article>)}
  </>;
}
