"""Ruang tamu malam hari untuk Sehati.
Pakai: blender -b --factory-startup --python ruang.py -- <folder keluaran> [cepat]"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bangun import *

BLK, LB = 1.55, 6.6
DINDING = foto('dinding', 'painted_plaster_wall', 2.2, (.36, .60, .56), .85, terang=1.75); PANEL = warna('panel', (.045, .17, .165), .5, ragam=.04)
KAYU = foto('kayu', 'wood_table_worn', 1.1, (.98, .90, .80), .12, terang=1.85); LANTAI = foto('lantai', 'wood_floor', 2.0, terang=1.5); KAIN = foto('kain', 'rough_linen', .5, (1, .93, .80), .3, terang=1.5)
TIRAI = foto('tirai', 'velour_velvet', .6, (.95, .42, .26), .9, terang=1.9); KUNINGAN = warna('kuningan', (.72, .44, .13), .35); PUTIH = warna('putih', (.82, .78, .70), .5); HITAM = warna('hitam', (.03, .03, .035), .5)
MERAH = warna('merah', (.60, .09, .05), .5); KUNYIT = warna('kunyit', (.86, .47, .07), .5); NILA = warna('nila', (.05, .13, .30), .5)
BOHLAM = warna('bohlam', (1, .66, .30), .5, pancar=7); KAP = warna('kap', (1, .72, .42), .7, pancar=1.5); LANGIT = warna('langit', (.045, .075, .19), 1, pancar=.9)

# ---------- ruang ----------
kotak(LB, 4, .05, 0, BLK - 2, -.05, LANTAI, 0); kotak(LB, .1, 3.3, 0, BLK + .05, 0, DINDING, 0)
for s in (-1, 1): kotak(.1, 4, 3.3, s * (LB / 2 + .05), BLK - 2, 0, DINDING, 0)
# panel kayu setinggi pinggang
kotak(LB, .02, .96, 0, BLK - .01, 0, PANEL, 0); kotak(LB, .05, .05, 0, BLK - .025, .95, KAYU, .01)
for i in range(11): kotak(.50, .02, .62, -LB / 2 + .3 + i * .6, BLK - .02, .2, PANEL, .012)
# jendela malam di kanan, dengan tirai
JX, JZ, JL, JT = 1.42, 1.12, .92, 1.25
kotak(JL, .02, JT, JX, BLK - .012, JZ, LANGIT, 0)
random.seed(4)
for i in range(46): bola(random.uniform(.003, .007), JX + random.uniform(-.44, .44), BLK - .026, JZ + random.uniform(.55, 1.2), BOHLAM, seg=8)
for i in range(9):   # atap rumah tetangga dan jendelanya yang menyala
    x, t = JX - .42 + i * .105, .20 + .13 * random.random(); kotak(.10, .008, t, x, BLK - .03, JZ, HITAM, 0)
    for j in range(3): kotak(.018, .006, .022, x - .025 + .05 * (j % 2), BLK - .037, JZ + .06 + .06 * j, BOHLAM if random.random() < .6 else HITAM, 0)
bola(.055, JX - .24, BLK - .02, JZ + 1.03, warna('bulan', (1, .93, .74), 1, pancar=3), .99)
for x, z, p, t in ((JX, JZ - .04, JL + .12, .06), (JX, JZ + JT, JL + .12, .06), (JX - JL / 2 - .03, JZ, .06, JT), (JX + JL / 2 + .03, JZ, .06, JT), (JX, JZ, .035, JT), (JX, JZ + JT * .52, JL, .035)): kotak(p, .09, t, x, BLK - .045, z, PUTIH, .01)
kotak(JL + .3, .16, .04, JX, BLK - .08, JZ - .07, PUTIH, .012)
def tirai(x0, x1, z0, z1, y):
    n, v, f = 90, [], []
    for i in range(n + 1):
        u = i / n; x = x0 + (x1 - x0) * u
        for z, k in ((z0, 1.25), ((z0 + z1) / 2, 1), (z1, .8)): v.append((x, y + .035 * k * math.sin(u * 6 * math.tau) + .010 * math.sin(u * 23), z))
    for i in range(n): f += [(i * 3 + j, i * 3 + 3 + j, i * 3 + 4 + j, i * 3 + 1 + j) for j in range(2)]
    me = bpy.data.meshes.new('t'); me.from_pydata(v, [], f); jadi(me, TIRAI)
tirai(JX - .86, JX - .42, .30, 2.52, BLK - .16); tirai(JX + .42, JX + .86, .30, 2.52, BLK - .16)
pipa([(-1.02, 0, 0), (1.02, 0, 0)], .014, KUNINGAN, (JX, BLK - .16, 2.54)); [bola(.03, JX + s * 1.03, BLK - .16, 2.54, KUNINGAN) for s in (-1, 1)]
# lampu kecil melintang
for a, b, n in ((-3.2, -1.1, 9), (-1.1, 1.0, 9), (1.0, 3.2, 9)):
    P = [(a + (b - a) * i / 16, 0, 2.62 - .22 * (1 - (2 * i / 16 - 1) ** 2)) for i in range(17)]; pipa(P, .004, HITAM, (0, BLK - .30, 0))
    for i in range(n):
        u = (i + .5) / n; x = a + (b - a) * u; z = 2.62 - .22 * (1 - (2 * u - 1) ** 2); tabung(.009, .025, x, BLK - .30, z - .03, HITAM, .002, seg=10); bola(.017, x, BLK - .30, z - .045, BOHLAM, 1.2, seg=12)

# ---------- perabot ----------
kelompok('isi')
def lukis(x, z, p, t, gambar, bingkai=KAYU):
    kotak(p + .05, .03, t + .05, x, BLK - .015, z - t / 2 - .025, bingkai, .008); kotak(p, .012, t, x, BLK - .032, z - t / 2, PUTIH, 0); gambar(x, z, BLK - .042)
def hati(x, z, y):
    v = [(x + .0068 * 16 * math.sin(a) ** 3, y, z + .0068 * (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a))) for a in [i / 60 * math.tau for i in range(60)]]
    me = bpy.data.meshes.new('h'); me.from_pydata(v, [], [tuple(range(60))]); jadi(me, MERAH, halus=False)
def matahari(x, z, y): kotak(.26, .004, .10, x, y, z - .14, NILA, 0); tabung(.065, .004, x, y, z - .005, KUNYIT, .001, rot=(math.pi / 2, 0, 0), seg=40)
def daun(x, z, y): pipa([(0, 0, -.13), (.01, 0, 0), (0, 0, .13)], .004, PANEL, (x, y, z)); [bola(.032, x + s * .038, y, z - .07 + i * .05, PANEL, .45, rot=(0, s * .7, 0), seg=12) for i in range(4) for s in (-1, 1)]
lukis(0, 1.84, .34, .40, hati); lukis(-.40, 1.90, .30, .32, matahari, KUNINGAN); lukis(.40, 1.90, .26, .34, daun, HITAM)
# lemari pendek di tengah; yang terlihat dari depan hanya bagian atasnya
kotak(1.9, .42, .92, 0, BLK - .22, 0, KAYU, .012); A = .922
pindai('mantel_clock_01', 0, BLK - .22, A, .95, kecil=.5); pindai('ceramic_vase_03', -.36, BLK - .22, A, .85); pindai('brass_vase_03', .30, BLK - .24, A, 1.2); pindai('standing_picture_frame_01', .46, BLK - .2, A, 1.0, (0, 0, -.2)); pindai('book_encyclopedia_set_01', -.70, BLK - .2, A, .75, kecil=.25)
pindai('ceramic_vase_01', .78, BLK - .22, A, .8)
# rak di kiri
def rak(x, z, p):
    kotak(p, .26, .04, x, BLK - .13, z, KAYU, .008); [kotak(.03, .2, .10, x + s * (p / 2 - .15), BLK - .11, z - .10, KAYU, .006) for s in (-1, 1)]
rak(-1.62, 1.36, 1.3); rak(-1.62, 1.86, 1.3)
def buku(x, x1, z):
    while x < x1:
        w, h = random.uniform(.018, .042), random.uniform(.17, .25); kotak(w, .15, h, x + w / 2, BLK - .11, z, random.choice((MERAH, KUNYIT, NILA, PUTIH, PANEL, TIRAI)), .003); x += w + .002
buku(-2.20, -1.72, 1.40); buku(-1.52, -1.10, 1.90); pindai('boombox', -1.36, BLK - .14, 1.40, .72, kecil=.6); pindai('potted_plant_04', -1.86, BLK - .13, 1.90, .85, kecil=.6); pindai('alarm_clock_01', -2.10, BLK - .13, 1.90, 1., (0, 0, .3), kecil=.6)
pindai('potted_plant_02', -2.40, BLK - .55, .35, 1.35, kecil=.35); pindai('potted_plant_01', 2.62, BLK - .50, .15, 1.25, (0, 0, 1), kecil=.25)
pindai('Ukulele_01', -.80, BLK - .05, 1.62, .95)
# lampu berdiri di kiri
pipa([(0, 0, 0), (0, 0, 1.55)], .010, KUNINGAN, (-2.62, BLK - .75, 0)); tabung(.15, .02, -2.62, BLK - .75, 0, HITAM)
putar([(.20, 0), (.13, .27), (.128, .27), (.198, 0)], -2.62, BLK - .75, 1.52, KAP, 48)

# ---------- meja ----------
kelompok('depan')
MX, MY0, MY1 = 1.62, -.86, -.20
kotak(MX * 2, MY1 - MY0, .05, 0, (MY0 + MY1) / 2, .86, KAYU, .02); kotak(MX * 2 - .14, MY1 - MY0 - .12, .12, 0, (MY0 + MY1) / 2, .745, KAYU, .01)
for x in (-1, 1):
    for y in (MY0 + .10, MY1 - .10): putar([(.045, 0), (.03, .02), (.026, .2), (.04, .45), (.045, .76)], x * (MX - .12), y, 0, KAYU, 24)
kotak(MX * 2 - .30, .03, .60, 0, MY0 + .16, .16, KAYU, .008)   # papan depan, supaya kaki tokoh tidak terlihat
for x in (-.98, 0, .98): kotak(.84, .02, .46, x, MY0 + .14, .23, PANEL, .012)
# taplak di tengah, berumbai di kiri dan kanan
kotak(1.0, .50, .004, 0, (MY0 + MY1) / 2 - .02, .91, KAIN, .001)
for s, w in ((-.44, TIRAI), (-.40, KUNYIT), (.44, TIRAI), (.40, KUNYIT)): kotak(.022, .502, .0045, s, (MY0 + MY1) / 2 - .02, .9102, w, 0)
for s in (-1, 1): [pipa([(0, 0, 0), (s * .02, 0, 0), (s * .045, 0, 0)], .0022, KAIN, (s * .5, -.79 + i * .0125, .912)) for i in range(39)]
log('bentuk', {k: len(v) for k, v in KEL.items()})

# ---------- cahaya: malam yang hangat ----------
area((-1.6, -2.6, 3.0), (0, -.2, 1), 95, 1.8, (1, .86, .68)); area((2.6, -2.6, 3.0), (.3, .8, 1), 60, 2.4, (.72, .82, 1)); area((0, -.6, 3.1), (0, .9, 1.2), 55, 2.2, (1, .80, .55))
def titik(x, y, z, e, r=.1):
    p = bpy.data.objects.new('p', bpy.data.lights.new('p', 'POINT')); p.data.energy = e; p.data.color = (1, .62, .30); p.data.shadow_soft_size = r; p.location = (x, y, z); sc.collection.objects.link(p)
titik(-2.62, BLK - .75, 1.62, 22); titik(-1.0, BLK - .6, 2.35, 9, .3); titik(1.2, BLK - .7, 2.4, 9, .3)
w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .82, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .30; sc.world = w
selesai('ruang', lambda nm, n, c: (n.z < -.95 and c.z < .9) or (nm == 'depan' and c.z < .8 and n.y > .2) or (nm == 'ruang' and n.y > .9 and c.y > BLK))
