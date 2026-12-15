'use client';

import {
  ArrowLeft, ArrowUpRight, Copy, Download, Globe, LoaderCircle,
  useEffect, useState,
} from '@/lib/ui';

const site = (process.env.NEXT_PUBLIC_LARAVEL_API_URL || '').replace(/\/+$/, '');
type Language = 'en' | 'id';
type Translate = (en: string, id: string) => string;

export function useLab() {
  const [language, setLanguage] = useState<Language>('en');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(0);
  const t: Translate = (en, id) => language === 'id' ? id : en;

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setLanguage(params.get('lang') === 'id' ? 'id' : 'en');
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function switchLanguage() {
    const next = language === 'id' ? 'en' : 'id';
    const url = new URL(location.href);
    url.searchParams.set('lang', next);
    history.replaceState(history.state, '', url);
    setLanguage(next);
  }

  async function run(request: () => Promise<void>, focusResult = true) {
    if (busy) return;
    setBusy(true);
    setError(0);
    try {
      await request();
      const output = document.getElementById('output');
      if (focusResult && output && matchMedia('(max-width: 840px)').matches) {
        output.focus({ preventScroll: true });
        output.scrollIntoView({ block: 'start' });
      }
    } catch (reason) {
      setError(reason instanceof Response ? reason.status : 500);
    } finally {
      setBusy(false);
    }
  }

  return { t, language, switchLanguage, busy, run, error, setError };
}

export async function post(url: string, body: FormData | object) {
  const response = await fetch(url, {
    method: 'POST',
    cache: 'no-store',
    signal: AbortSignal.timeout(120000),
    ...(body instanceof FormData ? { body } : {
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }),
  });
  if (!response.ok) throw response;
  return response;
}

function Session({ t }: { t: Translate }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    // Display only. Laravel still verifies every live request.
    const until = Number(new URLSearchParams(location.search).get('until'));
    if (!Number.isSafeInteger(until) || until < 1) return;
    const tick = () => {
      const remaining = until - Math.floor(Date.now() / 1000);
      setLeft(Math.max(0, remaining));
      if (remaining <= 0) clearInterval(timer);
    };
    const timer = setInterval(tick, 1000);
    tick();
    return () => clearInterval(timer);
  }, []);
  if (left === null) return <span>AI Lab</span>;
  return left === 0
    ? <span role="status"><a className="expired" href={site + '/ai-lab'}>{t('Session ended · Return to Lab', 'Sesi berakhir · Kembali ke Lab')}</a></span>
    : <span className="time" role="timer">{t('Time left', 'Sisa waktu')} {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>;
}

export type LabState = ReturnType<typeof useLab>;

export function Lab({ lab, title, note, children }: {
  lab: LabState; title: string; note: string; children: React.ReactNode;
}) {
  const { t, language, switchLanguage, busy } = lab;
  return <>
    <a className="skip" href="#main">{t('Skip to content', 'Lanjut ke konten')}</a>
    <header className="top">
      <a className="brand" href={site + '/'}>
        <span className="mark" aria-hidden />
        Ichsan Dwi Nugraha
      </a>
      <Session t={t} />
      <button className="plain" type="button" disabled={busy} onClick={switchLanguage}
        aria-label={t('EN · Switch to Indonesian', 'ID · Ganti ke bahasa Inggris')}>
        <Globe size={17} aria-hidden /> {language.toUpperCase()}
      </button>
    </header>
    <main id="main">
      <a className="back" href={site + '/ai-lab'}><ArrowLeft size={18} aria-hidden /> AI Lab</a>
      <div className="intro">
        <div><div className="eyebrow">{t('Live session', 'Sesi langsung')} · Gemini</div><h1>{title}</h1></div>
        <p role="note">{note}</p>
      </div>
      <div className="workspace">{children}</div>
    </main>
    <footer>
      <span>{t('Save your work before closing this tab.', 'Simpan hasil sebelum menutup tab ini.')}</span>
      <a href={site + '/contact#from-ai-lab'} target="_blank" rel="noopener noreferrer">{t('Discuss a similar tool', 'Bahas alat serupa')} <ArrowUpRight size={18} aria-hidden /></a>
    </footer>
  </>;
}

export function Message({ lab, invalid }: { lab: LabState; invalid: string }) {
  const { error, t } = lab;
  if (!error) return null;
  const message: Record<number, string> = {
    400: invalid,
    401: t('Session ended. Save your work and return to AI Lab for access.', 'Sesi berakhir. Simpan hasil dan kembali ke AI Lab untuk meminta akses.'),
    404: t('Document expired. Upload it again.', 'Dokumen kedaluwarsa. Unggah ulang.'),
    413: t('Choose one file in a supported format. If the upload fails, try a smaller file.', 'Pilih satu berkas dengan format yang didukung. Jika unggahan gagal, coba berkas yang lebih kecil.'),
    429: t('Request limit reached. Wait before trying again.', 'Batas permintaan tercapai. Tunggu sebelum mencoba lagi.'),
  };
  return <p className="warning" role="alert">{message[error] || t('Unable to finish. Please try again.', 'Proses gagal. Silakan coba lagi.')}</p>;
}

export function Empty({ lab, children }: { lab: LabState; children: React.ReactNode }) {
  const { busy, t } = lab;
  return <div className="empty" role="status">
    {busy && <LoaderCircle className="spinner" aria-hidden />}
    <h3>{busy ? t('Working on it…', 'Sedang memproses…') : t('Ready when you are', 'Siap saat Anda mulai')}</h3>
    <p>{children}</p>
  </div>;
}

export function Export({ text, file, csv, t }: { text: string; file: string; csv?: string; t: Translate }) {
  const [status, setStatus] = useState('');
  useEffect(() => { setStatus(''); }, [text]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  }
  function download() {
    const blob = new Blob([csv ? '\ufeff' + csv : text], { type: csv ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = file + (csv ? '.csv' : '.txt');
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return <div className="exports">
    <div className="actions">
      <button type="button" onClick={copy}><Copy size={17} aria-hidden />{t('Copy', 'Salin')}</button>
      <button type="button" onClick={download}><Download size={17} aria-hidden />{t('Download', 'Unduh')} {csv ? 'CSV' : 'TXT'}</button>
      <span role="status">{status === 'copied' && t('Copied', 'Tersalin')}</span>
    </div>
    {status === 'manual' && <label>{t('Copy this text manually', 'Salin teks ini secara manual')}<textarea autoFocus readOnly onFocus={e => e.target.select()} value={text} /></label>}
  </div>;
}
