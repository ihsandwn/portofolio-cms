"""Data tokoh berproporsi manusia. Tanda * berarti target dipasang di sisi kiri dan kanan.

Hanya aset yang berkasnya menyatakan CC0 yang boleh dipakai di sini.
"""
import numpy as np
RAS = {'asian': .80, 'caucasian': .12, 'african': .08}


def cat(warna, lindungi=None):
    """Ganti warna kain, lipatannya tetap."""
    def f(q):
        L = q[..., :3] @ np.array([.30, .59, .11], np.float32); k = np.clip(L / max(1e-3, np.percentile(L[L > .02], 80)), 0, 1.25)[..., None]
        q[..., :3] = np.array(warna, np.float32) * k; return q
    return f


ORANG = {
    'raka': {
        'badan': dict(gender=1., age=.5, muscle=.56, weight=.47, proportions=.80, height=.52, cupsize=.5, firmness=.5, race=RAS),
        'wajah': {'head-age-decr': .5, 'mouth-angles-up': .5, '*eye-scale-incr': .25, 'head-oval': .2},
        'tekstur': 'young_lightskinned_male_diffuse3.png', 'kulit': (.93, .84, .76), 'mata': 'brown_eye.png', 'kaos': (.90, .88, .83),
        'celemek': (.050, .13, .20),
        'pakai': [('male_casualsuit06.mhclo', 'Clothes', None), ('shoes05.mhclo', 'Clothes', None),
                  ('short02.mhclo', 'Hair', ((.035, .025, .022), (.24, .17, .14))), ('eyebrow001.mhclo', 'Eyebrows', (.07, .045, .035)), ('eyelashes01.mhclo', 'Eyelashes', (.04, .03, .03))],
    },
    'sari': {
        'badan': dict(gender=0., age=.5, muscle=.48, weight=.46, proportions=.80, height=.50, cupsize=.45, firmness=.6, race=RAS),
        'wajah': {'head-age-decr': .5, 'mouth-angles-up': .5, '*eye-scale-incr': .35, 'head-oval': .35, 'nose-scale-horiz-decr': .2, 'eyebrows-angle-up': .3, 'nose-scale-depth-decr': .15},
        'tekstur': 'young_lightskinned_female_diffuse3.png', 'kulit': (.96, .88, .81), 'mata': 'brown_eye.png', 'kaos': (.95, .78, .42), 'ekor': [(0, .10, 1.44)],
        'celemek': (.62, .115, .075),
        'pakai': [('female_casualsuit01.mhclo', 'Clothes', None), ('shoes04.mhclo', 'Clothes', None),
                  ('ponytail01.mhclo', 'Hair', ((.045, .028, .022), (.36, .23, .16))), ('eyebrow009.mhclo', 'Eyebrows', (.10, .06, .045)), ('eyelashes02.mhclo', 'Eyelashes', (.03, .02, .02))],
    },
}
