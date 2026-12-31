"""Bangun satu tokoh berproporsi manusia dari MPFB: kulit foto, rambut helai, baju berlipat.
Pakai: blender -b --python manusia.py -- <nama> <lihat|ekspor>

Tidak ada bagian badan yang ditarik di luar rentang wajar. Yang diatur hanya target bawaan MakeHuman.
"""
import bpy, bmesh, sys, os, glob, time, importlib
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASET, HASIL = os.path.join(ROOT, 'aset'), os.path.join(ROOT, 'hasil')
nama, mode = (sys.argv[sys.argv.index('--') + 1:] + ['raka', 'lihat'])[:2]
sys.path.insert(0, os.path.join(ROOT, 'skrip'))
from orang import ORANG
import akhir, busana
T = ORANG[nama]
t0 = time.time()
def log(*a): print('##', f'{time.time() - t0:.1f}s', *a, flush=True)

if 'bl_ext.blender_org.mpfb' not in bpy.context.preferences.addons:
    bpy.ops.preferences.addon_enable(module='bl_ext.blender_org.mpfb')
S = 'bl_ext.blender_org.mpfb.services.'
HumanService = importlib.import_module(S + 'humanservice').HumanService
TargetService = importlib.import_module(S + 'targetservice').TargetService
LocationService = importlib.import_module(S + 'locationservice').LocationService
ClothesService = importlib.import_module(S + 'clothesservice').ClothesService
Mhclo = importlib.import_module('bl_ext.blender_org.mpfb.entities.clothes.mhclo').Mhclo
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)

def cari(pola):
    f = sorted(glob.glob(os.path.join(ASET, '**', pola), recursive=True))
    if not f: raise SystemExit('## TIDAK ADA ' + pola)
    return f[0]

# ---------- badan ----------
badan = HumanService.create_human(mask_helpers=False, detailed_helpers=True, macro_detail_dict=T['badan'])
badan.name = nama
sasaran = LocationService.get_mpfb_data('targets')
for frag, w in T['wajah'].items():
    for sisi in (('l-', 'r-') if frag.startswith('*') else ('',)):
        f = glob.glob(os.path.join(sasaran, '*', sisi + frag.lstrip('*') + '.target.gz'))
        if not f: raise SystemExit('## TIDAK ADA target ' + frag)
        TargetService.load_target(badan, f[0], weight=w, name=sisi + frag.lstrip('*'))
TargetService.bake_targets(badan)

EKSPRESI = {
    'kedip': {'eyeBlinkLeft': 1, 'eyeBlinkRight': 1},
    'senyum': {'mouthSmileLeft': .8, 'mouthSmileRight': .8, 'cheekSquintLeft': .4, 'cheekSquintRight': .4, 'eyeSquintLeft': .25, 'eyeSquintRight': .25},
    'kaget': {'browInnerUp': .8, 'browOuterUpLeft': .8, 'browOuterUpRight': .8, 'eyeWideLeft': .5, 'eyeWideRight': .5},
    'sedih': {'browInnerUp': .8, 'mouthFrownLeft': .7, 'mouthFrownRight': .7},
    'fokus': {'browDownLeft': .5, 'browDownRight': .5, 'eyeSquintLeft': .3, 'eyeSquintRight': .3},
    'buka': {'jawOpen': .55},
}
for nm, camp in EKSPRESI.items():
    for u, w in camp.items(): TargetService.load_target(badan, cari(u + '.target'), weight=w, name='_' + u)
    k = badan.shape_key_add(name=nm, from_mix=True); k.value = 0
    for u in camp: badan.shape_key_remove(badan.data.shape_keys.key_blocks['_' + u])
    for kb in badan.data.shape_keys.key_blocks: kb.value = 0
log('ekspresi')
rig = HumanService.add_builtin_rig(badan, 'game_engine')

# ---------- perlengkapan ----------
bagian = []
def pasang(pola, jenis):
    f = cari(pola)
    o = HumanService.add_mhclo_asset(f, badan, asset_type=jenis, subdiv_levels=0, material_type='MAKESKIN')
    o['jenis'] = jenis; o['folder'] = os.path.dirname(f); bagian.append(o)
    if jenis in ('Eyebrows', 'Eyelashes', 'Teeth', 'Tongue', 'Eyes'):
        pas = Mhclo(); pas.load(f); pas.clothes = o
        n = len(o.data.vertices); dasar = np.empty(n * 3); o.data.vertices.foreach_get('co', dasar); hasil = {}
        for nm in EKSPRESI:
            kb = badan.data.shape_keys.key_blocks[nm]; kb.value = 1
            ClothesService.fit_clothes_to_human(o, badan, pas, set_parent=False); kb.value = 0
            a = np.empty(n * 3); o.data.vertices.foreach_get('co', a)
            if np.abs(a - dasar).max() > 2e-4 and jenis != 'Eyes': hasil[nm] = a
        o.data.vertices.foreach_set('co', dasar)
        if hasil:
            o.shape_key_add(name='Basis', from_mix=False)
            for nm, a in hasil.items(): o.shape_key_add(name=nm, from_mix=False).data.foreach_set('co', a)
    log('pasang', o.name, len(o.data.polygons)); return o

def gambar(folder, kunci):
    f = [g for g in glob.glob(os.path.join(folder, '*')) if kunci in os.path.basename(g).lower() and g.lower().endswith(('.png', '.jpg', '.jpeg', '.tif'))]
    return f[0] if f else None

def tekstur(f, nm, uk, ubah=None, data=False):
    """Salinan gambar yang sudah dikecilkan dan diwarnai ulang."""
    a = bpy.data.images.load(f); w, h = a.size
    if max(w, h) > uk: a.scale(uk * w // max(w, h), uk * h // max(w, h)); w, h = a.size
    q = np.array(a.pixels[:], np.float32).reshape(h, w, 4)
    if ubah: q = ubah(q)
    o = bpy.data.images.new(nm, w, h, alpha=True); o.alpha_mode = 'CHANNEL_PACKED'
    if data: o.colorspace_settings.name = 'Non-Color'
    o.pixels = np.clip(q, 0, 1).astype(np.float32).ravel(); o.pack(); return o

def bahan(o, nm, warna=None, normal=None, alpha=False, kasar=.7, kuat=1.):
    m = akhir.bahan(nm, (1, 1, 1), kasar); nt = m.node_tree; b = nt.nodes['Principled BSDF']; m.use_backface_culling = False
    if warna:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = warna; nt.links.new(t.outputs[0], b.inputs['Base Color'])
        if alpha: nt.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
    if normal:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = normal; q = nt.nodes.new('ShaderNodeNormalMap'); q.inputs['Strength'].default_value = kuat
        nt.links.new(t.outputs[0], q.inputs['Color']); nt.links.new(q.outputs[0], b.inputs['Normal'])
    o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True; p.material_index = 0
    return m

lum = lambda q: q[..., :3] @ np.array([.30, .59, .11], np.float32)
def cat_rambut(dasar, terang):
    """Helai rambut dipertahankan, warnanya diganti ke hitam atau cokelat alami."""
    def f(q):
        ada = q[..., 3] > .4; L = lum(q); lo, hi = np.percentile(L[ada], [4, 97]); k = np.clip((L - lo) / (hi - lo), 0, 1)[..., None]
        q[..., :3] = np.array(dasar) * (1 - k) + np.array(terang) * k; return q
    return f

aset_mata = pasang('high-poly.mhclo', 'Eyes')
for pola, jenis, opsi in T['pakai']:
    o = pasang(pola, jenis); d = o['folder']
    df, nr = gambar(d, 'diffuse') or gambar(d, 'texture') or gambar(d, '.png'), gambar(d, 'normal')
    if jenis == 'Hair': bahan(o, 'rambut', tekstur(df, nama + '_rambut', 1024, cat_rambut(*opsi)), tekstur(nr, nama + '_rambut_n', 1024, data=True) if nr else None, True, .5)
    elif jenis in ('Eyebrows', 'Eyelashes'):
        def gelap(q, c=opsi): q[..., :3] = c; return q
        bahan(o, 'alis' if jenis == 'Eyebrows' else 'bulu', tekstur(df, nama + '_' + jenis.lower(), 512, gelap), None, True, .8)
    else:
        nm = 'sepatu' if 'shoes' in pola else 'baju%d' % sum(p['jenis'] == 'Clothes' for p in bagian)
        ao = gambar(d, '_ao')
        def kain(q, f=opsi, ao=ao):
            if ao:
                b = bpy.data.images.load(ao); b.scale(q.shape[1], q.shape[0]); q[..., :3] *= .35 + .65 * np.array(b.pixels[:], np.float32).reshape(q.shape)[..., :1]
            return f(q) if f else q
        bahan(o, nm, tekstur(df, nama + '_' + nm, 512 if 'shoes' in pola else 1024, kain), tekstur(nr, nama + '_' + nm + '_n', 512 if 'shoes' in pola else 1024, data=True) if nr else None, False, .85)

# ---------- kaos dan celana ----------
def pisah(o):
    """Setelan bawaan dipisah jadi kaos dan celana lewat bagian mesh yang tidak tersambung."""
    bm = bmesh.new(); bm.from_mesh(o.data); lihat = set(); atasan = []
    pinggul = np.mean([v.co.z for v in badan.data.vertices if any(q.group == badan.vertex_groups['joint-pelvis'].index for q in v.groups)])
    for f in bm.faces:
        if f in lihat: continue
        t, k = [f], []; lihat.add(f)
        while t:
            x = t.pop(); k.append(x)
            for e in x.edges:
                for y in e.link_faces:
                    if y not in lihat: lihat.add(y); t.append(y)
        z = [v.co.z for x in k for v in x.verts]
        if max(z) > pinggul + .25: atasan += [x.index for x in k]
    bm.free(); return atasan
def warnai_kaos(o, warna, garis):
    """Kaos polos baru: warna sendiri, bayangan lipatan dan normal dari aset asli, tanpa logo."""
    d = o['folder']; ao = bpy.data.images.load(gambar(d, '_ao')); ao.scale(1024, 1024); a = np.array(ao.pixels[:], np.float32).reshape(1024, 1024, 4)[..., :1]
    rng = np.random.default_rng(3); serat = rng.normal(0, .018, (1024, 1024, 1)).astype(np.float32)
    q = np.ones((1024, 1024, 4), np.float32); q[..., :3] = np.array(warna) * (.40 + .60 * a) * (1 + serat)
    im = bpy.data.images.new(nama + '_kaos', 1024, 1024); im.pixels = np.clip(q, 0, 1).ravel(); im.pack(); return im
for o in list(bagian):
    if o['jenis'] != 'Clothes' or 'shoes' in o.name: continue
    atasan = set(pisah(o)); m = o.data.materials[0].copy(); m.name = 'kaos'; o.data.materials.append(m)
    for n in m.node_tree.nodes:
        if n.type == 'TEX_IMAGE' and n.image.colorspace_settings.name != 'Non-Color': n.image = warnai_kaos(o, T['kaos'], None)
    for p in o.data.polygons: p.material_index = int(p.index in atasan)
    o.data.materials[0].name = 'celana'
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
    dua = [x for x in bpy.context.selected_objects]; bagian.remove(o)
    for x in dua:
        x['jenis'] = 'Clothes'; x['folder'] = o['folder']; bagian.append(x); kaos = x.data.materials[0].name.startswith('kaos') if len(x.data.materials) == 1 else x.data.materials[x.data.polygons[0].material_index].name.startswith('kaos')
        x.name = 'kaos' if kaos else 'celana'; akhir.haluskan(x) if kaos or len(x.data.polygons) < 1500 else None
        if not kaos:
            for v in x.data.vertices: v.co += v.normal * .004
    log('pisah', [(x.name, len(x.data.polygons)) for x in dua])

# ---------- kulit dan mata ----------
def rona(q):
    c = q[..., :3] * np.array(T['kulit'], np.float32); q[..., :3] = c; q[..., 3] = 1; return q
kulit = bahan(badan, 'kulit', tekstur(cari(T['tekstur']), nama + '_kulit', 2048, rona), None, False, .5)
kulit.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value = .12
kulit.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value = (.012, .004, .002)
bahan(aset_mata, 'mata', tekstur(cari(T['mata']), nama + '_mata', 512), None, False, .08)
# Selaput bening bola mata dibuang. Kilaunya datang dari material.
bm = bmesh.new(); bm.from_mesh(aset_mata.data); uv = bm.loops.layers.uv.active
pulau, lihat = [], set()
for f in bm.faces:
    if f in lihat: continue
    t, k = [f], []; lihat.add(f)
    while t:
        x = t.pop(); k.append(x)
        for e in x.edges:
            for y in e.link_faces:
                if y not in lihat: lihat.add(y); t.append(y)
    c = np.array([l[uv].uv for x in k for l in x.loops]); pulau.append((k, c.min(0).round(2), c.max(0).round(2)))
bmesh.ops.delete(bm, geom=[x for k, a, b in pulau if a[0] > .8 for x in k], context='FACES'); bm.to_mesh(aset_mata.data); bm.free()

for o in bagian:   # bobot tulang mata
    if o['jenis'] != 'Eyes': continue
    bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT'); P = busana.koordinat(o)
    for s, k in (('l', 1), ('r', -1)):
        q = P[P[:, 0] * k > 0]; c = (q.min(0) + q.max(0)) / 2; r = (q[:, 0].max() - q[:, 0].min()) / 2; c[1] = q[:, 1].min() + r
        b = rig.data.edit_bones.new('mata_' + s); b.head = c; b.tail = c + np.array([0, -r * 2, 0]); b.parent = rig.data.edit_bones['head']
    bpy.ops.object.mode_set(mode='OBJECT'); o.vertex_groups.clear()
    for s, k in (('l', 1), ('r', -1)): o.vertex_groups.new(name='mata_' + s).add([i for i in range(len(P)) if P[i, 0] * k > 0], 1, 'REPLACE')
if T.get('celemek'):
    baju = [o for o in bagian if o['jenis'] == 'Clothes' and 'shoes' not in o.name]
    c = busana.celemek(badan, rig, baju, T['celemek']); c['jenis'] = 'Celemek'; bagian.append(c)
    s = c.modifiers.new('sub', 'SUBSURF'); s.levels = s.render_levels = 1
celana = next(o for o in bagian if o.name.startswith('celana')); zc = busana.koordinat(celana)[:, 2]
akhir.bersihkan(badan)
akhir.buang(badan, {v.index for v in badan.data.vertices if v.co.z < zc.max() - .06})   # kaki tertutup celana dan sepatu
if T.get('ekor'):   # ekor kuda punya dua tulang sendiri supaya bisa berayun
    o = next(x for x in bagian if x['jenis'] == 'Hair'); P = busana.koordinat(o); K = np.array(T['ekor'][0]); za, zb = K[2], P[:, 2].min()
    bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT'); eb = rig.data.edit_bones; induk = eb['head']; tt = []
    for i in range(3):
        z0, z1 = za + (zb - za) * i / 3, za + (zb - za) * (i + 1) / 3; b = eb.new('ekor_%d' % (i + 1)); b.head = (0, K[1], z0); b.tail = (0, K[1], z1); b.parent = induk; induk = b; tt.append((z0 + z1) / 2)
    bpy.ops.object.mode_set(mode='OBJECT'); w = busana.halus(K[1] - .03, K[1] + .01, P[:, 1]) * busana.halus(za + .01, za - .05, P[:, 2])
    t = np.clip((za - P[:, 2]) / (za - zb) * 3 - .5, 0, 2); hd = o.vertex_groups['head']; vg = [o.vertex_groups.new(name='ekor_%d' % (i + 1)) for i in range(3)]
    for i in range(len(P)):
        if w[i] < .01: continue
        for g_ in list(o.data.vertices[i].groups): g_.weight *= 1 - w[i]
        j = int(t[i]); f = t[i] - j; vg[j].add([i], float(w[i] * (1 - f)), 'REPLACE')
        if f > .01 and j < 2: vg[j + 1].add([i], float(w[i] * f), 'REPLACE')
    log('ekor', int((w > .5).sum()), 'rambut', P.min(0).round(3), P.max(0).round(3))
for o in bagian: o['tri'] = sum(len(p.vertices) - 2 for p in o.data.polygons)
log('segitiga', sum(len(p.vertices) - 2 for p in badan.data.polygons), {o.name: o['tri'] for o in bagian})

for o in [badan] + bagian:
    if o.data.shape_keys:
        for n_, w_ in (('senyum', .75), ('kaget', .15)):
            if n_ in o.data.shape_keys.key_blocks: o.data.shape_keys.key_blocks[n_].value = w_
atas = max(v.co.z for v in badan.data.vertices)
akhir.pratinjau(os.path.join(HASIL, nama + '_badan.png'), (0, 0, atas * .52), 4.6, .25)
akhir.pratinjau(os.path.join(HASIL, nama + '_wajah.png'), (0, 0, atas - .13), 1.35, .35)
akhir.pratinjau(os.path.join(HASIL, nama + '_depan.png'), (0, 0, atas - .13), 1.35, 0)
log('selesai', 'tinggi', round(atas, 3))

if mode == 'ekspor':
    for o in [badan] + bagian:
        if o.data.shape_keys:
            for k in o.data.shape_keys.key_blocks: k.value = 0
    tujuan = os.path.join(HASIL, 'manusia', nama); os.makedirs(tujuan, exist_ok=True)
    for f in glob.glob(os.path.join(tujuan, '*')): os.remove(f)
    bpy.ops.object.select_all(action='DESELECT')
    for o in [rig, badan] + bagian: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(tujuan, nama + '.gltf'), export_format='GLTF_SEPARATE', use_selection=True,
        export_apply=False, export_morph_normal=True, export_morph_tangent=False, export_animations=False, export_try_sparse_sk=True, export_def_bones=False)
    log('ekspor', {f: os.path.getsize(os.path.join(tujuan, f)) // 1024 for f in os.listdir(tujuan)})
