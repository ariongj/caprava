"""Renders the explosion on the home page with Blender (Cycles).

    .blender/bin/python scripts/bottles/explode.py OUT_DIR frames 0-118[/step] [samples] [scale%]
    .blender/bin/python scripts/bottles/explode.py OUT_DIR splash noir,rouge|all [samples] [scale%]

Needs scikit-image next to bpy. "frames" is the scroll scene: the FROM bottle bursts into glass, liquid and
petals, turns once in the air and closes again as the TO bottle. "splash" is
the frozen burst of perfume behind the bottle at the top of the page.
"""
import math
import os
import random
import sys

import bpy  # first: it provides bmesh and mathutils
import bmesh
import numpy as np
from mathutils import Euler, Matrix, Vector
from skimage.measure import marching_cubes

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render as R  # noqa: E402

FRAMES = 119
FROM, TO = "rouge", "violette"
W, D, H = 1.98, 0.92, 2.52  # the 75 ML glass, as in render.py
WALL, FOOT, CORNER = 0.12, 0.27, 0.20
CENTRE = Vector((0, 0, 1.35))


def smooth(a, b, x):
    x = min(1.0, max(0.0, (x - a) / (b - a)))
    return x * x * (3 - 2 * x)


def spread(t):
    """How far everything has flown, 0 to 1, over the scene (t 0 to 1)."""
    if t < 0.08:
        return 0.0
    burst = 1 - math.exp(-(t - 0.08) * 11)          # the blast, then slow motion
    drift = 0.80 + 0.20 * smooth(0.2, 0.6, t)
    back = 1 - smooth(0.60, 0.93, t) ** 0.9
    return burst * drift * back


def mix(a, b, k):
    return tuple(x * (1 - k) + y * k for x, y in zip(a, b))


# ---------- glass ----------

def shards(mat, count=100, seed=4):
    """Cuts the bottle's glass into pieces around random points on its walls."""
    rnd = random.Random(seed)
    outer = R.rounded_box("outer", W, D, H, 0, CORNER, 0.05, mat)
    inner = R.rounded_box("inner", W - 2 * WALL, D - 2 * WALL, H - FOOT - 0.15, FOOT, CORNER - 0.06, 0, mat)
    dg = bpy.context.evaluated_depsgraph_get()
    base = bpy.data.meshes.new_from_object(outer.evaluated_get(dg))
    pts = []
    while len(pts) < count:
        p = [rnd.uniform(-W / 2, W / 2), rnd.uniform(-D / 2, D / 2), rnd.uniform(0, H)]
        k = rnd.random()
        if k < 0.62:
            p[1] = rnd.choice((-1, 1)) * (D / 2 - 0.05)
        elif k < 0.84:
            p[0] = rnd.choice((-1, 1)) * (W / 2 - 0.05)
        else:
            p[2] = rnd.choice((0.12, H - 0.07))
        p = Vector(p)
        if all((p - q).length > 0.17 for q in pts):
            pts.append(p)
    pieces = []
    for i, p in enumerate(pts):
        bm = bmesh.new()
        bm.from_mesh(base)
        for q in pts:
            if q is p:
                continue
            n = q - p
            r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(p + q) / 2 - n.normalized() * 0.002, plane_no=n, clear_outer=True)
            cut = [e for e in r["geom_cut"] if isinstance(e, bmesh.types.BMEdge)]
            if cut:
                bmesh.ops.holes_fill(bm, edges=cut)
        if len(bm.faces) < 4:
            bm.free()
            continue
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(f"shard{i}")
        bm.to_mesh(me)
        bm.free()
        ob = bpy.data.objects.new(f"shard{i}", me)
        bpy.context.collection.objects.link(ob)
        b = ob.modifiers.new("cavity", "BOOLEAN")
        b.object, b.operation, b.solver = inner, "DIFFERENCE", "EXACT"
        pieces.append(ob)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    done = []
    for ob in pieces:
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        bpy.data.objects.remove(ob)
        if len(me.polygons) < 4:
            continue
        co = np.empty(len(me.vertices) * 3)
        me.vertices.foreach_get("co", co)
        c = Vector(co.reshape(-1, 3).mean(0))
        me.transform(Matrix.Translation(-c))
        me.materials.clear()
        me.materials.append(mat)
        for p in me.polygons:
            p.use_smooth = False
        ob = bpy.data.objects.new("shard", me)
        bpy.context.collection.objects.link(ob)
        b = ob.modifiers.new("bevel", "BEVEL")
        b.width, b.segments, b.limit_method, b.angle_limit = 0.008, 2, "ANGLE", math.radians(35)
        way = Vector((c.x * 1.15, c.y * 1.5, (c.z - 1.25) * 0.95))
        way = way.normalized() + Vector((rnd.uniform(-0.3, 0.3), rnd.uniform(-0.3, 0.3), rnd.uniform(-0.2, 0.3)))
        speed = rnd.uniform(0.9, 2.5) * (1 + 0.45 * abs(c.x))
        spin = Euler([rnd.uniform(-3.4, 3.4) for _ in range(3)])
        done.append((ob, c, Vector((way.x * speed * 1.25, way.y * speed * 0.72, way.z * speed * 0.85)), spin))
    bpy.data.objects.remove(outer)
    bpy.data.objects.remove(inner)
    return done


# ---------- liquid ----------

class Liquid:
    """Points that leave the bottle in jets, skinned into one liquid surface."""

    def __init__(self, mat, seed=7, reach=1.0, jets=20):
        g = np.random.default_rng(seed)
        pts, size = [], []
        turn0 = g.uniform(0, math.tau)
        for j in range(jets):
            # Directions spread evenly over a flattened sphere (golden angle).
            z = 1 - 2 * (j + 0.5) / jets
            a = turn0 + j * 2.39996 + g.normal(0, 0.34)
            q = math.sqrt(1 - z * z)
            way = np.array([q * math.cos(a) * 1.3, q * math.sin(a) * 0.6, z * 0.95 + 0.12])
            way /= np.linalg.norm(way)
            side = np.cross(way, g.normal(size=3))
            side /= np.linalg.norm(side)
            up = np.cross(way, side)
            length = g.uniform(1.5, 3.1) * reach * (0.62 + 0.6 * abs(way[0]))
            # Wide sheets and thin whips, in turn.
            width = g.uniform(0.36, 0.74) if j % 5 < 3 else g.uniform(0.07, 0.2)
            bend, cup = g.uniform(-1.15, 1.15), g.uniform(-0.6, 0.6)
            ph = g.uniform(0, 6.28, 4)
            nu, nv = int(length / 0.017), int(width * 2 / 0.02)
            u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(-1, 1, nv), indexing="ij")
            u, v = u.ravel(), v.ravel()
            # A sheet that narrows into a finger, with ripples and a round rim.
            w = width * (np.clip(1 - u * 1.35, 0, 1) ** 0.8 * (0.45 + u) * 1.5 + 0.012)
            twist = ph[0] + u * g.uniform(-2.4, 2.4)
            c, s = np.cos(twist), np.sin(twist)
            flat = v * w
            lift = cup * (v * v - 0.4) * w * 1.6 + 0.05 * np.sin(u * 8 + ph[1] + v * 1.7) * u + 0.03 * np.sin(u * 15 + ph[2])
            along = u * length + 0.10 * np.sin(v * 3.2 + ph[3]) * u
            pos = way * along[:, None] + side * (flat * c - lift * s + bend * u ** 2 * length * 0.45)[:, None] + up * (flat * s + lift * c)[:, None]
            pos[:, 2] -= 0.28 * u ** 2 * length * 0.4
            r = 0.026 + 0.016 * np.abs(v) ** 5 * (w > 0.05)
            thin = w < 0.05
            # The finger swells and pinches, and ends in a bead.
            r = np.where(thin, 0.020 + 0.010 * (1 + np.sin(u * 34 + ph[1])) * (1 - u) + 0.030 * np.exp(-(((u - 0.985) / 0.02) ** 2)), r)
            # Tears in the sheet.
            tear = np.sin(u * 11 + ph[2] + 2 * v) * np.sin(v * 3.5 + ph[3] + u * 4) > 0.86
            keep = ~(tear & ~thin & (np.abs(v) < 0.8) & (u > 0.25))
            keep &= ~(thin & (np.abs(v) > 0.35))
            pts.append(pos[keep])
            size.append(r[keep])
            # Drops that broke off ahead of the finger.
            n = g.integers(4, 9)
            du = 1.04 + np.cumsum(g.uniform(0.03, 0.12, n))
            d = way * (du * length)[:, None] + side * (bend * du ** 2 * length * 0.45)[:, None] + g.normal(0, 0.07, (n, 3)) * du[:, None]
            d[:, 2] -= 0.28 * du ** 2 * length * 0.4
            pts.append(d)
            size.append(0.016 + 0.05 * g.random(n) ** 2.2)
        n = 150
        d = g.normal(size=(n, 3)) * [1.3, 0.6, 1.0]
        d /= np.linalg.norm(d, axis=1)[:, None]
        pts.append(d * (g.uniform(1.0, 4.4, n) * reach)[:, None])
        size.append(0.012 + 0.055 * g.random(n) ** 3)
        n = 60
        pts.append(g.normal(0, 0.12, (n, 3)))
        size.append(np.full(n, 0.08))
        self.v, self.r = np.concatenate(pts), np.concatenate(size)
        # Where it all starts: inside the bottle, filling it.
        self.p0 = np.clip(self.v * [0.42, 0.30, 0.55], [-W / 2 + .2, -D / 2 + .2, -0.95], [W / 2 - .2, D / 2 - .2, 0.8])
        self.mat = mat
        self.ob = bpy.data.objects.new("liquid", bpy.data.meshes.new("liquid"))
        bpy.context.collection.objects.link(self.ob)
        m = self.ob.modifiers.new("smooth", "SMOOTH")
        m.factor, m.iterations = 0.5, 4

    def pose(self, e, turn=0.0, fall=0.0):
        k = min(1.0, e * 1.05)
        p = np.array(CENTRE) + self.p0 * (1 - k) + self.v * k
        p[:, 2] -= fall
        c, s = math.cos(turn), math.sin(turn)
        x, y = p[:, 0].copy(), p[:, 1].copy()
        p[:, 0], p[:, 1] = x * c - y * s, x * s + y * c
        self.skin(p, self.r * (1 + 0.5 * max(0, 1 - e * 2.4) + 1.1 * max(0, 1 - e * 8)))

    def skin(self, p, r):
        """Adds up a soft ball around every point and meshes the result."""
        lo = p.min(0) - 0.4
        dims = np.ceil((p.max(0) + 0.4 - lo) / VOXEL).astype(int) + 1
        field = np.zeros(dims.prod(), np.float32)
        reach = np.ceil(2 * r / VOXEL).astype(int)
        for n in np.unique(reach):
            q, rad = p[reach == n], r[reach == n]
            a = np.arange(-n, n + 1)
            off = np.stack(np.meshgrid(a, a, a, indexing="ij"), -1).reshape(-1, 3)
            off = off[(off ** 2).sum(1) <= (n + 1) ** 2]
            step = max(1, 4_000_000 // len(off))
            for k in range(0, len(q), step):
                cell = np.round((q[k:k + step] - lo) / VOXEL).astype(int)[:, None, :] + off[None]
                d2 = ((cell * VOXEL + lo - q[k:k + step, None, :]) ** 2).sum(-1) / (2 * rad[k:k + step, None]) ** 2
                w = np.clip(1 - d2, 0, None) ** 2
                idx = (cell[..., 0] * dims[1] + cell[..., 1]) * dims[2] + cell[..., 2]
                keep = w > 0
                field += np.bincount(idx[keep], w[keep], len(field)).astype(np.float32)
        verts, faces, _, _ = marching_cubes(field.reshape(dims), 0.3)
        old = self.ob.data
        me = bpy.data.meshes.new("liquid")
        me.vertices.add(len(verts))
        me.vertices.foreach_set("co", (verts * VOXEL + lo).astype(np.float32).ravel())
        me.loops.add(faces.size)
        me.loops.foreach_set("vertex_index", faces[:, ::-1].astype(np.int32).ravel())
        me.polygons.add(len(faces))
        me.polygons.foreach_set("loop_start", np.arange(0, faces.size, 3, dtype=np.int32))
        me.update(calc_edges=True)
        me.shade_smooth()
        me.materials.append(self.mat)
        self.ob.data = me
        bpy.data.meshes.remove(old)


# ---------- petals and pump ----------

def petals(mat, count=26, seed=11):
    rnd = random.Random(seed)
    out = []
    for i in range(count):
        n, me = 14, bpy.data.meshes.new("petal")
        curl, wide = rnd.uniform(0.5, 1.2), rnd.uniform(0.75, 1.0)
        verts, faces = [], []
        for a in range(n + 1):
            for b in range(n + 1):
                u, v = a / n, b / n * 2 - 1
                half = wide * math.sin(math.pi * min(1, u * 0.86 + 0.09)) ** 0.75 * (1 - 0.10 * math.exp(-(v * 5) ** 2) * (u > .9))
                verts.append((v * half * 0.5, u - 0.5, curl * (0.35 * v * v * half + 0.45 * (u - 0.4) ** 2) + 0.02 * math.sin(v * 9 + u * 6)))
        for a in range(n):
            for b in range(n):
                q = a * (n + 1) + b
                faces.append((q, q + 1, q + n + 2, q + n + 1))
        me.from_pydata(verts, [], faces)
        for p in me.polygons:
            p.use_smooth = True
        me.materials.append(mat)
        ob = bpy.data.objects.new("petal", me)
        bpy.context.collection.objects.link(ob)
        sub = ob.modifiers.new("s", "SUBSURF")
        sub.levels = sub.render_levels = 1
        d = Vector((rnd.gauss(0, 1.3), rnd.gauss(0, 0.6), rnd.gauss(0.15, 0.9))).normalized()
        out.append((ob, d * rnd.uniform(1.6, 3.9), Euler([rnd.uniform(-5, 5) for _ in range(3)]), rnd.uniform(0.26, 0.5)))
    return out


def petal_material(colour):
    def build(nt, o):
        b = nt.nodes.new("ShaderNodeBsdfPrincipled")
        b.inputs["Base Color"].default_value = (*colour, 1)
        b.inputs["Roughness"].default_value = 0.42
        b.inputs["Sheen Weight"].default_value = 0.5
        t = nt.nodes.new("ShaderNodeBsdfTranslucent")
        t.inputs["Color"].default_value = (*colour, 1)
        m = nt.nodes.new("ShaderNodeMixShader")
        m.inputs[0].default_value = 0.4
        nt.links.new(b.outputs[0], m.inputs[1])
        nt.links.new(t.outputs[0], m.inputs[2])
        nt.links.new(m.outputs[0], o.inputs[0])
    return R.material("petal", build)


def spring(mat):
    c = bpy.data.curves.new("spring", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution = "3D", 0.014, 4
    s = c.splines.new("POLY")
    n = 260
    s.points.add(n - 1)
    for i in range(n):
        a = i / n * math.tau * 7
        s.points[i].co = (0.105 * math.cos(a), 0.105 * math.sin(a), (i / n - 0.5) * 0.44, 1)
    c.materials.append(mat)
    ob = bpy.data.objects.new("spring", c)
    bpy.context.collection.objects.link(ob)
    return ob


PETAL = {"rouge": (0.42, 0.004, 0.012), "violette": (0.23, 0.05, 0.55)}


def lights(strength):
    r = math.radians
    R.card("left", 1.6, 6.5, (-5.6, -2.4, 1.9), (r(90), 0, r(-64)), (1, 0.97, 0.92), 11)
    R.card("right", 1.1, 6.5, (5.6, -1.6, 1.9), (r(90), 0, r(72)), (0.93, 0.96, 1), 9)
    R.card("top", 6, 2.4, (0, -0.8, 6.4), (r(180), 0, 0), (1, 1, 1), 5)
    R.card("front", 0.8, 5.0, (-3.4, -7.0, 2.6), (r(90), 0, r(-26)), (1, 1, 1), 2.6)
    R.card("back", 7.5, 5.6, (0, 4.2, 1.5), (r(90), 0, 0), (1, 1, 1), strength, vertical=True)


def frames(out, first, last, step, samples, scale):
    s = R.reset(samples, scale)
    s.cycles.max_bounces, s.cycles.transmission_bounces = 14, 12
    s.cycles.adaptive_threshold = 0.04
    m = R.metals()
    glass = R.material("glass", R.refractive(1.50, tint=(0.985, 0.99, 0.985, 1)))
    ca, da, la = R.JUICES[FROM]
    cb, db, lb = R.JUICES[TO]
    cb = (0.60, 0.06, 0.70)  # thin liquid turns violet bluer than the bottle does
    juice = R.material("splash", R.refractive(1.36, (ca, da * 2.2)))
    petal = petal_material(PETAL[FROM])
    whole = {}
    for slug in (FROM, TO):
        before = set(bpy.data.objects)
        R.bottle(slug, 75, m)
        whole[slug] = [o for o in bpy.data.objects if o not in before]
    pieces = shards(glass)
    liquid = Liquid(juice)
    leaves = petals(petal)
    parts = [  # object, height, where it flies, how it turns
        (R.cylinder("p-cap", 0.40, 0.74, -0.37, 0.035, m["metal"]), H + 0.515, (0.55, -0.5, 1.75), (0.9, 0.75, 0)),
        (R.cylinder("p-ring", 0.385, 0.055, -0.0275, 0.016, m["polished"]), H + 0.10, (-0.95, -0.2, 1.35), (1.2, -0.7, 0)),
        (R.cylinder("p-neck", 0.27, 0.12, -0.06, 0.01, m["polished"]), H + 0.05, (0.9, 0.1, 0.72), (-0.9, 1.0, 0)),
        (R.cylinder("p-pump", 0.15, 0.42, -0.21, 0.02, m["polished"]), H + 0.3, (-0.42, -0.7, 0.72), (0.5, 0.6, 0)),
        (R.cylinder("p-tube", 0.035, 1.7, -0.85, 0.006, m["tube"]), 1.4, (0.12, -0.8, -0.45), (0.35, 0.9, 0)),
        (spring(m["polished"]), H + 0.3, (0.2, -1.1, 0.95), (1.1, -0.5, 0.4)),
    ]
    lights(1.0)
    back = next(o for o in bpy.data.objects if o.name == "back").data.materials[0]
    strength = next(n for n in back.node_tree.nodes if n.type == "MATH").inputs[1]
    R.camera((0, -13.0, 1.9), (0, 0, 1.66), 66, (1440, 900))
    vol = next(n for n in juice.node_tree.nodes if n.type == "VOLUME_ABSORPTION")
    for f in range(first, last + 1, step):
        t = f / (FRAMES - 1)
        e = spread(t)
        # The liquid and petals change colour while everything hangs in the air.
        k = smooth(0.36, 0.58, t)
        vol.inputs["Color"].default_value = (*mix(ca, cb, k), 1)
        vol.inputs["Density"].default_value = 2.2 * (da * (1 - k) + db * k)
        strength.default_value = la * (1 - k) + lb * k
        for n in petal.node_tree.nodes:
            key = "Base Color" if n.type == "BSDF_PRINCIPLED" else "Color"
            if n.type in ("BSDF_PRINCIPLED", "BSDF_TRANSLUCENT"):
                n.inputs[key].default_value = (*mix(PETAL[FROM], PETAL[TO], k), 1)
        shut = e < 0.012
        if shut and f not in (0, FRAMES - 1):
            continue  # the closed bottle does not change
        slug = FROM if t < 0.5 else TO
        for name, obs in whole.items():
            for o in obs:
                o.hide_render = not (shut and name == slug)
        turn = math.tau * smooth(0.10, 0.92, t)
        spinz = Matrix.Rotation(turn, 4, "Z")
        for ob, c, way, spin in pieces:
            ob.hide_render = shut
            ob.matrix_world = spinz @ Matrix.Translation(c + way * e) @ Euler([a * e for a in spin]).to_matrix().to_4x4()
        for ob, z, way, spin in parts:
            ob.hide_render = shut
            ob.matrix_world = spinz @ Matrix.Translation(Vector((0, 0, z)) + Vector(way) * e) @ Euler([a * e * 2.2 for a in spin]).to_matrix().to_4x4()
        for ob, way, spin, size in leaves:
            ob.hide_render = shut
            grow = smooth(0.05, 0.45, e) * size
            ob.matrix_world = spinz @ Matrix.Translation(CENTRE + way * e) @ Euler([a * e + turn * .4 for a in spin]).to_matrix().to_4x4() @ Matrix.Scale(max(grow, 1e-4), 4)
        liquid.ob.hide_render = shut
        liquid.pose(e, turn)
        s.render.filepath = f"{out}/f{f:03d}.png"
        bpy.ops.render.render(write_still=True)
        print("frame", f, round(e, 3), flush=True)


def splash(out, slugs, samples, scale):
    for i, slug in enumerate(slugs):
        s = R.reset(samples, scale)
        s.cycles.max_bounces, s.cycles.transmission_bounces = 14, 12
        colour, density, light = R.JUICES[slug]
        juice = R.material("splash", R.refractive(1.36, (colour, density * 2.6)))
        Liquid(juice, seed=21 + list(R.JUICES).index(slug), reach=1.15, jets=26).pose(1.0)
        lights(light * 1.15)
        R.camera((0, -13.0, 1.9), (0, 0, 1.45), 70, (1800, 1300))
        s.render.filepath = f"{out}/splash-{slug}.png"
        bpy.ops.render.render(write_still=True)
        print("splash", slug, flush=True)


if __name__ == "__main__":
    out, what, which = sys.argv[1:4]
    samples = int(sys.argv[4]) if len(sys.argv) > 4 else 64
    scale = int(sys.argv[5]) if len(sys.argv) > 5 else 100
    VOXEL = 0.022 if scale > 60 else 0.03
    if what == "frames":
        which, _, step = which.partition("/")
        a, _, b = which.partition("-")
        frames(out, int(a), int(b or a), int(step or 1), samples, scale)
    else:
        splash(out, list(R.JUICES) if which == "all" else which.split(","), samples, scale)
