/*
 * Mesin lingkungan 3D untuk semua game (WebGL2, tanpa pustaka luar).
 *
 * Setiap aset adalah kumpulan partikel yang memenuhi volumenya. GPU menghitung gerak
 * partikel (angin, tersibak saat dilewati pemain atau NPC, lalu kembali), jadi aset bisa
 * ditembus. Tiap partikel diterangi sebagai material PBR dengan normal map dan goresan.
 * Warna langit, cahaya, dan kabut jarak dihitung dari posisi matahari.
 *
 * Koordinat dunia dalam meter: x ke kanan, y ke atas, z menjauhi kamera. Kamera tidak
 * menunduk, supaya cocok dengan perspektif yang dipakai gambar 2D di game.
 *
 * bukaDunia() menyiapkannya setelah halaman tampil. Kalau WebGL2 tidak ada atau perangkat
 * terlalu lambat, game tetap memakai latar 2D lamanya.
 */
const DUNIA_OBJ = 72, DUNIA_TAB = 10;

const GLSL_DASAR = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DShadow;
uniform vec4 uCam;    // cx, horizon, F (px), tinggi kamera (m)
uniform vec4 uLayar;  // lebar, tinggi (px css), geser kamera x, skala piksel
uniform float uT;
const float DEKAT = .25, JAUH = 600.;
vec4 proyeksi(vec3 p) {
  float D = p.z;
  return vec4((p.x - uLayar.z) * 2. * uCam.z / uLayar.x + (2. * uCam.x / uLayar.x - 1.) * D,
    (1. - 2. * uCam.y / uLayar.y) * D + (p.y - uCam.w) * 2. * uCam.z / uLayar.y,
    (JAUH + DEKAT) / (JAUH - DEKAT) * D - 2. * JAUH * DEKAT / (JAUH - DEKAT), D);
}
float acak(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
`;

/* Hamburan Rayleigh dan Mie satu kali pantul, dihitung sepanjang garis pandang. */
const GLSL_LANGIT = `
uniform vec3 uSurya; uniform vec2 uUdara; // terang, kekeruhan
const float RB = 6360e3, RA = 6420e3; const vec3 BR = vec3(5.8e-6, 13.5e-6, 33.1e-6), BO = vec3(.65e-6, 1.88e-6, .085e-6);
// Kerapatan udara, debu, dan ozon. Ozon menyerap jingga dan hijau, jadi langit senja membiru.
vec3 rapat(vec3 p) { float h = max(0., length(p) - RB); return vec3(exp(-h / 8e3), exp(-h / 1.2e3), max(0., 1. - abs(h - 25e3) / 15e3)); }
float keluar(vec3 p, vec3 d) { float b = dot(p, d); return -b + sqrt(max(0., b * b - dot(p, p) + RA * RA)); }
vec3 hambur(vec3 d, vec3 s) {
  vec3 o = vec3(0, RB + 60., 0), r = vec3(0), m = r; float L = keluar(o, d) / 16., BM = 4e-6 * uUdara.y; vec3 od = vec3(0);
  for (int i = 0; i < 16; i++) {
    vec3 p = o + d * (float(i) + .5) * L; vec3 dn = rapat(p) * L; od += dn;
    float b = dot(p, s); if (b < 0. && b * b - dot(p, p) + RB * RB > 0.) continue;
    float l = keluar(p, s) / 6.; vec3 ol = vec3(0);
    for (int j = 0; j < 6; j++) ol += rapat(p + s * (float(j) + .5) * l) * l;
    vec3 t = exp(-(BR * (od.x + ol.x) + BM * 1.1 * (od.y + ol.y) + BO * (od.z + ol.z))); r += t * dn.x; m += t * dn.y;
  }
  float mu = dot(d, s), g = .76;
  // Cahaya yang memantul berkali-kali, didekati sebagai cahaya merata.
  vec3 ms = (1. - exp(-(BR * od.x + BM * od.y) * .7)) * exp(-(BR * 8e3 + BM * 1320.) / (max(s.y, 0.) + .08)) * smoothstep(-.12, .1, s.y) * .028;
  return uUdara.x * (ms + r * BR * .0597 * (1. + mu * mu) * 1.35 + m * BM * .1194 * (1. - g * g) * (1. + mu * mu) / ((2. + g * g) * pow(1. + g * g - 2. * g * mu, 1.5)));
}
`;

const GLSL_CAHAYA = `
uniform sampler2D uLangit; uniform sampler2DArray uMat; uniform sampler2DShadow uBayang;
uniform vec3 uSurya, uWarnaSurya, uAtas, uBawah; uniform vec4 uKabut; // rapat, eksposur, kekuatan bayangan, jenuh
uniform mat4 uMB; uniform vec4 uLampu[4], uLampuW[4]; uniform vec4 uJendela; uniform vec2 uDinding;
vec3 langit(vec3 d) { return texture(uLangit, vec2(atan(d.x, d.z) / 6.28319 + .5, sqrt(clamp(asin(clamp(d.y, -1., 1.)) / 1.5708, 0., 1.)))).rgb; }
// Di dalam kamar, cahaya bulan hanya masuk lewat jendela.
float lewatJendela(vec3 P) {
  if (uDinding.x <= 0. || P.z > uDinding.x) return 1.;
  if (uSurya.z <= .01) return 0.;
  vec2 q = P.xy + uSurya.xy * (uDinding.x - P.z) / uSurya.z - uJendela.xy, a = abs(q);
  vec2 e = smoothstep(uJendela.zw + .03, uJendela.zw - .03, a) * smoothstep(.015, .05, a);
  return e.x * e.y;
}
float teduh(vec3 P, vec3 N) {
  vec4 q = uMB * vec4(P + N * .05, 1.); vec3 s = q.xyz * .5 + .5;
  float o = 1.;
  if (uKabut.z > 0. && all(greaterThan(s, vec3(.002))) && all(lessThan(s, vec3(.998)))) {
    o = 0.; float t = 1.3 / float(textureSize(uBayang, 0).x);
    for (int i = 0; i < 4; i++) o += texture(uBayang, vec3(s.xy + t * vec2(float(i & 1) * 2. - 1., float(i >> 1) * 2. - 1.), s.z - .002));
    o = mix(1., o * .25, uKabut.z);
  }
  return o * lewatJendela(P);
}
vec3 ggx(vec3 N, vec3 V, vec3 L, vec3 F0, float r) {
  vec3 h = normalize(V + L); float a = r * r, a2 = a * a, nh = max(dot(N, h), 0.), nl = max(dot(N, L), 0.), nv = max(dot(N, V), .05), k = (r + 1.) * (r + 1.) / 8.;
  float d = nh * nh * (a2 - 1.) + 1., D = a2 / (3.14159 * d * d), G = 1. / ((nl * (1. - k) + k) * (nv * (1. - k) + k));
  return (F0 + (1. - F0) * pow(1. - max(dot(h, V), 0.), 5.)) * min(D * G * .25, 12.) * nl;
}
vec3 pbr(vec3 al, float r, float logam, vec3 N, vec3 P, float ao, float tembus) {
  vec3 mata = vec3(uLayar.z, uCam.w, 0.), V = normalize(mata - P), F0 = mix(vec3(.04), al, logam), dif = al * (1. - logam);
  float sh = teduh(P, N), nl = dot(N, uSurya);
  vec3 c = uWarnaSurya * sh * (dif / 3.14159 * max(nl, 0.) + ggx(N, V, uSurya, F0, r));
  c += uWarnaSurya * sh * tembus * dif * vec3(1., .95, .42) / 3.14159 * (max(-nl, 0.) * .62 + .1);
  c += dif * mix(uBawah, uAtas, N.y * .5 + .5) * ao;
  vec3 R = reflect(-V, N); float f = pow(1. - max(dot(N, V), 0.), 5.);
  c += langit(vec3(R.x, abs(R.y), R.z)) * (F0 + (max(vec3(1. - r), F0) - F0) * f) * (1. - r * .75) * ao * (uDinding.x > 0. ? .08 : 1.);
  for (int i = 0; i < 4; i++) {
    if (uLampuW[i].w <= 0.) continue;
    vec3 l = uLampu[i].xyz - P; float d2 = dot(l, l); l /= sqrt(d2);
    c += uLampuW[i].rgb / (1. + d2 * uLampu[i].w) * (dif * (.12 * ao + .3 * max(dot(N, l), 0.) + tembus * .1) + ggx(N, V, l, F0, max(r, .25)) * .5);
  }
  return c;
}
// Kabut udara: warna jauh bergeser ke warna langit pada arah pandang yang sama.
vec3 udara(vec3 c, vec3 P, float skala) {
  vec3 d = P - vec3(uLayar.z, uCam.w, 0.); float l = length(d) * skala; d /= length(d); l /= 1. + l * .011;
  vec3 T = exp(-l * uKabut.x * vec3(.65, .85, 1.25));
  return c * T + langit(normalize(vec3(d.x, max(d.y, .02), d.z))) * (1. - T);
}
vec3 nada(vec3 c) {
  c = max(c, 0.) * uKabut.y; float l = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(l), c, uKabut.w), 0.);
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  return pow(clamp(c, 0., 1.), vec3(1. / 2.2)) + (acak(gl_FragCoord.xy) - .5) / 255.;
}
`;

const GLSL_OBJ = `
layout(location = 0) in vec4 aPos;   // posisi, ukuran
layout(location = 1) in vec4 aNorm;  // normal, putaran di layar
layout(location = 2) in vec4 aWarna; // albedo, jenis material
layout(location = 3) in vec4 aSifat; // kelenturan, ao, acak, nomor objek
layout(location = 4) in vec3 aOff; layout(location = 5) in vec3 aVel;
uniform vec4 uA[${DUNIA_OBJ}], uB[${DUNIA_OBJ}]; // xyz + skala; putar, skala tinggi, keutuhan, nyala
vec3 putar(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
`;

const DUNIA_SHADER = {
  // 1. Tekstur PBR: rg = normal, b = kekasaran, a = rona. Goresan ikut di ketiganya.
  bahan: [`#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }`, `#version 300 es
precision highp float; uniform int uLapis; out vec4 o;
float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float riak(vec2 u, vec2 k) { u *= k; vec2 i = floor(u), f = fract(u); f = f * f * (3. - 2. * f);
  return mix(mix(h1(mod(i, k)), h1(mod(i + vec2(1, 0), k)), f.x), mix(h1(mod(i + vec2(0, 1), k)), h1(mod(i + 1., k)), f.x), f.y); }
float fbm(vec2 u, vec2 k) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * riak(u, k); k *= 2.; a *= .5; } return s; }
float sel(vec2 u, float k) { u *= k; vec2 i = floor(u), f = fract(u); float d = 9., e = 9.;
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y), c = mod(i + g, k); float l = length(g + vec2(h1(c), h1(c + 41.)) - f); if (l < d) { e = d; d = l; } else e = min(e, l); }
  return e - d; }
float gores(vec2 u) { float s = 0.;
  for (int i = 0; i < 22; i++) { float n = float(i) + float(uLapis) * 31.; vec2 q = fract(u - vec2(h1(vec2(n, 1.)), h1(vec2(n, 2.))) + .5) - .5;
    float a = h1(vec2(n, 3.)) * 6.283, l = mix(.05, .3, h1(vec2(n, 4.))); vec2 d = vec2(cos(a), sin(a)); float t = dot(q, d), p = dot(q, vec2(-d.y, d.x)) + (h1(vec2(n, 5.)) - .5) * 1.6 * t * t;
    s = max(s, smoothstep(mix(.004, .011, h1(vec2(n, 6.))), 0., abs(p)) * smoothstep(l, l * .4, abs(t))); }
  return s; }
float tinggi(vec2 u) {
  if (uLapis == 0) return pow(abs(sin((u.x * 7. + fbm(u, vec2(4, 2)) * 1.4) * 3.14159)), .6) * .7 + fbm(u, vec2(24, 6)) * .5;
  if (uLapis == 1) return .5 + .22 * abs(sin((u.x + abs(fract(u.y * 2.) - .5)) * 25.13)) + fbm(u, vec2(10)) * .3;
  if (uLapis == 2) return fbm(u, vec2(5)) * .9 + smoothstep(.0, .12, sel(u, 4.)) * .35 + fbm(u, vec2(32)) * .2;
  if (uLapis == 3) return fbm(u, vec2(48)) * .4 + .25 * sin((u.y * 5. + fbm(u, vec2(3)) * 1.2) * 6.283);
  if (uLapis == 4) return .5 + .25 * sin(u.x * 201.06) * sin(u.y * 201.06) + fbm(u, vec2(6)) * .4;
  if (uLapis == 5) return fbm(u + vec2(0, 0), vec2(3, 40)) * .7 + .12 * sin((u.y * 14. + fbm(u, vec2(2, 4)) * 3.) * 6.283);
  return .5 + fbm(u, vec2(20)) * .16; }
void main() { vec2 u = gl_FragCoord.xy / 256.;
  if (uLapis == 7) { o = vec4(fbm(u, vec2(4)), fbm(u + .37, vec2(8)), smoothstep(0., .4, sel(u, 7.)), fbm(u, vec2(32))); return; }
  float e = 1. / 256., g = gores(u), h = tinggi(u) - g * .5; vec2 d = vec2(tinggi(u + vec2(e, 0)) - gores(u + vec2(e, 0)) * .5, tinggi(u + vec2(0, e)) - gores(u + vec2(0, e)) * .5) - h;
  o = vec4(clamp(-d * 5. , -1., 1.) * .5 + .5, clamp(.5 + (h - .5) * .3 - g * .35, 0., 1.), clamp(.38 + h * .35 + g * .45, 0., 1.)); }`],

  // 2. Peta langit kecil, dihitung ulang hanya saat matahari bergeser.
  langit: [null, GLSL_DASAR + GLSL_LANGIT + `uniform vec2 uUk; uniform float uKode; out vec4 o;
void main() { vec2 u = gl_FragCoord.xy / uUk; float a = (u.x - .5) * 6.28319, e = u.y * u.y * 1.5708; o = vec4(hambur(vec3(sin(a) * cos(e), max(sin(e), .004), cos(a) * cos(e)), uSurya) + uUdara.x * vec3(.0006, .0011, .0029), 1.); if (uKode > 0.) o.rgb = min(o.rgb / 4., 1.); }`],

  // 3. Simulasi partikel di GPU (transform feedback).
  gerak: [GLSL_DASAR + GLSL_OBJ + `uniform vec4 uTab[${DUNIA_TAB}], uTabV[${DUNIA_TAB}]; uniform int uNTab; uniform float uDt, uAngin; out vec3 oOff; out vec3 oVel;
void main() {
  int id = int(aSifat.w * 255. + .5); vec4 A = uA[id], B = uB[id]; float len = aSifat.x;
  vec3 p = putar(aPos.xyz * vec3(1, B.y, 1), B.x) * A.w + A.xyz;
  float g = sin(uT * 1.3 + p.x * .55 + p.z * .3) * .6 + sin(uT * 2.9 + p.x * 1.7 + aSifat.z * 5.) * .3 + .25;
  vec3 tuju = vec3(g, -.18 * g * g + .1 * sin(uT * 4.1 + aSifat.z * 40.), .4 * sin(uT * 1.7 + p.x)) * uAngin * len * len, q = p + aOff;
  vec3 a = (tuju - aOff) * mix(95., 26., len) - aVel * mix(13., 5., len);
  for (int i = 0; i < uNTab; i++) {
    vec3 d = q - uTab[i].xyz; d.y -= clamp(d.y, -uTabV[i].w, uTabV[i].w); float l = length(d), r = uTab[i].w;
    if (l < r) { float k = 1. - l / r; a += ((l > .001 ? d / l : vec3(0, 1, 0)) * 210. * k + uTabV[i].xyz * 15. * k) * (.4 + .6 * len); }
  }
  oVel = clamp(aVel + a * uDt, -9., 9.); oOff = clamp(aOff + oVel * uDt, -1.4, 1.4);
}`, `#version 300 es
precision mediump float; out vec4 o; void main() { o = vec4(0); }`],

  // 4. Peta bayangan. Pemain dan NPC 2D ikut menjatuhkan bayangan lewat kapsulnya.
  bayang: [GLSL_DASAR + GLSL_OBJ + `uniform mat4 uMB; uniform float uBesar, uJari; uniform int uKapsul; uniform vec4 uTab[${DUNIA_TAB}], uTabV[${DUNIA_TAB}];
void main() {
  if (uKapsul > 0) { int i = gl_VertexID / 6; float t = float(gl_VertexID % 6) / 5. * 2. - 1.; vec4 c = uTab[i];
    gl_Position = uMB * vec4(c.xyz + vec3(0, t * uTabV[i].w, 0), 1); gl_PointSize = c.w * .62 / uJari * uBesar; return; }
  int id = int(aSifat.w * 255. + .5); vec4 A = uA[id], B = uB[id]; int m = int(aWarna.w * 255. + .5);
  if (B.z <= aSifat.z || m == 9) { gl_Position = vec4(2, 2, 2, 1); gl_PointSize = 1.; return; }
  gl_Position = uMB * vec4(putar(aPos.xyz * vec3(1, B.y, 1), B.x) * A.w + A.xyz + aOff, 1);
  gl_PointSize = max(1.5, aPos.w * A.w / uJari * uBesar * (m == 1 || m == 6 || m == 8 ? .75 : 1.));
}`, `#version 300 es
precision mediump float; void main() { vec2 q = gl_PointCoord * 2. - 1.; if (dot(q, q) > 1.) discard; }`],

  // 5. Partikel aset.
  aset: [GLSL_DASAR + GLSL_OBJ + `uniform float uBesar; uniform vec2 uIris;
out vec3 vP; out vec3 vL; flat out vec3 vN; flat out vec3 vNL; flat out vec4 vC; flat out vec4 vS; flat out float vU;
void main() {
  int id = int(aSifat.w * 255. + .5); vec4 A = uA[id], B = uB[id]; int m = int(aWarna.w * 255. + .5);
  vec3 l = aPos.xyz * vec3(1, B.y, 1), P = putar(l, B.x) * A.w + A.xyz + aOff, N = normalize(putar(aNorm.xyz, B.x)); bool lembar = m == 1 || m == 6 || m == 8;
  vec3 V = vec3(uLayar.z, uCam.w, 0.) - P;
  if (B.z <= aSifat.z || P.z < uIris.x || P.z >= uIris.y || P.z < .45 || (!lembar && dot(N, V) < -.25 * length(V))) { gl_Position = vec4(2, 2, 2, 1); gl_PointSize = 1.; return; }
  if (lembar && dot(N, V) < 0.) N = -N * vec3(1, -1, 1) ;
  gl_Position = proyeksi(P); float s = aPos.w * A.w * uBesar, px = s * 2. * uCam.z / P.z * uLayar.w;
  gl_PointSize = clamp(px, 1.6, 240.); vP = P; vL = l * A.w; vN = N; vNL = aNorm.xyz; vU = s;
  vC = vec4(aWarna.rgb * aWarna.rgb, float(m)); vS = vec4(aNorm.w * 3.14159 + aOff.x * 2., aSifat.y, aSifat.z, B.w);
}`, GLSL_DASAR + GLSL_CAHAYA + `
in vec3 vP; in vec3 vL; flat in vec3 vN; flat in vec3 vNL; flat in vec4 vC; flat in vec4 vS; flat in float vU; out vec4 o;
void main() {
  vec2 q = gl_PointCoord * 2. - 1.; q.y = -q.y; int m = int(vC.w + .5); vec3 N = normalize(vN), al = vC.rgb; float ao = vS.y;
  float r = .8, logam = 0., tembus = 0., dz = 0.; vec2 s = q;
  if (m == 1 || m == 6 || m == 8) {
    float c = cos(vS.x), n = sin(vS.x); s = vec2(c * q.x + n * q.y, c * q.y - n * q.x);
    float w = m == 8 ? .15 * (1. - s.x * .6) : m == 6 ? .62 * sqrt(max(0., 1. - pow(abs(s.x - .15) / 1.15, 2.6))) : .5 * (1. - s.x * s.x) * (1.12 - .35 * s.x);
    if (abs(s.y) > w || abs(s.x) > 1.) discard;
    float urat = m == 1 ? smoothstep(.07, .0, abs(s.y)) * .35 + smoothstep(.12, .0, abs(fract(s.x * 3.5 - abs(s.y) * 2.4) - .5)) * .12 : 0.;
    al *= 1. + urat; N = normalize(N + vec3(-n, c, 0.) * s.y * (m == 6 ? .5 : 1.1)); if (m == 6) al *= .78 + .3 * (s.x * .5 + .5);
    tembus = m == 6 ? .55 : .9; r = m == 1 ? .48 : .65;
  } else {
    vec3 v = vec3(N.xy, max(-N.z, .55)); dz = -dot(v.xy, q) / v.z; if (dot(q, q) + dz * dz > 1.) discard;
  }
  vec3 off = vec3(q, -dz) * vU, P = vP + (m == 1 || m == 6 || m == 8 ? vec3(0) : off);
  if (m == 9) { o = vec4(nada(al * (1.5 + 6. * vS.w)), 1.); return; }
  // Tekstur ditempel dari sumbu normal terbesar, jadi tidak butuh UV.
  vec3 L = vL + off, a = abs(vNL), tx, ty; vec2 uv; bool lembar = tembus > 0.;
  if (lembar) { uv = s * .22 + vS.z * 7.; tx = vec3(1, 0, 0); ty = vec3(0, 1, 0); }
  else if (a.y > a.x && a.y > a.z) { uv = L.xz; tx = vec3(1, 0, 0); ty = vec3(0, 0, 1); }
  else if (a.x > a.z) { uv = L.zy; tx = vec3(0, 0, 1); ty = vec3(0, 1, 0); }
  else { uv = L.xy; tx = vec3(1, 0, 0); ty = vec3(0, 1, 0); }
  int lap = m == 1 || m == 6 || m == 8 ? 1 : m == 7 ? 6 : m; float skala = m == 0 ? 1.1 : m == 4 ? 1.6 : m == 2 ? .9 : 1.3;
  vec4 t = texture(uMat, vec3(lembar ? uv : uv * skala, float(lap))); vec2 b = (t.rg * 2. - 1.) * (m == 0 || m == 2 ? 1.1 : .6);
  N = normalize(N + tx * b.x + ty * b.y); al *= .45 + t.a * 1.05;
  if (m == 0) r = .88; else if (m == 2) r = .74; else if (m == 3) r = .93; else if (m == 4) r = .9; else if (m == 5) r = .42; else if (m == 7) { r = .3; logam = .85; }
  r = clamp(r + (t.b - .5) * .55, .12, 1.);
  o = vec4(nada(udara(pbr(al, r, logam, N, P, ao, tembus) + al * vS.w * 2.5, P, 1.)), 1.);
}`],

  // 6. Langit, bukit jauh, tanah, laut, dan dinding kamar.
  latar: [null, GLSL_DASAR + GLSL_CAHAYA + `
uniform int uJenis; uniform vec4 uUkur; // setengah lebar, D pemain, jarak air, jalan
uniform vec4 uAwan; // tutupan, terang cakram, tinggi bukit, bintang
out vec4 o;
vec4 R(vec2 u) { return texture(uMat, vec3(u, 7.)); }
float bukit(float a, float k) { return R(vec2(a * k, k * .37)).r * .75 + R(vec2(a * k * 3.1, k)).g * .25; }
vec3 atas(vec3 d, out float jauh) {
  vec3 c = langit(vec3(d.x, max(d.y, .0), d.z)); jauh = 1.; float mu = dot(d, uSurya);
  if (uAwan.w > 0.) { vec2 g = d.xy / d.z * 90.; float h = acak(floor(g)); vec2 f = fract(g) - .5 - (vec2(acak(floor(g) + 7.), acak(floor(g) + 13.)) - .5) * .7;
    c += uAwan.w * step(.965, h) * smoothstep(.13, .0, length(f)) * (.6 + .4 * sin(uT * 2. + h * 400.)) * vec3(.8, .9, 1.); }
  // Cakram matahari atau bulan
  float s = uAwan.y; c += uWarnaSurya * (smoothstep(cos(.034 * s), cos(.028 * s), mu) * 1.6 + pow(max(mu, 0.), 900. / (s * s)) * .25);
  if (d.y > .015) {
    vec2 u = d.xz / (d.y + .12) * .055 + uT * vec2(.0011, .0004); float n = R(u).r * .62 + R(u * 2.7 + .3).g * .3 + R(u * 7.).a * .12, k = smoothstep(1. - uAwan.x, 1.22 - uAwan.x, n);
    vec2 w = u + uSurya.xz * .012; float tebal = smoothstep(1. - uAwan.x, 1.3 - uAwan.x, R(w).r * .62 + R(w * 2.7 + .3).g * .3 + .06);
    vec3 a = uWarnaSurya * (.3 * exp(-tebal * 1.7) + .16 * pow(max(mu, 0.), 6.)) + uAtas * 1.15; c = mix(c, a, k * .92 * smoothstep(.015, .16, d.y));
  }
  if (uAwan.z > 0.) for (int i = 0; i < 3; i++) {
    float f = float(i), a = atan(d.x, d.z), h = uAwan.z * (1.25 - f * .36) * (bukit(a, .5 + f * .33) * 1.5 - .3);
    if (d.y < h) { float D = 3200. / (1. + f * 1.9); vec2 u = vec2(a * D, d.y * D) * .0055; vec4 q = R(u * vec2(1., 2.2)); vec3 N = normalize(vec3(q.r - .5, .75, -.45 + q.g - .5));
      vec3 al = mix(vec3(.05, .13, .045), vec3(.15, .24, .07), q.r) * (.5 + q.a * .9); vec3 b = al * (uWarnaSurya * max(dot(N, uSurya), .06) / 3.14 + uAtas);
      vec3 T = exp(-D * uKabut.x * .055 * vec3(.65, .85, 1.25)); c = b * T + langit(normalize(vec3(d.x, .03, d.z))) * (1. - T); jauh = .5; }
  }
  return c;
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, 0.) / uLayar.w; px.y = uLayar.y - gl_FragCoord.y / uLayar.w;
  vec3 r = vec3((px.x - uCam.x) / uCam.z, (uCam.y - px.y) / uCam.z, 1.); vec3 mata = vec3(uLayar.z, uCam.w, 0.);
  float D = r.y < 0. ? uCam.w / -r.y : 1e6; gl_FragDepth = 1.;
  bool dinding = uDinding.x > 0. && D > uDinding.x;
  if (dinding) {
    vec3 P = mata + r * uDinding.x; vec2 q = abs(P.xy - uJendela.xy);
    if (q.x < uJendela.z && q.y < uJendela.w) { float j; o = vec4(nada(atas(normalize(r), j)), 0.); return; }
    vec4 t = texture(uMat, vec3(P.xy * .8, 4.)), g = texture(uMat, vec3(P.xy * 1.15, 6.)); vec3 N = normalize(vec3((g.rg * 2. - 1.) * .22, -1.));
    // Kertas dinding bermotif daun kecil, bagian bawah papan kayu.
    vec2 c = P.xy * vec2(3.1, 3.1); c.x += mod(floor(c.y), 2.) * .5; vec2 f = fract(c) - .5; float an = atan(f.y, f.x), m = smoothstep(.02, .0, length(f) - .17 * abs(cos(an * 1.5)));
    vec3 al = mix(vec3(.115, .135, .33), vec3(.2, .23, .46), m) * (.7 + t.a * .5); float rg = .82;
    if (P.y < .52) { al = vec3(.36, .3, .27) * (.6 + g.a * .7); float s = abs(fract(P.x * 2.4) - .5); N.x += smoothstep(.46, .5, s) * .8; al *= 1. - smoothstep(.485, .5, s) * .6; rg = .5; }
    if (abs(P.y - .53) < .025) { al = vec3(.45, .38, .33); N.y += .6; }
    o = vec4(nada(pbr(al, rg, 0., N, P, smoothstep(0., .35, P.y) * .5 + .5, 0.)), .5); gl_FragDepth = .5 + .5 * ((JAUH + DEKAT) / (JAUH - DEKAT) - 2. * JAUH * DEKAT / (JAUH - DEKAT) / uDinding.x); return;
  }
  if (r.y >= -.0008 || D > 500.) { float j; o = vec4(nada(atas(normalize(r), j)), j > .9 ? 0. : .5); return; }
  vec3 P = mata + r * D, G = vec3(P.x, 0., P.z + uUkur.w), N = vec3(0, 1, 0), al; float rg = .92, ao = 1., tembus = 0.; vec2 g = G.xz;
  float pudar = 1. / (1. + D * D * .004); vec4 n1 = R(g * .043), n2 = R(g * .31), n3 = R(g * 1.9);
  gl_FragDepth = .5 + .5 * ((JAUH + DEKAT) / (JAUH - DEKAT) - 2. * JAUH * DEKAT / (JAUH - DEKAT) / D);
  if (uJenis == 2) {
    vec4 t = texture(uMat, vec3(g * .42, 3.)); vec2 b = (t.rg * 2. - 1.) * pudar; N = normalize(vec3(b.x * .55, 1., b.y * .55));
    al = mix(vec3(.62, .43, .23), vec3(.78, .6, .36), n1.r) * (.66 + t.a * .55) * (.85 + n3.a * .3);
    vec2 k = vec2(abs(P.x) / uUkur.x, (P.z / uUkur.y - 1.) / 4.); float aa = 1.4 * D / uCam.z / uUkur.x, az = 1.4 * D * D / uCam.z / uCam.w / uUkur.y / 4.;
    if (k.x < 1.15 && k.y < 1.08) {
      float d = smoothstep(-aa, aa, 1. - k.x) * smoothstep(-az, az, 1. - k.y); vec4 c = texture(uMat, vec3(g * .5, 6.)); N = normalize(vec3((c.rg * 2. - 1.) * .3 * pudar, 1.).xzy);
      float pasir = smoothstep(.64, 1., n2.r + n1.g * .35 - .1); vec3 cat = mix(vec3(.62, .2, .09), vec3(.035, .3, .27), d) * (.6 + c.a * .75);
      float lx = .013, lz = .006 + az * .5; float garis = max(max(smoothstep(lx + aa, lx, abs(k.x - 1.)), smoothstep(lx + aa, lx, abs(k.x - .78))) * step(k.y, 1.), smoothstep(lz + az, lz, abs(k.y - 1.)) * step(k.x, 1.));
      garis = max(garis, max(smoothstep(lz + az, lz, abs(k.y - .76)), smoothstep(lz + az, lz, abs(k.y - .24))) * step(k.x, .78)); garis = max(garis, smoothstep(lx + aa, lx, k.x) * step(.24, k.y) * step(k.y, .76));
      cat = mix(cat, vec3(.8, .78, .72) * (.7 + c.a * .5), garis * .94); al = mix(cat, al, pasir * .6); rg = mix(.62 + (c.b - .5) * .4, .92, pasir);
    }
    float pantai = uUkur.z + sin(P.x * .5) * .5 + R(vec2(P.x * .03, .2)).r * 2.2 + sin(uT * .55) * .45, basah = smoothstep(pantai - 3., pantai, P.z); al *= 1. - basah * .5; rg = mix(rg, .28, basah);
    if (P.z > pantai) {
      float e = P.z - pantai, la = 1. / (1. + D * .012); vec4 w = R(P.xz * vec2(.12, .2) + uT * vec2(.013, -.03)), w2 = R(P.xz * vec2(.47, .7) - uT * vec2(.02, .045));
      N = normalize(vec3((w.r - .5) * .5 + (w2.g - .5) * .5, 1.6 / la, (w.g - .5) * .6 + (w2.r - .5) * .6)); vec3 V = normalize(mata - P), Rf = reflect(-V, N); float f = .02 + .98 * pow(1. - max(dot(N, V), 0.), 5.);
      vec3 dalam = mix(vec3(.12, .5, .46), vec3(.008, .1, .2), 1. - exp(-e * .13)) * (uAtas * 1.1 + uWarnaSurya * max(uSurya.y, 0.) * .16);
      vec3 c = mix(dalam, langit(vec3(Rf.x, abs(Rf.y), Rf.z)), f * .8) + uWarnaSurya * ggx(N, V, uSurya, vec3(.02), .16) * .6;
      float buih = max(smoothstep(.9, .0, e - w2.r * .9), smoothstep(.62, .75, w2.g + sin((P.z - uT * 1.1) * .9 + w.r * 5.) * .17) * smoothstep(26., 2., e) * .7); c = mix(c, (uAtas + uWarnaSurya * .22) * .92, buih * .85);
      o = vec4(nada(udara(c, P, 1.6)), .5); return;
    }
  } else if (uJenis == 4 || uJenis == 5) {
    bool dek = uJenis == 5; float lb = dek ? .34 : .22; float i = floor(g.x / lb), f = fract(g.x / lb), z = g.y + acak(vec2(i, 3.)) * 3.; float s = floor(z / 2.4), fz = fract(z / 2.4);
    vec4 t = texture(uMat, vec3(vec2(g.y * .33 + i * .37 + s * .21, g.x * .9).yx * vec2(1, 1) * vec2(1.3, 1.), 5.)); N = normalize(vec3((t.rg * 2. - 1.) * .2 * pudar, 1.).xzy); float e = D / uCam.z / lb * 1.4;
    al = mix(vec3(.2, .095, .045), vec3(.36, .19, .095), acak(vec2(i, s))) * (.5 + t.a * 1.); if (dek) al = mix(al, vec3(.17, .1, .085), .45);
    float c = max(smoothstep(.02 + e, .02, min(f, 1. - f)), smoothstep(.004 + e * .1, .004, min(fz, 1. - fz))); al *= 1. - c * .75 / (1. + e * 4.); rg = .42 + (t.b - .5) * .7;
  } else {
    vec4 t = texture(uMat, vec3(g * .6, 1.)); vec2 b = (t.rg * 2. - 1.) * pudar; N = normalize(vec3(b.x * .7 + (n2.r - .5) * .6, 1., b.y * .7 + (n2.g - .5) * .6));
    vec3 h1 = uJenis == 1 ? vec3(.032, .085, .022) : vec3(.075, .17, .03), h2 = uJenis == 1 ? vec3(.085, .17, .035) : vec3(.2, .33, .065);
    al = mix(h1, h2, smoothstep(.25, .75, n1.r * .55 + n2.r * .45)) * (.55 + n3.a * .9) * (.7 + .6 * smoothstep(.3, .7, R(g * .012).g)); al = mix(al, vec3(.55, .5, .3), smoothstep(.78, .9, n3.g + n1.b * .12) * .35); tembus = .25;
    if (uJenis == 1) {
      float tp = abs(P.x) / uUkur.x + (n2.r - .5) * .24, j = smoothstep(1.04, .9, tp); vec4 q = texture(uMat, vec3(g * .37, 3.)), bt = texture(uMat, vec3(g * .23, 2.));
      vec3 tn = mix(vec3(.3, .165, .075), vec3(.5, .33, .17), n1.g * .6 + q.a * .5) * (.75 + bt.a * .4); float jalur = abs(abs(P.x) / uUkur.x - .31); tn *= 1. - .25 * smoothstep(.17, .3, jalur) ; tn = mix(tn, vec3(.62, .52, .36), smoothstep(.035, .012, jalur) * smoothstep(.45, .6, n3.b + .1) * .55);
      al = mix(al, tn, j); N = normalize(mix(N, vec3((bt.r + q.r - 1.) * .55 * pudar, 1., (bt.g + q.g - 1.) * .55 * pudar), j)); tembus *= 1. - j; rg = mix(rg, .86, j); ao = 1. - .35 * smoothstep(.12, .0, abs(tp - .98));
    }
  }
  o = vec4(nada(udara(pbr(al, clamp(rg, .12, 1.), 0., N, P, ao, tembus), P, 1.)), .5);
}`],

  // 7. Serbuk, daun gugur, dan kunang-kunang: memanjang searah geraknya selama rana terbuka.
  lepas: [GLSL_DASAR + `uniform vec4 uLps, uKotak; uniform vec3 uWarnaA, uWarnaB, uHanyut; uniform float uRana, uJalanZ; uniform vec2 uIris;
flat out vec4 vC; flat out vec3 vG;
vec3 tempat(float i, float t) { vec3 h = vec3(acak(vec2(i, 1.)), acak(vec2(i, 2.)), acak(vec2(i, 3.)));
  vec3 p = h * uKotak.xyz + uHanyut * t * (.6 + h.zxy * .8) - vec3(0, 0, uJalanZ); p = mod(p, uKotak.xyz); p += vec3(sin(t * (.7 + h.y) + i), sin(t * (.9 + h.x) + i * 2.), cos(t * .8 + i)) * uLps.y; return p - vec3(uKotak.x * .5, 0., -uKotak.w); }
void main() { float i = float(gl_VertexID); vec3 p = tempat(i, uT), l = tempat(i, uT - uRana); vec4 a = proyeksi(p), b = proyeksi(l);
  if (p.z < .6 || distance(p, l) > .8 || l.z < .6 || p.z < uIris.x || p.z >= uIris.y) { gl_Position = vec4(2, 2, 2, 1); gl_PointSize = 1.; return; }
  vec2 v = (a.xy / a.w - b.xy / b.w) * .5 * uLayar.xy * uLayar.w; float s = max(1.2, uLps.x * (.5 + acak(vec2(i, 5.))) * uCam.z / p.z * uLayar.w), j = min(length(v), 90.);
  gl_Position = vec4(mix(a.xy / a.w, b.xy / b.w, .5), a.z / a.w, 1); gl_PointSize = s * 2. + j; float kedip = uLps.z > 0. ? pow(max(0., sin(uT * (.8 + acak(vec2(i, 6.))) + i)), 3.) : 1.;
  vC = vec4(mix(uWarnaA, uWarnaB, acak(vec2(i, 4.))), uLps.w * kedip * s * 2. / (s * 2. + j * .7) * smoothstep(.6, 1.6, p.z)); vG = vec3(length(v) > .01 ? normalize(v) : vec2(1, 0), s * 2. / (s * 2. + j)); }`, `#version 300 es
precision highp float; flat in vec4 vC; flat in vec3 vG; out vec4 o;
void main() { vec2 q = gl_PointCoord * 2. - 1.; q.y = -q.y; vec2 s = vec2(dot(q, vG.xy), dot(q, vec2(-vG.y, vG.x))); s.x = max(0., abs(s.x) - (1. - vG.z)); float a = smoothstep(1., .25, length(s) / vG.z) * vC.a; o = vec4(vC.rgb * a, a); }`],

  // 8. Akhir: motion blur hanya untuk piksel bukan aset, ditambah berkas cahaya.
  akhir: [null, GLSL_DASAR + `uniform sampler2D uGbr, uDlm; uniform vec4 uGerak, uBerkas; uniform vec3 uWarnaB; out vec4 o;
void main() {
  vec2 u = gl_FragCoord.xy / (uLayar.xy * uLayar.w); vec4 c = texture(uGbr, u);
  if (c.a < .75 && uGerak.w > 0.) {
    float z = texture(uDlm, u).r * 2. - 1., D = -2. * JAUH * DEKAT / (JAUH - DEKAT) / (z - (JAUH + DEKAT) / (JAUH - DEKAT)); vec2 p = vec2(u.x, 1. - u.y) * uLayar.xy, f = (p - uCam.xy) / uCam.z; vec2 v = vec2(0);
    if (c.a > .25 && D < 300.) { float E = D + uGerak.z; vec2 l = vec2(f.x * D + uGerak.x, f.y * D) / E * uCam.z + uCam.xy; l.x -= uGerak.y; v = (p - l) / uLayar.xy * uGerak.w; v.y = -v.y; }
    float n = length(v * uLayar.xy); if (n > .8) { v *= min(1., 60. / n); vec3 s = c.rgb; float w = 1.; float j = acak(gl_FragCoord.xy) - .5;
      for (int i = 0; i < 9; i++) { vec4 t = texture(uGbr, u + v * ((float(i) + j) / 8. - .5)); float k = step(t.a, .75); s += t.rgb * k; w += k; } c.rgb = s / w; } }
  if (uBerkas.w > 0.) { vec2 d = (uBerkas.xy - u) / 22. * .9, q = u + d * acak(gl_FragCoord.xy + 3.); float s = 0., k = 1.;
    for (int i = 0; i < 22; i++) { vec4 t = texture(uGbr, clamp(q, 0., 1.)); s += (1. - smoothstep(.1, .5, t.a)) * dot(t.rgb, vec3(.33)) * k; k *= .95; q += d; }
    c.rgb += uWarnaB * s / 22. * uBerkas.w * smoothstep(1.5, .1, distance(u * vec2(uLayar.x / uLayar.y, 1), uBerkas.xy * vec2(uLayar.x / uLayar.y, 1))) * (1. - c.rgb * .6); }
  o = vec4(c.rgb, 1); }`]
};

async function dunia(nama) {
  const adegan = DUNIA_ADEGAN[nama], cv = document.createElement('canvas');
  const gl = cv.getContext('webgl2', {alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance'});
  if (!gl) return null;
  const tenang = matchMedia('(prefers-reduced-motion: reduce)'), sentuh = matchMedia('(pointer: coarse)').matches;

  /* ---------- program ---------- */
  const prog = {}, layarPenuh = DUNIA_SHADER.bahan[0];
  const compiler = (jenis, src) => { const s = gl.createShader(jenis); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  for (const [n, [v, f]] of Object.entries(DUNIA_SHADER)) {
    const p = gl.createProgram(), sh = [compiler(gl.VERTEX_SHADER, v || layarPenuh), compiler(gl.FRAGMENT_SHADER, f)];
    sh.forEach(s => gl.attachShader(p, s));
    if (n === 'gerak') gl.transformFeedbackVaryings(p, ['oOff', 'oVel'], gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(p); prog[n] = {p, sh, u: {}};
  }
  const paralel = gl.getExtension('KHR_parallel_shader_compile');
  while (paralel && Object.values(prog).some(q => !gl.getProgramParameter(q.p, paralel.COMPLETION_STATUS_KHR))) await new Promise(r => setTimeout(r, 16));
  for (const [n, q] of Object.entries(prog)) {
    if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) { console.warn('Dunia 3D dilewati:', n, gl.getProgramInfoLog(q.p) || q.sh.map(s => gl.getShaderInfoLog(s)).join('\n')); return null; }
    for (let i = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const k = gl.getActiveUniform(q.p, i).name; q.u[k.replace('[0]', '')] = gl.getUniformLocation(q.p, k); }
  }

  /* ---------- data partikel ---------- */
  const benda = perajin(adegan.benih || 7); adegan.bangun(benda);
  const N = benda.n, acakan = perajin(99).R, urut = new Uint32Array(N).map((_, i) => i);
  // Urutan diacak supaya mutu rendah cukup menggambar sebagian awal.
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(acakan() * (i + 1)), t = urut[i]; urut[i] = urut[j]; urut[j] = t; }
  const LANGKAH = 28, data = new ArrayBuffer(N * LANGKAH), f32 = new Float32Array(data), u8 = new Uint8Array(data), i8 = new Int8Array(data);
  for (let i = 0; i < N; i++) {
    const s = urut[i] * 16, d = benda.d, o = i * LANGKAH;
    f32.set([d[s], d[s + 1], d[s + 2], d[s + 3]], o / 4);
    const l = Math.hypot(d[s + 4], d[s + 5], d[s + 6]) || 1;
    for (let k = 0; k < 3; k++) { i8[o + 16 + k] = d[s + 4 + k] / l * 127; u8[o + 20 + k] = Math.min(255, Math.sqrt(Math.max(0, d[s + 8 + k])) * 255); }
    i8[o + 19] = d[s + 7] * 127; u8[o + 23] = d[s + 11]; u8[o + 24] = d[s + 12] * 255; u8[o + 25] = Math.max(0, Math.min(1, d[s + 13])) * 255; u8[o + 26] = d[s + 14] * 254; u8[o + 27] = d[s + 15];
  }
  benda.d = null;
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const keadaan = [0, 1].map(() => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, N * 24, gl.DYNAMIC_COPY); return b; });
  const vao = keadaan.map(b => {
    const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, LANGKAH, 0); gl.vertexAttribPointer(1, 4, gl.BYTE, true, LANGKAH, 16);
    gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, LANGKAH, 20); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, LANGKAH, 24);
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(4, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(5, 3, gl.FLOAT, false, 24, 12);
    for (let i = 0; i < 6; i++) gl.enableVertexAttribArray(i);
    return v;
  });
  const kosong = gl.createVertexArray(), tf = gl.createTransformFeedback(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);

  /* ---------- tekstur dan target ---------- */
  const tekstur = (sasaran, w, h, intern, format, tipe, saring) => {
    const t = gl.createTexture(); gl.bindTexture(sasaran, t); gl.texImage2D(sasaran, 0, intern, w, h, 0, format, tipe, null);
    gl.texParameteri(sasaran, gl.TEXTURE_MIN_FILTER, saring); gl.texParameteri(sasaran, gl.TEXTURE_MAG_FILTER, saring);
    gl.texParameteri(sasaran, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(sasaran, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  };
  const penuh = q => { gl.useProgram(q.p); gl.bindVertexArray(kosong); };
  const fb = gl.createFramebuffer(), bahan = gl.createTexture();
  gl.disable(gl.DITHER); gl.bindTexture(gl.TEXTURE_2D_ARRAY, bahan); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 9, gl.RGBA8, 256, 256, 8);
  penuh(prog.bahan); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, bahan, 0, i); gl.uniform1i(prog.bahan.u.uLapis, i); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic'); if (aniso) gl.texParameteri(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  const hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  const LW = 128, LH = 64, petaLangit = hdr ? tekstur(gl.TEXTURE_2D, LW, LH, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR) : tekstur(gl.TEXTURE_2D, LW, LH, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  const fbLangit = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbLangit); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, petaLangit, 0);
  const UB = sentuh ? 768 : 1536, petaBayang = tekstur(gl.TEXTURE_2D, UB, UB, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  const fbBayang = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbBayang); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, petaBayang, 0); gl.drawBuffers([gl.NONE]);
  const fbAdegan = gl.createFramebuffer(); let warna = null, dalam = null;

  /* ---------- keadaan dunia ---------- */
  const w = {canvas: cv, mati: false, partikel: N, A: new Float32Array(DUNIA_OBJ * 4), B: new Float32Array(DUNIA_OBJ * 4), W: 1, H: 1, cam: [0, 0, 1, 1], D0: 4};
  let skala = 1, mutu = sentuh ? .6 : 1, dprMaks = sentuh ? 1.25 : 1.5, depan = 0, waktu = 0, jalan = 0, geser = 0, suryaLama = null, cahaya = null, MB = new Float32Array(16), lampu = [], gerakan = [0, 0, 0, 0];
  const tabLama = [], tab = new Float32Array(DUNIA_TAB * 4), tabV = new Float32Array(DUNIA_TAB * 4); let nTab = 0;
  cv.addEventListener('webglcontextlost', () => { w.mati = true; });
  w.X = (px, D) => (px - w.cam[0]) * D / w.cam[2];
  w.Y = (py, D) => w.cam[3] - (py - w.cam[1]) * D / w.cam[2];
  w.taruh = (id, x, y, z, s = 1, putar = 0, sy = 1, utuh = 1, nyala = 0) => { w.A.set([x, y, z, s], id * 4); w.B.set([putar, sy, utuh, nyala], id * 4); };
  // Arah dunia yang terlihat di titik layar tertentu
  w.arah = (px, py) => { const x = (px - w.cam[0]) / w.cam[2], y = (w.cam[1] - py) / w.cam[2], l = Math.hypot(x, y, 1); return [x / l, y / l, 1 / l]; };
  w.sembunyi = id => { w.B[id * 4 + 2] = 0; };
  function kanvas() {
    skala = Math.min(dprMaks, window.devicePixelRatio || 1) * (.55 + .45 * mutu);
    const cw = Math.max(2, Math.round(w.W * skala)), ch = Math.max(2, Math.round(w.H * skala)); if (cv.width === cw && cv.height === ch && warna) return;
    cv.width = cw; cv.height = ch; if (warna) { gl.deleteTexture(warna); gl.deleteTexture(dalam); }
    warna = tekstur(gl.TEXTURE_2D, cw, ch, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR); dalam = tekstur(gl.TEXTURE_2D, cw, ch, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbAdegan); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, warna, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dalam, 0);
  }
  // kaki = y layar tempat pemain berdiri, D0 = jaraknya, tinggi = tinggi mata kamera.
  w.susun = (W, H, {cx = W / 2, horizon, kaki, D0 = 4, tinggi = 1.5, ...lain}) => {
    w.W = W; w.H = H; w.D0 = D0; w.ppm = (kaki - horizon) / tinggi; w.cam = [cx, horizon, w.ppm * D0, tinggi]; w.data = lain;
    w.B.fill(0); suryaLama = null; kanvas(); adegan.tata(w);
  };

  /* ---------- cahaya dari posisi matahari (hitungan yang sama dengan shader langit) ---------- */
  function hambur(d, s, terang, keruh) {
    const RB = 6360e3, RA = 6420e3, BR = [5.8e-6, 13.5e-6, 33.1e-6], BO = [.65e-6, 1.88e-6, .085e-6], ozon = q => Math.max(0, 1 - Math.abs(q - 25e3) / 15e3), BM = 4e-6 * keruh, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const keluar = (p, v) => { const b = dot(p, v); return -b + Math.sqrt(Math.max(0, b * b - dot(p, p) + RA * RA)); }, h = p => Math.max(0, Math.hypot(...p) - RB), maju = (p, v, t) => [p[0] + v[0] * t, p[1] + v[1] * t, p[2] + v[2] * t];
    const redup = (p, v, n) => { const l = keluar(p, v) / n; let a = 0, b = 0, z = 0; for (let j = 0; j < n; j++) { const q = h(maju(p, v, (j + .5) * l)); a += Math.exp(-q / 8e3) * l; b += Math.exp(-q / 1.2e3) * l; z += ozon(q) * l; } return [a, b, z]; };
    const o = [0, RB + 60, 0]; if (!d) { const [a, b, z] = redup(o, s, 24); return BR.map((k, c) => terang * Math.exp(-(k * a + BM * 1.1 * b + BO[c] * z))); }
    const L = keluar(o, d) / 10, r = [0, 0, 0], m = [0, 0, 0]; let a = 0, b = 0, oz = 0;
    for (let i = 0; i < 10; i++) { const p = maju(o, d, (i + .5) * L), q = h(p), da = Math.exp(-q / 8e3) * L, db = Math.exp(-q / 1.2e3) * L, e = dot(p, s); a += da; b += db; oz += ozon(q) * L; if (e < 0 && e * e - dot(p, p) + RB * RB > 0) continue;
      const [x, y, z] = redup(p, s, 5); BR.forEach((k, c) => { const t = Math.exp(-(k * (a + x) + BM * 1.1 * (b + y) + BO[c] * (oz + z))); r[c] += t * da; m[c] += t * db; }); }
    const mu = dot(d, s), g = .76, pm = .1194 * (1 - g * g) * (1 + mu * mu) / ((2 + g * g) * (1 + g * g - 2 * g * mu) ** 1.5); const e = Math.max(0, Math.min(1, (s[1] + .12) / .22)), hs = e * e * (3 - 2 * e); return BR.map((k, c) => terang * ((1 - Math.exp(-(k * a + BM * b) * .7)) * Math.exp(-(k * 8e3 + BM * 1320) / (Math.max(s[1], 0) + .08)) * hs * .028 + r[c] * k * .0597 * (1 + mu * mu) * 1.35 + m[c] * BM * pm));
  }
  function terangi(s) {
    if (suryaLama && suryaLama[0] * s[0] + suryaLama[1] * s[1] + suryaLama[2] * s[2] > .99998) return;
    suryaLama = s.slice(); const {terang = 20, keruh = 1, isi = 1} = adegan, rata = [0, 0, 0]; let n = 0;
    for (const e of [.12, .5, 1.1]) for (let a = 0; a < 5; a++) { const c = Math.cos(e), k = Math.sin(e); hambur([Math.sin(a * 1.257) * c, k, Math.cos(a * 1.257) * c], s, terang, keruh).forEach((v, i) => { rata[i] += v * k; }); n += k; }
    const surya = hambur(null, s, terang, keruh).map(v => v * Math.max(0, Math.min(1, s[1] * 30 + .8))), lum = (rata[0] + rata[1] + rata[2]) / 3, atas = rata.map(v => (v * .62 + lum * .38) / n * isi), pantul = adegan.pantul || [.3, .3, .2];
    cahaya = {surya, atas, bawah: atas.map((v, i) => v * .35 + (surya[i] * Math.max(s[1], 0) * .32 + v) * pantul[i] * .6)};
    const q = prog.langit; penuh(q); gl.bindFramebuffer(gl.FRAMEBUFFER, fbLangit); gl.viewport(0, 0, LW, LH); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.uniform3fv(q.u.uSurya, s); gl.uniform2f(q.u.uUdara, terang, keruh); gl.uniform2f(q.u.uUk, LW, LH); gl.uniform1f(q.u.uKode, hdr ? 0 : 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Matriks ortografis dari arah matahari untuk peta bayangan
    const [cx, cy, cz, r] = w.data.bayang || adegan.bayang, f = s, kn = Math.hypot(f[2], f[0]) || 1, X = [f[2] / kn, 0, -f[0] / kn], Y = [f[1] * X[2] - f[2] * X[1], f[2] * X[0] - f[0] * X[2], f[0] * X[1] - f[1] * X[0]], c = [cx, cy, cz], t = v => -(v[0] * c[0] + v[1] * c[1] + v[2] * c[2]);
    MB.set([X[0] / r, Y[0] / r, -f[0] / (r * 2), 0, X[1] / r, Y[1] / r, -f[1] / (r * 2), 0, X[2] / r, Y[2] / r, -f[2] / (r * 2), 0, t(X) / r, t(Y) / r, -t(f) / (r * 2), 1]); MB.jari = r;
  }

  /* ---------- menggambar ---------- */
  function umum(q) {
    const u = q.u; gl.useProgram(q.p);
    if (u.uCam) gl.uniform4f(u.uCam, w.cam[0] + w.cam[2] * geser / w.D0, w.cam[1], w.cam[2], w.cam[3]);
    if (u.uLayar) gl.uniform4f(u.uLayar, w.W, w.H, geser, cv.width / w.W);
    if (u.uT) gl.uniform1f(u.uT, waktu);
    if (u.uA) { gl.uniform4fv(u.uA, w.A); gl.uniform4fv(u.uB, w.B); }
    if (u.uTab) { gl.uniform4fv(u.uTab, tab); gl.uniform4fv(u.uTabV, tabV); }
    if (u.uMB) gl.uniformMatrix4fv(u.uMB, false, MB);
    if (u.uSurya) gl.uniform3fv(u.uSurya, suryaLama);
    if (u.uWarnaSurya) {
      gl.uniform3fv(u.uWarnaSurya, cahaya.surya); gl.uniform3fv(u.uAtas, cahaya.atas); gl.uniform3fv(u.uBawah, cahaya.bawah);
      gl.uniform4f(u.uKabut, adegan.kabut ?? .006, adegan.eksposur ?? .5, 1, adegan.jenuh ?? 1.02);
      const L = new Float32Array(16), K = new Float32Array(16); lampu.slice(0, 4).forEach(([x, y, z, k, r, g, b], i) => { L.set([x, y, z, k], i * 4); K.set([r, g, b, 1], i * 4); }); gl.uniform4fv(u.uLampu, L); gl.uniform4fv(u.uLampuW, K);
      const d = w.data; gl.uniform2f(u.uDinding, d.dinding || 0, 0); gl.uniform4fv(u.uJendela, d.jendela || [0, 0, 0, 0]);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, petaLangit); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, bahan); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, petaBayang);
      gl.uniform1i(u.uLangit, 0); gl.uniform1i(u.uMat, 1); gl.uniform1i(u.uBayang, 2);
    }
    return u;
  }
  const jumlah = () => Math.floor(N * mutu), besar = () => Math.min(1.7, 1 / Math.sqrt(mutu));
  let kini = 0;
  function partikel(a, b) { const u = umum(prog.aset); gl.uniform1f(u.uBesar, besar()); gl.uniform2f(u.uIris, a, b); gl.bindVertexArray(vao[kini]); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.drawArrays(gl.POINTS, 0, jumlah()); }
  function serbuk(a, b) {
    const u = umum(prog.lepas); gl.bindVertexArray(kosong); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, a ? gl.ZERO : gl.ONE, a ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    for (const s of adegan.lepas || []) {
      gl.uniform4f(u.uLps, s.besar, s.ayun ?? .1, s.kedip ? 1 : 0, s.pekat ?? .8); gl.uniform4f(u.uKotak, ...s.kotak, s.dari ?? 1.5); gl.uniform3fv(u.uWarnaA, s.warna[0]); gl.uniform3fv(u.uWarnaB, s.warna[1]); gl.uniform3fv(u.uHanyut, s.hanyut);
      gl.uniform1f(u.uRana, tenang.matches ? .001 : 1 / 45); gl.uniform1f(u.uJalanZ, jalan); gl.uniform2f(u.uIris, a, b); gl.drawArrays(gl.POINTS, 0, Math.floor(s.n * (.4 + .6 * mutu)));
    }
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
  /**
   * Menggambar semua yang ada di belakang pemain ke ctx, lalu gambarDepan() untuk sisanya.
   * tabrak: [x, y, z, jari-jari, setengah tinggi, bayangan?] per pemain/NPC, urutannya tetap.
   */
  w.gambar = (ctx, dt, {surya, jalan: j = 0, geser: g = 0, tabrak = [], lampu: l = [], iris = w.D0} = {}) => {
    ukurMutu();
    waktu += dt * (tenang.matches ? .35 : 1); depan = iris; lampu = l; gerakan = [0, 0, j - jalan, 0]; if (tenang.matches) g = 0;
    const cxLama = w.cam[2] * geser / w.D0; gerakan[0] = g - geser; geser = g; gerakan[1] = w.cam[2] * geser / w.D0 - cxLama; gerakan[3] = tenang.matches || Math.abs(gerakan[2]) > 2 ? 0 : .75; jalan = j;
    tabrak = tabrak.slice(0, DUNIA_TAB); nTab = tabrak.length; tab.fill(0); tabV.fill(0); let nKapsul = 0;
    tabrak.forEach(([x, y, z, r, t = 0, b], i) => {
      const p = tabLama[i], v = p && dt > 0 && Math.hypot(x - p[0], y - p[1], z - p[2]) < 1 ? [(x - p[0]) / dt, (y - p[1]) / dt, (z - p[2]) / dt] : [0, 0, 0];
      tab.set([x, y, z, r], i * 4); tabV.set([...v.map(q => Math.max(-8, Math.min(8, q))), t], i * 4); tabLama[i] = [x, y, z]; if (b && nKapsul === i) nKapsul++;
    }); tabLama.length = nTab;
    kanvas(); terangi(surya);
    // gerak partikel
    let u = umum(prog.gerak); gl.uniform1i(u.uNTab, nTab); gl.uniform1f(u.uDt, Math.min(dt, 1 / 30)); gl.uniform1f(u.uAngin, (adegan.angin ?? .1) * (tenang.matches ? .25 : 1));
    gl.bindVertexArray(vao[kini]); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, keadaan[1 - kini]); gl.enable(gl.RASTERIZER_DISCARD);
    gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, jumlah()); gl.endTransformFeedback(); gl.disable(gl.RASTERIZER_DISCARD); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); kini = 1 - kini;
    // bayangan
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fbBayang); gl.viewport(0, 0, UB, UB); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);
    u = umum(prog.bayang); gl.uniform1f(u.uBesar, UB * besar()); gl.uniform1f(u.uJari, MB.jari); gl.uniform1i(u.uKapsul, 0); gl.bindVertexArray(vao[kini]); gl.drawArrays(gl.POINTS, 0, Math.floor(jumlah() * .7));
    if (nKapsul) { gl.uniform1i(u.uKapsul, 1); gl.drawArrays(gl.POINTS, 0, nKapsul * 6); }
    // langit, tanah, lalu aset di belakang pemain
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbAdegan); gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthFunc(gl.ALWAYS);
    u = umum(prog.latar); const d = w.data, a = adegan.langit || {}; gl.uniform1i(u.uJenis, adegan.tanah); gl.uniform4f(u.uUkur, d.setengah || 1, w.D0, d.air || 0, jalan); gl.uniform4f(u.uAwan, a.awan ?? .45, a.cakram ?? 1, a.bukit ?? .1, a.bintang ?? 0);
    gl.bindVertexArray(kosong); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS); partikel(iris, 1e5); serbuk(iris, 1e5);
    // motion blur untuk yang bukan aset, dan berkas cahaya
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.DEPTH_TEST); u = umum(prog.akhir); gl.bindVertexArray(kosong);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, warna); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dalam); gl.uniform1i(u.uGbr, 0); gl.uniform1i(u.uDlm, 1); gl.uniform4fv(u.uGerak, gerakan);
    const sx = w.cam[0] + surya[0] / Math.max(surya[2], .01) * w.cam[2], sy = w.cam[1] - surya[1] / Math.max(surya[2], .01) * w.cam[2], maks = Math.max(...cahaya.surya, .001);
    gl.uniform4f(u.uBerkas, sx / w.W, 1 - sy / w.H, 0, surya[2] > .05 && mutu > .45 ? adegan.berkas ?? .5 : 0); gl.uniform3fv(u.uWarnaB, cahaya.surya.map(v => v / maks)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
    ctx.drawImage(cv, 0, 0, w.W, w.H);
  };
  w.gambarDepan = (ctx, dari = 0, sampai = depan) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); partikel(dari, sampai); serbuk(dari, sampai); ctx.drawImage(cv, 0, 0, w.W, w.H);
  };

  /* ---------- mutu mengikuti kemampuan perangkat ---------- */
  // Memakai jam sendiri: dt dari game dibatasi 0,05 detik, jadi tidak menunjukkan seberapa lambat sebenarnya.
  let awal = 0, lalu = 0, hitung = 0, siap = false, macet = 0, kunci = false;
  function ukurMutu() {
    const t = performance.now(), jeda = t - lalu; lalu = t; if (kunci) return;
    if (jeda > 3000) { awal = t; hitung = 0; return; } // tab baru dibuka lagi
    hitung++; const lama = t - awal; if (lama < 1000) return;
    const rata = lama / hitung; awal = t; hitung = 0;
    if (!siap) { siap = true; return; } // detik pertama masih menyiapkan shader
    macet = rata > 150 ? macet + 1 : 0; if (macet > 1) { w.mati = true; return; }
    if (rata < 24) return; if (mutu > .32) { mutu = Math.max(.3, mutu * (rata > 60 ? .5 : .72)); return; } if (rata > 46) w.mati = true;
  }
  w.mutu = v => { if (v) { mutu = v; kunci = true; } return mutu; };
  return w;
}

function bukaDunia(nama, siap) {
  const mulai = () => dunia(nama).then(d => { if (d) siap(d); }).catch(e => console.warn('Dunia 3D dilewati:', e));
  if (document.readyState === 'complete') mulai(); else addEventListener('load', () => setTimeout(mulai, 60));
}
