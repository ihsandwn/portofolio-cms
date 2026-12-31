/*
 * Contoh gaya untuk tiap kata, diperagakan tokoh di panggung.
 *
 * Tiap gaya: k = gerak dasar dari gaya.json, y = tokoh menoleh berapa derajat supaya gayanya terbaca dari depan,
 * f(t) = tangan, badan, dan wajah pada detik t. Tangan ditulis h(x, y, z, jari, telapak, genggam, siku):
 *   x keluar dari tengah badan, y dari tinggi bahu, z ke depan, dalam panjang lengan. Mata sekitar y .42, mulut y .25.
 *   jari dan telapak: a atas, b bawah, d depan, m menghadap badan, l keluar, t ke tengah. Boleh digabung, misalnya 'ad'.
 */
const { sin, cos, abs, PI, max, min } = Math;
const h = (x, y, z, jari = 'd', telapak = 't', genggam = .2, siku) => ({ x, y, z, jari, telapak, genggam, siku });
const F = [.95, .95]; // kepalan
const dua = (...a) => { const p = h(...a); return { l: p, r: p }; };
const g = (k, y, f = () => ({}), lain = {}) => ({ k, y, f, ...lain });
const loncat = (t, laju = 7) => abs(sin(t * laju / 2)); // 0 sampai 1, memantul
const kepal = F[0], LUAR = [1, .25, -.2], RATA = [1, -.15, 0];

export const CONTOH = {
  /* ----- hewan ----- */
  ayam: g('diam', 25, t => ({ ...dua(.34, -.18 + .05 * sin(t * 9), .16, 'tm', 'b', .3, [1, .35 + .45 * sin(t * 9), -.1]), condong: [10 + 16 * max(0, sin(t * 4.5)), 0, 0] })),
  burung: g('diam', 0, t => ({ ...dua(1.2, .12 + .42 * sin(t * 4.2), .05, 'l', 'b', 0, [.2, -1, -.3]), naik: .02 + .02 * sin(t * 4.2 - 1), senyum: .7 })),
  kelinci: g('diam', 0, t => ({ ...dua(.2, .62, .02, 'a', 'd', sin(t * 5) > .75 ? .5 : 0, LUAR), naik: .09 * loncat(t, 6), condong: [6, 0, 0], senyum: .9 })),
  monyet: g('zombi', 0, t => ({ r: h(.22, .78 + .05 * sin(t * 12), .02, 't', 'b', .5, LUAR), l: h(.34, -.42 + .06 * sin(t * 12), .1, 'tm', 'm', .5, LUAR), buka: .5 + .4 * sin(t * 6), condong: [0, 0, 7 * sin(t * 3)] })),
  gajah: g('diam', 35, t => ({ r: h(-.02, .02 + .3 * sin(t * 2.2), .78 + .08 * cos(t * 2.2), sin(t * 2.2) > 0 ? 'da' : 'db', 't', .1, RATA), l: h(-.12, .12, .34, 'tm', 'm', .5), condong: [14 - 8 * sin(t * 2.2), 0, 6 * sin(t * 1.1)] })),
  ular: g('diam', 25, t => ({ r: h(-.02 + .3 * sin(t * 3), -.1 + .12 * sin(t * 6), .82, 'd', 't', 0), l: h(.04 - .3 * sin(t * 3), -.1 + .12 * sin(t * 6), .82, 'd', 't', 0), condong: [8, 14 * sin(t * 3 - .7), 0], fokus: .7 })),
  kucing: g('diam', 0, t => ({ r: h(.2 + .04 * sin(t * 5), .22 + .1 * sin(t * 5), .32, 'at', 'm', .8), l: h(.24, -.32, .42, 'db', 'b', .8), condong: [6, 0, 6 + 4 * sin(t * 2.5)], senyum: .8 })),
  harimau: g('diam', 0, t => { const s = sin(t * 3.2); return { r: h(.36, .28 + .24 * s, .62 + .12 * s, 'ad', 'd', .55, RATA), l: h(.36, .28 - .24 * s, .62 - .12 * s, 'ad', 'd', .55, RATA), condong: [16, 10 * s, 0], buka: .9, fokus: 1 }; }),
  katak: g('ninja', 20),
  kepiting: g('diam', 0, t => ({ ...dua(.8, .32, .3, 'a', 'd', .5 + .45 * sin(t * 9), LUAR), geser: .22 * sin(t * 2), condong: [8, 0, 5 * sin(t * 4)] })),
  pinguin: g('jalan', 0, t => ({ ...dua(.62, -.85, .05, 'l', 'b', 0, [.1, -1, -1]), condong: [0, 0, 11 * sin(t * 4.7)], senyum: .5 })),
  buaya: g('diam', 60, t => { const b = max(0, sin(t * 3)); return { r: h(0, .06 + .52 * b, .82 - .1 * b, 'd', 'b', 0, RATA), l: h(0, -.08 - .42 * b, .82 - .1 * b, 'd', 'a', 0), condong: [6, 0, 0], fokus: .6, buka: b * .6 }; }),
  nyamuk: g('diam', 0, t => { const c = t % 2.4, x = t % 4.8 < 2.4 ? .28 : -.28, d = c < 1.5 ? .34 : c < 1.62 ? .34 - (c - 1.5) * 2.4 : .05 + max(0, c - 2) * .7; return { r: h(-x + d, .35, .58, 'ad', 't', 0), l: h(x + d, .35, .58, 'ad', 't', 0), lihat: [x * 1.2, .5, .7], fokus: .9, kaku: 260 }; }),

  /* ----- kegiatan ----- */
  setir: g('setir', 35, t => ({ r: h(.24, -.12 + .16 * sin(t * 2), .72, 'da', 't', kepal), l: h(.24, -.12 - .16 * sin(t * 2), .72, 'da', 't', kepal), condong: [0, 0, 6 * sin(t * 2)] })),
  renang: g('renang', 40),
  telepon: g('telepon', 0, t => ({ buka: .3 + .3 * sin(t * 8), senyum: .6 })),
  tidur: g('diam', 0, t => ({ r: h(-.08, .2, .24, 'al', 'l', 0), l: h(.22, .16, .24, 'at', 't', 0), condong: [4 + 2 * sin(t * 1.4), 0, 14], lihat: [.4, -1.2, 1], senyum: .4 })),
  sikat: g('diam', 25, t => ({ r: h(.2 + .1 * sin(t * 13), .2, .36, 't', 'm', kepal, LUAR), l: h(.28, -.4, .3, 'dt', 'm', .8), buka: .55, senyum: .7 })),
  keramas: g('diam', 0, t => ({ r: h(.24, .62 + .07 * sin(t * 10), .06 + .08 * cos(t * 10), 'at', 'tb', .4, LUAR), l: h(.24, .62 - .07 * sin(t * 10), .06 - .08 * cos(t * 10), 'at', 'tb', .4, LUAR), lihat: [0, -.6, 2], senyum: .7 })),
  makan: g('duduk', 25, t => { const s = max(0, sin(t * 2.6)); return { l: h(.02, -.42, .44, 't', 'a', .35), r: h(.1, -.3 + .5 * s, .46 - .1 * s, 'ta', 'm', .7), condong: [10, 0, 0], buka: s > .7 ? .8 : 0, lihat: [0, -.5, 1] }; }),
  minum: g('diam', 35, t => { const s = min(1, max(0, sin(t * 1.5) * 1.8)); return { r: h(.1, -.25 + .52 * s, .46 - .1 * s, 'td', 'm', .7, [1, -.6 + .5 * s, 0]), condong: [-7 * s, 0, 0], lihat: [0, .3 + 1.6 * s, 2] }; }),
  baca: g('diam', 25, t => { const b = max(0, sin(t * 1.3) - .7) * 3.3; return { l: h(.16, -.2, .5, 'da', 'am', .1), r: h(.16 - .22 * b, -.2 + .12 * b, .5, 'da', 'am', .1 + .4 * b), lihat: [.18 * sin(t * 2.4), -.35, 1], fokus: .5, condong: [5, 0, 0] }; }),
  tulis: g('diam', 25, t => ({ l: h(.04, -.5, .48, 'td', 'a', 0), r: h(.12 + .1 * sin(t * 1.6) + .015 * sin(t * 19), -.36 + .015 * cos(t * 23), .5, 'tb', 't', .8), lihat: [0, -.5, 1], fokus: .7, condong: [8, 0, 0] })),
  nyanyi: g('diam', 0, t => ({ r: h(.06, .14, .4, 'at', 'm', kepal), l: h(.75, .1 + .3 * sin(t * 1.4), .45, 'la', 'a', 0), buka: .5 + .5 * sin(t * 3.4), senyum: .5, condong: [-4 + 5 * sin(t * 1.4), 0, 5 * sin(t * 1.7)], lihat: [0, .9, 3] })),
  joget: g('joget', 0, () => ({ senyum: 1 })),
  nangis: g('diam', 0, t => ({ ...dua(.15 + .02 * sin(t * 9), .3 + .02 * cos(t * 9), .32, 'at', 'm', .9), condong: [14 + 3 * abs(sin(t * 6)), 0, 0], sedih: 1, buka: .3, lihat: [0, -.4, 2] })),
  selfie: g('diam', -15, t => ({ r: h(.42, .5, .82, 'a', 'm', .7), l: h(.24, .28, .36, 'a', 'd', sin(t * 2) > 0 ? .1 : .4), condong: [-4, 0, 9 * sin(t * 1.6)], senyum: 1, lihat: [-.45, .75, .8] })),
  sapu: g('diam', 25, t => { const s = sin(t * 3.4); return { r: h(.02 - .3 * s, -.95, .5, 'td', 'm', kepal), l: h(-.02 + .14 * s, -.5, .44, 'td', 'm', kepal), condong: [16, -12 * s, 0], lihat: [-.4 * s, -1.6, 1] }; }),
  sisir: g('diam', 25, t => { const c = (t % 1.3) / 1.3, d = min(1, c * 1.5); return { r: h(.3 + .12 * sin(d * PI), .72 - .62 * d, .1 - .04 * d, 'ta', 't', .85, LUAR), l: h(.26, -.05, .45, 'a', 'm', .1), condong: [0, 0, -6], senyum: .6, lihat: [.3, .3, 1] }; }),
  gendong: g('diam', 20, t => ({ l: h(-.06, -.36, .4, 't', 'am', .2), r: h(.0, -.46, .42, 't', 'am', .2), condong: [6, 0, 9 * sin(t * 1.8)], geser: .05 * sin(t * 1.8), lihat: [.3, -.5, 1], senyum: .8 })),
  gitar: g('diam', -10, t => ({ l: h(.86, .02, .42, 'at', 'm', .55 + .15 * sin(t * 3)), r: h(.06, -.55 + .13 * sin(t * 11), .38, 't', 'm', .5, LUAR), condong: [2, 0, 5 * sin(t * 2.7)], senyum: .7, lihat: [.8, 0, 1.2] })),
  piano: g('duduk', 35, t => ({ r: h(.28 + .12 * sin(t * 1.3), -.62 + .05 * sin(t * 11), .6, 'd', 'b', .3 + .2 * sin(t * 11)), l: h(.28 + .1 * cos(t * 1.1), -.62 + .05 * cos(t * 9), .6, 'd', 'b', .3 + .2 * cos(t * 9)), condong: [7 + 4 * sin(t * 1.3), 0, 4 * sin(t * 1.1)], lihat: [0, -.5, 1] })),
  drum: g('duduk', 0, t => ({ r: h(.3, -.18 + .24 * sin(t * 11), .58, 'da', 't', kepal), l: h(.36, -.18 - .24 * sin(t * 11), .58, 'da', 't', kepal), condong: [6 + 3 * sin(t * 11), 0, 0], senyum: .8, kaku: 260 })),
  layangan: g('diam', 30, t => { const c = (t % .9) / .9; return { r: h(.1, .3 - .42 * c, .6 - .25 * c, 'da', 't', kepal), l: h(.12, -.12 + .42 * c, .4 + .2 * c, 'da', 't', kepal), lihat: [.5, 2.4, 2], condong: [-8, 0, 0], senyum: .6 }; }),
  kuda: g('diam', 40, t => ({ ...dua(.1, -.34 + .07 * sin(t * 9), .52, 'da', 't', kepal), naik: .10 * loncat(t, 9) - .04, condong: [10 + 8 * sin(t * 9), 0, 0], senyum: .8 })),
  motor: g('duduk', 35, t => ({ l: h(.52, -.42, .7, 'dt', 'b', kepal, RATA), r: h(.52, -.42 + .03 * sin(t * 20), .7, 'dt', 'b', kepal, RATA), condong: [16, 0, 10 * sin(t * 1.5)], fokus: .5 })),
  lompattali: g('diam', 20, t => ({ ...dua(.68 + .06 * cos(t * 9), -.8 + .08 * sin(t * 9), .22, 'ld', 'd', kepal, [.4, -1, -.6]), naik: .15 * loncat(t, 9), senyum: .7 })),
  siram: g('siram', 20),
  pancing: g('duduk', 35, t => { const c = t % 4, y = c > 2.8 && c < 3.4 ? .45 : 0; return { l: h(.08, -.3 + y, .55 - y * .3, 'da', 't', kepal), r: h(.14 + .06 * cos(t * 9), -.36 + y * .8 + .06 * sin(t * 9), .42, 't', 'm', kepal), condong: [6 - y * 34, 0, 0], kaget: y ? .8 : 0, lihat: [0, -.6, 3] }; }),
  dorong: g('dorong', 50, () => ({ fokus: 1 })),
  tebang: g('tebang', 0, () => ({ fokus: .8 })),
  panjat: g('diam', 40, t => { const s = sin(t * 3); return { r: h(.14, .3 + .36 * s, .5, 'a', 'd', .7), l: h(.14, .3 - .36 * s, .5, 'a', 'd', .7), naik: .05 + .05 * sin(t * 6), condong: [3, 0, 7 * s], lihat: [0, 2, 1.6], fokus: .6 }; }),
  tambang: g('tangkis', 55, t => { const s = sin(t * 2.4); return { l: h(.02, -.42, .74 - .1 * s, 'dt', 'b', kepal), r: h(.02, -.52, .46 - .1 * s, 'dt', 'b', kepal), condong: [-17 - 8 * s, 0, 0], fokus: 1, buka: .3 }; }),
  hujan: g('lari', 30, t => ({ ...dua(.12, .88, .16, 'ta', 'b', .1, LUAR), condong: [10, 0, 0], sedih: .6, kaget: .3 })),
  dingin: g('diam', 0, t => ({ l: h(-.26, -.1, .32, 'ta', 'm', .3), r: h(-.26, -.22, .36, 'ta', 'm', .3), condong: [12, 1.6 * sin(t * 42), 1.6 * sin(t * 37)], sedih: .7, buka: .15 + .15 * sin(t * 40) })),
  panas: g('diam', 0, t => ({ r: h(.4 + .14 * sin(t * 12), .22, .42, 'a', 't', 0), l: h(.1, .55, .24, 't', 'm', .2, LUAR), condong: [-5, 0, 5], buka: .55, sedih: .4 })),
  sakitgigi: g('diam', 0, t => ({ r: h(.24, .12, .22, 'at', 't', .1), l: h(.3, -.2, .35, 'dt', 'b', .8), condong: [8, 0, -14 + 4 * sin(t * 2.6)], sedih: 1, buka: .25 })),
  sakitperut: g('diam', 0, t => ({ l: h(-.02, -.82, .34, 't', 'm', .4), r: h(-.02, -.74, .36, 't', 'm', .4), condong: [30 + 5 * sin(t * 3), 6 * sin(t * 1.5), 0], sedih: 1, buka: .35, lihat: [0, -.8, 2] })),
  setrika: g('diam', 25, t => ({ r: h(.12 + .32 * sin(t * 2.2), -.78, .5, 'dt', 'b', .85), l: h(.46, -.8, .42, 'd', 'b', 0), condong: [15, -6 * sin(t * 2.2), 0], lihat: [-.2, -1, 1] })),
  uang: g('diam', 25, t => { const c = (t % .42) / .42; return { l: h(.06, -.28, .48, 'td', 'am', .3), r: h(.1 + .16 * c, -.2 + .05 * sin(c * PI), .5, 'tb', 'b', .45), lihat: [.05, -.4, 1], senyum: .9, condong: [6, 0, 0], kaku: 240 }; }),
  balon: g('diam', 0, t => { const c = min(1, (t % 4) / 3.2); return { ...dua(.12 + .5 * c, .12, .4 + .16 * c, 'at', 't', .1, LUAR), buka: .35, fokus: .8, kaget: t % 4 > 3.3 ? 1 : 0, condong: [-3 + 5 * abs(sin(t * 4)), 0, 0] }; }),
  biola: g('diam', -15, t => ({ l: h(.6, .16, .52, 'at', 'm', .5), r: h(.12 + .3 * abs(sin(t * 1.9)), .1 - .16 * abs(sin(t * 1.9)), .46, 'tm', 'b', .8, LUAR), condong: [0, 0, -9 + 4 * sin(t * 1.9)], lihat: [.5, .05, .8], senyum: .4 })),
  suling: g('diam', -20, t => ({ r: h(.24, .2, .4, 'ta', 'm', .35 + .2 * sin(t * 7), LUAR), l: h(-.02, .19, .42, 'ta', 'm', .35 + .2 * cos(t * 6), LUAR), condong: [2, 0, 6 * sin(t * 1.6)], fokus: .3 })),
  yoga: g('diam', 0, t => { const s = min(1, max(0, .5 + sin(t * .9))); return { ...dua(.06 + .5 * sin(s * PI), .02 + .92 * s, .36 - .26 * s, 'a', 't', 0, LUAR), senyum: .5, condong: [0, 0, 0] }; }),
  pijat: g('diam', 35, t => ({ r: h(.2, -.3 + .1 * sin(t * 4), .64, 'd', 'b', .45 + .3 * sin(t * 4)), l: h(.2, -.3 - .1 * sin(t * 4), .64, 'd', 'b', .45 - .3 * sin(t * 4)), condong: [17, 0, 3 * sin(t * 4)], lihat: [0, -.7, 1], senyum: .4 })),

  /* ----- pekerjaan ----- */
  tentara: g('tegap', 0, () => ({ r: h(.34, .44, .16, 'ta', 'bd', 0, LUAR), l: h(.42, -.98, 0, 'b', 't', .9), fokus: .5 })),
  polisi: g('diam', 0, t => ({ r: h(.34, .22, .86, 'a', 'd', 0), l: h(.75 - .4 * abs(sin(t * 2.4)), .3, .3, 'at', 't', 0, LUAR), fokus: .4 })),
  tanam: g('tanam', 30), montir: g('benerin', 30),
  foto: g('diam', 0, t => { const c = t % 2 > 1.7; return { ...dua(.2, .24, .46, 'a', 't', c ? .8 : .55, [.8, -.6, 0]), condong: [c ? 3 : 7, 8 * sin(t * .8), 5 * sin(t * .8)], senyum: .4 }; }),
  lukis: g('diam', 45, t => ({ l: h(.16, -.34, .4, 'td', 'a', .3), r: h(.14 + .18 * sin(t * 1.4), .12 + .24 * sin(t * 3.4), .76, 'da', 't', .75), condong: [0, 0, 6 * sin(t * .7)], fokus: .5 })),
  dirigen: g('diam', 0, t => ({ ...dua(.46 + .24 * cos(t * 3.2), .2 + .26 * sin(t * 6.4), .55, 'da', 'b', .55, RATA), condong: [4, 0, 4 * sin(t * 1.6)], fokus: .3, senyum: .4 })),
  koki: g('diam', 25, t => { const c = t % 1.5, a = c < .5 ? sin(c / .5 * PI) : 0; return { l: h(.18, -.6 + .3 * a, .58, 'd', 't', kepal), r: h(.12 + .1 * cos(t * 6), -.46, .5 + .08 * sin(t * 6), 'db', 't', .8), lihat: [0, -.5 + a, 1], condong: [8 - 6 * a, 0, 0], senyum: .6 }; }),
  dokter: g('diam', 30, t => { const p = floor3(t); return { l: h(.24, .3, .12, 'at', 't', .55, LUAR), r: h(.12 + p[0], -.12 + p[1], .78, 'da', 'd', .4), condong: [9, 0, 0], fokus: .5 }; }),
  sulap: g('sihir', 0, t => ({ r: h(.3 + .1 * sin(t * 5), .05 + .1 * cos(t * 5), .72, 'da', 'b', .1 + .3 * abs(sin(t * 5))), l: h(.3 + .1 * cos(t * 5), .05 + .1 * sin(t * 5), .72, 'da', 'b', .1 + .3 * abs(cos(t * 5))), fokus: .6, senyum: .4 })),
  juggling: g('diam', 0, t => ({ r: h(.36, -.3 + .28 * max(0, sin(t * 6)), .48, 'd', 'a', .3), l: h(.36, -.3 + .28 * max(0, -sin(t * 6)), .48, 'd', 'a', .3), lihat: [.35 * sin(t * 3), 1.3 + .3 * sin(t * 6), 1], senyum: 1, kaku: 220 })),
  detektif: g('jalan', 25, t => ({ r: h(.26 - .1 * sin(t * 1.3), -.12, .72, 'a', 'm', .85), fokus: 1, condong: [26, 0, 0], lihat: [.9 * sin(t * 1.3), -.9, 1.6] }), { cepat: .6 }),

  /* ----- olahraga ----- */
  tinju: g('jab', 30, () => ({ fokus: 1 })), lari: g('lari', 40), silat: g('pukul', 25, () => ({ fokus: 1 })), guling: g('guling', 60), bowling: g('lempar', 30),
  basket: g('diam', 25, t => { const c = t % 4, s = max(0, min(1, (c - 2.6) * 2.2)); return s ? { r: h(.12, .1 + .85 * s, .3 + .35 * s, 'ad', 'd', .1), l: h(.12, .1 + .75 * s, .3 + .3 * s, 'a', 'd', .1), naik: .12 * sin(s * PI), lihat: [0, 1.6, 2] } : { r: h(.36, -.5 + .2 * sin(t * 9), .5, 'd', 'b', .15), l: h(.5, -.2, .35, 'dl', 'b', .1), condong: [14, 0, 0] }; }),
  angkat: g('diam', 0, t => { const s = min(1, max(0, .5 + .9 * sin(t * 1.7))); return { ...dua(.52, .02 + .92 * s, .3 - .22 * s, 'a', 'd', kepal, LUAR), condong: [-4, 0, 1.4 * sin(t * 24) * s], fokus: 1, buka: .4 * s }; }),
  golf: g('diam', 20, t => { const c = (t % 2.8) / 2.8, a = c < .45 ? c / .45 : c < .6 ? 1 - (c - .45) / .15 * 2 : -1 + max(0, c - .85) / .15, x = .72 * a, y = -1.02 + 1.1 * abs(a) ** 1.6; return { r: h(x, y, .42, 'bd', 't', kepal), l: h(-x + .02, y + .08, .42, 'bd', 't', kepal), condong: [17, -22 * a, 0], lihat: a < 0 ? [1.5, .6, 2] : [0, -1.6, 1], kaku: 170 }; }),
  panah: g('diam', 0, t => { const c = t % 3, d = c < 1.9 ? min(1, c / 1.3) : 0; return { l: h(1.28, .12, .2, 'la', 'd', kepal), r: h(-.5 + .72 * d, .14, .3, 't', 'm', .8, RATA), lihat: [3, .3, .6], fokus: 1, condong: [0, 0, 0], kaku: 200 }; }),
  voli: g('tangkis', 35, t => { const s = max(0, sin(t * 3.6)); return { ...dua(.05, -.62 + .55 * s, .78 + .1 * s, 'db', 'at', .6), condong: [20 - 16 * s, 0, 0], naik: .05 * s, lihat: [0, 1.2 * s, 2] }; }),
  kiper: g('diam', 0, t => { const s = sin(t * 1.9), a = abs(s) ** 3 * Math.sign(s); return { l: h(.55 + .4 * a, .15 + .35 * abs(a), .4, 'a', 'd', 0, LUAR), r: h(.55 - .4 * a, .15 + .35 * abs(a), .4, 'a', 'd', 0, LUAR), geser: .3 * a, condong: [12, 0, 16 * a], fokus: 1, naik: .08 * abs(a) }; }),
  catur: g('duduk', 30, t => { const s = max(0, sin(t * 1.3)); return { l: h(.12, .06, .3, 'at', 'm', .8), r: h(.2 - .14 * s, -.42 + .16 * sin(s * PI), .5 + .24 * s, 'db', 'b', .6), condong: [14, 0, 0], lihat: [0, -.8, 1.2], fokus: .9 }; }),
  selancar: g('tangkis', 45, t => ({ l: h(1.1, .06 + .16 * sin(t * 2.2), .15, 'l', 'b', 0), r: h(1.1, .06 - .16 * sin(t * 2.2), .15, 'l', 'b', 0), condong: [15, 0, 12 * sin(t * 2.2)], senyum: .8 })),

  /* ----- tokoh ----- */
  robot: g('diam', 0, t => { const n = Math.floor(t / .7) % 4, a = [[.1, -.5], [-.5, .1], [.1, .1], [-.5, -.5]][n], y = [18, -18, 0, 0][n], q = v => (v > 0 ? h(.46, .1, .3, 'a', 't', 0, LUAR) : h(.4, -.46, .62, 'd', 't', 0)); return { r: q(a[0]), l: q(a[1]), condong: [0, y, 0], lihat: [y / 12, .4, 2], kaku: 340 }; }),
  zombi: g('zombijalan', 20, t => ({ r: h(.3, .06 + .05 * sin(t * 2), .92, 'db', 'b', .15), l: h(.3, .02 + .05 * cos(t * 2), .88, 'db', 'b', .15), buka: .7, sedih: .5, condong: [0, 0, 10] })),
  endap: g('endap', 35, t => ({ r: h(.3, -.5, .42, 'db', 'b', .5), l: h(.3, -.5, .42, 'db', 'b', .5), lihat: [1.6 * sin(t * 1.6), .3, 1.4], fokus: .8 })),
  ninja: g('tangkis', 25, t => { const c = (t % .8) / .8; return { l: h(.02, -.2, .42, 'td', 'a', 0), r: h(-.06 + .5 * c * c, -.12 + .06 * c, .5 + .42 * sin(c * PI), 'dt', 'b', .1), condong: [14, 14 * c - 7, 0], fokus: 1, kaku: 300 }; }),
  astronaut: g('apung', 0, t => ({ naik: .14 + .08 * sin(t * 1.1), condong: [0, 10 * sin(t * .7), 8 * sin(t * .8)], kaget: .3 }), { cepat: .6 }),
  superhero: g('diam', 0, t => ({ r: h(.24, .92, .3, 'a', 'd', kepal), l: h(.42, -.72, .06, 'tm', 'm', .9, LUAR), naik: .06 + .04 * sin(t * 2), condong: [6, 0, 0], lihat: [-.4, 1.5, 2], senyum: .7 })),
  pocong: g('diam', 0, t => ({ l: h(-.2, -.24, .3, 'ta', 'm', .2), r: h(-.2, -.36, .34, 'ta', 'm', .2), naik: .17 * loncat(t, 7), condong: [3, 0, 0], kaget: .4 })),
  pedang: g('tebas', 20, () => ({ fokus: 1 })),
  liberty: g('diam', 0, () => ({ r: h(.36, .96, .14, 'a', 'd', kepal), l: h(.12, -.32, .34, 'a', 'm', .6), lihat: [0, .6, 5], fokus: .2 })),

  /* ----- benda ----- */
  pesawat: g('diam', 0, t => ({ ...dua(1.32, .02, .02, 'l', 'b', 0), condong: [14, 0, 20 * sin(t * 1.5)], geser: .12 * sin(t * 1.5), senyum: .8 })),
  pohon: g('diam', 0, t => ({ l: h(.52 + .06 * sin(t * 1.3), .82, .06, 'al', 'd', 0, LUAR), r: h(.52 - .06 * sin(t * 1.3), .82, .06, 'al', 'd', 0, LUAR), condong: [0, 0, 7 * sin(t * 1.3)], senyum: .4 })),
  kereta: g('jalan', 35, t => ({ r: h(.42, -.42 + .14 * sin(t * 6), .3 + .24 * cos(t * 6), 'd', 't', kepal), l: h(.42, -.42 + .14 * sin(t * 6), .3 + .24 * cos(t * 6), 'd', 't', kepal), buka: .5, condong: [6, 0, 0] }), { cepat: 1.4 }),
  heli: g('diam', 0, t => ({ r: h(.1 + .3 * cos(t * 8), .94, .1 + .26 * sin(t * 8), 'a', 't', .7, LUAR), l: h(.7, -.5, .05, 'lb', 'b', 0), naik: .05 + .04 * sin(t * 2), lihat: [0, 1.4, 2], kaku: 260 })),
  teko: g('diam', 0, t => { const s = max(0, sin(t * 1.3)); return { r: h(.42, -.72, .06, 'tm', 'm', .5, [1, .1, -.2]), l: h(.82, .16 - .1 * s, .2, 'la', 'b', .1), condong: [0, 0, -4 - 22 * s], senyum: .7 }; }),
  gunting: g('diam', 0, t => { const s = .5 + .5 * sin(t * 4); return { r: h(-.16 + .7 * s, .06, .78, 'd', 'b', 0), l: h(-.16 + .7 * s, -.04, .78, 'd', 'b', 0), fokus: .4, condong: [4, 0, 0] }; }),
  jam: g('diam', 0, t => { const a = Math.floor(t) * PI / 6 + min(1, (t % 1) * 6) * PI / 6, x = max(-.25, sin(a) * 1.0), y = cos(a) * .85 + .08; return { l: h(x + .2, y, .32, [sin(a), cos(a), .1], 'd', .1, LUAR), r: h(.14, .92, .1, 'a', 'd', .1, LUAR), kaku: 200, lihat: [x, y, 1.5] }; }),
};
function floor3(t) { return [[0, 0], [.1, -.14], [-.1, -.2], [.02, .08]][Math.floor(t / 1.1) % 4]; }
