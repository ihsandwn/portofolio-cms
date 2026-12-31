# Satu contoh gabungan untuk tiap calon suara: kalimat pendek khas game dengan nadanya masing-masing.
# Pakai: python calon.py <model> <folder calon> <nama...>
import sys, time, numpy as np, soundfile as sf, torch
from voxcpm import VoxCPM
from nada import NADA, rapikan
model, folder, *nama = sys.argv[1:]; m = VoxCPM.from_pretrained(model, load_denoiser=False, optimize=False); sr = m.tts_model.sample_rate
KATA = [('Awas durian!', 'sigap'), ('Bo mau stroberi!', 'ramah'), ('Aku suka pisang dan bergelantungan di pohon.', 'cerita'), ('Hebat!', 'girang')]
for n in nama:
  a, s = sf.read(f'{folder}/{n}.wav', dtype='float32'); isi = [rapikan(a, sr)]
  for t, g in KATA:
    t0 = time.time(); torch.manual_seed(11); w = rapikan(m.generate(text=f'({NADA[g]}){t}', reference_wav_path=f'{folder}/{n}.wav', cfg_value=2.0, inference_timesteps=10), sr)
    print(n, t, f'{len(w)/sr:.2f} dtk, buat {time.time()-t0:.1f} dtk', flush=True); isi += [np.zeros(int(sr * .55), np.float32), w]
  sf.write(f'{folder}/contoh-{n}.wav', np.concatenate(isi), sr)
