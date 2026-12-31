"""Bersihkan bagian tersembunyi, pasang material, lalu render pratinjau."""
import bpy, bmesh, math, os
from mathutils import Vector


def buang(o, pilih):
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.index in pilih], context='VERTS')
    bm.to_mesh(o.data); bm.free(); o.data.update()


def bersihkan(badan):
    """Badan di bawah baju dan bentuk bantu tidak pernah terlihat."""
    grup = {g.index: g.name for g in badan.vertex_groups}
    badan_idx = badan.vertex_groups['body'].index
    hapus = set()
    for v in badan.data.vertices:
        g = {q.group for q in v.groups if q.weight > .5}
        if badan_idx not in g or any(grup[i].startswith('Delete.') for i in g): hapus.add(v.index)
    for m in [m for m in badan.modifiers if m.type == 'MASK']: badan.modifiers.remove(m)
    buang(badan, hapus)


def bahan(nm, warna, kasar, **k):
    m = bpy.data.materials.new(nm); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*warna, 1); b.inputs['Roughness'].default_value = kasar
    for a, v in k.items(): b.inputs[a].default_value = v
    return m


def kulit(badan, warna):
    badan.data.materials.clear()
    badan.data.materials.append(bahan('kulit', warna, .55, **{'Subsurface Weight': .12}))
    for p in badan.data.polygons: p.use_smooth = True; p.material_index = 0


def pratinjau(berkas, pusat, jarak, sudut=0., lebar=700, tinggi=900):
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE_NEXT'; sc.eevee.taa_render_samples = 12
    sc.render.resolution_x, sc.render.resolution_y = lebar, tinggi
    sc.view_settings.view_transform = 'Khronos PBR Neutral'
    if 'cam' not in bpy.data.objects:
        c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(c); sc.camera = c
        c.data.lens = 70
        lampu = [((-2, -3, 3.4), 170, 1.6, (1, .95, .88)), ((3, -2, 2), 70, 2.5, (.85, .92, 1)), ((.5, 3, 3), 160, 1.2, (1, 1, 1))]
        for i, (pos, e, uk, w) in enumerate(lampu):
            l = bpy.data.objects.new('l%d' % i, bpy.data.lights.new('l%d' % i, 'AREA'))
            l.data.energy = e; l.data.size = uk; l.data.color = w; l.location = pos
            l.rotation_euler = (Vector((0, 0, 1.2)) - l.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(l)
        w = bpy.data.worlds.new('w'); w.use_nodes = True; latar = w.node_tree.nodes['Background']
        latar.inputs[0].default_value = (.62, .72, .80, 1); latar.inputs[1].default_value = .55; sc.world = w
    c = sc.camera; p = Vector(pusat)
    c.location = p + Vector((math.sin(sudut) * jarak, -math.cos(sudut) * jarak, .04 * jarak))
    c.rotation_euler = (p - c.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = berkas; bpy.ops.render.render(write_still=True)


def haluskan(o):
    """Tepi baju yang patah-patah dibulatkan."""
    bpy.context.view_layer.objects.active = o; m = o.modifiers.new('halus', 'SUBSURF'); m.levels = 1
    while o.modifiers[0] != m: bpy.ops.object.modifier_move_up(modifier=m.name)
    bpy.ops.object.modifier_apply(modifier=m.name)
