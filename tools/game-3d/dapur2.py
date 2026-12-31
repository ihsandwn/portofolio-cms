"""Dapur warung: dibangun dari bentuk dasar, cahayanya dipanggang ke tekstur, lalu diekspor.
Pakai: blender -b --factory-startup --python dapur.py -- <folder keluaran> [cepat]
Satuan meter, z ke atas, kamera melihat ke arah +y."""
import bpy, bmesh, math, os, sys, time, random
from mathutils import Vector, Matrix

arg = sys.argv[sys.argv.index('--') + 1:]
OUT, CEPAT = arg[0], 'cepat' in arg
os.makedirs(OUT, exist_ok=True); random.seed(7); t0 = time.time()
def log(*a): print('##', f'{time.time() - t0:.1f}s', *a, flush=True)
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene

# ---------- material ----------
MAT = {}
def warna(nm, c, kasar=.7, logam=0, ragam=.06, skala=6, kayu=False, pancar=0):
    if nm in MAT: return MAT[nm]
    m = bpy.data.materials.new(nm); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = kasar; b.inputs['Metallic'].default_value = logam
    if pancar: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = pancar
    k = nt.nodes.new('ShaderNodeTexCoord'); p = nt.nodes.new('ShaderNodeMapping'); n = nt.nodes.new('ShaderNodeTexNoise')
    p.inputs['Scale'].default_value = (1.2, 14, 14) if kayu else (1, 1, 1)
    n.inputs['Scale'].default_value = 2.2 if kayu else skala; n.inputs['Detail'].default_value = 4
    r = nt.nodes.new('ShaderNodeMixRGB'); g = .30 if kayu else ragam
    r.inputs[1].default_value = (*[x * (1 - g) for x in c], 1); r.inputs[2].default_value = (*[min(1, x * (1 + g)) for x in c], 1)
    nt.links.new(k.outputs['Object'], p.inputs[0]); nt.links.new(p.outputs[0], n.inputs['Vector']); nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
    MAT[nm] = m; return m

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PH = os.path.join(R, 'aset', 'ph')
def foto(nm, tx, skala=1., rona=(1, 1, 1), abu=0., kasar=None, putar=0, terang=1.):
    """Tekstur foto dari Poly Haven, ditempel dari tiga arah memakai koordinat ruangan."""
    m = bpy.data.materials.new(nm); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    k = nt.nodes.new('ShaderNodeTexCoord'); p = nt.nodes.new('ShaderNodeMapping'); p.inputs['Scale'].default_value = (1 / skala,) * 3; p.inputs['Rotation'].default_value = (0, 0, putar); nt.links.new(k.outputs['Object'], p.inputs[0])
    def im(f, data=False):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(PH, 't', tx, f + '.jpg'), check_existing=True); t.projection = 'BOX'; t.projection_blend = .15; nt.links.new(p.outputs[0], t.inputs[0])
        if data: t.image.colorspace_settings.name = 'Non-Color'
        return t.outputs[0]
    h = nt.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = 1 - abu; h.inputs['Value'].default_value = terang; nt.links.new(im('diff'), h.inputs['Color'])
    x = nt.nodes.new('ShaderNodeMixRGB'); x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[2].default_value = (*rona, 1); nt.links.new(h.outputs[0], x.inputs[1]); nt.links.new(x.outputs[0], b.inputs['Base Color'])
    n = nt.nodes.new('ShaderNodeBump'); n.inputs['Strength'].default_value = .35; n.inputs['Distance'].default_value = .004; nt.links.new(im('diff'), n.inputs['Height']); nt.links.new(n.outputs[0], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = kasar or .7; MAT[nm] = m; return m
KAYU = foto('kayu', 'wood_table_worn', 1.1, (1, .92, .82), terang=1.9); KAYU2 = foto('kayu2', 'plywood', .9, (1, .86, .68), terang=1.25)
KRIM = foto('krim', 'white_plaster_02', 2.4, (1, .87, .68), .75, terang=1.75); LANTAI = foto('lantai', 'terracotta_floor_tiles', 2.2, terang=2.0)
_ = warna('kayu', (.40, .19, .075), .6, kayu=True); TEAL = warna('teal', (.045, .27, .27), .45); PUTIH = warna('putih', (.80, .78, .72), .4)
MERAH = warna('merah', (.62, .055, .035), .5); HIJAU = warna('hijau', (.12, .42, .10), .5); KUNING = warna('kuning', (.85, .48, .06), .5)
HITAM = warna('hitam', (.022, .022, .026), .45); BAJA = warna('baja', (.52, .53, .54), .32, .2); NAT = warna('nat', (.50, .44, .36))
TERA = warna('tera', (.50, .17, .085), .6, ragam=.16, skala=2.5); TERA2 = warna('tera2', (.66, .42, .25), .6, ragam=.12, skala=2.5)
LPG = warna('lpg', (.10, .46, .14), .4); JINGGA = warna('jingga', (.85, .25, .03), .5); UNGU = warna('ungu', (.10, .02, .12), .3)
KACA = warna('kaca', (.55, .68, .66), .2); DAUN = warna('daun', (.07, .26, .05), .6, ragam=.25); TANAH = warna('tanah', (.70, .52, .30), .8, ragam=.2)
LAMPU = warna('lampu', (1, .72, .36), .5, pancar=5); API = warna('api', (.12, .35, 1), .5, pancar=2.5); LANGIT = warna('langit', (.52, .74, .86), 1, pancar=.75)

# ---------- bentuk ----------
KEL = {'ruang': [], 'isi': [], 'depan': []}; kel = 'ruang'
def jadi(me, m, lok=(0, 0, 0), rot=(0, 0, 0), bevel=0, halus=True, seg=2):
    o = bpy.data.objects.new('o', me); sc.collection.objects.link(o); o.location = lok; o.rotation_euler = rot; me.materials.append(m)
    for p in me.polygons: p.use_smooth = halus
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.harden_normals = True
    KEL[kel].append(o); return o
def kotak(p, l, t, x, y, z, m, bevel=.012, rot=(0, 0, 0)):  # z = alas
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(p, l, t), verts=bm.verts)
    me = bpy.data.meshes.new('k'); bm.to_mesh(me); bm.free(); return jadi(me, m, (x, y, z + t / 2), rot, bevel)
def putar(prof, x, y, z, m, seg=24, rot=(0, 0, 0), skala=1):  # benda bubut, profil = [(jari-jari, tinggi)]
    v, f = [], []
    for r, h in prof:
        for i in range(seg): a = i / seg * math.tau; v.append((r * skala * math.cos(a), r * skala * math.sin(a), h * skala))
    for j in range(len(prof) - 1):
        for i in range(seg): k = (i + 1) % seg; f.append((j * seg + i, j * seg + k, (j + 1) * seg + k, (j + 1) * seg + i))
    me = bpy.data.meshes.new('p'); me.from_pydata(v, [], f)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = jadi(me, m, (x, y, z), rot); me.set_sharp_from_angle(angle=math.radians(50)); return o
def tabung(r, t, x, y, z, m, bevel=.008, **k): return putar([(0, 0), (r - bevel, 0), (r, bevel), (r, t - bevel), (r - bevel, t), (0, t)], x, y, z, m, **k)
def bola(r, x, y, z, m, gepeng=1., rot=(0, 0, 0), seg=18):
    return putar([(r * math.sin(a), r * gepeng * -math.cos(a)) for a in [i / 10 * math.pi for i in range(11)]], x, y, z, m, seg=seg, rot=rot)
def pipa(titik, r, m, lok=(0, 0, 0), kerucut=None):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 3; c.resolution_u = 6; c.use_fill_caps = True
    s = c.splines.new('NURBS'); s.points.add(len(titik) - 1); s.use_endpoint_u = True; s.order_u = min(4, len(titik))
    for i, p in enumerate(titik): s.points[i].co = (*p, 1); s.points[i].radius = kerucut[i] if kerucut else 1
    o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    return jadi(me, m, lok)
def tulis(s, uk, x, y, z, m, rot=(math.pi / 2, 0, 0), tebal=.008):
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = uk; c.extrude = tebal; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.resolution_u = 4
    try: c.font = bpy.data.fonts.load(os.path.join(os.environ.get('WINDIR', 'C:/Windows'), 'Fonts', 'ariblk.ttf'))
    except Exception: pass
    o = bpy.data.objects.new('t', c); sc.collection.objects.link(o); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    return jadi(me, m, (x, y, z), rot, halus=False)

IMP = {}
def pindai(nm, x, y, z, s=1., rot=(0, 0, 0), hanya=None, kecil=None, tegak=True):
    """Taruh salinan model hasil pindaian. Kilap logam dimatikan karena hanya cahaya baur yang dipanggang."""
    if nm not in IMP:
        a = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(PH, 'm', nm, nm + '.gltf')); n = [o for o in bpy.data.objects if o not in a]; bpy.context.view_layer.update(); IMP[nm] = []
        for o in n:
            if o.type == 'MESH':
                me = o.data.copy(); me.transform(o.matrix_world); IMP[nm].append((o.name, me))
                for m in me.materials:
                    b = m.node_tree.nodes.get('Principled BSDF')
                    if b:
                        for l in list(b.inputs['Metallic'].links): m.node_tree.links.remove(l)
                        b.inputs['Metallic'].default_value = 0; m.use_backface_culling = False
                        if nm == 'food_ginger_01':   # hasil pindaiannya kelabu, jadi dihangatkan
                            k = b.inputs['Base Color']; w = m.node_tree.nodes.new('ShaderNodeVectorMath'); w.operation = 'MULTIPLY'; w.inputs[1].default_value = (1.75, 1.12, .50); m.node_tree.links.new(k.links[0].from_socket, w.inputs[0]); m.node_tree.links.new(w.outputs[0], k)
        for o in n: bpy.data.objects.remove(o, do_unlink=True)
    r = []
    for k, me in IMP[nm]:
        if hanya and not any(h in k for h in hanya): continue
        o = bpy.data.objects.new(k, me.copy()); sc.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = rot; o.scale = (s,) * 3; KEL[kel].append(o); r.append(o)
        if kecil: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = kecil
    return r

# ---------- ruang ----------
LB, DLM, BLK = 6.6, 4.4, 1.9   # lebar, kedalaman, letak dinding belakang
U = .55
kotak(LB + .2, DLM * .75, .05, 0, BLK - DLM * .375, -.05, LANTAI, 0)
JX0, JX1, JZ0, JZ1 = -1.15, 1.15, 1.35, 2.35   # jendela saji di dinding belakang
def dinding(x0, x1, z0, z1, m, tb=.12, maju=0): kotak(x1 - x0, tb, z1 - z0, (x0 + x1) / 2, BLK + tb / 2 - maju, z0, m, 0)
bm = bmesh.new(); gx, gz = (-LB / 2 - .3, JX0, JX1, LB / 2 + .3), (0, JZ0, JZ1, 3.4); q = [[bm.verts.new((x, 0, z)) for z in gz] for x in gx]   # satu bidang berlubang, tanpa sambungan
[bm.faces.new((q[i][j], q[i + 1][j], q[i + 1][j + 1], q[i][j + 1])) for i in range(3) for j in range(3) if (i, j) != (1, 1)]
me = bpy.data.meshes.new('d'); bm.to_mesh(me); bm.free(); jadi(me, KRIM, (0, BLK, 0), halus=False)
T = .15
for i in range(int(LB / T)):
    for j in range(5):
        x, z = -LB / 2 + T * (i + .5), .92 + T * j
        if JX0 - .05 < x < JX1 + .05 and z + T > JZ0 - .02: continue
        kotak(T - .008, .02, T - .008, x, BLK - .008, z, PUTIH if (i * 2 + j) % 5 else TEAL, .006)
kotak(LB, .04, .05, 0, BLK - .012, .92 + T * 5, KAYU, .008)
for s in (-1, 1): kotak(.12, DLM, 3.4, s * (LB / 2 + .06), BLK - DLM / 2, 0, KRIM, 0); kotak(.02, DLM, 1.0, s * (LB / 2 - .01), BLK - DLM / 2, 0, TEAL, .004)
for x in (JX0 - .04, JX1 + .04): kotak(.09, .2, JZ1 - JZ0 + .16, x, BLK + .04, JZ0 - .08, KAYU)
kotak(JX1 - JX0 + .3, .34, .06, 0, BLK - .02, JZ0 - .06, KAYU2); kotak(JX1 - JX0 + .26, .2, .09, 0, BLK + .04, JZ1, KAYU)
kotak(9, .05, 5, 0, BLK + 2.6, -.5, LANGIT, 0)
_m = bpy.data.materials.new('kebun'); _m.use_nodes = True; _n = _m.node_tree; _b = _n.nodes['Principled BSDF']; _c = _n.nodes.new('ShaderNodeTexCoord'); _v = _n.nodes.new('ShaderNodeTexVoronoi'); _v.feature = 'SMOOTH_F1'; _v.inputs['Scale'].default_value = 5; _v.inputs['Smoothness'].default_value = 1; _r = _n.nodes.new('ShaderNodeValToRGB')
_r.color_ramp.elements[0].color = (.32, .52, .12, 1); _r.color_ramp.elements[1].color = (.035, .13, .03, 1); _r.color_ramp.elements[1].position = .75; _e = _r.color_ramp.elements.new(.25); _e.color = (.16, .36, .07, 1)
_n.links.new(_c.outputs['Object'], _v.inputs['Vector']); _n.links.new(_v.outputs['Distance'], _r.inputs[0]); _n.links.new(_r.outputs[0], _b.inputs['Base Color']); _n.links.new(_r.outputs[0], _b.inputs['Emission Color']); _b.inputs['Emission Strength'].default_value = .9; MAT['kebun'] = _m
_g = bpy.data.meshes.new('kb'); _px = [(-4.5 + i * .15) for i in range(61)]; _at = [1.85 + .16 * math.sin(x * 2.1) + .10 * math.sin(x * 5.3 + 1) for x in _px]
_g.from_pydata([(x, 0, -.5) for x in _px] + [(x, 0, a) for x, a in zip(_px, _at)], [], [(i, i + 1, 62 + i, 61 + i) for i in range(60)]); jadi(_g, _m, (0, BLK + 1.9, 0))
N = 13
for i in range(N):   # tenda garis
    w = (JX1 - JX0 + .5) / N; x = JX0 - .25 + w * (i + .5); m = MERAH if i % 2 else PUTIH
    kotak(w - .002, .62, .02, x, BLK - .26, 2.56, m, .004, rot=(math.radians(24), 0, 0)); tabung(w / 2 - .002, .02, x, BLK - .545, 2.42, m, .003, seg=20, rot=(math.pi / 2, 0, 0))
kotak(1.9, .05, .40, 0, BLK - .06, 2.72, KAYU, .02); tulis('WARUNG BERDUA', .20, 0, BLK - .095, 2.92, KUNING)

# ---------- meja dan perabot ----------
def meja(x0, x1, y0, y1, pintu):
    cx, cy, w, d = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0
    kotak(w - .06, d - .08, .78, cx, cy + .02, .08, TEAL, .01); kotak(w - .1, d - .14, .08, cx, cy + .03, 0, HITAM, 0); kotak(w, d, .05, cx, cy, .86, KAYU2, .016)
    for i in range(pintu):
        pw = (w - .06) / pintu; x = x0 + .03 + pw * (i + .5); kotak(pw - .035, .025, .68, x, y0 + .055, .13, warna('teal2', (.065, .34, .33), .45), .012); kotak(.10, .02, .018, x, y0 + .03, .73, KUNING, .006)
meja(-3.2, -.02, 1.22, BLK - .01, 5); meja(.02, 3.2, 1.22, BLK - .01, 5)
for z in (1.86, 2.24):
    for s in (-1, 1): kotak(1.55, .26, .035, s * 2.25, BLK - .13, z, KAYU2, .008); [kotak(.03, .2, .13, s * 2.25 + q, BLK - .11, z - .13, KAYU, .006) for q in (-.6, .6)]
kel = 'isi'
A = .91
def toples(x, y, z, isi, t=.18):
    tabung(.062, t * .72, x, y, z + .004, isi, .01)
    tabung(.066, .028, x, y, z + t * .74, MERAH, .006)
def botol(x, y, z, m, tutup=PUTIH, s=1.): putar([(0, 0), (.032, 0), (.036, .008), (.036, .12), (.014, .165), (.014, .19), (0, .19)], x, y, z, m, 18, skala=s); tabung(.015 * s, .026 * s, x, y, z + .188 * s, tutup, .004, seg=14)
for i, m in enumerate((KUNING, MERAH, TANAH, HIJAU, JINGGA, KAYU2)): toples(-2.85 + i * .23, BLK - .14, 1.895, m, .16 + .03 * (i % 2))
for i, m in enumerate((MERAH, HITAM, KUNING, MERAH, HIJAU)): botol(1.66 + i * .13, BLK - .14, 1.895, m, s=1.05)
for i in range(4): putar([(0, 0), (.05, 0), (.06, .01), (.10, .045), (.097, .047), (.055, .014), (0, .012)], -2.75, BLK - .14, 2.275 + i * .018, PUTIH if i % 2 else TEAL)
for i in range(3): tabung(.045, .10, -2.42 + i * .125, BLK - .14, 2.275, (KUNING, TEAL, MERAH)[i], .008)
putar([(0, 0), (.10, 0), (.13, .02), (.14, .16), (.135, .165), (.125, .02), (0, .015)], 2.62, BLK - .14, 2.275, BAJA); tabung(.09, .12, 2.28, BLK - .14, 2.275, KUNING)
# kaleng kerupuk
kotak(.27, .24, .33, 1.86, BLK - .14, 2.275, BAJA, .015); kotak(.29, .26, .05, 1.86, BLK - .14, 2.60, MERAH, .012); kotak(.19, .01, .17, 1.86, BLK - .262, 2.36, KUNING, .006)
# kiri: talenan, sayur, telur
kotak(.52, .32, .028, -.95, 1.48, A, KAYU, .012); kotak(.20, .006, .045, -.86, 1.40, A + .03, BAJA, .002, rot=(math.radians(88), 0, .35)); kotak(.11, .022, .028, -.715, 1.455, A + .028, HITAM, .006, rot=(0, 0, .35))
def tomat(x, y, z, r=.048): bola(r, x, y, z + r * .85, MERAH, .86); [pipa([(0, 0, 0), (math.cos(a) * .012, math.sin(a) * .012, .006), (math.cos(a) * .026, math.sin(a) * .026, 0)], .004, HIJAU, (x, y, z + r * 1.68), [1, 1, .2]) for a in [i * math.tau / 5 for i in range(5)]]
def cabai(x, y, z, a, m=MERAH): c, s = math.cos(a), math.sin(a); pipa([(0, 0, 0), (.05 * c, .05 * s, .01), (.10 * c - .01 * s, .10 * s + .01 * c, .004), (.135 * c - .03 * s, .135 * s + .03 * c, 0)], .012, m, (x, y, z + .012), [.8, 1, .75, .1]); pipa([(0, 0, 0), (-.03 * c, -.03 * s, .014)], .004, HIJAU, (x, y, z + .012))
def bakul(x, y, r, m=TANAH): putar([(0, .01), (r * .72, .01), (r * .74, 0), (r, .13), (r * 1.05, .135), (r * 1.05, .15), (r * .96, .15), (r * .7, .03), (0, .03)], x, y, A, m, 28); [pipa([(math.cos(a) * r * q, math.sin(a) * r * q, z) for a in [i * math.tau / 20 for i in range(21)]], .006, KAYU2, (x, y, A)) for q, z in ((.86, .05), (.95, .09))]
pindai('wicker_basket_01', -1.60, 1.56, A, 1.0, kecil=.35)
for x, y, z in ((-1.70, 1.52, .05), (-1.58, 1.50, .05), (-1.63, 1.63, .05), (-1.50, 1.60, .055), (-1.62, 1.56, .11)): tomat(x, y, A + z)
pindai('bananas', -2.12, 1.58, A + .01, 1.0, hanya=['bunch'], kecil=.2)
kotak(.44, .32, .05, -2.72, 1.53, A, TANAH, .014)
for i in range(5):
    for j in range(3): putar([(.034 * math.sin(a) * (1 + .12 * math.cos(a)), .044 * -math.cos(a)) for a in [k / 10 * math.pi for k in range(11)]], -2.72 - .16 + i * .08, 1.53 - .09 + j * .09, A + .078, warna('telur', (.80, .50, .32), .5), 14)
for i in range(3): putar([(0, 0), (.008, .002), (.03, .16), (.026, .185), (0, .19)], -.42 + i * .055, 1.42, A + .03, JINGGA, 14, rot=(math.radians(-90), 0, .25 - i * .1)); pipa([(0, 0, 0), (.01, .05, .02), (0, .10, .01)], .010, DAUN, (-.45 + i * .06, 1.61, A + .03), [1, .8, .3])
for i in range(0): putar([(.075 * math.sin(a), .13 * -math.cos(a) * (1 if a > 1.6 else .8)) for a in [k / 12 * math.pi for k in range(13)]], -.34, 1.74, A + .062, UNGU, rot=(0, math.radians(90), .2))
# kanan: kompor dua tungku, wajan, panci, penanak nasi
kotak(1.12, .50, .10, 1.02, 1.54, A, BAJA, .016); kotak(1.06, .43, .012, 1.02, 1.55, A + .098, HITAM, .005)
for x in (.74, 1.30):
    tabung(.055, .02, x, 1.56, A + .11, BAJA); [pipa([(math.cos(a) * .05, math.sin(a) * .05, 0), (math.cos(a) * .062, math.sin(a) * .062, .015), (math.cos(a) * .066, math.sin(a) * .066, .032)], .007, API, (x, 1.56, A + .125), [1, .9, .2]) for a in [i * math.tau / 12 for i in range(12)] if x < 1]
    [kotak(.15, .012, .014, x + math.cos(a) * .08, 1.56 + math.sin(a) * .08, A + .148, HITAM, .003, rot=(0, 0, a)) for a in (.785, 2.356, 3.927, 5.498)]
    tabung(.028, .022, x, 1.292, A + .052, HITAM, .006, rot=(math.pi / 2, 0, 0))
pindai('brass_pot_02', .74, 1.56, A + .163, .95)   # tungku kanan sengaja kosong: panci di situ terlihat seperti tanduk di kepala Sari
putar([(0, 0), (.13, 0), (.15, .02), (.155, .17), (.148, .19), (.10, .235), (.03, .25), (0, .25)], 2.02, 1.56, A, PUTIH, 32); tabung(.022, .02, 2.02, 1.56, A + .25, MERAH); kotak(.10, .012, .06, 2.02, 1.404, A + .05, MERAH, .006)
pindai('metal_jug', 2.42, 1.62, A, .95, kecil=.5)
for i in range(0): putar([(0, 0), (.06, 0), (.07, .008), (.135, .03), (.132, .034), (.066, .013), (0, .012)], 2.45, 1.56, A + i * .014, PUTIH, 28)
for i in range(4): putar([(0, 0), (.035, 0), (.04, .01), (.075, .06), (.072, .062), (.036, .014), (0, .012)], 2.80, 1.50, A + i * .022, (TEAL, PUTIH)[i % 2], 24)
botol(2.98, 1.70, A, MERAH, HIJAU, 1.2); botol(2.86, 1.74, A, HITAM, KUNING, 1.2)
# tabung gas, peralatan gantung, lampu, tanaman, papan menu
pindai('small_lpg_tank', 2.72, .92, 0, .95, kecil=.35)
pipa([(.55, BLK - .05, 0), (.9, BLK - .05, 0)], .01, BAJA, (.72, 0, 1.70))
for i, (r, m) in enumerate(((.05, BAJA), (.045, KAYU2), (.04, BAJA))): x = 1.36 + i * .12; pipa([(0, 0, 0), (0, 0, -.2)], .007, m, (x, BLK - .05, 1.70)); bola(r * .8, x, BLK - .05, 1.47, m, .9, seg=14)
for x in (-1.7, 1.7): pipa([(0, 0, 0), (0, 0, 1.9)], .006, HITAM, (x, .35, 2.42)); putar([(.02, .16), (.05, .15), (.17, .0), (.165, 0), (.045, .14), (.02, .15)], x, .35, 2.28, KUNING if x else MERAH, 28); bola(.05, x, .35, 2.31, LAMPU)
for x in (-.92, -.62, .62, .92): pindai('potted_plant_04', x, BLK - .06, JZ0, .62, (0, 0, x * 3), kecil=.4)
pindai('ceramic_vase_02', -2.98, 1.0, 0, 1.6, kecil=.3); pindai('planter_pot_clay', -2.55, .98, 0, 1.3); pindai('brass_pot_01', -.55, 1.60, A, .8)
kotak(.62, .03, .82, -LB / 2 + .03, .55, 1.35, KAYU, .012, rot=(0, 0, math.pi / 2)); kotak(.54, .012, .74, -LB / 2 + .05, .55, 1.39, warna('papan', (.035, .07, .06), .8), .004, rot=(0, 0, math.pi / 2))
for i, s in enumerate(('MENU', 'NASI GORENG', 'MI REBUS', 'TELUR DADAR', 'ES TEH')): tulis(s, .085 if not i else .052, -LB / 2 + .064, .55, 2.03 - i * .135 - (.03 if i else 0), KUNING if not i else PUTIH, (math.pi / 2, 0, math.pi / 2), .002)
kel = 'isi'
kel = 'depan'
MX, MY0, MY1 = 2.20, -.86, -.22   # meja depan: di antara tokoh dan pemain
kotak(MX * 2 - .10, MY1 - MY0 - .10, .86, 0, (MY0 + MY1) / 2 + .02, 0, KAYU, .01); kotak(MX * 2, MY1 - MY0, .052, 0, (MY0 + MY1) / 2, .858, KAYU2, .018)
T2 = .16
for i in range(int(MX * 2 / T2)):
    for j in range(5): kotak(T2 - .008, .02, T2 - .008, -MX + T2 * (i + .5) + .02, MY0 + .062, .035 + T2 * j, TEAL if (i + j) % 2 else PUTIH, .006)
B = .91
WADAH = [(-1.84, -.70), (-1.56, -.70), (-1.28, -.70), (-1.70, -.43), (-1.42, -.43)]   # cabai, bawang, jahe, jeruk, telur
def mangkuk_bahan(x, y): putar([(0, .004), (.06, .004), (.064, 0), (.070, .004), (.104, .030), (.124, .066), (.126, .074), (.122, .074), (.100, .036), (.066, .013), (0, .012)], x, y, B, KAYU, 48)
for x, y in WADAH: mangkuk_bahan(x, y)
def tumpuk(i, nm, s, daftar, k, miring=True):
    for dx, dy, dz, a in daftar: pindai(nm, WADAH[i][0] + dx, WADAH[i][1] + dy, B + dz, s, (a * .7 if miring else 0, a * .4 if miring else 0, a), kecil=k)
for i in range(22): cabai(WADAH[0][0] + random.uniform(-.045, .02), WADAH[0][1] + random.uniform(-.05, .05), B + .026 + i * .0032, random.uniform(0, 6.3), MERAH if i % 4 else HIJAU)
tumpuk(1, 'yellow_onion', .92, ((-.046, -.03, .016, .3), (.044, -.034, .016, 2.), (.0, .046, .016, 4.), (.004, .0, .062, 1.2)), .35)
tumpuk(2, 'food_ginger_01', .24, ((-.05, -.035, .05, 0), (.01, -.03, .055, 1.4), (.045, .02, .05, 2.6), (-.02, .04, .06, 4.)), .5)
for dx, dy, dz, r in ((-.04, -.03, .075, (1.5, 0, .4)), (.03, -.02, .080, (1.5, 0, 1.6)), (.0, .03, .085, (1.5, 0, 2.7)), (.01, -.045, .098, (1.4, .2, .9))): pindai('food_ginger_01', WADAH[2][0] + dx, WADAH[2][1] + dy, B + dz, .22, r, kecil=.5)
tumpuk(3, 'food_lime_01', 1.0, ((-.05, -.02, .02, .4), (.03, -.045, .02, 1.7), (.045, .035, .02, 3.), (-.02, .05, .02, 4.4), (.0, .0, .066, .8)), .3)
TLR = warna('telur', (.80, .50, .32), .5)
for dx, dy, dz, a in ((-.05, -.03, .055, .3), (.018, -.052, .055, 1.5), (.055, .012, .055, .9), (.0, .052, .055, 2.4), (-.055, .03, .055, 2.), (.0, 0, .098, .6)): putar([(.027 * math.sin(q) * (1 + .12 * math.cos(q)), .035 * -math.cos(q)) for q in [k / 16 * math.pi for k in range(17)]], WADAH[4][0] + dx, WADAH[4][1] + dy, B + dz, TLR, 28, rot=(1.2, 0, a))
pindai('wooden_cutting_board', -.86, -.47, B, 1.0)
# tikar anyam tempat mengoper
putar([(0, .001), (.17, .001), (.175, .005), (.17, .010), (0, .009)], 0, -.50, B, TANAH, 64); [putar([(r - .006, .009), (r, .014), (r + .006, .009)], 0, -.50, B, KAYU2, 64) for r in [.02 + i * .0145 for i in range(11)]]
# kompor satu tungku
KX, KY = .74, -.50
kotak(.46, .40, .055, KX, KY, B, PUTIH, .02); kotak(.40, .34, .006, KX, KY, B + .054, HITAM, .003); tabung(.05, .018, KX, KY, B + .058, HITAM, seg=40)
for a in (.785, 2.356, 3.927, 5.498): kotak(.13, .012, .016, KX + math.cos(a) * .085, KY + math.sin(a) * .085, B + .082, HITAM, .004, rot=(0, 0, a))
tabung(.022, .02, KX, KY - .198, B + .028, TEAL, .005, rot=(math.pi / 2, 0, 0), seg=32)
# tempat saji: baki, tumpukan piring, serbet
kotak(.42, .30, .014, 1.42, -.48, B, KAYU, .006); [kotak(p, l, .03, 1.42 + dx, -.48 + dy, B, KAYU, .006) for p, l, dx, dy in ((.42, .014, 0, .15), (.42, .014, 0, -.15), (.014, .30, .21, 0), (.014, .30, -.21, 0))]
for i in range(5): putar([(0, 0), (.055, 0), (.062, .006), (.105, .022), (.104, .026), (.060, .011), (0, .010)], 1.86, -.44, B + i * .010, PUTIH, 48)
pindai('potted_plant_04', 2.05, -.66, B, .7, kecil=.6)
kel = 'isi'
log('bentuk', {k: len(v) for k, v in KEL.items()})

# ---------- gabung ----------
SET = {}
bpy.context.view_layer.update()
for nm, os_ in KEL.items():
    dg = bpy.context.evaluated_depsgraph_get(); hasil = []
    for o in os_:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world)
        if not me.uv_layers: me.uv_layers.new(name='UVMap')
        me.uv_layers[0].name = 'UVMap'
        while len(me.uv_layers) > 1: me.uv_layers.remove(me.uv_layers[-1])
        for a in [a.name for a in me.color_attributes]: me.color_attributes.remove(me.color_attributes[a])
        p = bpy.data.objects.new('g', me); sc.collection.objects.link(p); hasil.append(p)
    for o in os_: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT'); [p.select_set(True) for p in hasil]; bpy.context.view_layer.objects.active = o = hasil[0]; bpy.ops.object.join(); o.name = o.data.name = nm; SET[nm] = o; me = o.data
    # bagian yang menghadap lantai atau tertutup tidak pernah terlihat
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[f for f in bm.faces if (f.normal.z < -.95 and f.calc_center_median().z < .95) or (nm == 'depan' and f.calc_center_median().z < .84 and f.normal.y > -.2) or (f.calc_center_median().y > 1.9 and f.normal.y > .5)], context='FACES'); bm.to_mesh(me); bm.free()
    u = me.uv_layers.new(name='bake'); me.uv_layers['UVMap'].active_render = True; me.uv_layers.active = u
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.0015, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    log('gabung', nm, sum(len(p.vertices) - 2 for p in me.polygons), 'segitiga')

# ---------- cahaya ----------
def area(lok, tuju, e, uk, c):
    l = bpy.data.objects.new('a', bpy.data.lights.new('a', 'AREA')); l.data.energy = e; l.data.size = uk; l.data.color = c; l.location = lok
    l.rotation_euler = (Vector(tuju) - Vector(lok)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(l)
area((-1.4, -2.4, 3.1), (0, -.4, .9), 60, 1.8, (1, .91, .78)); area((-2.2, -3.6, 3.9), (0, .8, .8), 190, 2.4, (1, .90, .76)); area((3.0, -2.6, 3.2), (0, 1, 1), 70, 2.6, (.78, .88, 1))
area((0, BLK + 1.2, 2.9), (0, 0, .6), 60, 1.6, (1, .84, .62))
for x in (-1.7, 1.7):
    p = bpy.data.objects.new('p', bpy.data.lights.new('p', 'POINT')); p.data.energy = 20; p.data.color = (1, .68, .36); p.data.shadow_soft_size = .08; p.location = (x, .35, 2.2); sc.collection.objects.link(p)
w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.80, .85, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .38; sc.world = w

# ---------- panggang ----------
sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences
for jenis in ('OPTIX', 'CUDA'):
    try: pr.compute_device_type = jenis; pr.get_devices(); [setattr(d, 'use', d.type == jenis) for d in pr.devices]; sc.cycles.device = 'GPU'; break
    except Exception as e: log('gpu', e)
sc.cycles.samples = 24 if CEPAT else 110; sc.cycles.max_bounces = 5; sc.view_settings.view_transform = 'Standard'
sc.render.bake.use_pass_direct = sc.render.bake.use_pass_indirect = True; sc.render.bake.margin = 6
UK = 1024 if CEPAT else 4096
for nm, o in SET.items():
    im = bpy.data.images.new(nm, UK, UK, float_buffer=True)
    for m in o.data.materials: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.name = 'bake'; n.image = im; m.node_tree.nodes.active = n
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    # Kilap bergantung arah pandang, jadi hanya cahaya baur dan pancaran yang dipanggang.
    sc.render.bake.use_pass_glossy = sc.render.bake.use_pass_transmission = False; sc.render.bake.use_pass_diffuse = sc.render.bake.use_pass_emit = True; sc.render.bake.use_pass_color = True
    bpy.ops.object.bake(type='COMBINED'); log('panggang', nm)
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 88; im.save_render(os.path.join(OUT, nm + '.jpg'), scene=sc)
    sc.render.image_settings.quality = 86; im.scale(UK // 2, UK // 2); im.save_render(os.path.join(OUT, nm + '-kecil.jpg'), scene=sc)
    for m in o.data.materials: m.node_tree.nodes.remove(m.node_tree.nodes['bake'])
for nm, o in SET.items():
    o.data.uv_layers.remove(o.data.uv_layers['UVMap']); o.data.materials.clear(); m = bpy.data.materials.new(nm); m.use_nodes = True; o.data.materials.append(m)
    for p in o.data.polygons: p.material_index = 0
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in SET.values()]
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'dapur.gltf'), export_format='GLTF_SEPARATE', use_selection=True, export_normals=False, export_materials='EXPORT')
log('selesai', {f: os.path.getsize(os.path.join(OUT, f)) // 1024 for f in os.listdir(OUT)})
