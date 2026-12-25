"""Maakt alle 3D-modellen van de Breinrace in Blender (pip install bpy).
Gebruik: python maak_modellen.py  ->  ../models/*.glb en ./*.blend
Spel-as z = Blender-as -y."""
import bpy, bmesh, json, math, random, os, sys
from mathutils import Vector, Matrix, noise
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'models')
BAAN = json.load(open(os.path.join(HERE, 'baan.json'))); N = len(BAAN); W = 9
ALLEEN = sys.argv[1:] or ['kart', 'dingen', 'map']
random.seed(11)

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c) + (1,)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def link(o): bpy.context.scene.collection.objects.link(o); return o
def active(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def apply(o):
    active(o); bpy.ops.object.convert(target='MESH'); return o
def smooth(o, on=True):
    for p in o.data.polygons: p.use_smooth = on
    return o

# ---------- bouwstenen ----------
def bm_obj(name, fn):
    bm = bmesh.new(); fn(bm); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return link(bpy.data.objects.new(name, me))
def box(size, loc=(0, 0, 0), bevel=0, seg=2, rot=None):
    def f(bm):
        bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts)
        if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, affect='EDGES', profile=.5)
    o = bm_obj('box', f); o.location = loc
    if rot: o.rotation_euler = rot
    return o
def cone(r1, r2, h, loc=(0, 0, 0), v=8, rot=None, caps=True):
    o = bm_obj('cone', lambda bm: bmesh.ops.create_cone(bm, cap_ends=caps, segments=v, radius1=r1, radius2=r2, depth=h)); o.location = loc
    if rot: o.rotation_euler = rot
    return o
def ico(r, loc=(0, 0, 0), sub=2, scale=(1, 1, 1), jit=0):
    def f(bm):
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
        for v in bm.verts: v.co *= 1 + (noise.noise(v.co * .9 / r + Vector(loc)) * jit)
    o = bm_obj('ico', f); o.location = loc; o.scale = scale; return o
def torus(R, r, loc=(0, 0, 0), rot=None, a=24, b=10):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=a, minor_segments=b, location=loc, rotation=rot or (0, 0, 0)); return bpy.context.object
def mesh(verts, faces, cols=None):
    me = bpy.data.meshes.new('m'); me.from_pydata(verts, [], faces); o = link(bpy.data.objects.new('m', me))
    if cols: paint(o, cols)
    return o
def paint(o, c):
    """c = één kleur, of een kleur per vlak"""
    at = o.data.color_attributes.new('Kleur', 'FLOAT_COLOR', 'CORNER'); one = isinstance(c, str)
    if one: c1 = lin(c)
    for p in o.data.polygons:
        k = c1 if one else c[p.index]
        for l in p.loop_indices: at.data[l].color = k
    return o
def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.join(); o = bpy.context.object; o.name = name; return o
def export(name, vcol=False):
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, name + '.blend'), compress=True)
    kw = dict(filepath=os.path.join(OUT, name + '.glb'), export_format='GLB', export_yup=True, export_apply=True, export_texcoords=False, export_animations=False)
    if vcol: kw.update(export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    bpy.ops.export_scene.gltf(**kw); print(name, os.path.getsize(kw['filepath']) // 1024, 'KB')
MATS = {}
def mat(name, c, metal=0, rough=.5, emit=None):
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = lin(c); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if emit: b.inputs['Emission Color'].default_value = lin(emit); b.inputs['Emission Strength'].default_value = 1
    return m
def M(o, m, sm=True): o.data.materials.clear(); o.data.materials.append(m); return smooth(o, sm)

# ---------- KART ----------
def kart():
    reset(); lak = mat('Lak', '#ff5a4e', .1, .28); lak2 = mat('Wit', '#ffffff', 0, .35); zw = mat('Zwart', '#1b1940', 0, .6); rub = mat('Rubber', '#191727', 0, .9); chroom = mat('Chroom', '#cfd6ea', .5, .3); geel = mat('Geel', '#ffd31a', 0, .4); lamp = mat('Lamp', '#fff6c8', 0, .2, '#fff0a0')
    P = []
    # carrosserie: gladde vorm met subdivision (voorkant = -y)
    prof = [(2.0, .62, .55, .95), (1.2, .95, .5, 1.15), (.1, .92, .48, .95), (-1.2, .82, .48, 1.05), (-2.2, .62, .5, .98), (-3.0, .34, .56, .82)]
    v = []; f = []
    for y, w, z0, z1 in prof: v += [(-w, y, z0), (w, y, z0), (w * .86, y, z1), (-w * .86, y, z1)]
    for i in range(len(prof) - 1):
        for k in range(4): a = i * 4 + k; b = i * 4 + (k + 1) % 4; f.append((a, b, b + 4, a + 4))
    f += [(3, 2, 1, 0), tuple(range((len(prof) - 1) * 4, len(prof) * 4))]
    body = mesh(v, f); bm = bmesh.new(); bm.from_mesh(body.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(body.data); bm.free()
    s = body.modifiers.new('s', 'SUBSURF'); s.levels = 2; P.append(M(apply(body), lak))
    st = ico(.5, (0, -1.55, 1.02), 3, (.42, 2.4, .32)); P.append(M(st, lak2))
    for x in (-1, 1):
        P.append(M(box((.62, 2.1, .5), (x * 1.12, .05, .68), .2, 4), lak)); P.append(M(box((.2, 1.5, .1), (x * 1.18, .05, .95), .04, 2), lak2))
        P.append(M(cone(.13, .2, 1.1, (x * .55, 2.35, 1.0), 14, (math.radians(-78), 0, 0)), chroom)); P.append(M(cone(.1, .1, .9, (x * .55, 1.75, .9), 10, (math.radians(-78), 0, 0)), chroom))
        P.append(M(ico(.2, (x * .42, -2.72, .82), 3, (1, .7, 1)), lamp))
        P.append(M(box((.14, .4, .95), (x * .72, 1.75, 1.45), .05, 2, (math.radians(-12), 0, 0)), zw)); P.append(M(box((.14, .95, .62), (x * 1.32, 1.9, 1.98), .06, 3), lak2))
        for y in (-1.5, 1.3): P.append(M(cone(.09, .09, 1.1, (x * .85, y, .6), 8, (0, math.pi / 2, 0)), chroom))
    P.append(M(box((2.6, .8, .14), (0, 1.9, 2.0), .06, 3, (math.radians(-9), 0, 0)), lak))
    P.append(M(box((2.5, .42, .26), (0, -3.05, .5), .12, 4), lak2)); P.append(M(box((1.5, .3, .16), (0, -3.18, .5), .07, 3), zw)); P.append(M(box((2.1, .3, .26), (0, 2.25, .55), .1, 3), lak2))
    P.append(M(box((1.35, .4, 1.35), (0, .95, 1.45), .18, 4, (math.radians(-12), 0, 0)), zw)); P.append(M(box((1.3, 1.1, .3), (0, .35, 1.02), .12, 3), zw))
    P.append(M(box((.95, .7, .5), (0, 1.75, 1.1), .1, 3), chroom))
    for i in range(3): P.append(M(box((1.02, .1, .1), (0, 1.55 + i * .2, 1.38), .03, 1), zw))
    P.append(M(torus(.36, .07, (0, -.62, 1.42), (math.radians(62), 0, 0), 24, 8), zw)); P.append(M(cone(.06, .06, .9, (0, -.95, 1.25), 8, (math.radians(62), 0, 0)), chroom))
    P.append(M(cone(.3, .3, .05, (0, -2.02, 1.12), 24, (math.radians(9), 0, 0)), geel))
    b = join(P, 'kart')
    for nm, x, y, r, w in (('wiel_vl', -1.35, -1.5, .6, .55), ('wiel_vr', 1.35, -1.5, .6, .55), ('wiel_al', -1.4, 1.35, .72, .7), ('wiel_ar', 1.4, 1.35, .72, .7)):
        side = 1 if x > 0 else -1; Q = [M(torus(r * .7, r * .3, (0, 0, 0), (0, math.pi / 2, 0), 28, 12), rub)]; Q[0].scale = (1, 1, w / (r * .6) * .95)
        Q.append(M(cone(r * .62, r * .62, w * .7, (0, 0, 0), 24, (0, math.pi / 2, 0)), lak2)); Q.append(M(cone(r * .2, r * .16, .12, (side * w * .4, 0, 0), 12, (0, side * math.pi / 2, 0)), geel))
        for k in range(5): a = k / 5 * math.tau; Q.append(M(box((w * .74, r * .16, r * .42), (0, math.sin(a) * r * .38, math.cos(a) * r * .38), .02, 1, (-a, 0, 0)), zw, False))
        for k in range(14): a = k / 14 * math.tau; Q.append(M(box((w * .95, r * .13, r * .1), (0, math.sin(a) * r * .985, math.cos(a) * r * .985), .015, 1, (-a, 0, 0)), rub, False))
        o = join(Q, nm); o.location = (x, y, r)
    export('kart')

# ---------- VOORWERPEN ----------
def dingen():
    reset(); geel = mat('Geel', '#ffd31a', 0, .3); wit = mat('Wit', '#ffffff', 0, .5); br = mat('Bruin', '#6b4326', 0, .8); room = mat('Room', '#fff3b8', 0, .6); ijs = mat('Ijs', '#cdefff', 0, .35); roze = mat('Roze', '#ff5fa8', 0, .35)
    # vraagtekendoos
    q = [M(box((2.3, 2.3, 2.3), (0, 0, 0), .32, 5), geel)]
    for ax in range(3):
        for a in (-1, 1):
            for b in (-1, 1): l = [0, 0, 0]; l[(ax + 1) % 3] = a * 1.05; l[(ax + 2) % 3] = b * 1.05; s = [.3, .3, .3]; s[ax] = 2.5; q.append(M(box(s, l, .1, 3), roze))
    cu = bpy.data.curves.new('vt', 'FONT'); cu.body = '?'; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.size = 2.1; cu.extrude = .1; cu.bevel_depth = .05; cu.offset = .03
    for i in range(4):
        t = link(bpy.data.objects.new('vt', cu.copy())); a = i * math.pi / 2; t.rotation_euler = (math.pi / 2, 0, a); t.location = (math.sin(a) * 1.18, -math.cos(a) * 1.18, 0); q.append(M(apply(t), wit))
    join(q, 'doos')
    # bananenschil: vier gebogen flappen
    q = []
    for k in range(4):
        a = k * math.pi / 2 + .4; v = []; f = []
        for i in range(9):
            t = i / 8; r = .1 + 1.45 * math.sin(t * 1.75); z = 1.35 * math.cos(t * 1.62) + .12; w = .42 * math.sin(math.pi * (.18 + t * .8)) + .02
            for s_ in (-1, 0, 1): v.append((r * math.cos(a) - s_ * w * math.sin(a), r * math.sin(a) + s_ * w * math.cos(a), z + (.1 if s_ == 0 else 0)))
        for i in range(8):
            for s_ in range(2): p = i * 3 + s_; f.append((p, p + 1, p + 4, p + 3))
        o = mesh(v, f); m = o.modifiers.new('d', 'SOLIDIFY'); m.thickness = .12; m = o.modifiers.new('s', 'SUBSURF'); m.levels = 1; q.append(M(apply(o), geel))
    q.append(M(cone(.14, .1, .5, (0, 0, 1.6), 8), br)); q.append(M(ico(.24, (0, 0, 1.3), 2), room)); join(q, 'banaan')
    q = [M(ico(1.25, (0, 0, 0), 4, jit=.12), ijs)]
    for i in range(14): u = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized() * 1.2; q.append(M(ico(.22, u, 1), wit, False))
    join(q, 'sneeuwbal')
    # bom met lont en oogjes (voorkant = -y)
    zw = mat('Bomblauw', '#2c2f66', .1, .25); vuur = mat('Vuur', '#ff9d1f', 0, .4, '#ff9d1f'); oog = mat('Pupil', '#14123a', 0, .3)
    q = [M(ico(1.35, (0, 0, 0), 4), zw), M(cone(.5, .5, .35, (0, 0, 1.38), 20), mat('Dop', '#8b90c9', .3, .4))]
    for i in range(6): t = i / 5; q.append(M(ico(.13, (.55 * t * t, 0, 1.55 + .8 * t), 2), br))
    q.append(M(ico(.3, (.6, 0, 2.45), 1), vuur, False))
    for s_ in (-1, 1): q += [M(ico(.36, (s_ * .46, -1.12, .22), 3, (1, .55, 1.15)), wit), M(ico(.17, (s_ * .42, -1.33, .2), 3, (1, .5, 1.1)), oog)]
    join(q, 'bom')
    # raket (neus naar -y); 'Lak' krijgt in het spel de teamkleur
    lak = mat('Lak', '#ff5a4e', .1, .25); R = (math.pi / 2, 0, 0); q = []
    prof = [(2.6, .75), (2.2, 1.12), (1.2, 1.3), (0, 1.32), (-1.1, 1.2), (-2, .95), (-2.7, .6), (-3.2, .22), (-3.35, .02)]
    def huid(p, m):
        n = 28; v = [(r * math.cos(i / n * math.tau), y, r * math.sin(i / n * math.tau)) for y, r in p for i in range(n)]
        o = mesh(v, [(a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i) for a in range(len(p) - 1) for i in range(n)]); return M(o, m)
    q += [huid(prof[:6], wit), huid(prof[5:], lak), M(cone(.95, .7, .7, (0, 2.8, 0), 24, R), oog), M(torus(1.3, .12, (0, 1.2, 0), R, 32, 8), lak)]
    for i in range(3):
        a = math.pi / 2 + i * math.tau / 3; d = Vector((math.cos(a), 0, math.sin(a))); n = Vector((-math.sin(a), 0, math.cos(a))) * .13; P = [d * .9 + Vector((0, .5, 0)), d * 2.5 + Vector((0, 2.3, 0)), d * 2.5 + Vector((0, 3.3, 0)), d * .8 + Vector((0, 2.5, 0))]
        q.append(M(mesh([p + n for p in P] + [p - n for p in P], [(0, 1, 2, 3), (7, 6, 5, 4)] + [(j, j + 4, (j + 1) % 4 + 4, (j + 1) % 4) for j in range(4)]), lak, False))
    for s_ in (-1, 1): q += [M(ico(.46, (s_ * 1.18, -1, .35), 3, (.45, 1, 1)), mat('Raam', '#28b7f5', .1, .15))]
    o = join(q, 'raket'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    export('dingen')

# ---------- EILAND ----------
CX, CY = 20, -8
def road_d(x, y): return min(math.hypot(p[0] - x, -p[1] - y) for p in BAAN[::4])
def rand(x, y):  # >0 = binnen het eiland
    a = math.atan2((y - CY) / .82, x - CX); r = math.hypot(x - CX, (y - CY) / .82); return 278 + 14 * math.sin(a * 3 + 1) + 9 * math.sin(a * 7) - r
VULK = (-262 + 6, 0)
SP = {}  # vaste plekken worden hieronder gezocht
def hoogte(x, y, d=None):
    d = road_d(x, y) if d is None else d; e = rand(x, y); k = min(1, max(0, (d - 19) / 45)); k = k * k * (3 - 2 * k)
    h = k * (5 + 9 * noise.noise(Vector((x * .016, y * .016, 3))) + 3 * noise.noise(Vector((x * .05, y * .05, 9))))
    if e < 34: h = h * max(0, e / 34) - (max(0, 14 - e) * .55)
    return h
def eiland():
    st = 4.2; nx, ny = 146, 122; V = []; D = []
    for j in range(ny):
        for i in range(nx):
            x = CX + (i - nx / 2) * st; y = CY + (j - ny / 2) * st
            if 0 < i < nx - 1 and 0 < j < ny - 1: x += random.uniform(-1, 1); y += random.uniform(-1, 1)
            d = road_d(x, y); h = hoogte(x, y, d)
            if d < 13: h = -.25
            V.append((x, y, max(h, -9))); D.append(d)
    F = []; C = []
    gr = [lin(c) for c in ('#6ad24f', '#5cc64a', '#7bdc55')]; zand = lin('#ffe09a'); rots = lin('#b59a86'); don = lin('#3fae4c')
    for j in range(ny - 1):
        for i in range(nx - 1):
            a = j * nx + i; b, c, e = a + 1, a + nx + 1, a + nx
            if max(V[a][2], V[c][2]) < -6: continue
            for t in ((a, b, c), (a, c, e)):
                x = sum(V[k][0] for k in t) / 3; y = sum(V[k][1] for k in t) / 3; z = [V[k][2] for k in t]; F.append(t); sl = max(z) - min(z); r = rand(x, y)
                C.append(zand if r < 20 + 5 * noise.noise(Vector((x * .06, y * .06, 0))) else rots if sl > 4 else don if noise.noise(Vector((x * .03, y * .03, 5))) > .22 else gr[random.randrange(3)])
    o = mesh(V, F, C); return o
def lint(o1, o2, z, kleur, stap=1, van=0, tot=N):
    v = []; f = []; c = []
    for i in range(van, tot, stap):
        n = len(v)
        for q in (i, i + stap):
            p = BAAN[q % N]
            for o in (o1, o2): v.append((p[0] - p[3] * o, -(p[1] + p[2] * o), z))
        f.append((n, n + 2, n + 3, n + 1)); c.append(kleur(i))
    o = mesh(v, f, c); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for fc in bm.faces:
        if fc.normal.z < 0: fc.normal_flip()
    bm.to_mesh(o.data); bm.free(); return o
def op_baan(i, off, z=0):
    p = BAAN[int(i) % N]; return Vector((p[0] - p[3] * off, -(p[1] + p[2] * off), z)), math.atan2(p[2], p[3])  # draaiing zodat -y langs de baan wijst
def zet(objs, loc, rz=0, s=1):
    for o in objs:
        o.location = Matrix.Rotation(rz, 3, 'Z') @ (Vector(o.location) * s) + Vector(loc); o.rotation_euler.rotate(Matrix.Rotation(rz, 3, 'Z')) if o.rotation_mode != 'QUATERNION' else None; o.scale = Vector(o.scale) * s
    return objs
def c(o, k): return paint(o, k)
def den(): return [c(cone(.7, .5, 3, (0, 0, 1.4), 6), '#8a5a3c')] + [c(cone(3.2 - i * .75, .25, 3.6, (0, 0, 4 + i * 2.1), 8), k) for i, k in enumerate(('#1f8f5c', '#28a266', '#38b873'))]
def loof(k): return [c(cone(.8, .55, 4.4, (0, 0, 2), 6), '#8a5a3c'), c(ico(3, (0, 0, 6.4), 2, (1, 1, .92), .25), k), c(ico(1.9, (1.9, .4, 5.4), 1, jit=.2), k), c(ico(1.7, (-1.7, -.8, 5.8), 1, jit=.2), k)]
def palm():
    q = []; x = 0
    for i in range(6): q.append(c(cone(.62 - i * .05, .5 - i * .05, 1.9, (x, 0, .9 + i * 1.6), 7, (0, .1 + i * .03, 0)), '#b07a4a' if i % 2 else '#9a6840')); x += .16 + i * .07
    for k in range(7):
        a = k / 7 * math.tau; v = []; f = []
        for i in range(6): t = i / 5; r = t * 4.8; z = 10.2 + 1.5 * math.sin(t * 2.5) - 2.8 * t * t; w = .85 * math.sin(math.pi * (.12 + t * .86)); v += [(x + r * math.cos(a) + w * math.sin(a), r * math.sin(a) - w * math.cos(a), z - .35), (x + r * math.cos(a), r * math.sin(a), z), (x + r * math.cos(a) - w * math.sin(a), r * math.sin(a) + w * math.cos(a), z - .35)]
        for i in range(5):
            for s in range(2): p = i * 3 + s; f.append((p, p + 1, p + 4, p + 3))
        o = mesh(v, f); m = o.modifiers.new('d', 'SOLIDIFY'); m.thickness = .12; q.append(c(apply(o), '#2fb35a' if k % 2 else '#49c96a'))
    return q + [c(ico(.45, (x + .4, .3, 9.8), 1), '#6b4326'), c(ico(.45, (x - .3, -.4, 9.8), 1), '#6b4326')]
def paddo(k):
    q = [c(cone(1.1, .8, 4, (0, 0, 2), 10), '#fff1d8'), c(ico(3.4, (0, 0, 4), 3, (1, 1, .72)), k)]
    for i in range(9): a = i * 2.4; e = .25 + (i % 3) * .42; u = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))) * 3.32; q.append(c(ico(.62, (u.x, u.y, 4 + u.z * .72), 1, (1, 1, .7)), '#ffffff'))
    return q
def huis(m, d):
    q = [c(box((7, 6, 5), (0, 0, 2.5), .15, 1), m)]; v = [(-4.2, -3.8, 5), (4.2, -3.8, 5), (4.2, 3.8, 5), (-4.2, 3.8, 5), (-4.2, 0, 9), (4.2, 0, 9)]; q.append(mesh(v, [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (3, 2, 1, 0)], None)); c(q[-1], d)
    q += [c(box((1.5, .3, 2.8), (0, -3.05, 1.4), .05, 1), '#7a4a2c'), c(box((1.1, 1.1, 3), (2.2, 1.4, 8.2), .05, 1), '#c96b52')]
    for x in (-2.3, 2.3): q += [c(box((1.6, .25, 1.6), (x, -3.05, 3), .05, 1), '#ffffff'), c(box((1.2, .3, 1.2), (x, -3.1, 3), .03, 1), '#5ac8fa')]
    return q
def molen():
    q = [c(cone(5, 3.4, 15, (0, 0, 7.5), 12), '#fff4e0'), c(cone(5.15, 4.8, 1.6, (0, 0, 1.2), 12), '#ff5a4e'), c(cone(3.9, .2, 3.6, (0, 0, 16.6), 12), '#ff5a4e'), c(box((2, .5, 3.4), (0, -4.75, 1.8), .1, 1), '#7a4a2c')]
    for z in (6.5, 10.5): q.append(c(cone(.8, .8, .5, (0, -4.6 + z * .1, z), 10, (math.pi / 2 - .1, 0, 0)), '#5ac8fa'))
    return q
def wieken():
    q = [c(cone(.9, .6, 1.4, (0, -.4, 0), 10, (math.pi / 2, 0, 0)), '#ffd31a')]
    for k in range(4):
        a = k * math.pi / 2; R = Matrix.Rotation(a, 3, 'Y')
        for sz, l, kl in (((.35, .3, 10.5), (0, 0, 5.4), '#8a5a3c'), ((2, .12, 8), (1.1, 0, 6.2), '#ffffff')): o = box(sz, R @ Vector(l), .03, 1); o.rotation_euler = (0, a, 0); q.append(c(o, kl))
    return q
def kasteel():
    m = '#c9cfe6'; q = [c(box((22, 16, 10), (0, 0, 5), .1, 1), m), c(box((10, 9, 9), (0, 1, 14), .1, 1), '#dfe3f3')]
    for x in range(-10, 11, 4): q += [c(box((2, 1.4, 1.8), (x, -7.4, 10.8)), m), c(box((2, 1.4, 1.8), (x, 7.4, 10.8)), m)]
    for x, y, h, k in ((-11, -8, 17, '#ff5fa8'), (11, -8, 17, '#ff5fa8'), (-11, 8, 15, '#7a5cff'), (11, 8, 15, '#7a5cff'), (0, 1, 27, '#ffd31a')):
        q += [c(cone(3.2, 2.9, h, (x, y, h / 2), 12), '#eef0fa'), c(cone(3.9, .1, 7, (x, y, h + 3.4), 12), k), c(cone(3.4, 3.4, .8, (x, y, h), 12), m), c(cone(.1, .1, 3, (x, y, h + 8), 5), '#6b4326'), c(box((2, .1, 1.1), (x + 1, y, h + 9)), '#ff5a4e'), c(box((.9, .4, 1.9), (x, y - 2.95, h * .66), .1, 1), '#3b3f7a')]
    return q + [c(box((5, .6, 6), (0, -8.1, 3), .3, 2), '#7a4a2c'), c(cone(2.5, 2.5, .62, (0, -8.1, 6), 16, (math.pi / 2, 0, 0)), '#7a4a2c')]
def vulkaan():
    v = []; f = []; k = []; S = 26; ring = [(47, -14), (44, 0), (36, 6), (27, 18), (19, 32), (13, 44), (10.5, 46), (8, 42)]
    for r, z in ring:
        for i in range(S): a = i / S * math.tau; j = 1 + .1 * noise.noise(Vector((math.cos(a) * 2, math.sin(a) * 2, z * .06))) * 2; v.append((r * j * math.cos(a), r * j * math.sin(a), z + 2 * noise.noise(Vector((math.cos(a) * 3, math.sin(a) * 3, r)))))
    stroom = {3, 4, 11, 19, 20}
    for n in range(len(ring) - 1):
        for i in range(S): a = n * S + i; b = n * S + (i + 1) % S; f.append((a, b, b + S, a + S)); k.append(lin('#ff7a1a') if (i in stroom and n >= 3) or (i in (3, 19) and n == 2) else lin(('#5fb552', '#5fb552', '#8d6b5f', '#7d5a52', '#6e4c49', '#5d3f42', '#4a3038')[n]))
    q = [mesh(v, f, k), c(cone(9.5, 9.5, .6, (0, 0, 43), 20), '#ff5a1a')]
    for i in range(8): q.append(c(ico(3 + i * .7, (math.sin(i * 1.4) * 4 + i * 1.3, math.cos(i * 1.7) * 3, 52 + i * 5.4), 2, jit=.3), '#f3f0f5' if i % 2 else '#e2dcea'))
    return q
def tribune():
    q = []; K = ['#ff5a4e', '#ffd31a', '#3f8bff', '#ff6fb5', '#19c37d', '#ffffff', '#ff9d1f', '#9a5bff']
    for r in range(5):
        q.append(c(box((44, 2.6, 1.6 + r * 1.6), (0, r * 2.6, (1.6 + r * 1.6) / 2)), '#e8ebf7' if r % 2 else '#cfd5ea'))
        for i in range(22): x = -21 + i * 2; q += [c(box((1.1, .9, 1.5), (x, r * 2.6, 2.3 + r * 1.6), .25, 1), random.choice(K)), c(ico(.52, (x, r * 2.6, 3.6 + r * 1.6), 1), random.choice(('#ffd9b8', '#e0a878', '#8d5a3c', '#ffe4cc')))]
    for x in (-21, -7, 7, 21): q.append(c(cone(.35, .35, 17, (x, 12.5, 8.5), 8), '#8a93b8'))
    for i in range(11): q.append(c(box((4, 15, .4), (-20 + i * 4, 6, 16.6), rot=(math.radians(9), 0, 0)), '#ff5a4e' if i % 2 else '#ffffff'))
    return q
def ballon(k1, k2):
    v = []; f = []; kl = []; S = 16; pr = [(1.2, -8), (3.5, -5.5), (7, 0), (8, 4), (7, 8), (4, 10.6), (.4, 11.5)]
    for r, z in pr: v += [(r * math.cos(i / S * math.tau), r * math.sin(i / S * math.tau), z) for i in range(S)]
    for n in range(len(pr) - 1):
        for i in range(S): a = n * S + i; b = n * S + (i + 1) % S; f.append((a, b, b + S, a + S)); kl.append(lin(k1 if (i // 2) % 2 else k2))
    return [mesh(v, f, kl), c(box((2.4, 2.4, 2), (0, 0, -12.5), .2, 1), '#a56b3c')] + [c(cone(.07, .07, 4.6, (x, y, -9.8), 4), '#6b4326') for x in (-1, 1) for y in (-1, 1)]
def boot(k): return [c(box((3, 8, 1.6), (0, 0, .5), .5, 2), k), c(cone(.18, .14, 10, (0, 0, 6), 6), '#6b4326'), mesh([(0, -.4, 2), (0, -.4, 10.5), (0, -4.6, 2), (.05, .5, 2), (.05, .5, 9.5), (.05, 4.2, 2)], [(0, 1, 2), (3, 5, 4)], [lin('#ffffff'), lin('#ffd31a')])]
def vuurtoren(): return [c(cone(3.4 - i * .35, 3.05 - i * .35, 4, (0, 0, 2 + i * 4), 14), '#ff5a4e' if i % 2 else '#ffffff') for i in range(6)] + [c(cone(2.6, 2.6, .5, (0, 0, 24.2), 14), '#3b3f7a'), c(cone(1.3, 1.3, 2.4, (0, 0, 25.6), 10), '#ffe97a'), c(cone(2.1, .1, 2, (0, 0, 27.8), 14), '#ff5a4e')]

def map_():
    reset(); L = []; WEG = []; bez = []  # bezette plekken (x, y, straal)
    def vrij(x, y, r, dr): return road_d(x, y) > dr and rand(x, y) > 26 and all(math.hypot(x - a, y - b) > r + q for a, b, q in bez)
    def plek(r, dr, waar): # beste plek binnen vak
        best = max(((road_d(x, y), x, y) for x in range(waar[0], waar[1], 6) for y in range(waar[2], waar[3], 6) if vrij(x, y, r, dr)), default=None)
        if best: bez.append((best[1], best[2], r)); return best[1], best[2]
    def groep(objs, x, y, rz=0, s=1, z=None): L.extend(zet(objs, (x, y, hoogte(x, y) - .3 if z is None else z), rz, s))
    L.append(eiland()); wit = lin('#ffffff'); rd = lin('#ff4d43'); a1, a2 = lin('#565c8c'), lin('#4f5583')
    WEG.append(lint(-W - 4.4, W + 4.4, -.05, lambda i: lin('#f7d893'))); WEG.append(lint(-W, W, .02, lambda i: a1 if (i // 6) % 2 else a2))
    for s in (-1, 1): WEG.append(lint(s * W, s * (W + 1.5), .06, lambda i: rd if (i // 3) % 2 else wit)); WEG.append(lint(s * (W - .7), s * (W - .4), .05, lambda i: wit))
    for i in range(8, N - 6, 8): WEG.append(lint(-.25, .25, .05, lambda i: wit, 1, i, i + 4))
    # finishlijn en boog
    for a in range(12):
        for b in range(3): p, _ = op_baan(0, -W + .75 + a * 1.5, .07); t = BAAN[0]; WEG.append(c(box((1.5, 1.5, .02), (p.x + t[2] * (b - 1) * 1.5, p.y - t[3] * (b - 1) * 1.5, .07), rot=(0, 0, op_baan(0, 0)[1])), '#ffffff' if (a + b) % 2 else '#14123a'))
    p, rz = op_baan(0, 0); boog = [c(cone(.9, .9, 13, (s * 12, 0, 6.5), 12), '#ff5a4e') for s in (-1, 1)] + [c(ico(1.5, (s * 12, 0, 13.6), 2), '#ffd31a') for s in (-1, 1)] + [c(box((24, 1.2, 4.2), (0, 0, 11), .3, 2), '#ffd31a')]
    for s in (-1, 1):
        for i in range(3):
            for j in range(4): boog.append(c(box((1, 1.3, 1), (s * (8.6 + i), 0, 9.5 + j)), '#14123a' if (i + j) % 2 else '#ffffff'))
    for kant in (0, 1):
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = 'BREINRACE'; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.size = 3; cu.extrude = .08; cu.offset = .06; cu.resolution_u = 3; o = link(bpy.data.objects.new('t', cu)); o.rotation_euler = (math.pi / 2, 0, kant * math.pi); o.location = (0, -.64 if not kant else .64, 11); boog.append(c(apply(o), '#14123a'))
    L.extend(zet(boog, (p.x, p.y, 0), rz))
    # grote bezienswaardigheden
    q, _ = op_baan(8, 0); t = BAAN[8]; 
    for sgn in (1, -1):
        x, y = op_baan(8, sgn * 24)[0][:2]
        if rand(x, y) > 10: groep(tribune(), x, y, math.atan2(y - q.y, x - q.x) - math.pi / 2, .8, -.2); bez.append((x, y, 24)); break
    W_ = {}
    for nm, r, dr, w, mk, s in (('vulkaan', 40, 44, (-60, 130, -30, 120), vulkaan, .72), ('kasteel', 18, 30, (-160, 0, -90, 60), kasteel, .95), ('molen', 11, 26, (30, 200, -120, 0), molen, 1), ('kasteel2', 14, 26, (-230, 260, -200, 180), None, 1)):
        g = plek(r * s, dr, w); print(nm, g)
        if g and mk:
            i = min(range(N), key=lambda i: math.hypot(BAAN[i][0] - g[0], -BAAN[i][1] - g[1])); rz = math.atan2(-BAAN[i][1] - g[1], BAAN[i][0] - g[0]) + math.pi / 2; groep(mk(), *g, rz, s); W_[nm] = (g, rz)
    for i in range(7): # dorp
        g = plek(8, 27, (110, 290, -190, 40) if i < 4 else (-200, -40, -200, -40))
        if g: groep(huis(('#fff1d8', '#ffd9d2', '#d8f0ff', '#fff6b0')[i % 4], ('#ff5a4e', '#3f8bff', '#19a974', '#ff9d1f')[i % 4]), *g, random.uniform(0, 6), 1.05)
    # bossen langs de baan
    n = 0
    for _ in range(6000):
        if n > 205: break
        x = random.uniform(-270, 310); y = random.uniform(-230, 220); s = random.uniform(.8, 1.35); e = rand(x, y); d = road_d(x, y)
        if d < 19 or e < 7 or any(math.hypot(x - a, y - b) < r + 3 for a, b, r in bez): continue
        if d > 70 and random.random() < .5: continue
        bez.append((x, y, 3)); n += 1; u = random.random(); z = noise.noise(Vector((x * .02, y * .02, 1)))
        groep(palm() if e < 30 else paddo(random.choice(('#ff4d43', '#ff5fa8', '#9a5bff'))) if u < .1 else den() if z > .05 else loof(random.choice(('#34b85e', '#4cc96a', '#ff9cc8', '#ffb83d', '#34b85e'))), x, y, u * 6, s)
    for _ in range(90): # rotsen en bloemen
        x = random.uniform(-260, 300); y = random.uniform(-220, 210)
        if road_d(x, y) > 17 and rand(x, y) > 0: groep([c(ico(random.uniform(.8, 2.2), (0, 0, .4), 1, (1.2, 1, .8), .5), '#b9b3c4')], x, y)
    for i in range(0, N, 7):
        for s in (-1, 1):
            if random.random() < .7: g = op_baan(i, s * random.uniform(14.5, 18))[0]; L.append(c(cone(.05, .05, .9, (g.x, g.y, .3), 4), '#2f9a4a')); L.append(c(ico(.42, (g.x, g.y, .9), 1, (1, 1, .6)), random.choice(('#ffffff', '#ff6fb5', '#ffd31a', '#ff5a4e'))))
    # pijlen en banden in de scherpe bochten
    for i in range(0, N, 5):
        a, b = BAAN[i], BAAN[(i + 12) % N]; dr = a[2] * b[3] - a[3] * b[2]
        if abs(dr) > .42:
            s = 1 if dr < 0 else -1; g, rz = op_baan(i + 6, s * 14.6)
            for h in range(2): o = torus(.62, .34, (g.x, g.y, .3 + h * .62), None, 10, 6); L.append(c(o, '#ff5a4e' if h else '#ffffff'))
    # zee, ballonnen, boten, vuurtoren
    x = CX + 268; groep(vuurtoren(), x - 24, -8, 0, 1.1); 
    for k, a in enumerate((.5, 1.9, 2.7, 3.9, 5.2)): L.extend(zet(boot(('#ff5a4e', '#3f8bff', '#ffd31a', '#ff6fb5', '#19c37d')[k]), (CX + 325 * math.cos(a), CY + 285 * math.sin(a), -3.3), a, 1.6))
    vast = join(L, 'eiland'); los = [vast]; weg = join(WEG, 'baan')
    if 'molen' in W_:
        (g, rz) = W_['molen']; w = join(wieken(), 'wieken'); d = Vector((math.sin(rz), -math.cos(rz), 0)) * 4.4; w.location = (g[0] + d.x, g[1] + d.y, hoogte(*g) + 14.4); w.rotation_euler = (0, 0, rz); los.append(w)
    for k, (x, y, z, k1, k2) in enumerate(((-90, 150, 62, '#ff5a4e', '#ffffff'), (120, 135, 74, '#ffd31a', '#ff9d1f'), (230, -90, 58, '#3f8bff', '#8fd3ff'), (-190, -110, 66, '#ff6fb5', '#ffffff'), (40, -165, 80, '#19c37d', '#ffd31a'))): o = join(ballon(k1, k2), 'ballon%d' % k); o.location = (x, y, z); los.append(o)
    # licht bakken in de hoekkleuren
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.device = 'CPU'; wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; bg = wd.node_tree.nodes.get('Background') or wd.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (.62, .8, 1, 1); bg.inputs[1].default_value = .72
    su = bpy.data.lights.new('zon', 'SUN'); su.energy = 2.7; su.angle = .06; su.color = (1, .93, .8); zo = link(bpy.data.objects.new('zon', su)); zo.rotation_euler = (math.radians(42), math.radians(18), math.radians(35))
    m = bpy.data.materials.new('Gebakken'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'Kleur'; nt.links.new(at.outputs[0], b.inputs['Base Color'])
    for o in los:
        o.data.materials.clear(); o.data.materials.append(m); 
        for p_ in o.data.polygons: p_.material_index = 0
        smooth(o, False); g = o.data.color_attributes.new('Licht', 'FLOAT_COLOR', 'CORNER'); o.data.color_attributes.active_color = g; active(o); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS'); print('gebakken', o.name, len(o.data.polygons))
    zon = (zo.rotation_euler.to_matrix() @ Vector((0, 0, 1))).normalized(); m2 = weg; m2.data.materials.clear(); m2.data.materials.append(m)
    for p_ in m2.data.polygons: p_.material_index = 0
    los.append(m2); g = m2.data.color_attributes.new('Licht', 'FLOAT_COLOR', 'CORNER')
    for o in los: # kleur x licht; hoekpunten die binnen in een ander voorwerp zitten krijgen berekend licht
        A = o.data.color_attributes['Kleur'].data; B = o.data.color_attributes['Licht'].data; R = o.matrix_world.to_3x3()
        for p_ in o.data.polygons:
            n = R @ p_.normal; schat = .62 + .5 * max(0, n.dot(zon)) + .08 * n.z
            for l in p_.loop_indices:
                k = B[l].color; q = (1, 1, 1) if o is m2 else [min(1.25, x * 1.06) for x in k[:3]] if max(k[:3]) > .3 else (schat * .93, schat * .96, schat)
                B[l].color = tuple(min(1, A[l].color[i] * q[i]) for i in range(3)) + (1,)
    for o in los: # alleen het eindresultaat meegeven
        o.data.color_attributes.remove(o.data.color_attributes['Kleur']); o.data.color_attributes.active_color_index = 0; o.data.color_attributes.render_color_index = 0
    at.layer_name = 'Licht'; export('eiland', True)
os.makedirs(OUT, exist_ok=True)
if 'kart' in ALLEEN: kart()
if 'dingen' in ALLEEN: dingen()
if 'map' in ALLEEN: map_()
