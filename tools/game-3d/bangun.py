"""Alat bangun bersama untuk latar game: material, bentuk, pindaian, lalu panggang cahaya dan ekspor.
Dipakai ruang.py. Isinya berasal dari dapur2.py, yang tetap berdiri sendiri.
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
# ---------- bentuk ----------
KEL = {}; _kel = ['ruang']
def kelompok(n): _kel[0] = n; KEL.setdefault(n, [])
kelompok('ruang')
def jadi(me, m, lok=(0, 0, 0), rot=(0, 0, 0), bevel=0, halus=True, seg=2):
    o = bpy.data.objects.new('o', me); sc.collection.objects.link(o); o.location = lok; o.rotation_euler = rot; me.materials.append(m)
    for p in me.polygons: p.use_smooth = halus
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.harden_normals = True
    KEL[_kel[0]].append(o); return o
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
        o = bpy.data.objects.new(k, me.copy()); sc.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = rot; o.scale = (s,) * 3; KEL[_kel[0]].append(o); r.append(o)
        if kecil: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = kecil
    return r


# ---------- cahaya ----------
def area(lok, tuju, e, uk, c):
    l = bpy.data.objects.new('a', bpy.data.lights.new('a', 'AREA')); l.data.energy = e; l.data.size = uk; l.data.color = c; l.location = lok
    l.rotation_euler = (Vector(tuju) - Vector(lok)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(l)

def selesai(NAMA, tersembunyi=lambda nm, n, c: False):
    """Gabung tiap kelompok jadi satu mesh, panggang cahayanya, lalu ekspor NAMA.gltf."""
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
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[f for f in bm.faces if tersembunyi(nm, f.normal, f.calc_center_median())], context='FACES'); bm.to_mesh(me); bm.free()
        u = me.uv_layers.new(name='bake'); me.uv_layers['UVMap'].active_render = True; me.uv_layers.active = u
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.0015, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
        log('gabung', nm, sum(len(p.vertices) - 2 for p in me.polygons), 'segitiga')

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
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, NAMA + '.gltf'), export_format='GLTF_SEPARATE', use_selection=True, export_normals=False, export_materials='EXPORT')
    log('selesai', {f: os.path.getsize(os.path.join(OUT, f)) // 1024 for f in os.listdir(OUT)})
