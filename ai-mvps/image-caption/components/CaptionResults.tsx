import { Export, type LabState } from '../../shared/Lab';
import type { CaptionResponse } from '@/lib/schemas';

export default function CaptionResults({ result, channelName, update, t }: {
  result: CaptionResponse; channelName: string; update: (draft: CaptionResponse) => void; t: LabState['t'];
}) {
  const fields = {
    title: t('Title', 'Judul'),
    caption: t('Description', 'Deskripsi'),
    altText: t('Alt text', 'Teks alternatif'),
    tags: t('Search tags', 'Tag pencarian'),
  };
  const details = [
    [t('Categories', 'Kategori'), result.categories.join(', ')],
    [t('Objects', 'Objek'), result.objects.join(', ')],
    [t('Colors', 'Warna'), result.colors.join(', ')],
    [t('Mood', 'Suasana'), result.mood],
  ];
  const check = t('Verify before publishing', 'Periksa sebelum terbit');
  const text = [channelName, result.title, result.caption, fields.altText + ' — ' + result.altText,
    fields.tags + ' — ' + result.tags.map(tag => tag.trim()).filter(Boolean).join(', '), check + '\n' + result.verify.map(item => '• ' + item).join('\n'),
    ...details.map(row => row.join(' — '))].join('\n\n');

  return <>
    <small role="status">{channelName} · {t('Edit before exporting', 'Ubah sebelum mengekspor')}</small>
    <label>{fields.title}
      <input maxLength={200} value={result.title} onChange={e => update({ ...result, title: e.target.value })} />
    </label>
    {(['caption', 'altText'] as const).map(key => <label key={key}>{fields[key]}
      <textarea rows={key === 'caption' ? 5 : 3} maxLength={key === 'caption' ? 2000 : 320} value={result[key]}
        onChange={e => update({ ...result, [key]: e.target.value })} />
    </label>)}
    <label>{fields.tags}
      <input maxLength={500} value={result.tags.join(',')} onChange={e => update({ ...result, tags: e.target.value.split(',') })} />
    </label>
    <aside className="warning" role="note"><strong>{check}</strong><ul>{result.verify.map((item, i) => <li key={i}>{item}</li>)}</ul></aside>
    <details>
      <summary>{t('Visual details', 'Detail visual')}</summary>
      {details.map(([label, value]) => <p key={label}><strong>{label}</strong> · {value || '—'}</p>)}
    </details>
    <Export text={text} file={'listing-' + result.channel} t={t} />
  </>;
}
