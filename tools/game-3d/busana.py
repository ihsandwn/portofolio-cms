"""Bagian yang dibuat sendiri: bola mata, warna kulit per titik, celemek, dan material polos."""
import bpy, bmesh, math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import akhir


def halus(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def grup_titik(o, nm):
    g = o.vertex_groups[nm].index
    return [v.index for v in o.data.vertices if any(q.group == g and q.weight > .5 for q in v.groups)]


def koordinat(o):
    a = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)


# ---------- mata ----------
def gambar_mata(nm, iris):
    N = 256; y, x = np.mgrid[0:N, 0:N]; u = (x + .5) / N * 2 - 1; v = (y + .5) / N * 2 - 1; r = np.hypot(u, v)
    c = np.ones((N, N, 3)) * [.93, .92, .90]; c *= (1 - .22 * halus(.6, 1., r))[..., None]
    iris = np.array(iris); R = .68
    dalam = iris * (0.55 + 1.05 * halus(.55, -.55, 0 * v + v)[..., None] * halus(.2, .5, r)[..., None] + .25 * (r / R)[..., None])
    tepi = halus(R + .02, R - .02, r)[..., None]; dalam = dalam * (1 - .65 * halus(R - .14, R, r))[..., None]
    c = c * (1 - tepi) + dalam * tepi
    p = halus(.36, .32, r)[..., None]; c = c * (1 - p) + np.array([.012, .01, .012]) * p
    for cx, cy, s, k in ((-.20, .24, .135, 1.), (.20, -.22, .07, .55)):
        h = (halus(s + .03, s - .02, np.hypot(u - cx, v - cy)) * k)[..., None]; c = c * (1 - h) + h
    s = np.clip(c, 0, 1); s = np.where(s <= .0031308, s * 12.92, 1.055 * s ** (1 / 2.4) - .055)
    im = bpy.data.images.new(nm, N, N); a = np.ones((N, N, 4)); a[..., :3] = s; im.pixels = a.astype(np.float32).ravel(); im.pack(); return im


def mata(badan, rig, iris):
    P = koordinat(badan); info = {}
    for s in 'lr':
        q = P[grup_titik(badan, 'helper-%s-eye' % s)]; c = (q.min(0) + q.max(0)) / 2
        info[s] = (c, float((q[:, 0].max() - q[:, 0].min()) / 2))
    bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
    for s, (c, r) in info.items():
        b = rig.data.edit_bones.new('mata_' + s); b.head = c; b.tail = c + np.array([0, -r * 2, 0]); b.parent = rig.data.edit_bones['head']
    bpy.ops.object.mode_set(mode='OBJECT')
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); asal = []
    for s, (c, r) in info.items():
        m = bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=14, radius=r)
        for v in m['verts']: asal.append(s)
        for f in {f for v in m['verts'] for f in v.link_faces}:
            f.smooth = True
            for l in f.loops:
                d = l.vert.co / r; k = math.acos(max(-1, min(1, -d.y))) / 1.25; h = math.hypot(d.x, d.z) or 1
                l[uv].uv = (.5 + .5 * min(k, 1) * d.x / h, .5 + .5 * min(k, 1) * d.z / h)
        for v in m['verts']: v.co += Vector(c)
    me = bpy.data.meshes.new('mata'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('mata', me); bpy.context.scene.collection.objects.link(o)
    for s in 'lr': o.vertex_groups.new(name='mata_' + s).add([i for i, a in enumerate(asal) if a == s], 1, 'REPLACE')
    o.parent = rig; o.modifiers.new('rig', 'ARMATURE').object = rig
    m = akhir.bahan('mata', (1, 1, 1), .12); t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = gambar_mata('mata', iris)
    m.node_tree.links.new(t.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs['Base Color']); me.materials.append(m)
    return o, info


# ---------- kulit ----------
def warna_kulit(badan, dasar, info, rona_bibir=.6, rambut=None):
    """Pipi, bibir, hidung, dan jari diberi rona lewat warna titik, tanpa tekstur."""
    P = koordinat(badan); n = len(P); dasar = np.array(dasar); C = np.tile(dasar, (n, 1))
    def rona(bobot, w): nonlocal C; b = np.clip(bobot, 0, 1)[:, None]; C = C * (1 - b) + np.array(w) * b
    mt = (info['l'][0] + info['r'][0]) / 2; jar = abs(info['l'][0][0] - info['r'][0][0]); bibir = grup_titik(badan, 'lips')
    mulut = P[bibir].mean(0); merah = dasar * [1.02, .66, .60]; kk = jar / .086; depan = P[:, 1] < mt[1] + .03
    for sx in (-1, 1):
        d = np.linalg.norm((P - [mt[0] + sx * jar * .72, P[:, 1].min(), mt[2] - jar * .62]) * [1, 0, 1.25], axis=1)
        rona(.50 * np.exp(-(d / (jar * .40)) ** 2) * depan, merah)
    hid = np.array([mt[0], 0, mt[2] - jar * .62]); d = np.linalg.norm((P - hid) * [1, 0, 1], axis=1)
    rona(.35 * np.exp(-(d / (jar * .2)) ** 2) * (P[:, 1] < mt[1] - .01), merah)
    w = np.zeros(n); w[bibir] = 1; rona(w * rona_bibir, dasar * [.90, .47, .45])
    nrm = np.empty(n * 3); badan.data.vertices.foreach_get('normal', nrm); nrm = nrm.reshape(-1, 3)
    dalam = (np.abs(P[:, 0] - mulut[0]) < .03 * kk) & (np.abs(P[:, 2] - mulut[2]) < .026 * kk) & (P[:, 1] > mulut[1] + .012 * kk) & (P[:, 1] < mulut[1] + .09 * kk) & (nrm[:, 1] > -.05)
    kulit_luar = np.abs(P[:, 0] - mulut[0]) > np.abs(P[bibir][:, 0] - mulut[0]).max() * .92; dalam &= ~kulit_luar
    rona(dalam * 1., (.22, .045, .05))
    w = np.zeros(n); w[grup_titik(badan, 'ears')] = .3; rona(w, merah)
    w = np.zeros(n); w[grup_titik(badan, 'fingernails')] = .5; rona(w, dasar * .5 + np.array([.5, .42, .40]))
    for g, c in (('helper-upper-teeth', (.9, .88, .84)), ('helper-lower-teeth', (.86, .84, .80)), ('helper-tongue', (.62, .20, .20))):
        w = np.zeros(n); w[grup_titik(badan, g)] = 1; rona(w, c)
    if rambut: rona(halus(mt[2] + jar * .60, mt[2] + jar * .74, P[:, 2]), rambut)   # kulit kepala di balik poni
    a = badan.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[C, np.ones(n)].ravel())
    m = akhir.bahan('kulit', (1, 1, 1), .52, **{'Subsurface Weight': .1})
    v = m.node_tree.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Color'
    m.node_tree.links.new(v.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    badan.data.materials.clear(); badan.data.materials.append(m)
    for p in badan.data.polygons: p.use_smooth = True; p.material_index = 0


# ---------- celemek ----------
def celemek(badan, rig, kain, warna):
    """Kain di depan badan. Posisinya dicari dengan sinar ke arah baju, jadi ikut bentuk tubuh."""
    V, F = [], []
    for o in kain:
        b = len(V); V += [o.matrix_world @ v.co for v in o.data.vertices]; F += [[b + i for i in p.vertices] for p in o.data.polygons]
    pohon = BVHTree.FromPolygons(V, F); P = koordinat(badan)
    pinggul = P[grup_titik(badan, 'joint-pelvis')].mean(0)[2]; leher = P[grup_titik(badan, 'joint-neck')].mean(0)[2]; T = leher - pinggul
    zp, za, zb = pinggul + T * .16, leher - T * .24, pinggul - T * .52; tebal = .011
    bm = bmesh.new()
    def depan(x, z):
        h = pohon.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)), 2)[0]; return h.y if h else None
    NX, NZ = 14, 26; Y = np.full((NZ + 1, NX + 1), np.nan); X = Y.copy(); Z = Y.copy()
    for j in range(NZ + 1):
        z = za + (zb - za) * j / NZ; k = float(halus(za - T * .1, zp + T * .05, z)); lb = .085 + (.155 - .085) * k
        if z < zb + T * .14: lb *= 1 - .10 * (1 - (z - zb) / (T * .14)) ** 2
        for i in range(NX + 1):
            x = lb * (i / NX * 2 - 1); X[j, i], Z[j, i] = x, z; y = depan(x, z); Y[j, i] = np.nan if y is None else y
    for j in range(NZ + 1):
        b = Y[j]; ok = ~np.isnan(b); b[~ok] = np.interp(X[j][~ok], X[j][ok], b[ok]); Y[j] = np.minimum(b, b.min() + (X[j] / .17) ** 2 * .055)
    for j in range(1, NZ + 1):
        if Z[j, 0] < zp: Y[j] = np.minimum(Y[j], Y[j - 1] + .002)
    for _ in range(3): Y[1:-1] = np.minimum(Y[1:-1], (Y[:-2] + 2 * Y[1:-1] + Y[2:]) / 4)
    g = [[bm.verts.new((X[j, i], Y[j, i] - tebal, Z[j, i])) for i in range(NX + 1)] for j in range(NZ + 1)]
    for j in range(NZ):
        for i in range(NX): bm.faces.new((g[j][i], g[j + 1][i], g[j + 1][i + 1], g[j][i + 1]))
    # saku depan
    def titik_kain(u, v):
        i, j = u * NX, v * NZ; a, b = min(int(i), NX - 1), min(int(j), NZ - 1); fu, fv = i - a, j - b; k = lambda M: (M[b, a] * (1 - fu) + M[b, a + 1] * fu) * (1 - fv) + (M[b + 1, a] * (1 - fu) + M[b + 1, a + 1] * fu) * fv
        return k(X), k(Y) - tebal, k(Z)
    sk = []
    for j in range(7):
        br = []
        for i in range(11):
            u, v = .24 + .52 * i / 10, .52 + .19 * j / 6; tepi = min(i, 10 - i, 6 - j) == 0; x, y, z = titik_kain(u, v); br.append(bm.verts.new((x, y - (.0015 if tepi else .007 + (.003 if j == 0 else 0)), z)))
        sk.append(br)
    for j in range(6):
        for i in range(10): bm.faces.new((sk[j][i], sk[j + 1][i], sk[j + 1][i + 1], sk[j][i + 1]))
    def pita(titik_arah, lebar):  # tali: titik dan arah lebarnya
        baris = [[bm.verts.new(p - w * lebar), bm.verts.new(p + w * lebar)] for p, w in titik_arah]
        for a, b in zip(baris, baris[1:]): bm.faces.new((a[0], b[0], b[1], a[1]))
    yc = float(P[grup_titik(badan, 'joint-neck')].mean(0)[1]) + .02
    for sx in (-1, 1):
        t = []
        for q in np.linspace(0, 1, 22):
            x = sx * (.075 + .02 * math.sin(q * math.pi)); a = math.radians(-8 + 196 * q); o = Vector((x, yc, za)); d = Vector((0, -math.cos(a), math.sin(a)))
            h = pohon.ray_cast(o + d, -d, 1.5)[0]
            if h: t.append((h + d * (tebal - .003), Vector((1, 0, 0))))
        pita(t, .013)
    t = []
    for a in np.linspace(math.radians(52), math.radians(308), 34):
        o = Vector((0, yc, zp)); d = Vector((math.sin(a), -math.cos(a), 0)); h = pohon.ray_cast(o + d, -d, 1.5)[0]
        if h: t.append((h + d * (tebal - .004), Vector((0, 0, 1))))
    pita(t, .014)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('celemek'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('celemek', me); bpy.context.scene.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    m = akhir.bahan('celemek', warna, .85); m.use_backface_culling = False; me.materials.append(m)
    salin_bobot(badan, o, rig); return o


def salin_bobot(dari, ke, rig):
    """Bobot tulang diambil dari permukaan badan terdekat."""
    tulang = {b.name for b in rig.data.bones}; sumber = [i for i in grup_titik(dari, 'body')]; D = koordinat(dari)[sumber]
    nm = {g.index: g.name for g in dari.vertex_groups}
    for v in ke.data.vertices:
        d = ((D - np.array(v.co)) ** 2).sum(1); dekat = np.argsort(d)[:6]; w = 1 / (np.sqrt(d[dekat]) + .004); w /= w.sum()
        for i, b in zip(dekat, w):
            for q in dari.data.vertices[sumber[i]].groups:
                if nm[q.group] in tulang and q.weight > .01:
                    g = ke.vertex_groups.get(nm[q.group]) or ke.vertex_groups.new(name=nm[q.group]); g.add([v.index], float(b * q.weight), 'ADD')
    ke.parent = rig; ke.modifiers.new('rig', 'ARMATURE').object = rig


def tebalkan(im, nm):
    """Helai alis dan bulu mata dijadikan satu bentuk padat bergaya kartun."""
    w, h = im.size; a = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[..., 3]; k = max(1, w // 512); a = a[::k, ::k]; h, w = a.shape
    r = max(2, w // 60)
    for sumbu in (0, 1, 0, 1):
        c = np.cumsum(np.pad(a, [(r + 1, r) if s == sumbu else (0, 0) for s in (0, 1)], mode='edge'), axis=sumbu)
        a = (np.take(c, range(2 * r + 1, c.shape[sumbu]), sumbu) - np.take(c, range(0, c.shape[sumbu] - 2 * r - 1), sumbu)) / (2 * r + 1)
    a = halus(.10, .24, a) if nm == 'Eyebrows' else halus(.20, .42, a); o = bpy.data.images.new(nm, w, h, alpha=True); q = np.ones((h, w, 4), np.float32); q[..., 3] = a; o.pixels = q.ravel(); o.pack(); return o


def kecilkan(im, uk):
    if max(im.size) > uk: im.scale(uk * im.size[0] // max(im.size), uk * im.size[1] // max(im.size))
    im.pack(); return im


def cari_gambar(o, kunci):
    """Gambar tekstur asli aset, dicari dari foldernya karena susunan node MPFB tidak bisa diekspor."""
    for m in o.data.materials:
        for n in (m.node_tree.nodes if m else []):
            if n.type == 'TEX_IMAGE' and n.image and kunci in n.image.name.lower(): return n.image


def bertekstur(o, uk=512):
    d, nr = cari_gambar(o, 'diffuse'), cari_gambar(o, 'normal'); m = akhir.bahan(o['jenis'].lower(), (1, 1, 1), .7); nt = m.node_tree; b = nt.nodes['Principled BSDF']
    if d: t = nt.nodes.new('ShaderNodeTexImage'); t.image = kecilkan(d, uk); nt.links.new(t.outputs[0], b.inputs['Base Color'])
    if nr:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = kecilkan(nr, uk); t.image.colorspace_settings.name = 'Non-Color'
        q = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs[0], q.inputs['Color']); nt.links.new(q.outputs[0], b.inputs['Normal'])
    o.data.materials.clear(); o.data.materials.append(m)


def polos(o, warna, kasar=.8, alpha=False):
    """Ganti material foto dengan warna polos. Bentuk alis dan bulu mata tetap dari alpha teksturnya."""
    lama = o.data.materials[0] if o.data.materials else None
    gb = [n.image for n in lama.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image] if lama else []
    m = akhir.bahan(o['jenis'].lower(), warna, kasar); nt = m.node_tree; b = nt.nodes['Principled BSDF']
    if alpha and gb:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = tebalkan(gb[0], o['jenis']); nt.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
    m.use_backface_culling = False; o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True; p.material_index = 0
