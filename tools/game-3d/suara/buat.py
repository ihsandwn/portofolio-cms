# Merekam semua kalimat dengan satu suara. Bisa dihentikan dan dilanjutkan: rekaman yang sudah ada dilewati.
# Pakai: python buat.py <model> <contoh suara.wav> <kalimat.json> <folder rekaman> [ulang.json] [benih]
# ulang.json (dari periksa.py) berisi kalimat yang salah ucap; dibuatkan rekaman baru dengan benih lain.
import sys, os, re, json, time, hashlib, soundfile as sf, torch
from voxcpm import VoxCPM
from nada import NADA, UCAP, rapikan
model, contoh, daftar, folder = sys.argv[1:5]; ulang = json.load(open(sys.argv[5], encoding='utf8')) if len(sys.argv) > 5 else None; benih = int(sys.argv[6]) if len(sys.argv) > 6 else 11
os.makedirs(folder, exist_ok=True); kode = lambda t: hashlib.md5(t.encode()).hexdigest()[:10]
semua = {t: n for isi in json.load(open(daftar, encoding='utf8')).values() for t, n in isi}
antre = [t for t in semua if (t in ulang if ulang is not None else True) and not os.path.exists(f'{folder}/{kode(t)}-{benih}.wav')]
m = VoxCPM.from_pretrained(model, load_denoiser=False, optimize=False); sr = m.tts_model.sample_rate; t0 = time.time()
for i, t in enumerate(antre):
  ucap = UCAP.get(t, t); ucap = re.sub('c(?!h)', 'ch', ucap) if benih % 2 == 0 else ucap # benih genap: ejaan yang memandu bunyi c
  suku = len(re.findall('[aeiou]', t.lower())); wajar = lambda d: .08 * suku + .12 < d < .3 * suku + .75; terbaik = None
  for coba in range(3):
    torch.manual_seed(benih + coba * 1000); w = rapikan(m.generate(text=f'({NADA[semua[t]]}){ucap}', reference_wav_path=contoh, cfg_value=2.0, inference_timesteps=10), sr); d = len(w) / sr
    if terbaik is None or abs(d - .19 * suku - .3) < abs(len(terbaik) / sr - .19 * suku - .3): terbaik = w
    if wajar(d): break
  sf.write(f'{folder}/{kode(t)}-{benih}.wav', terbaik, sr)
  print(f'{i+1}/{len(antre)} {t} {len(terbaik)/sr:.2f} dtk, coba {coba+1}, total {time.time()-t0:.0f} dtk', flush=True)
print('SELESAI', len(antre), flush=True)
