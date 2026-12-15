import { Check, Upload, useDropzone } from '@/lib/ui';
import type { LabState } from './Lab';

export function UploadField({ lab, file, onChange, image = false, maxBytes = 10 * 1024 * 1024 }: {
  lab: LabState; file: File | null; onChange: (file: File | null) => void; image?: boolean; maxBytes?: number;
}) {
  const { t, busy, setError } = lab;
  const accept: Record<string, string[]> = image
    ? { 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'], 'image/webp': ['.webp'], 'image/gif': ['.gif'] }
    : { 'application/pdf': ['.pdf'] };
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept, multiple: false, minSize: 1, maxSize: maxBytes, disabled: busy,
    onDrop: ([selected], rejected) => {
      if (!selected || rejected.length) {
        setError(413);
        return;
      }
      setError(0);
      onChange(selected);
    },
  });
  const label = file ? t('Choose another file', 'Pilih berkas lain') : t('Drop a file or browse', 'Tarik berkas atau pilih');
  return <>
    <input {...getInputProps({ 'aria-label': label })} hidden />
    <div className={'drop' + (isDragActive ? ' active' : '')} {...getRootProps({ role: 'button', 'aria-label': label, 'aria-disabled': busy })}>
      {file ? <Check aria-hidden /> : <Upload aria-hidden />}
      {file && <strong>{file.name}</strong>}
      <span>{label}</span>
      <small>{image ? 'JPG, PNG, WebP, GIF' : t('Text PDF', 'PDF berisi teks')} · {t('up to', 'maks.')} {Math.round(maxBytes / 1024 / 1024 * 10) / 10} MB</small>
    </div>
  </>;
}
