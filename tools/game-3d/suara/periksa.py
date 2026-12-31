# Mendengarkan semua rekaman dengan Whisper dan membandingkannya dengan teks yang seharusnya.
# Pakai: python periksa.py <model whisper> <kalimat.json> <folder rekaman> <nilai.json> <ulang.json>
# nilai.json menyimpan nilai tiap rekaman, jadi hanya rekaman baru yang didengarkan. ulang.json berisi kalimat yang belum lolos.
import sys, os, re, json, glob, hashlib, difflib, numpy as np, soundfile as sf
from concurrent.futures import ThreadPoolExecutor
from faster_whisper import WhisperModel
from nada import UCAP
model, daftar, folder, fnilai, fulang = sys.argv[1:6]; LOLOS = .9
kode = lambda t: hashlib.md5(t.encode()).hexdigest()[:10]; ANGKA = {'1':'satu','2':'dua','3':'tiga','6':'enam'}
huruf = lambda t: re.sub('[^a-z]', '', re.sub(r'\d', lambda m: ANGKA.get(m[0], ''), t.lower()))
# Bunyi c yang dibaca k ("kari", "terkapai") nyaris tidak mengurangi kemiripan, padahal jelas salah. Jadi dihukum sendiri.
def mirip(t, h):
  a, b = huruf(UCAP.get(t, t)), huruf(h); return round(difflib.SequenceMatcher(None, a, b).ratio() - .3 * max(0, a.count('c') - b.count('c')), 2)
semua = {t for isi in json.load(open(daftar, encoding='utf8')).values() for t, _ in isi}
nilai = json.load(open(fnilai, encoding='utf8')) if os.path.exists(fnilai) else {}
m = WhisperModel(model, device='cpu', compute_type='int8', cpu_threads=4, num_workers=3)
def dengar(x):
  t, f = x; w, sr = sf.read(f, dtype='float32'); n = int(len(w) * 16000 / sr); w = np.interp(np.arange(n) * sr / 16000, np.arange(len(w)), w).astype(np.float32); w = np.concatenate([np.zeros(8000, np.float32), w, np.zeros(12000, np.float32)])
  h = ' '.join(s.text for s in m.transcribe(w, language='id', beam_size=5, condition_on_previous_text=False)[0]).strip()
  return os.path.basename(f), t, h, mirip(t, h)
antre = [(t, f) for t in semua for f in glob.glob(f'{folder}/{kode(t)}-*.wav') if os.path.basename(f) not in nilai]
with ThreadPoolExecutor(3) as p:
  for f, t, h, v in p.map(dengar, antre): nilai[f] = [t, h, v]
json.dump(nilai, open(fnilai, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
for v in nilai.values(): v[2] = mirip(v[0], v[1])
baik = {}
for t, h, v in nilai.values():
  if v >= baik.get(t, (0, ''))[0]: baik[t] = (v, h)
gagal = [t for t in semua if t in baik and baik[t][0] < LOLOS]; json.dump(gagal, open(fulang, 'w', encoding='utf8'), ensure_ascii=False)
print(f'didengar {len(antre)}, ada rekaman {len(baik)}/{len(semua)}, belum lolos {len(gagal)}')
for t in sorted(gagal, key=lambda t: baik[t][0]): print(baik[t][0], '|', t, '->', baik[t][1])
