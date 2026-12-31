# Arahan nada untuk tiap jenis kalimat, dan pembersih rekaman yang dipakai semua skrip di sini.
import numpy as np
NADA = {
  'girang': 'delighted, proud and excited, praising a child, big smile',
  'hangat': 'warm, encouraging and gentle, comforting a child',
  'ajak': 'cheerful and inviting, explaining a game to a child, natural conversational rhythm',
  'cerita': 'playful and mysterious, telling a riddle to a child, expressive storytelling',
  'sigap': 'alert and energetic, calling out to a child during a game, clear articulation',
  'ramah': 'friendly and lively, guiding a child during a game, clear articulation',
}
# Kata yang sendirian sering salah ucap, jadi direkam dalam kalimat pendek. Tulisan di layar tetap.
UCAP = {'Jerapah!': 'Ada jerapah!', 'Penguin!': 'Ada pinguin!'}
def rapikan(w, sr, target=-17.0):
    """Buang hening di ujung, samakan kerasnya, dan haluskan awal serta akhirnya."""
    w = np.asarray(w, dtype=np.float32).flatten(); n = int(sr * .01)
    e = np.sqrt(np.convolve(w ** 2, np.ones(n) / n, 'same')); keras = np.where(e > max(e.max() * .025, 1e-4))[0]
    if not len(keras): return w[:0]
    w = w[max(0, keras[0] - int(sr * .025)):keras[-1] + int(sr * .07)].copy()
    e = np.sqrt(np.convolve(w ** 2, np.ones(n * 3) / (n * 3), 'same')); suara = w[e > e.max() * .15]
    w *= 10 ** (target / 20) / max(np.sqrt(np.mean(suara ** 2)), 1e-5)
    w = np.where(np.abs(w) > .7, np.sign(w) * (.7 + .28 * np.tanh((np.abs(w) - .7) / .28)), w)
    a, b = int(sr * .008), int(sr * .04); w[:a] *= np.linspace(0, 1, a); w[-b:] *= np.linspace(1, 0, b)
    return w.astype(np.float32)
