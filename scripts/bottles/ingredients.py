"""Renders a picture of every ingredient, with a transparent background.

    .blender/bin/python scripts/bottles/ingredients.py OUT_DIR [name,name|all] [samples] [scale%]

The names are the note keys in lib/products.ts. Everything is modelled here, in
the same light as the bottles, so the pictures belong together.
"""
import math
import os
import random
import sys

import bpy
from mathutils import Euler, Matrix, Vector, noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render as R  # noqa: E402

TAU = math.tau
GOLDEN = math.pi * (3 - math.sqrt(5))


# ---------- materials ----------

def skin(name, colour, colour2=None, rough=0.45, sss=0.0, radius=(1, 0.4, 0.2), sss_scale=0.08, coat=0.0,
         bump=0.0, bump_scale=8.0, detail=6.0, mix_scale=2.5, stretch=(1, 1, 1), transmission=0.0, sheen=0.0, ior=1.45, voronoi=False, distort=0.0):
    """A natural surface: two colours mixed by noise, with a matching relief."""
    def build(nt, o):
        n, l = nt.nodes, nt.links
        b = n.new("ShaderNodeBsdfPrincipled")
        l.new(b.outputs[0], o.inputs[0])
        for k, v in (("Roughness", rough), ("Subsurface Weight", sss), ("Subsurface Radius", radius), ("Subsurface Scale", sss_scale),
                     ("Coat Weight", coat), ("Coat Roughness", 0.12), ("Transmission Weight", transmission), ("Sheen Weight", sheen), ("IOR", ior)):
            b.inputs[k].default_value = v
        tc, mp = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = stretch
        l.new(tc.outputs["Object"], mp.inputs[0])
        if colour2:
            t, ramp, mix = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeValToRGB"), n.new("ShaderNodeMix")
            t.inputs["Scale"].default_value, t.inputs["Detail"].default_value, t.inputs["Distortion"].default_value = mix_scale, 8, distort
            ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.36, 0.64
            mix.data_type = "RGBA"
            mix.inputs[6].default_value, mix.inputs[7].default_value = (*colour, 1), (*colour2, 1)
            l.new(mp.outputs[0], t.inputs[0])
            l.new(t.outputs[0], ramp.inputs[0])
            l.new(ramp.outputs[0], mix.inputs[0])
            l.new(mix.outputs[2], b.inputs["Base Color"])
        else:
            b.inputs["Base Color"].default_value = (*colour, 1)
        if bump:
            t = n.new("ShaderNodeTexVoronoi" if voronoi else "ShaderNodeTexNoise")
            t.inputs["Scale"].default_value = bump_scale
            if not voronoi:
                t.inputs["Detail"].default_value = detail
            bp = n.new("ShaderNodeBump")
            bp.inputs["Strength"].default_value, bp.inputs["Distance"].default_value = bump, 0.05
            l.new(mp.outputs[0], t.inputs[0])
            l.new(t.outputs[0], bp.inputs["Height"])
            l.new(bp.outputs[0], b.inputs["Normal"])
    return R.material(name, build)


def wood(name, light, dark, centre=(0.0, 0.0), rings=9.0, rough=0.62):
    """Growth rings around an axis along Z, the same through the whole block."""
    def build(nt, o):
        n, l = nt.nodes, nt.links
        b, tc, mp = n.new("ShaderNodeBsdfPrincipled"), n.new("ShaderNodeTexCoord"), n.new("ShaderNodeMapping")
        b.inputs["Roughness"].default_value = rough
        l.new(b.outputs[0], o.inputs[0])
        mp.inputs["Location"].default_value = (*centre, 0)
        mp.inputs["Scale"].default_value = (1, 1, 0.12)
        w = n.new("ShaderNodeTexWave")
        w.wave_type, w.rings_direction, w.wave_profile = "RINGS", "Z", "SAW"
        for k, v in (("Scale", rings), ("Distortion", 2.2), ("Detail", 4), ("Detail Scale", 1.2)):
            w.inputs[k].default_value = v
        fib, fm = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeMapping")
        fm.inputs["Scale"].default_value = (46, 46, 1.6)
        fib.inputs["Scale"].default_value, fib.inputs["Detail"].default_value = 1, 5
        ramp, mix, mul = n.new("ShaderNodeValToRGB"), n.new("ShaderNodeMix"), n.new("ShaderNodeMix")
        e = ramp.color_ramp.elements
        e[0].position, e[0].color, e[1].position, e[1].color = 0.25, (0, 0, 0, 1), 1.0, (1, 1, 1, 1)
        mix.data_type = mul.data_type = "RGBA"
        mul.blend_type = "MULTIPLY"
        mul.inputs[0].default_value = 0.75
        mix.inputs[6].default_value, mix.inputs[7].default_value = (*light, 1), (*dark, 1)
        fr = n.new("ShaderNodeValToRGB")
        fr.color_ramp.elements[0].position, fr.color_ramp.elements[0].color = 0.3, (0.35, 0.3, 0.27, 1)
        fr.color_ramp.elements[1].position = 0.62
        l.new(tc.outputs["Object"], mp.inputs[0]); l.new(tc.outputs["Object"], fm.inputs[0])
        l.new(mp.outputs[0], w.inputs[0]); l.new(fm.outputs[0], fib.inputs[0])
        l.new(w.outputs[0], ramp.inputs[0]); l.new(ramp.outputs[0], mix.inputs[0])
        l.new(fib.outputs[0], fr.inputs[0])
        l.new(mix.outputs[2], mul.inputs[6]); l.new(fr.outputs[0], mul.inputs[7])
        l.new(mul.outputs[2], b.inputs["Base Color"])
        bp = n.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value, bp.inputs["Distance"].default_value = 0.55, 0.02
        l.new(fib.outputs[0], bp.inputs["Height"]); l.new(bp.outputs[0], b.inputs["Normal"])
    return R.material(name, build)


# ---------- shapes ----------

def add(name, verts, faces, mat, smooth=True, sub=0, solid=0.0):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    if solid:
        m = ob.modifiers.new("solid", "SOLIDIFY")
        m.thickness, m.offset = solid, 0
    if sub:
        m = ob.modifiers.new("sub", "SUBSURF")
        m.levels = m.render_levels = sub
    return ob


def grid(name, fn, nu, nv, mat, closed=False, **kw):
    """A surface from fn(u, v) with u and v from 0 to 1; closed joins v."""
    cols = nv if closed else nv + 1
    verts = [fn(i / nu, j / nv) for i in range(nu + 1) for j in range(cols)]
    faces = [(i * cols + j, i * cols + (j + 1) % cols, (i + 1) * cols + (j + 1) % cols, (i + 1) * cols + j) for i in range(nu) for j in range(nv)]
    return add(name, verts, faces, mat, **kw)


def lump(name, size, mat, rough=0.0, freq=1.6, seed=0.0, ridges=0, ridge=0.0, point=0.0, bend=0.0, nu=64, nv=96):
    """A closed, slightly uneven body: nuts, beans, pods, fruit."""
    def fn(u, v):
        a, t = v * TAU, u * math.pi
        x, y, z = math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), math.cos(t)
        k = 1 + rough * noise.fractal(Vector((x * freq + seed, y * freq, z * freq)), 0.8, 2.0, 4)
        k *= 1 + ridge * math.cos(a * ridges) * math.sin(t)
        taper = 1 - point * abs(z) ** 2.2
        px, py, pz = x * k * taper * size[0], y * k * taper * size[1], z * k * size[2]
        return (px + bend * pz * pz, py, pz)
    return grid(name, fn, nu, nv, mat, closed=True)


def tube(name, points, radius, mat, taper=None, res=6):
    c = bpy.data.curves.new(name, "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = "3D", radius, res, True
    s = c.splines.new("NURBS" if len(points) > 3 else "POLY")
    s.points.add(len(points) - 1)
    for i, p in enumerate(points):
        s.points[i].co = (*p, 1)
        s.points[i].radius = taper(i / (len(points) - 1)) if taper else 1
    if s.type == "NURBS":
        s.use_endpoint_u, s.order_u, s.resolution_u = True, 4, 8
    c.materials.append(mat)
    ob = bpy.data.objects.new(name, c)
    bpy.context.collection.objects.link(ob)
    return ob


def put(ob, loc=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
    ob.matrix_world = Matrix.LocRotScale(Vector(loc), Euler(rot), Vector((scale,) * 3)) @ ob.matrix_world
    return ob


def group(obs, loc=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
    for ob in obs:
        put(ob, loc, rot, scale)
    return obs


def leaf(mat, length=1.0, width=0.42, fold=0.25, droop=0.3):
    def fn(u, v):
        s = v * 2 - 1
        half = width * math.sin(math.pi * u ** 0.8) ** 0.9 * 0.5
        vein = 0.012 * math.cos((u * 9 - abs(s) * 2.2) * TAU) * (1 - abs(s))
        return (s * half, u * length, abs(s) * half * fold * 2 - droop * u * u * length + vein - 0.02 * math.exp(-(s * 14) ** 2))
    return grid("leaf", fn, 60, 24, mat, solid=0.008)


def flower(mat, count=5, length=0.62, width=0.34, cup=0.35, recurve=0.35, tip=1.0, solid=0.018, seed=1, twist=0.0):
    """Petals around +Z."""
    rnd, out = random.Random(seed), []
    for i in range(count):
        c, r, w = cup * rnd.uniform(0.8, 1.2), recurve * rnd.uniform(0.7, 1.3), width * rnd.uniform(0.92, 1.06)
        def fn(u, v, c=c, r=r, w=w, k=rnd.uniform(0, 9)):
            s = v * 2 - 1
            half = w * 0.5 * max(0.02, math.sin(math.pi * min(1, u * 0.9 + 0.06)) ** (0.62 * tip))
            wave = 0.02 * math.sin(u * 7 + k) * s
            return (s * half, 0.04 + u * length, c * u - r * u ** 2.4 - 0.55 * half * (1 - s * s) * (1 - u * 0.4) * 0.8 + wave + s * twist * u * 0.3)
        ob = grid("petal", fn, 22, 14, mat, sub=1, solid=solid)
        out.append(put(ob, rot=(0, 0, i * TAU / count + rnd.uniform(-0.06, 0.06))))
    return out


LEAF = dict(colour=(0.035, 0.13, 0.02), colour2=(0.07, 0.2, 0.035), rough=0.34, sss=0.12, coat=0.25, bump=0.15, bump_scale=14)
WHITE = dict(colour=(0.86, 0.83, 0.74), rough=0.42, sss=0.55, radius=(1, 0.85, 0.6), sss_scale=0.06, bump=0.12, bump_scale=30, stretch=(6, 1, 1))


# ---------- ingredients ----------

def bergamot(rnd):
    rind = skin("rind", (0.70, 0.56, 0.03), (0.42, 0.50, 0.03), rough=0.33, sss=0.12, coat=0.35, bump=0.35, bump_scale=34, detail=2, mix_scale=1.1)
    pith = skin("pith", (0.93, 0.88, 0.62), rough=0.6, sss=0.5, bump=0.2, bump_scale=30)
    pulp = skin("pulp", (0.80, 0.68, 0.10), (0.90, 0.82, 0.28), rough=0.14, sss=0.6, radius=(1, 0.8, 0.2), sss_scale=0.16, coat=0.8, bump=0.8, bump_scale=11, stretch=(3.2, 1, 1), mix_scale=2)
    whole = lump("whole", (0.78, 0.78, 0.80), rind, rough=0.05, freq=1.3)
    put(whole, (-0.52, 0.5, 0.18), (0.5, -0.4, 0))
    nub = lump("nub", (0.13, 0.13, 0.12), rind, rough=0.1)
    put(nub, (-0.80, 0.18, 0.86))
    half = []
    shell = grid("shell", lambda u, v: (0.76 * math.sin(u * math.pi / 2) * math.cos(v * TAU), 0.76 * math.sin(u * math.pi / 2) * math.sin(v * TAU), -0.74 * math.cos(u * math.pi / 2)), 32, 96, rind, closed=True)
    half.append(shell)
    half.append(grid("face", lambda u, v: ((0.02 + 0.74 * u) * math.cos(v * TAU), (0.02 + 0.74 * u) * math.sin(v * TAU), 0.012 * math.sin(u * math.pi)), 20, 96, pith, closed=True))
    n = 10
    for i in range(n):
        a0 = i * TAU / n
        def fn(u, v):
            s = v * 2 - 1
            r = 0.055 + 0.625 * u
            half_w = max(0.0, r * math.sin(math.pi / n) - 0.010) * (1 - max(0, (u - 0.82) / 0.18) ** 2.2 * 0.55)
            edge = (1 - abs(s) ** 3) * (1 - (2 * u - 1) ** 8)
            return (s * half_w, r * (1 - 0.05 * s * s), 0.006 + 0.030 * edge)
        # The pulp's fibres run outwards, along its own Y axis.
        half.append(put(grid("segment", fn, 26, 14, pulp), rot=(0, 0, a0)))
    group(half, (0.42, -0.42, -0.12), (math.radians(68), 0.10, 0.30))
    green = skin("leaf", **LEAF)
    put(leaf(green, 1.05, 0.5), (-0.72, 0.25, 0.9), (0.6, 0.35, 0.9))


def raspberry(rnd):
    red = skin("red", (0.50, 0.008, 0.035), (0.36, 0.004, 0.02), rough=0.26, sss=0.55, radius=(1, 0.12, 0.1), sss_scale=0.12, coat=0.35, bump=0.12, bump_scale=30)
    green = skin("sepal", (0.12, 0.24, 0.05), (0.2, 0.32, 0.09), rough=0.6, sss=0.2, sheen=0.4, bump=0.2)
    hair = skin("hair", (0.45, 0.16, 0.06), rough=0.6)
    def berry(seed, calyx):
        r2, obs = random.Random(seed), []
        n = 74
        for i in range(n):
            t = (i + 0.5) / n
            z = 0.62 - 1.12 * t
            r = 0.52 * math.sqrt(max(0.0, 1 - max(0, (z + 0.06) / 0.72) ** 2)) if z > -0.06 else 0.52 * (1 - 0.18 * ((-0.06 - z) / 0.44) ** 2)
            a = i * GOLDEN
            size = 0.146 * r2.uniform(0.92, 1.1) * (0.82 + 0.25 * t)
            d = lump("drupe", (size, size, size * 1.02), red, rough=0.03, seed=i, nu=16, nv=20)
            obs.append(put(d, (r * math.cos(a), r * math.sin(a), z)))
            out = Vector((math.cos(a), math.sin(a), max(0, z) * 1.6)).normalized()
            p = Vector((r * math.cos(a), r * math.sin(a), z)) + out * size
            q = p + (out + Vector([r2.uniform(-.8, .8) for _ in range(3)])) * 0.05
            obs.append(tube("hair", [p, (p + q) / 2 + Vector((0, 0, 0.01)), q], 0.0028, hair, res=1))
        obs.append(lump("core", (0.46, 0.46, 0.5), red))
        if calyx:
            for i in range(5):
                s = leaf(green, 0.55, 0.2, 0.3, -0.35)
                obs.append(put(put(s, rot=(math.pi, 0, i * TAU / 5)), (0, 0, -0.5)))
            obs.append(tube("stalk", [(0, 0, -0.5), (0.02, 0, -0.75), (0.1, 0, -1.0)], 0.03, green))
        return obs
    group(berry(1, True), (-0.42, 0.25, 0.12), (math.radians(160), 0.35, 0), 1.02)
    group(berry(2, False), (0.55, -0.35, -0.30), (math.radians(62), 0.5, 0.4), 0.98)


def cardamom(rnd):
    pod = skin("pod", (0.30, 0.36, 0.13), (0.46, 0.46, 0.22), rough=0.6, sss=0.1, bump=0.5, bump_scale=3, stretch=(9, 9, 1), mix_scale=1.6)
    dark = skin("seed", (0.035, 0.02, 0.012), (0.09, 0.05, 0.03), rough=0.5, bump=0.6, bump_scale=8)
    spots = [((-0.62, 0.15, 0.25), (0.3, 1.1, 0.4)), ((0.42, 0.35, 0.42), (0.2, -0.9, 0.2)), ((0.05, -0.35, -0.02), (0.5, 1.45, -0.35)),
             ((-0.55, -0.5, -0.50), (0.2, 1.2, 0.7)), ((0.72, -0.35, -0.35), (0.3, -1.2, 0.5))]
    for i, (loc, rot) in enumerate(spots):
        def fn(u, v, s=i):
            a, t = v * TAU, u * math.pi
            r = math.sin(t) ** 0.72 * (1 + 0.14 * math.cos(3 * a) + 0.022 * math.cos(30 * a)) * 0.245
            z = math.cos(t)
            return (r * math.cos(a) + 0.05 * z * z, r * math.sin(a), 0.62 * z + (0.12 * max(0, z) ** 12) + 0.01 * noise.noise(Vector((a, z * 3, s))))
        group([grid("pod", fn, 60, 120, pod, closed=True), tube("tip", [(0.05, 0, 0.70), (0.07, 0, 0.80), (0.11, 0.01, 0.90)], 0.022, pod)], loc, rot)
    for i in range(9):
        a = rnd.uniform(0, TAU)
        put(lump("seed", (0.075, 0.065, 0.055), dark, rough=0.35, freq=3, seed=i, nu=20, nv=24), (0.2 + 0.42 * math.cos(a), -0.75 + 0.2 * math.sin(a), -0.78 + rnd.uniform(0, 0.08)), (a, a * 2, 0))


def nutmeg(rnd):
    brown = skin("nut", (0.20, 0.105, 0.05), (0.36, 0.22, 0.12), rough=0.6, bump=0.75, bump_scale=2.6, stretch=(3.2, 3.2, 0.8), mix_scale=2.4, distort=1.4)
    inside = skin("inside", (0.60, 0.42, 0.25), (0.13, 0.055, 0.025), rough=0.5, bump=0.15, mix_scale=4.4, distort=2.6)
    put(lump("nut", (0.55, 0.55, 0.72), brown, rough=0.06, freq=2.2), (-0.5, 0.35, 0.22), (0.4, 0.75, 0))
    put(lump("nut", (0.50, 0.50, 0.64), brown, rough=0.06, freq=2.2, seed=4), (0.62, 0.5, 0.35), (0.3, -0.5, 0.4))
    cut = lambda u, v: (0.55 * math.sin(u * math.pi / 2) * math.cos(v * TAU), 0.70 * math.sin(u * math.pi / 2) * math.sin(v * TAU), -0.5 * math.cos(u * math.pi / 2))
    face = lambda u, v: (0.55 * u * math.cos(v * TAU), 0.70 * u * math.sin(v * TAU), 0.018 * math.sin(u * math.pi) + 0.004)
    group([grid("shell", cut, 30, 90, brown, closed=True), grid("face", face, 30, 90, inside, closed=True)], (0.12, -0.55, -0.35), (math.radians(58), 0.12, 0.5))


def saffron(rnd):
    red = skin("thread", (0.46, 0.012, 0.004), (0.62, 0.055, 0.006), rough=0.42, sss=0.25, radius=(1, 0.2, 0.05), sss_scale=0.03, coat=0.15, bump=0.4, bump_scale=10)
    gold = skin("gold", (0.86, 0.36, 0.02), rough=0.45, sss=0.3)
    for i in range(260):
        a, r = rnd.uniform(0, TAU), 0.92 * math.sqrt(rnd.random())
        c = Vector((r * math.cos(a), r * math.sin(a) * 0.72, -0.45 + 0.75 * (1 - r) * rnd.random()))
        d, side = rnd.uniform(0, TAU), rnd.uniform(-0.35, 0.35)
        length = rnd.uniform(0.35, 0.62)
        pts = []
        for k in range(6):
            s = k / 5 - 0.5
            pts.append(c + Vector((math.cos(d + side * s * 5) * s * length * 1.6, math.sin(d + side * s * 5) * s * length * 1.2, 0.22 * s * rnd.uniform(-0.6, 1) + 0.12 * (1 - 4 * s * s) * rnd.uniform(0, 1))))
        tube("thread", pts, 0.0135, red, taper=lambda t: 0.42 + 1.1 * t ** 2.2, res=3)
        if i % 5 == 0:
            tube("end", [pts[0], pts[0] + (pts[0] - pts[1]) * 0.5, pts[0] + (pts[0] - pts[1]) * 0.9 + Vector((0, 0, -0.02))], 0.010, gold, res=2)


def jasmine(rnd):
    white, green = skin("petal", **WHITE), skin("leaf", **LEAF)
    tubec = skin("tube", (0.62, 0.66, 0.38), rough=0.5, sss=0.4)
    pink = skin("bud", (0.80, 0.62, 0.60), (0.88, 0.80, 0.74), rough=0.45, sss=0.5, sss_scale=0.06)
    yellow = skin("eye", (0.80, 0.62, 0.12), rough=0.5, sss=0.3)
    spots = [((-0.38, -0.15, 0.38), (1.0, -0.25, 0.2), 1.0), ((0.50, -0.30, 0.10), (1.15, 0.35, 0.5), 0.92), ((-0.12, -0.45, -0.48), (1.35, -0.05, 0.9), 0.84)]
    for i, (loc, rot, k) in enumerate(spots):
        obs = flower(white, 6, 0.64, 0.30, 0.16, 0.22, tip=1.25, seed=i, twist=0.35)
        obs.append(tube("tube", [(0, 0, 0.03), (0, 0, -0.2), (0.02, 0, -0.45), (0.05, 0, -0.7)], 0.05, tubec))
        obs.append(lump("eye", (0.05, 0.05, 0.05), yellow, nu=12, nv=16))
        group(obs, loc, rot, k)
    for loc, rot in (((0.62, 0.15, 0.62), (0.3, 0.6, 0)), ((-0.85, 0.1, -0.15), (0.2, -0.8, 0)), ((0.35, 0.2, 0.80), (0.2, 0.25, 0))):
        group([lump("bud", (0.085, 0.085, 0.24), pink, ridges=5, ridge=0.06, point=0.35, nu=30, nv=40), tube("stem", [(0, 0, -0.2), (0, 0, -0.35), (0.02, 0, -0.6)], 0.028, tubec)], loc, rot)
    for loc, rot, k in (((0.1, 0.4, 0.05), (0.5, 0.1, -1.15), 1.0), ((-0.1, 0.4, 0.05), (0.5, 0, 1.0), 0.95), ((0.05, 0.4, 0.2), (0.9, 0, 0.1), 0.85)):
        put(leaf(green, 1.05, 0.46), loc, rot, k)


def rose(rnd):
    # Deeper in the heart, lighter towards the open petals.
    tones = [skin(f"petal{i}", (0.30 + 0.08 * i, 0.010 + 0.007 * i, 0.028 + 0.010 * i), (0.42 + 0.09 * i, 0.022 + 0.012 * i, 0.05 + 0.014 * i), rough=0.50, sss=0.22, radius=(1, 0.25, 0.25),
                  sss_scale=0.05, sheen=0.45, bump=0.10, bump_scale=9, stretch=(5, 5, 1), mix_scale=0.8) for i in range(4)]
    green = skin("leaf", **LEAF)
    petals, n = [], 30
    for i in range(n):
        k = i / (n - 1)
        # Every petal is a piece of a bowl; the bowls get wider and open up.
        size = 0.17 + 0.60 * k ** 0.9
        top = math.radians(16 + 66 * k ** 1.5)
        span = 3.0 - 1.35 * k ** 0.6
        a0 = i * GOLDEN
        lipsize = 0.03 + 0.15 * k
        def fn(u, v, size=size, top=top, span=span, a0=a0, k=k, lipsize=lipsize, q=rnd.uniform(0, 9), tilt=rnd.uniform(-0.05, 0.05)):
            x = v * 2 - 1
            w = min(1, 0.35 + 1.25 * u) * (1 - 0.30 * max(0, u - 0.80) / 0.20 * (0.4 + 0.6 * u))
            ang = a0 + x * span * 0.5 * w
            edge = top + math.radians(20) * abs(x) ** 3 + 0.05 * math.sin(x * 5 + q)
            phi = math.pi * 0.93 + (edge - math.pi * 0.93) * u
            lip = max(0.0, (u - 0.70) / 0.30) ** 2
            rad = size * math.sin(phi) + lipsize * lip * (1 + 0.35 * math.sin(x * 4 + q))
            z = size * 1.12 * math.cos(phi) - lipsize * 0.75 * lip * k + tilt * k - 0.10 * k
            return (rad * math.cos(ang), rad * math.sin(ang), z)
        petals.append(grid("petal", fn, 30, 26, tones[min(3, int(k * 4))], sub=1, solid=0.010))
    group(petals, (0, -0.05, 0.02), (math.radians(40), 0.10, 0), 1.10)
    for loc, rot, k in (((-0.35, 0.35, -0.35), (0.9, 0.1, 1.35), 1.05), ((0.35, 0.35, -0.30), (0.9, 0, -1.25), 1.05), ((0.25, 0.4, -0.35), (0.8, 0, -2.3), 0.9)):
        put(leaf(green, 1.0, 0.62), loc, rot, k)


def blossom(loc, rot, k, white, seed=0):
    yellow, fil = skin("anther", (0.85, 0.52, 0.06), rough=0.6, bump=0.4, bump_scale=30), skin("filament", (0.88, 0.86, 0.74), rough=0.5, sss=0.4)
    pist = skin("pistil", (0.62, 0.66, 0.22), rough=0.35, sss=0.3)
    obs = flower(white, 5, 0.66, 0.36, 0.28, 0.42, tip=0.9, solid=0.034, seed=seed)
    for i in range(18):
        a, r = i * TAU / 18, 0.10
        top = Vector((0.15 * math.cos(a), 0.15 * math.sin(a), 0.32 + 0.03 * math.sin(i * 5)))
        obs.append(tube("filament", [(r * math.cos(a), r * math.sin(a), 0.0), (r * 1.05 * math.cos(a), r * 1.05 * math.sin(a), 0.16), top], 0.011, fil, res=2))
        obs.append(put(lump("anther", (0.019, 0.019, 0.05), yellow, nu=10, nv=10), top, (0.2 * math.sin(a), 0.2 * math.cos(a), 0)))
    obs += [tube("style", [(0, 0, 0), (0, 0, 0.2), (0, 0, 0.36)], 0.022, pist), put(lump("stigma", (0.05, 0.05, 0.042), pist, nu=14, nv=16), (0, 0, 0.38))]
    return group(obs, loc, rot, k)


def bud(mat, green, loc, rot, k=1.0):
    return group([lump("bud", (0.15, 0.15, 0.25), mat, ridges=5, ridge=0.04, nu=36, nv=50), put(lump("cup", (0.11, 0.11, 0.06), green, nu=16, nv=24), (0, 0, -0.22)),
                  tube("stem", [(0, 0, -0.22), (0, 0.01, -0.36), (0.02, 0.02, -0.52)], 0.03, green)], loc, rot, k)


def orangeBlossom(rnd):
    white, green = skin("petal", **WHITE), skin("leaf", **LEAF)
    blossom((-0.30, -0.25, 0.22), (0.95, -0.25, 0.1), 1.08, white, 1)
    blossom((0.52, -0.2, -0.36), (1.1, 0.4, 0.5), 0.86, white, 2)
    bud(white, green, (0.62, 0.1, 0.48), (0.2, 0.5, 0))
    bud(white, green, (0.25, 0.25, 0.85), (0.1, 0.1, 0), 0.8)
    for loc, rot, k in (((0.0, 0.4, 0.0), (0.45, 0.1, -1.3), 1.1), ((-0.1, 0.4, 0.0), (0.4, 0, 1.25), 1.1), ((0.0, 0.4, -0.2), (0.3, 0, 2.5), 0.95)):
        put(leaf(green, 1.05, 0.5), loc, rot, k)


def neroli(rnd):
    white, green = skin("petal", **WHITE), skin("leaf", **LEAF)
    peel = skin("peel", (0.88, 0.27, 0.012), (0.93, 0.36, 0.02), rough=0.32, sss=0.15, coat=0.4, bump=0.4, bump_scale=30, detail=2)
    put(lump("orange", (0.62, 0.62, 0.58), peel, rough=0.03), (0.38, 0.42, -0.10), (0.3, 0.2, 0))
    blossom((-0.42, -0.25, -0.12), (1.05, -0.2, 0.3), 0.95, white, 5)
    for loc, rot, k in (((-0.58, 0.1, 0.66), (0.15, -0.4, 0), 1.0), ((-0.18, 0.15, 0.82), (0.1, 0.1, 0), 0.9), ((0.22, -0.35, -0.62), (1.3, 0.6, 0), 0.85)):
        bud(white, green, loc, rot, k)
    for loc, rot, k in (((-0.1, 0.4, 0.3), (0.6, 0.2, -1.0), 1.05), ((-0.2, 0.45, 0.0), (0.4, 0, 1.5), 0.95), ((0.0, 0.45, -0.3), (0.3, 0, 2.7), 0.8)):
        put(leaf(green, 1.0, 0.46), loc, rot, k)


def lavender(rnd):
    violet = skin("calyx", (0.17, 0.085, 0.36), (0.30, 0.17, 0.56), rough=0.6, sss=0.3, radius=(0.6, 0.4, 1), sss_scale=0.04, sheen=0.5, bump=0.4, bump_scale=3, stretch=(8, 8, 1), mix_scale=5)
    petal = skin("floret", (0.36, 0.20, 0.72), (0.52, 0.36, 0.86), rough=0.5, sss=0.45, sss_scale=0.05)
    stem = skin("stem", (0.20, 0.28, 0.13), (0.30, 0.36, 0.2), rough=0.65, sheen=0.3)
    for (x, y, lean, turn, k) in ((-0.42, 0.1, -0.22, 0, 1.0), (0.05, -0.25, 0.02, 1, 1.12), (0.48, 0.15, 0.25, 2, 0.95)):
        obs = [tube("stem", [(0, 0, -1.25), (0.01, 0, -0.6), (0, 0.01, 0.2), (0, 0, 0.85)], 0.018, stem)]
        for w in range(9):
            z = -0.34 + w * 0.145 + (0 if w else -0.16)
            r = 0.085 * (1 - 0.055 * w)
            for j in range(8):
                a = j * TAU / 8 + w * 0.4 + turn
                size = rnd.uniform(0.85, 1.1) * (1 - 0.04 * w)
                c = lump("calyx", (0.037, 0.037, 0.095), violet, ridges=8, ridge=0.08, point=0.2, nu=14, nv=24)
                tilt = Matrix.Rotation(a, 4, "Z") @ Matrix.Rotation(rnd.uniform(0.6, 0.95), 4, "Y")
                c.matrix_world = Matrix.Translation((r * math.cos(a), r * math.sin(a), z)) @ tilt @ Matrix.Scale(size, 4) @ Matrix.Translation((0, 0, 0.055))
                obs.append(c)
                if rnd.random() < 0.55:
                    for f in flower(petal, 5, 0.062, 0.042, 0.02, 0.02, solid=0.003, seed=w * 9 + j):
                        f.matrix_world = Matrix.Translation((r * math.cos(a), r * math.sin(a), z)) @ tilt @ Matrix.Translation((0, 0, 0.15)) @ f.matrix_world
                        obs.append(f)
        group(obs, (x, y, 0.05), (0.08, lean, 0), k)


def vanilla(rnd):
    pod = skin("pod", (0.032, 0.014, 0.007), (0.075, 0.032, 0.014), rough=0.34, coat=0.45, bump=0.9, bump_scale=2.2, stretch=(16, 16, 0.6))
    cream = skin("petal", (0.80, 0.76, 0.42), (0.88, 0.85, 0.58), rough=0.45, sss=0.5, sss_scale=0.05, bump=0.15, bump_scale=20, stretch=(5, 1, 1))
    for i in range(6):
        off = (i - 2.5) * 0.12
        pts = []
        for k in range(12):
            t = k / 11
            s = t * 2 - 1
            pts.append((s * 1.12 + off * 0.5, off + 0.25 + 0.05 * math.sin(t * 9 + i), -0.42 + s * 0.62 + off * 0.35 + 0.14 * (1 - s * s) * (0.4 + 0.25 * (i % 3)) + (0.16 * max(0, s - 0.75) * 4 if i % 2 else 0)))
        tube("vanilla", pts, 0.058 + 0.008 * (i % 3), pod, taper=lambda t: 0.35 + 0.65 * min(1, math.sin(math.pi * min(1, t * 1.02 + 0.04)) * 2.6), res=5)
    obs = flower(cream, 5, 0.70, 0.27, 0.22, 0.30, tip=1.2, seed=3, solid=0.02)
    lip = grid("lip", lambda u, v: ((0.055 + 0.13 * u ** 2.4 + 0.012 * math.sin(v * TAU * 9) * u ** 4) * math.cos(v * TAU), (0.055 + 0.13 * u ** 2.4 + 0.012 * math.sin(v * TAU * 9) * u ** 4) * math.sin(v * TAU), 0.42 * u), 24, 90, cream, closed=True, solid=0.012)
    group(obs + [lip], (-0.22, -0.55, 0.34), (0.95, -0.15, 0.2), 1.0)


def tonka(rnd):
    black = skin("bean", (0.022, 0.012, 0.008), (0.065, 0.034, 0.02), rough=0.42, coat=0.25, bump=1.0, bump_scale=2.4, stretch=(6, 6, 1.0), mix_scale=2, distort=0.6)
    inside = skin("inside", (0.62, 0.42, 0.22), (0.48, 0.30, 0.15), rough=0.5, sss=0.2, bump=0.25, bump_scale=6)
    for i, (loc, rot) in enumerate([((-0.45, 0.35, 0.35), (0.2, 1.0, 0.2)), ((0.5, 0.3, 0.42), (0.2, -0.75, 0.3)), ((-0.50, -0.3, -0.32), (0.3, 1.35, 0.5)), ((0.45, 0.05, -0.15), (0.3, 1.9, -0.3))]):
        put(lump("bean", (0.25, 0.20, 0.66), black, rough=0.10, freq=2.4, seed=i * 3, bend=0.12), loc, rot)
    half = [grid("shell", lambda u, v: (0.24 * math.sin(u * math.pi / 2) * math.cos(v * TAU), 0.60 * math.sin(u * math.pi / 2) * math.sin(v * TAU), -0.17 * math.cos(u * math.pi / 2)), 20, 60, black, closed=True),
            grid("face", lambda u, v: (0.225 * u * math.cos(v * TAU), 0.58 * u * math.sin(v * TAU), 0.02 * math.sin(u * math.pi) + 0.003), 20, 60, inside, closed=True)]
    group(half, (0.15, -0.7, -0.55), (math.radians(52), 0.1, 1.1))


def resin(name, colour, density, cloudy=0.0):
    def build(nt, o):
        n, l = nt.nodes, nt.links
        g, v = n.new("ShaderNodeBsdfPrincipled"), n.new("ShaderNodeVolumeAbsorption")
        g.inputs["Transmission Weight"].default_value, g.inputs["Roughness"].default_value, g.inputs["IOR"].default_value = 1.0, 0.09, 1.5
        g.inputs["Base Color"].default_value = (1, 1, 1, 1)
        v.inputs["Color"].default_value, v.inputs["Density"].default_value = (*colour, 1), density
        t, bp = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeBump")
        t.inputs["Scale"].default_value, t.inputs["Detail"].default_value = 3.5, 5
        bp.inputs["Strength"].default_value, bp.inputs["Distance"].default_value = 0.35, 0.05
        l.new(t.outputs[0], bp.inputs["Height"]); l.new(bp.outputs[0], g.inputs["Normal"])
        if cloudy:
            d, m = n.new("ShaderNodeBsdfPrincipled"), n.new("ShaderNodeMixShader")
            d.inputs["Base Color"].default_value, d.inputs["Roughness"].default_value = (0.50, 0.13, 0.008, 1), 0.16
            d.inputs["Subsurface Weight"].default_value, d.inputs["Subsurface Scale"].default_value = 1.0, 0.25
            d.inputs["Subsurface Radius"].default_value = (1, 0.35, 0.05)
            m.inputs[0].default_value = cloudy
            l.new(bp.outputs[0], d.inputs["Normal"])
            l.new(g.outputs[0], m.inputs[1]); l.new(d.outputs[0], m.inputs[2]); l.new(m.outputs[0], o.inputs[0])
        else:
            l.new(g.outputs[0], o.inputs[0])
        l.new(v.outputs[0], o.inputs["Volume"])
    return R.material(name, build)


def chunk(mat, size, seed, cuts=11, smooth=False):
    """A broken stone: a body trimmed by random planes."""
    import bmesh
    rnd = random.Random(seed)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1)
    for _ in range(cuts):
        d = Vector([rnd.gauss(0, 1) for _ in range(3)]).normalized()
        res = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=d * rnd.uniform(0.56, 0.84), plane_no=d, clear_outer=True)
        edges = [e for e in res["geom_cut"] if isinstance(e, bmesh.types.BMEdge)]
        bmesh.ops.holes_fill(bm, edges=edges)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("chunk")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("chunk", me)
    bpy.context.collection.objects.link(ob)
    me.materials.append(mat)
    b = ob.modifiers.new("bevel", "BEVEL")
    b.width, b.segments, b.limit_method, b.angle_limit = 0.02, 3, "ANGLE", math.radians(20)
    return ob


def labdanum(rnd):
    mat = resin("resin", (0.80, 0.30, 0.03), 3.4, 0.35)
    put(chunk(mat, (0.78, 0.7, 0.74), 3), (-0.32, 0.25, 0.18), (0.3, 0.2, 0.1))
    put(chunk(mat, (0.52, 0.5, 0.50), 8), (0.68, 0.0, -0.18), (0.8, 0.2, 1))
    put(chunk(mat, (0.34, 0.3, 0.32), 12), (0.02, -0.62, -0.58), (0.4, 1, 0.3))
    put(chunk(mat, (0.20, 0.2, 0.18), 21), (-0.62, -0.55, -0.68), (1.4, 1, 0.3))


def block(mat, size, loc, rot, bevel=0.012):
    ob = R.rounded_box("block", size[0], size[1], size[2], -size[2] / 2, min(size[:2]) * 0.06, bevel, mat)
    ob.location = (0, 0, 0)
    ob.data.transform(Matrix.Translation((0, 0, -size[2] / 2)))
    return put(ob, loc, rot)


def shaving(mat, width, turns, r0, r1, loc, rot, seed=0):
    def fn(u, v):
        a = u * turns * TAU
        r = r0 + (r1 - r0) * u + 0.012 * math.sin(a * 3 + seed)
        return (r * math.cos(a), r * math.sin(a), (v - 0.5) * width * (0.75 + 0.25 * math.sin(math.pi * u)) + 0.10 * u * math.sin(seed + u * 2) + 0.012 * math.sin(a * 5 + v * 4))
    return put(grid("shaving", fn, 160, 10, mat, solid=0.014), loc, rot)


def cedarwood(rnd):
    mat = wood("cedar", (0.62, 0.28, 0.13), (0.36, 0.12, 0.05), (0.55, 0.62), 7)
    curl = wood("curl", (0.74, 0.40, 0.21), (0.50, 0.21, 0.10), (0.2, 0.9), 9)
    block(mat, (0.86, 0.66, 1.5), (-0.28, 0.35, 0.18), (0.22, 0.5, 0.45))
    block(mat, (0.44, 0.40, 1.35), (0.55, 0.15, -0.28), (1.0, 1.15, 0.2))
    shaving(curl, 0.40, 1.9, 0.12, 0.30, (-0.42, -0.62, -0.52), (1.2, 0.5, 0.3), 1)
    shaving(curl, 0.30, 1.6, 0.10, 0.24, (0.35, -0.72, -0.62), (0.5, 0.9, 0.8), 4)


def sandalwood(rnd):
    mat = wood("sandal", (0.76, 0.52, 0.30), (0.56, 0.33, 0.16), (0.8, 0.3), 5, 0.55)
    curl = wood("curl", (0.84, 0.63, 0.40), (0.66, 0.42, 0.22), (0.3, 0.7), 8)
    for i, (x, y, z, ry, rz) in enumerate([(-0.15, 0.4, 0.42, 1.25, 0.25), (0.1, 0.15, 0.12, 1.45, -0.2), (-0.05, 0.35, -0.18, 1.62, 0.32), (0.12, -0.05, -0.42, 1.5, -0.08)]):
        block(mat, (0.27 + 0.02 * (i % 2), 0.25, 1.75 - 0.1 * i), (x, y, z), (0.15, ry, rz))
    shaving(curl, 0.34, 1.7, 0.10, 0.27, (0.5, -0.65, -0.58), (0.8, 0.7, 0.4), 2)
    shaving(curl, 0.26, 1.5, 0.09, 0.22, (-0.5, -0.6, -0.66), (1.3, 0.4, 0.9), 5)


def cashmeran(rnd):
    yarn = skin("yarn", (0.66, 0.52, 0.40), (0.76, 0.63, 0.50), rough=0.9, sheen=1.0, sss=0.15, bump=0.9, bump_scale=26, detail=8, mix_scale=6)
    lump_core = lump("core", (0.74, 0.74, 0.74), yarn)
    put(lump_core, (0, 0, 0.05))
    # Strands wound in a few directions, each turn slightly off the last.
    for w in range(7):
        axis = Euler((rnd.uniform(0, math.pi), rnd.uniform(0, math.pi), rnd.uniform(0, TAU)))
        turns, pts = 9, []
        for k in range(turns * 18):
            t = k / (turns * 18 - 1)
            a = t * turns * TAU
            lat = (t - 0.5) * 1.15 + 0.03 * math.sin(a * 1.3)
            r = 0.80 + 0.012 * w + 0.012 * math.sin(a * 2.1 + w)
            pts.append(axis.to_matrix() @ Vector((r * math.cos(lat) * math.cos(a), r * math.cos(lat) * math.sin(a), r * math.sin(lat))) + Vector((0, 0, 0.05)))
        for ply in range(2):
            twisted = [p + 0.024 * Vector((math.cos(i * 1.6 + ply * math.pi), math.sin(i * 1.6 + ply * math.pi), math.sin(i * 1.6 + ply * math.pi) * 0.4)) for i, p in enumerate(pts)]
            tube("strand", twisted, 0.036, yarn, res=3)
    tail = [(0.55, -0.45, -0.52), (0.8, -0.6, -0.78), (0.45, -0.95, -0.86), (-0.1, -0.95, -0.80), (-0.5, -0.9, -0.88), (-0.95, -0.7, -0.84), (-1.12, -0.6, -0.70)]
    tube("tail", tail, 0.045, yarn)


def vetiver(rnd):
    root = skin("root", (0.40, 0.25, 0.11), (0.60, 0.42, 0.22), rough=0.75, bump=0.6, bump_scale=12, mix_scale=3)
    cord = skin("cord", (0.50, 0.38, 0.24), rough=0.9, bump=0.9, bump_scale=30, sheen=0.5)
    for i in range(170):
        a, r = rnd.uniform(0, TAU), 0.23 * math.sqrt(rnd.random())
        q, flare = rnd.uniform(0, 9), rnd.uniform(0.7, 2.6)
        pts = []
        for k in range(9):
            t = k / 8
            s = (t * 2 - 1)
            wide = 1 + flare * (abs(s) ** 2.2) * (1.0 if s < 0 else 0.45)
            pts.append((r * math.cos(a) * wide + 0.03 * math.sin(s * 5 + q), r * math.sin(a) * wide + 0.03 * math.cos(s * 4 + q), s * rnd.uniform(0.98, 1.06) * 1.05))
        ob = tube("root", pts, rnd.uniform(0.007, 0.019), root, taper=lambda t: 0.25 + 0.75 * t ** 0.6, res=2)
        put(ob, (0, 0, 0), (0.25, 0.72, 0.1))
    turns = [(0.262 * math.cos(k * 0.5), 0.262 * math.sin(k * 0.5), 0.20 + k * 0.0034) for k in range(64)]
    put(tube("cord", turns, 0.024, cord), (0, 0, 0), (0.25, 0.72, 0.1))


def crystal(mat, r, h, seed):
    rnd = random.Random(seed)
    radii = [r * rnd.uniform(0.82, 1.12) for _ in range(6)]
    ring = lambda k, z: [(radii[i] * k * math.cos(i * TAU / 6), radii[i] * k * math.sin(i * TAU / 6), z) for i in range(6)]
    verts = ring(0.86, 0) + ring(1, h * 0.72) + [(r * 0.12, r * 0.05, h)]
    faces = [tuple(range(5, -1, -1))] + [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)] + [(6 + i, 6 + (i + 1) % 6, 12) for i in range(6)]
    ob = add("crystal", verts, faces, mat, smooth=False)
    b = ob.modifiers.new("b", "BEVEL")
    b.width, b.segments = 0.008, 2
    return ob


def ambroxan(rnd):
    mat = resin("clear", (0.97, 0.90, 0.76), 0.55)
    put(crystal(mat, 0.27, 1.55, 1), (-0.02, 0.1, -0.72), (0.05, 0.03, 0))
    for i in range(13):
        a = i * GOLDEN
        lean = 0.35 + 0.055 * i
        put(crystal(mat, rnd.uniform(0.10, 0.20), rnd.uniform(0.65, 1.2) * (1 - 0.02 * i), i + 2), (0.18 * math.cos(a), 0.14 * math.sin(a), -0.75), (0, 0, 0)).matrix_world = \
            Matrix.Translation((0.16 * math.cos(a), 0.13 * math.sin(a), -0.72)) @ Matrix.Rotation(a, 4, "Z") @ Matrix.Rotation(lean, 4, "Y")


def ambrettolide(rnd):
    seed_ = skin("seed", (0.12, 0.068, 0.038), (0.24, 0.15, 0.085), rough=0.5, bump=0.35, bump_scale=16, mix_scale=4, coat=0.1)
    placed = []
    for i in range(400):
        if len(placed) >= 46:
            break
        layer = 0 if len(placed) < 26 else 1 if len(placed) < 40 else 2
        r, a = (0.98 - layer * 0.30) * math.sqrt(rnd.random()), rnd.uniform(0, TAU)
        p = Vector((r * math.cos(a), r * math.sin(a) * 0.8, -0.52 + layer * 0.25))
        if any((p - q).length < 0.235 for q in placed):
            continue
        placed.append(p)
        def fn(u, v):
            a, t = v * TAU, u * math.pi
            x, y, z = math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), math.cos(t)
            ridge = 1 + 0.018 * math.cos(13 * math.atan2(y, x)) * (1 - z * z)
            notch = 1 - 0.34 * math.exp(-((x - 1) ** 2 * 1.5 + z * z * 7))
            return (x * 0.155 * ridge * notch, y * 0.105, z * 0.175 * ridge)
        put(grid("seed", fn, 34, 60, seed_, closed=True), p, [rnd.uniform(0, TAU) for _ in range(3)], rnd.uniform(0.85, 1.08))


ALL = [bergamot, raspberry, cardamom, nutmeg, saffron, jasmine, rose, orangeBlossom, neroli, lavender, vanilla, tonka,
       labdanum, cedarwood, sandalwood, cashmeran, vetiver, ambroxan, ambrettolide]
CLEAR = {"labdanum", "ambroxan"}


def studio(clear):
    R.card("key", 2.6, 2.6, (-3.4, -2.6, 3.6), (math.radians(52), 0, math.radians(-52)), (1, 0.96, 0.90), 9.5)
    R.card("rim", 1.2, 3.6, (3.4, 1.4, 1.6), (math.radians(90), 0, math.radians(112)), (0.92, 0.95, 1), 11)
    R.card("top", 2.8, 1.6, (0, 0.8, 4.4), (math.radians(180), 0, 0), (1, 1, 1), 4.5)
    R.card("fill", 3.0, 2.0, (1.6, -5.0, 0.6), (math.radians(88), 0, math.radians(18)), (1, 0.98, 0.95), 1.1)
    if clear:
        R.card("back", 3.4, 3.4, (0, 3.0, 0.2), (math.radians(90), 0, 0), (1, 0.95, 0.88), 2.6)


if __name__ == "__main__":
    out, which = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "all"
    samples = int(sys.argv[3]) if len(sys.argv) > 3 else 160
    scale = int(sys.argv[4]) if len(sys.argv) > 4 else 100
    for make in ALL:
        name = make.__name__
        if which != "all" and name not in which.split(","):
            continue
        s = R.reset(samples, scale)
        s.cycles.max_bounces = 16
        make(random.Random(name))
        studio(name in CLEAR)
        R.camera((0, -9, 2.6), (0, 0, -0.02), 100, (720, 720))
        s.render.filepath = f"{out}/{name}.png"
        bpy.ops.render.render(write_still=True)
        print("done", name, flush=True)
