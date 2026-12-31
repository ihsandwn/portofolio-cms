# Merancang calon suara pemandu dengan VoxCPM2. Suaranya rancangan baru, bukan tiruan orang tertentu.
# Pakai: python rancang.py <folder model> <folder hasil>
import sys, os, time, numpy as np, soundfile as sf, librosa, torch
from voxcpm import VoxCPM
model, hasil = sys.argv[1:3]; os.makedirs(hasil, exist_ok=True)
m = VoxCPM.from_pretrained(model, load_denoiser=False, optimize=False); sr = m.tts_model.sample_rate
TEKS = 'Halo, teman-teman! Yuk, kita main bareng. Coba angkat kedua tangan tinggi-tinggi. Wah, hebat sekali! Sekarang, siap-siap melompat, ya!'
CALON = {
  'a-kakak-ceria': 'A young Indonesian woman, warm and cheerful, like a kindergarten teacher playing with kids, natural conversational intonation, lively and smiling',
  'b-kakak-lembut': 'An Indonesian woman in her late twenties, soft and friendly voice, storyteller for children, expressive, relaxed natural speech',
  'c-kakak-laki': 'A young Indonesian man, friendly and playful older brother, energetic children show host, natural conversational speech',
}
for nama, gaya in CALON.items():
  for benih in (7, 42):
    t = time.time(); torch.manual_seed(benih); w = m.generate(text=f'({gaya}){TEKS}', cfg_value=2.0, inference_timesteps=10)
    sf.write(f'{hasil}/{nama}-{benih}.wav', w, sr)
    f0 = librosa.pyin(w.astype(np.float32), fmin=70, fmax=600, sr=sr, hop_length=1024)[0]; f0 = f0[~np.isnan(f0)]
    print(nama, benih, f'{len(w)/sr:.1f} dtk, buat {time.time()-t:.1f} dtk, nada {np.median(f0):.0f} Hz, ragam {np.std(12*np.log2(f0/np.median(f0))):.1f} seminada, puncak {np.abs(w).max():.2f}', flush=True)
