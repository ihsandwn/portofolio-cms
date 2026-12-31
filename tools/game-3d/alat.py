"""Alat dan bahan yang bergerak di dalam game. Diterangi langsung, jadi logam dan kulit buah tetap mengilap.
Pakai: blender -b --factory-startup --python alat.py -- <folder keluaran>"""
import bpy, os, sys, math, bmesh
from mathutils import Matrix
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PH = os.path.join(R, 'aset', 'ph', 'm'); OUT = sys.argv[-1]
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; SEMUA = []
def pindai(id, nm, s=1., rasio=1., uk=512, putar=None, hanya=None):
    a = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(PH, id, id + '.gltf')); n = [o for o in bpy.data.objects if o not in a]; bpy.context.view_layer.update(); ms = [o for o in n if o.type == 'MESH' and (not hanya or hanya in o.name)]
    for o in ms: M = o.matrix_world.copy(); o.parent = None; o.data.transform((putar or Matrix()) @ Matrix.Scale(s, 4) @ M); o.matrix_world = Matrix()
    for o in n:
        if o not in ms: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in ms]; bpy.context.view_layer.objects.active = o = ms[0]
    if len(ms) > 1: bpy.ops.object.join()
    if rasio < 1: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = rasio; bpy.ops.object.modifier_apply(modifier='d')
    for m in o.data.materials:
        for x in m.node_tree.nodes:
            if x.type == 'TEX_IMAGE' and x.image and max(x.image.size) > uk: x.image.scale(uk, uk); x.image.pack()
    o.name = o.data.name = nm; SEMUA.append(o); return o
def pusat(o):
    c = [(min(v.co[k] for v in o.data.vertices) + max(v.co[k] for v in o.data.vertices)) / 2 for k in range(3)]
    for v in o.data.vertices: v.co -= type(v.co)(c)
def mat(nm, w, kasar, logam=0, lapis=0):
    m = bpy.data.materials.get(nm) or bpy.data.materials.new(nm); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*w, 1); b.inputs['Roughness'].default_value = kasar; b.inputs['Metallic'].default_value = logam; b.inputs['Coat Weight'].default_value = lapis; b.inputs['Coat Roughness'].default_value = .1; return m
def bubut(nm, prof, m, seg=64):
    v, f = [], []; n = len(prof)
    for r, h in prof: v += [(max(r, 1e-5) * math.cos(i / seg * math.tau), max(r, 1e-5) * math.sin(i / seg * math.tau), h) for i in range(seg)]
    for j in range(n - 1): f += [(j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i) for i in range(seg)]
    me = bpy.data.meshes.new(nm); me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(nm, me); sc.collection.objects.link(o); me.materials.append(m); [setattr(p, 'use_smooth', True) for p in me.polygons]; SEMUA.append(o); return o
def lengkung(P, bagi=8):   # titik kendali jadi profil halus (Catmull-Rom)
    r = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for k in range(bagi): t = k / bagi; r.append(tuple(.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3) for q in (0, 1)))
    return r + [P[-1]]
pusat(pindai('yellow_onion', 'bawang', .95, .4)); pusat(pindai('food_ginger_01', 'jahe', .24, .5, putar=Matrix.Rotation(math.pi / 2, 4, 'Y'))); pusat(pindai('food_lime_01', 'jeruk', 1.05, .25))
pindai('brass_pan_01', 'wajan', 1.72, 1., 1024); pusat(pindai('wooden_spoon', 'centong', 1.15, .4)); pusat(pindai('fish_knife', 'pisau', 1.30, .8))
bubut('telur', [(.028 * math.sin(q) * (1 + .12 * math.cos(q)), .036 * -math.cos(q)) for q in [k / 24 * math.pi for k in range(25)]], mat('kulit_telur', (.72, .40, .24), .45), 40)
# cabai: tabung melengkung yang meruncing
c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .0125; c.bevel_resolution = 8; c.resolution_u = 24; c.use_fill_caps = True; s = c.splines.new('NURBS'); T = [(-.062, 0, .004, .45), (-.055, 0, .002, .9), (-.02, 0, -.004, 1.), (.02, 0, -.003, .85), (.052, .004, .006, .45), (.072, .008, .016, .06)]
s.points.add(len(T) - 1); s.use_endpoint_u = True; s.order_u = 4
for p, (x, y, z, r) in zip(s.points, T): p.co = (x, y, z, 1); p.radius = r
o = bpy.data.objects.new('t', c); sc.collection.objects.link(o); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); me.materials.clear(); me.materials.append(mat('kulit_cabai', (.60, .012, .008), .22, 0, .6)); o = bpy.data.objects.new('cabai', me); sc.collection.objects.link(o); [setattr(p, 'use_smooth', True) for p in me.polygons]
g = bubut('tangkai', lengkung([(0, .028), (.003, .027), (.0028, .012), (.006, .004), (.0095, 0), (.008, -.004), (0, -.005)], 4), mat('tangkai', (.10, .26, .04), .5), 16); g.data.transform(Matrix.Translation((-.060, 0, .004)) @ Matrix.Rotation(-math.pi / 2, 4, 'Y')); SEMUA.remove(g)
bpy.ops.object.select_all(action='DESELECT'); g.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.join(); SEMUA.append(o)
KER = mat('keramik', (.86, .84, .78), .18, 0, .5)
bubut('mangkuk', lengkung([(0, .010), (.040, .010), (.043, 0), (.050, 0), (.052, .012), (.082, .034), (.104, .068), (.112, .098), (.1095, .1005), (.106, .098), (.098, .070), (.076, .040), (.045, .022), (0, .019)], 6), KER, 72)
bubut('bel', lengkung([(0, .062), (.005, .062), (.007, .056), (.006, .050), (.020, .046), (.036, .032), (.042, .014), (.044, .012), (.044, .008), (0, .008)], 6), mat('kuningan', (.80, .52, .18), .22, 1), 56)
for o in SEMUA: print('##', o.name, sum(len(p.vertices) - 2 for p in o.data.polygons), [round(x, 3) for x in o.dimensions])
os.makedirs(OUT, exist_ok=True); bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in SEMUA]
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'alat.gltf'), export_format='GLTF_SEPARATE', use_selection=True, export_image_format='JPEG', export_jpeg_quality=85, export_animations=False)
print('##', {f: os.path.getsize(os.path.join(OUT, f)) // 1024 for f in os.listdir(OUT)})
