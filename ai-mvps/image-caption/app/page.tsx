'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { ArrowRight, ClipboardCheck, RotateCcw, ScanLine } from 'lucide-react';
import { Empty, Lab, Message, post, useLab } from '../../shared/Lab';
import { UploadField } from '../../shared/UploadField';
import { CaptionResponseSchema, ChannelSchema, type Channel, type CaptionResponse } from '@/lib/schemas';
import CaptionResults from '@/components/CaptionResults';

export default function Home() {
  const lab = useLab();
  const { t, busy, language, setError } = lab;
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [channel, setChannel] = useState<Channel>('storefront');
  const [drafts, setDrafts] = useState<Partial<Record<Channel, CaptionResponse>>>({});
  const result = drafts[channel];
  const channels = {
    storefront: t('Storefront', 'Toko daring'),
    social: t('Social post', 'Media sosial'),
    marketplace: 'Marketplace',
  };

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function selectFile(next: File | null) {
    setFile(next);
    setPreview('');
    setDrafts({});
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    lab.run(async () => {
      const data = new FormData();
      data.set('file', file);
      data.set('language', language);
      data.set('channel', channel);
      const response = await post('/api/caption', data);
      const draft = CaptionResponseSchema.parse(await response.json());
      setDrafts(prev => ({ ...prev, [channel]: draft }));
    });
  }

  return <Lab lab={lab} title={t('Product listing', 'Deskripsi produk')} note={t(
    'Gemini processes the photo when you submit. Use a public product image. Check product claims with your supplier.',
    'Gemini memproses foto saat Anda mengirimnya. Gunakan foto produk publik. Periksa klaim produk dengan pemasok.'
  )}>
    <form className="panel" onSubmit={submit}>
      <h2><ScanLine aria-hidden />{t('Product photo', 'Foto produk')}</h2>
      <div className="stack">
        <strong id="channels">{t('Sales channel', 'Kanal penjualan')}</strong>
        <div className="actions" role="group" aria-labelledby="channels">
          {ChannelSchema.options.map(key => <button type="button" key={key} disabled={busy}
            aria-pressed={channel === key} onClick={() => { setChannel(key); setError(0); }}>
            {channels[key]}
          </button>)}
        </div>
      </div>
      {preview && <Image className="preview" unoptimized src={preview} width={600} height={400}
        alt={t('Selected product photo', 'Foto produk yang dipilih')} />}
      <UploadField lab={lab} file={file} image onChange={selectFile} />
      <Message lab={lab} invalid={t('Use a valid image with a matching extension.', 'Gunakan gambar dengan format dan ekstensi yang sesuai.')} />
      <button className="primary" disabled={!file || busy}>
        {busy ? t('Writing…', 'Menulis…') : result ? t('Regenerate this draft', 'Buat ulang draf ini') : t('Create listing', 'Buat deskripsi')}
        <ArrowRight size={18} aria-hidden />
      </button>
      {file && <>
        <small>{t('Switch channels to keep separate drafts. A new photo clears all drafts.', 'Pilih kanal lain untuk menyimpan draf terpisah. Foto baru menghapus semua draf.')}</small>
        <button className="plain" disabled={busy} type="button" onClick={() => {
          selectFile(null); setError(0); setChannel('storefront');
        }}><RotateCcw size={16} aria-hidden />{t('Start over', 'Mulai ulang')}</button>
      </>}
    </form>
    <section className="panel" id="output" tabIndex={-1} aria-labelledby="draft" aria-busy={busy}>
      <h2 id="draft"><ClipboardCheck aria-hidden />{t('Listing draft', 'Draf produk')}</h2>
      {result && !busy ? <CaptionResults result={result} t={t} channelName={channels[channel]}
        update={draft => setDrafts(prev => ({ ...prev, [channel]: draft }))} />
        : <Empty lab={lab}>{t('Create editable product copy, search tags and alt text for the selected channel.',
          'Buat deskripsi produk, tag pencarian, dan teks alternatif yang dapat diubah untuk kanal pilihan.')}</Empty>}
    </section>
  </Lab>;
}
