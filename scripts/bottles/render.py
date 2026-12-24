"""Renders the store's bottles with Blender (Cycles).

    uv venv --python 3.11 .blender && uv pip install --python .blender bpy==5.0.1
    .blender/bin/python scripts/bottles/render.py OUT_DIR [slug,slug|all] [75,15|scene|detail] [samples] [scale%]

Every bottle is modelled here, unbranded, with a transparent background. Add a
colour to JUICES to make a new fragrance. "scene" renders the group picture and
"detail" close-ups of the cap and the glass.
"""
import math
import sys

import bpy
from mathutils import Vector


# colour of the juice, how fast it absorbs light, strength of the light behind it
JUICES = {
    "noir": ((0.32, 0.17, 0.09), 4.6, 1.2),
    "bleu": ((0.03, 0.17, 0.78), 3.6, 1.7),
    "ambre": ((0.97, 0.44, 0.03), 4.0, 1.25),
    "vert": ((0.03, 0.46, 0.17), 3.4, 1.35),
    "violette": ((0.50, 0.05, 0.70), 3.5, 1.75),
    "rouge": ((0.84, 0.006, 0.02), 4.8, 1.6),
    "rose": ((0.98, 0.24, 0.42), 2.3, 1.3),
    "blanc": ((0.97, 0.84, 0.58), 1.7, 1.05),
}


def reset(samples=160, scale=100):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = samples
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.02
    s.cycles.use_denoising = True
    s.cycles.denoiser = "OPENIMAGEDENOISE"
    s.cycles.max_bounces = 24
    s.cycles.transmission_bounces = 20
    s.cycles.glossy_bounces = 8
    s.cycles.volume_bounces = 0
    s.cycles.caustics_refractive = True
    s.cycles.sample_clamp_indirect = 6
    s.render.film_transparent = True
    s.render.resolution_percentage = scale
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Medium High Contrast"
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.02, 0.02, 0.024, 1)
    s.world = w
    return s


def material(name, build):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    build(nt, nt.nodes.new("ShaderNodeOutputMaterial"))
    return m


def principled(**kw):
    def build(nt, o):
        b = nt.nodes.new("ShaderNodeBsdfPrincipled")
        for k, v in kw.items():
            b.inputs[k.replace("_", " ")].default_value = v
        nt.links.new(b.outputs[0], o.inputs[0])
    return build


def refractive(ior, volume=None, tint=(1, 1, 1, 1)):
    def build(nt, o):
        g = nt.nodes.new("ShaderNodeBsdfGlass")
        g.inputs["IOR"].default_value = ior
        g.inputs["Roughness"].default_value = 0.0
        g.inputs["Color"].default_value = tint
        nt.links.new(g.outputs[0], o.inputs[0])
        if volume:
            v = nt.nodes.new("ShaderNodeVolumeAbsorption")
            v.inputs["Color"].default_value = (*volume[0], 1)
            v.inputs["Density"].default_value = volume[1]
            nt.links.new(v.outputs[0], o.inputs["Volume"])
    return build


def glow(colour, strength, vertical=False):
    """Emission, optionally shaped into a soft pool like a studio backlight."""
    def build(nt, o):
        e = nt.nodes.new("ShaderNodeEmission")
        e.inputs[0].default_value = (*colour, 1)
        e.inputs[1].default_value = strength
        if vertical:
            # A pool of light: bright low in the middle, gone at the edges.
            tc = nt.nodes.new("ShaderNodeTexCoord")
            mp = nt.nodes.new("ShaderNodeMapping")
            mp.inputs["Location"].default_value = (-0.5 * 1.9, -0.31 * 1.75, 0)
            mp.inputs["Scale"].default_value = (1.9, 1.75, 1)
            grad = nt.nodes.new("ShaderNodeTexGradient")
            grad.gradient_type = "SPHERICAL"
            ramp = nt.nodes.new("ShaderNodeValToRGB")
            mul = nt.nodes.new("ShaderNodeMath")
            mul.operation = "MULTIPLY"
            mul.inputs[1].default_value = strength
            ramp.color_ramp.interpolation = "EASE"
            el = ramp.color_ramp.elements
            el[0].position, el[0].color = 0.0, (0.012, 0.012, 0.012, 1)
            el[1].position, el[1].color = 0.95, (1, 1, 1, 1)
            nt.links.new(tc.outputs["Generated"], mp.inputs[0])
            nt.links.new(mp.outputs[0], grad.inputs[0])
            nt.links.new(grad.outputs[0], ramp.inputs[0])
            nt.links.new(ramp.outputs[0], mul.inputs[0])
            nt.links.new(mul.outputs[0], e.inputs[1])
        nt.links.new(e.outputs[0], o.inputs[0])
    return build


def rounded_box(name, w, d, h, z, corner, edge, mat, x=0.0, y=0.0):
    """A box with rounded vertical corners and a finer bevel on top and bottom."""
    import bmesh
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    n = 14
    ring = []
    for cx, cy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            ring.append((cx * (w / 2 - corner) + corner * math.cos(a), cy * (d / 2 - corner) + corner * math.sin(a)))
    f = bm.faces.new([bm.verts.new((px, py, 0)) for px, py in ring])
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, 0, h), verts=[v for v in ext["geom"] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    ob.location = (x, y, z)
    bpy.context.collection.objects.link(ob)
    if edge:
        b = ob.modifiers.new("bevel", "BEVEL")
        b.width, b.segments, b.limit_method, b.angle_limit = edge, 6, "ANGLE", math.radians(50)
    for p in me.polygons:
        p.use_smooth = True
    ob.modifiers.new("wn", "WEIGHTED_NORMAL").keep_sharp = True
    me.materials.append(mat)
    return ob


def cylinder(name, r, h, z, edge, mat, x=0.0, y=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=r, depth=h, location=(x, y, z + h / 2))
    ob = bpy.context.object
    ob.name = name
    b = ob.modifiers.new("bevel", "BEVEL")
    b.width, b.segments, b.limit_method = edge, 5, "ANGLE"
    for p in ob.data.polygons:
        p.use_smooth = True
    ob.modifiers.new("wn", "WEIGHTED_NORMAL")
    ob.data.materials.append(mat)
    return ob


def card(name, w, h, loc, rot, colour, strength, vertical=False, camera=False):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot)
    ob = bpy.context.object
    ob.name = name
    ob.scale = (w, h, 1)
    ob.data.materials.append(material(name, glow(colour, strength, vertical)))
    ob.visible_camera = camera
    ob.visible_shadow = False
    return ob


def metals():
    return {
        "metal": material("metal", principled(Base_Color=(0.80, 0.62, 0.38, 1), Metallic=1.0, Roughness=0.24)),
        "polished": material("polished", principled(Base_Color=(0.86, 0.68, 0.42, 1), Metallic=1.0, Roughness=0.08)),
        "tube": material("tube", principled(Base_Color=(0.75, 0.75, 0.75, 1), Roughness=0.3)),
    }


def bottle(slug, ml, m, x=0.0, y=0.0):
    colour, density, _ = JUICES[slug]
    glass = material("glass-" + slug, refractive(1.50, tint=(0.985, 0.99, 0.985, 1)))
    juice = material("juice-" + slug, refractive(1.36, (colour, density if ml > 15 else density * 1.25)))
    air = material("air-" + slug, refractive(1 / 1.50))
    if ml > 15:
        w, d, h, corner, wall, foot = 1.98, 0.92, 2.52, 0.20, 0.12, 0.27
        rounded_box("body", w, d, h, 0, corner, 0.055, glass, x, y)
        iw, idp, ic = w - 2 * wall, d - 2 * wall, corner - 0.06
        level = h - 0.25
        rounded_box("juice", iw, idp, level - foot, foot, ic, 0.05, juice, x, y)
        rounded_box("air", iw, idp, h - 0.15 - level - 0.004, level + 0.004, ic, 0.02, air, x, y)
        cylinder("neck", 0.27, 0.12, h - 0.01, 0.01, m["polished"], x, y)
        cylinder("ring", 0.385, 0.055, h + 0.075, 0.016, m["polished"], x, y)
        cylinder("cap", 0.40, 0.74, h + 0.145, 0.035, m["metal"], x, y)
    else:
        w, d, h, corner, wall, foot = 0.86, 0.86, 1.72, 0.18, 0.095, 0.20
        rounded_box("body", w, d, h, 0, corner, 0.04, glass, x, y)
        level = h - 0.24
        rounded_box("juice", w - 2 * wall, d - 2 * wall, level - foot, foot, corner - 0.05, 0.03, juice, x, y)
        rounded_box("air", w - 2 * wall, d - 2 * wall, h - 0.12 - level - 0.004, level + 0.004, corner - 0.05, 0.02, air, x, y)
        cylinder("neck", 0.17, 0.08, h - 0.01, 0.01, m["polished"], x, y)
        cylinder("ring", 0.262, 0.045, h + 0.045, 0.012, m["polished"], x, y)
        cylinder("cap", 0.27, 0.60, h + 0.10, 0.028, m["metal"], x, y)


def camera(loc, target, lens, res):
    c = bpy.data.cameras.new("cam")
    c.lens = lens
    ob = bpy.data.objects.new("cam", c)
    ob.location = loc
    ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(ob)
    s = bpy.context.scene
    s.camera = ob
    s.render.resolution_x, s.render.resolution_y = res
    return ob


def studio(strength, width=3.0):
    # Softboxes: tall strips at both sides for the edges, one overhead, one weak
    # frontal strip for the long highlight on the face, a light behind the juice.
    card("left", 0.9, 4.6, (-3.0, -1.2, 1.9), (math.radians(90), 0, math.radians(-66)), (1, 0.97, 0.92), 9)
    card("right", 0.5, 4.6, (3.0, -0.6, 1.9), (math.radians(90), 0, math.radians(76)), (0.93, 0.96, 1), 7)
    card("top", 3.2, 1.6, (0, -0.8, 5.4), (0, 0, 0), (1, 1, 1), 5).rotation_euler = (math.radians(180), 0, 0)
    card("front", 0.5, 4.0, (-2.4, -4.6, 2.2), (math.radians(90), 0, math.radians(-28)), (1, 1, 1), 2.0)
    card("back", width, 3.35, (0, 1.9, 1.74), (math.radians(90), 0, 0), (1, 1, 1), strength, vertical=True)


if __name__ == "__main__":
    out, which = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "all"
    formats = (sys.argv[3] if len(sys.argv) > 3 else "75,15").split(",")
    samples = int(sys.argv[4]) if len(sys.argv) > 4 else 160
    scale = int(sys.argv[5]) if len(sys.argv) > 5 else 100

    if "scene" in formats:
        s = reset(samples, scale)
        s.render.film_transparent = False
        s.cycles.max_bounces = 28
        s.world.node_tree.nodes["Background"].inputs[0].default_value = (0.004, 0.004, 0.005, 1)
        m = metals()
        row = ["vert", "bleu", "ambre", "noir", "violette", "rouge", "rose", "blanc"]
        for i, slug in enumerate(row):
            t = i - 3.5
            bottle(slug, 75, m, t * 2.32, abs(t) ** 1.6 * 0.42)
        floor = material("floor", principled(Base_Color=(0.006, 0.006, 0.007, 1), Roughness=0.16))
        bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -0.004))
        bpy.context.object.data.materials.append(floor)
        card("back", 26, 4.2, (0, 6.6, 1.5), (math.radians(90), 0, 0), (1, 0.93, 0.85), 1.5, vertical=True)
        card("left", 2.0, 6, (-12, -3, 3), (math.radians(90), 0, math.radians(-60)), (1, 0.95, 0.88), 8)
        card("right", 2.0, 6, (12, -3, 3), (math.radians(90), 0, math.radians(60)), (0.9, 0.95, 1), 7)
        card("top", 18, 2.4, (0, -0.5, 8), (math.radians(180), 0, 0), (1, 1, 1), 4)
        camera((0, -21, 2.9), (0, 0, 1.35), 40, (2200, 900))
        s.render.filepath = f"{out}/collection.png"
        bpy.ops.render.render(write_still=True)
        formats = [f for f in formats if f != "scene"]

    if "detail" in formats:
        # Close-ups: the cap and the corner of the glass. The third, the perfume
        # itself, is cut from a splash in export.py.
        slug = "ambre" if which == "all" else which.split(",")[0]
        for name, loc, target, lens, focus in (
            ("cap", (1.5, -7.6, 4.3), (0, 0, 2.86), 150, (-0.1, -0.40, 2.95)),
            ("glass", (-2.7, -6.4, 1.5), (0.52, -0.1, 0.42), 135, (0.70, -0.46, 0.35)),
        ):
            s = reset(samples, scale)
            bottle(slug, 75, metals())
            studio(JUICES[slug][2])
            cam = camera(loc, target, lens, (1000, 1200))
            cam.data.dof.use_dof = True
            cam.data.dof.focus_distance = (Vector(focus) - Vector(loc)).length
            cam.data.dof.aperture_fstop = 1.1
            s.render.filepath = f"{out}/detail-{name}.png"
            bpy.ops.render.render(write_still=True)
            print("done detail", name, flush=True)
        formats = [f for f in formats if f != "detail"]

    for slug in JUICES if which == "all" else which.split(","):
        for ml in map(int, formats):
            s = reset(samples, scale)
            bottle(slug, ml, metals())
            studio(JUICES[slug][2], 3.0 if ml > 15 else 1.6)
            # Same frame for both sizes, so 15 ML really looks smaller next to 75 ML.
            camera((0, -15.5, 2.0), (0, 0, 1.70), 154, (880, 1348))
            s.render.filepath = f"{out}/{slug}-{ml}.png"
            bpy.ops.render.render(write_still=True)
            print("done", slug, ml, flush=True)
