import { ArrowRight, RotateCcw } from 'lucide-react';
import { MAX_REVIEWS } from '@/lib/schemas';
import type { LabState } from '../../shared/Lab';

export default function TextInput({ lab, text, count, onChange, analyze }: {
  lab: LabState; text: string; count: number; onChange: (value: string) => void; analyze: () => void;
}) {
  const { t, busy } = lab;
  const example = t(
    'The glaze on this mug is beautiful.\nBoth handles arrived chipped. The box had no padding.\nMy gift arrived two days late.\nQuick response from support, thank you!\nThe box was crushed. Please add padding.',
    'Glasir cangkir ini indah sekali.\nKedua gagang retak saat diterima. Kardusnya tanpa pelindung.\nHadiah saya terlambat dua hari.\nLayanan pelanggan cepat menanggapi, terima kasih!\nKardus penyok. Tolong tambah pelindung.'
  );
  const tooMany = count > MAX_REVIEWS;
  return <>
    <label>{t('One review per line', 'Satu ulasan per baris')}
      <textarea value={text} maxLength={5000} rows={10} disabled={busy} aria-describedby="limit"
        aria-invalid={tooMany} onChange={e => onChange(e.target.value)}
        placeholder={t('Paste customer feedback…', 'Tempel ulasan pelanggan…')} />
    </label>
    <div className="row">
      <small id="limit">{count} / {MAX_REVIEWS} {t('reviews', 'ulasan')} · {text.length} / 5,000</small>
      {text ? <button className="plain" disabled={busy} type="button" onClick={() => onChange('')}>
        <RotateCcw size={16} aria-hidden />{t('Clear', 'Hapus')}
      </button> : <button className="plain" type="button" onClick={() => onChange(example)}>{t('Try Lagoon reviews', 'Coba contoh Lagoon')}</button>}
    </div>
    {tooMany && <p role="alert" className="warning">{t('Remove extra lines before analyzing.', 'Kurangi jumlah baris sebelum menganalisis.')}</p>}
    <button type="button" className="primary" disabled={busy || !count || tooMany} onClick={analyze}>
      {busy ? t('Analyzing…', 'Menganalisis…') : t('Analyze reviews', 'Analisis ulasan')}<ArrowRight aria-hidden size={18} />
    </button>
  </>;
}
