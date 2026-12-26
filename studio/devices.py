"""NOVA studio, part 1: geometry and materials for every device in the catalogue.

All dimensions are millimetres, taken from the manufacturers' published figures; camera
layouts were matched to official press images. One Blender unit is one centimetre.
Screens face -Y. On the back, positions are given as (bx, z) seen from behind, so
bx < 0 is the left-hand side of a product photo.
"""
import bpy, bmesh, json, math, os
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
DECALS = os.path.join(HERE, "decals")
FIN = json.load(open(os.path.join(HERE, "..", "packages", "shared", "src", "finishes.json"), encoding="utf8"))
S = 0.1            # millimetres to scene units
WEB = False        # True while exporting GLBs: procedural detail is left out


# ------------------------------------------------------------------ colour and materials
def lin(h):
    v = [int(h.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v)


def tex(name):
    path = os.path.join(DECALS, name + ".png")
    return bpy.data.images.load(path, check_existing=True)


def mat(name, color="#808080", metal=0., rough=.4, coat=0., coat_rough=.03, spec=.5, ior=1.5, film=0., glass=0.,
        sss=0., sheen=0., grain=0., smudge=0., alpha=None):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    put = lambda k, v: b.inputs[k].__setattr__("default_value", v)
    put("Base Color", (*lin(color), 1)); put("Metallic", metal); put("Roughness", rough)
    put("Coat Weight", coat); put("Coat Roughness", coat_rough); put("Specular IOR Level", spec); put("IOR", ior)
    put("Transmission Weight", glass)
    if film:                                   # anti-reflective lens coatings: real thin-film interference
        put("Thin Film Thickness", film); put("Thin Film IOR", 1.38)
    if sss:
        put("Subsurface Weight", sss); put("Subsurface Radius", (1, .85, .75)); put("Subsurface Scale", .12)
    if sheen:
        put("Sheen Weight", sheen); put("Sheen Roughness", .4)
    if alpha is not None:
        put("Alpha", alpha)
    if WEB:
        return m
    co = nt.nodes.new("ShaderNodeTexCoord")
    if grain:                                  # blasted or anodised micro-surface
        n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 260; n.inputs["Detail"].default_value = 3
        bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = grain; bp.inputs["Distance"].default_value = .002
        nt.links.new(co.outputs["Object"], n.inputs["Vector"]); nt.links.new(n.outputs[0], bp.inputs["Height"])
        nt.links.new(bp.outputs[0], b.inputs["Normal"])
    if smudge:                                 # slow roughness drift, so large surfaces never look computed
        n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = .55; n.inputs["Detail"].default_value = 6
        r = nt.nodes.new("ShaderNodeMapRange")
        r.inputs["To Min"].default_value = max(rough - smudge, .02); r.inputs["To Max"].default_value = rough + smudge
        nt.links.new(co.outputs["Object"], n.inputs["Vector"]); nt.links.new(n.outputs[0], r.inputs["Value"])
        nt.links.new(r.outputs[0], b.inputs["Roughness"])
    return m


def shadowless(m):
    """Let light straight through clear parts, as thin glass does. Caustics are off, so without
    this everything behind a transparent case would render black."""
    if WEB:
        return m
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]; ou = nt.nodes["Material Output"]
    lp = nt.nodes.new("ShaderNodeLightPath"); tr = nt.nodes.new("ShaderNodeBsdfTransparent"); mx = nt.nodes.new("ShaderNodeMixShader")
    either = nt.nodes.new("ShaderNodeMath"); either.operation = "MAXIMUM"
    nt.links.new(lp.outputs["Is Shadow Ray"], either.inputs[0]); nt.links.new(lp.outputs["Is Diffuse Ray"], either.inputs[1])
    nt.links.new(either.outputs[0], mx.inputs[0]); nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], ou.inputs[0])
    return m


def screen_mat(name, image, power=1.0):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = mat(name, "#020203", 0, .06, 1., .02)
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = tex(image)
    nt.links.new(t.outputs["Color"], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = power
    return m


def mark_mat(name, image, color, metal=.6, rough=.25):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = mat(name, color, metal, rough)
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = tex(image)
    nt.links.new(t.outputs["Alpha"], b.inputs["Alpha"])
    return m


def antenna_lines(m, h, w, color, off=15):
    """Thin polymer breaks in a metal band, at a fixed distance from each end."""
    if WEB:
        return
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    co = nt.nodes.new("ShaderNodeTexCoord"); sep = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(co.outputs["Object"], sep.inputs[0])
    def math_(op, a, c):
        n = nt.nodes.new("ShaderNodeMath"); n.operation = op
        for i, v in enumerate((a, c)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: nt.links.new(v, n.inputs[i])
        return n.outputs[0]
    az = math_("ABSOLUTE", sep.outputs["Z"], None); ax = math_("ABSOLUTE", sep.outputs["X"], None)
    band = math_("LESS_THAN", math_("ABSOLUTE", math_("SUBTRACT", az, (h / 2 - off) * S), None), .055)
    side = math_("GREATER_THAN", ax, (w / 2 - 1.0) * S)
    mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"
    mx.inputs[6].default_value = b.inputs["Base Color"].default_value; mx.inputs[7].default_value = (*[c * .62 for c in lin(color)], 1)
    f = math_("MULTIPLY", band, side)
    nt.links.new(f, mx.inputs[0]); nt.links.new(mx.outputs[2], b.inputs["Base Color"])
    nt.links.new(math_("SUBTRACT", 1., f), b.inputs["Metallic"])


# ------------------------------------------------------------------ geometry
def outline(w, h, r, seg=18, n=2.35):
    """Rounded rectangle with continuous-curvature corners (superellipse arcs)."""
    r = min(r * 1.12, w / 2 - 1e-3, h / 2 - 1e-3)
    if r >= min(w, h) / 2 - .02: n = 2.0       # full pills and circles stay circular
    pts = []
    for cx, cz, a0 in ((w/2 - r, h/2 - r, 0), (-w/2 + r, h/2 - r, 90), (-w/2 + r, -h/2 + r, 180), (w/2 - r, -h/2 + r, 270)):
        for i in range(seg + 1):
            a = math.radians(a0 + 90 * i / seg); c, s = math.cos(a), math.sin(a)
            pts.append((cx + r * math.copysign(abs(c) ** (2 / n), c), cz + r * math.copysign(abs(s) ** (2 / n), s)))
    return pts


def finish(bm, name, material, parent, at=(0, 0, 0), weighted=True):
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.location = [v * S for v in at]; o.parent = parent
    if material: me.materials.append(material)
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(34 if weighted or name != "EarTip" else 80))
    if weighted:
        w = o.modifiers.new("Normals", "WEIGHTED_NORMAL"); w.mode = "FACE_AREA"; w.weight = 100; w.keep_sharp = True
    return o


def slab(name, w, h, r, y0, y1, material, parent, e0=.3, e1=None, bx=0, z=0, seg=18, es=7, ey0=None, ey1=None):
    """Rounded plate from y0 (front) to y1 (back). e0/e1 round the front/back edges;
    ey0/ey1 stretch that rounding in depth for elliptical edges."""
    e1 = e0 if e1 is None else e1
    ey0, ey1 = ey0 or e0, ey1 or e1
    q = math.pi / 2
    prof = [(e0 * (1 - math.sin(q * i / es)), y0 + ey0 * (1 - math.cos(q * i / es))) for i in range(es + 1)]
    prof += [(e1 * (1 - math.cos(q * i / es)), y1 - ey1 * (1 - math.sin(q * i / es))) for i in range(es + 1)]
    bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap")
    rings = [[bm.verts.new((px * S, y * S, pz * S)) for px, pz in outline(w - 2 * i, h - 2 * i, max(r - i, .05), seg)] for i, y in prof]
    n = len(rings[0])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1])
    for f in bm.faces:
        for l in f.loops: l[uv].uv = (l.vert.co.x / (w * S) + .5, l.vert.co.z / (h * S) + .5)
    return finish(bm, name, material, parent, (-bx, 0, z))


def panel(name, w, h, r, y, material, parent, bx=0, z=0, back=True):
    """A flat textured face, just proud of the surface beneath."""
    bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap")
    pts = outline(w, h, r) if r else [(w/2, h/2), (-w/2, h/2), (-w/2, -h/2), (w/2, -h/2)]
    f = bm.faces.new([bm.verts.new((px * S, y * S, pz * S)) for px, pz in pts]); f.normal_update()
    if (f.normal.y > 0) != back: f.normal_flip()
    for l in f.loops:
        u = l.vert.co.x / (w * S) + .5
        l[uv].uv = (1 - u if back else u, l.vert.co.z / (h * S) + .5)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.location = (-bx * S, 0, z * S); o.parent = parent; me.materials.append(material)
    return o


def lathe(name, prof, material, parent, bx=0, z=0, seg=72):
    """Solid of revolution about Y. prof = [(radius, y)]."""
    bm = bmesh.new(); rings = []
    for r, y in prof:
        rings.append([bm.verts.new((0, y * S, 0))] if r < 1e-6 else
                     [bm.verts.new((r * S * math.cos(2*math.pi*i/seg), y * S, r * S * math.sin(2*math.pi*i/seg))) for i in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            vs = [a[0] if len(a) == 1 else a[i], b[0] if len(b) == 1 else b[i]]
            if len(b) > 1: vs.append(b[j])
            if len(a) > 1: vs.append(a[j])
            if len(set(vs)) > 2: bm.faces.new(vs)
    return finish(bm, name, material, parent, (-bx, 0, z), weighted=False)


def empty(name, parent=None):
    o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o); o.parent = parent
    return o


def boolean(o, cutter, op="DIFFERENCE"):
    m = o.modifiers.new("Cut", "BOOLEAN"); m.object = cutter; m.operation = op; m.solver = "EXACT"
    o.modifiers.move(len(o.modifiers) - 1, 0)
    bpy.context.view_layer.objects.active = o
    bpy.context.view_layer.update()
    bpy.ops.object.modifier_apply(modifier=m.name)
    o.data.set_sharp_from_angle(angle=math.radians(34))
    return o


def drop(o):
    bpy.data.objects.remove(o, do_unlink=True)


# ------------------------------------------------------------------ shared parts
def kit():
    return dict(
        black=mat("GlassBlack", "#050506", 0, .05, 1.),
        cover=shadowless(mat("LensCover", "#ffffff" if not WEB else "#0a0c12", 0, 0., 1. if WEB else 0., glass=0. if WEB else 1., ior=1.45, alpha=.18 if WEB else None)),
        barrel=mat("LensBarrel", "#0b0b0d", .3, .42),
        ring=mat("LensRing", "#17171a", .9, .3),
        iris=mat("LensIris", "#040507", 0, .3),
        element=mat("LensElement", "#0a0f24" if WEB else "#05060a", .55 if WEB else .15, .03, 1., .0, film=430),
        element2=mat("LensElement2", "#120a22" if WEB else "#060509", .55 if WEB else .15, .03, 1., .0, film=520),
        flash=mat("Flash", "#f6f0e2", 0, .22, 1., sss=0 if WEB else .3),
        dark=mat("Aperture", "#030303", 0, .7),
        steel=mat("Steel", "#c9cacc", 1, .2),
    )


def lens(K, p, bx, z, r, y, proud, ring, hood=.13, k=0):
    """A camera: metal trim, sapphire cover, stepped barrel and a coated front element."""
    ri = r * (1 - hood); t = y + proud; c = min(.35, proud * .3)
    lathe("LensTrim", [(r, y - .3), (r, t - c), (r - c * .4, t - c * .3), (r - c, t), (ri + .12, t), (ri, t - .12), (ri, t - 1.2)], ring, p, bx, z)
    d = t - .35; g = (proud - .42) / 1.95       # squeeze the barrel so it always ends above the deck
    step = lambda k, dy: (ri * k, d - dy * g)
    lathe("LensBarrel", [step(1, 0), step(.90, .15), step(.88, .75), step(.74, .8), step(.72, 1.3), step(.60, 1.35), step(.57, 1.9), step(.40, 1.95), step(0, 1.95)], K["barrel"], p, bx, z)
    lathe("LensGroove", [step(.82, .72), step(.79, .68), step(.76, .72)], K["ring"], p, bx, z)
    R = ri * .50; y0 = d - 1.9 * g; dome = min(R * .42, proud * .75)
    lathe("LensElement", [(R, y0)] + [(R * math.cos(a), y0 + dome * math.sin(a)) for a in [math.pi / 2 * i / 9 for i in range(1, 9)]] + [(0, y0 + dome)], K["element2" if k % 2 else "element"], p, bx, z)
    lathe("LensCover", [(ri, t - .16), (0, t - .16)] if WEB else [(ri, t - .32), (ri, t - .14), (0, t - .14)] + [(0, t - .32), (ri, t - .32)], K["cover"], p, bx, z)


def flash(K, p, bx, z, r, y, trim=None):
    if trim: lathe("FlashTrim", [(r + .45, y - .2), (r + .45, y + .12), (r + .3, y + .2), (r, y + .2), (r, y)], trim, p, bx, z, 48)
    lathe("Flash", [(r, y - .2), (r, y + .06), (r * .8, y + .14), (0, y + .18)], K["flash"], p, bx, z, 48)


def dot(K, p, bx, z, r, y, m="dark"):
    lathe("Mic", [(r, y - .1), (r, y + .03), (0, y + .03)], K[m], p, bx, z, 32)


def pill(K, p, w, h, bx, z, y0, y1, m, name="Island", e=.6):
    return slab(name, w, h, min(w, h) / 2, y0, y1, m, p, .05, e, bx, z)


def button(p, side, z, length, m, w, wide=2.6, y=0, proud=.42, name="Button"):
    o = slab(name, wide, length, wide / 2, -.6, proud, m, p, .05, .22, seg=8, es=4)
    o.rotation_euler = (0, 0, math.radians(-90 * side)); o.location = (side * (w / 2 - .02) * S, y * S, z * S)
    return o


def bottom(K, p, h, holes=5, pitch=2.6, y=0):
    def down(o, x): o.rotation_euler = (math.radians(-90), 0, 0); o.location = (x * S, y * S, -h / 2 * S)
    down(pill(K, p, 9.2, 3.4, 0, 0, -.5, .03, K["steel"], "PortRim", .05), 0)
    down(pill(K, p, 8.5, 2.7, 0, 0, -.5, .05, K["dark"], "Port", .02), 0)
    for s in (-1, 1):
        for i in range(holes): down(lathe("Speaker", [(.75, -.2), (.75, .04), (0, .04)], K["dark"], p, seg=20), s * (10 + i * pitch))


def body(K, p, fid, d, F, r, edge=(1.1, 1.1), bezel=1.45, glass_in=.7, wall=None, frame_rough=.3, screen_r=None):
    """Metal band, front glass and lit display."""
    w, h, t = d
    fr = mat("Frame", F["frame"], 1, frame_rough, grain=.08 if frame_rough > .2 else 0, smudge=.03)
    antenna_lines(fr, h, w, F["frame"])
    slab("Frame", w, h, r, -t / 2 + .12, t / 2, fr, p, edge[0], edge[1])
    slab("FrontGlass", w - 2 * glass_in, h - 2 * glass_in, r - glass_in, -t / 2 - .08, -t / 2 + 1.2, K["black"], p, .5, .05)
    sw, sh = w - 2 * (glass_in + bezel), h - 2 * (glass_in + bezel)
    panel("Screen", sw, sh, screen_r or r - glass_in - bezel, -t / 2 - .1, screen_mat("Screen", "wall-" + (wall or F["wall"])), p, back=False)
    return fr


def back_glass(p, d, F, r, inset=.55, proud=.25, rough=.36, coat=0., edge=.7, gradient=None, name="Back"):
    w, h, t = d
    m = mat("Back", F["back"], 0, rough, coat, spec=.55, grain=.05, smudge=.05)
    if gradient and not WEB:
        nt = m.node_tree; b = nt.nodes["Principled BSDF"]
        uv = nt.nodes.new("ShaderNodeUVMap"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); rp = nt.nodes.new("ShaderNodeValToRGB")
        nt.links.new(uv.outputs[0], sp.inputs[0]); nt.links.new(sp.outputs["Y"], rp.inputs[0]); nt.links.new(rp.outputs[0], b.inputs["Base Color"])
        el = rp.color_ramp.elements
        for i, (o, c) in enumerate(gradient):
            e = el[i] if i < 2 else el.new(o)
            e.position = o; e.color = (*lin(c), 1)
    slab(name, w - 2 * inset, h - 2 * inset, r - inset, t / 2 - 1, t / 2 + proud, m, p, .05, edge)
    return m


def mark(p, image, w, h, bx, z, y, color, metal=.6, rough=.22):
    return panel("Mark", w, h, 0, y, mark_mat("Mark", "mark-" + image, color, metal, rough), p, bx, z)


def island_front(K, p, d):
    w, h, t = d
    pill(K, p, 20.6, 6.0, 0, h / 2 - 7.0 - 2.1, -t / 2 - .16, -t / 2, K["black"], "Island", .02)
    lathe("FrontCam", [(1.5, -t / 2 - .17), (0, -t / 2 - .19)], K["element"], p, -7.2, h / 2 - 9.1, 32)


def punch_front(K, p, d, r=1.9, z=6.2):
    w, h, t = d
    lathe("PunchHole", [(r, -t / 2), (r, -t / 2 - .14), (0, -t / 2 - .15)], K["black"], p, 0, h / 2 - z, 48)
    lathe("FrontCam", [(r * .5, -t / 2 - .16), (0, -t / 2 - .2)], K["element"], p, 0, h / 2 - z, 32)


# ------------------------------------------------------------------ phones
def iphone_18_pro(K, F, p):
    d = w, h, t = 71.9, 150.0, 8.75; r = 11.6; y = t / 2
    fr = body(K, p, "", d, F, r, (1.3, 2.4), 1.35, .75, frame_rough=.33)
    deck = slab("Deck", w - 3.4, 41, 10.6, y - 1.5, y + 2.6, fr, p, .05, 2.3, 0, h / 2 - 22.2, ey1=1.9)
    m = mat("Back", F["back"], 0, .40, 0, spec=.5, grain=.05, smudge=.05)
    slab("Back", w - 8.5, h - 51.5, 9.4, y - 1, y + .06, m, p, .05, .12, 0, -h / 2 + (h - 51.5) / 2 + 4.6)
    top = y + 2.6
    for i, (bx, z) in enumerate(((-23.2, 62.6), (-23.2, 43.4), (-4.6, 53.0))):
        lens(K, p, bx, z, 8.6, top, 1.9, fr, .115, i)
    flash(K, p, 23.6, 62.4, 3.0, top); dot(K, p, 23.6, 53, .7, top); lathe("Lidar", [(2.9, top - .1), (2.9, top + .06), (0, top + .06)], K["black"], p, 23.6, 43.6, 40)
    mark(p, "apple", 15, 15, 0, -16, y + .1, F["logo"], .85, .2)
    island_front(K, p, d); bottom(K, p, h)
    button(p, 1, 23, 18, fr, w); button(p, 1, -18, 19, fr, w, 3.2, proud=.08, name="CameraControl")
    button(p, -1, 42, 7, fr, w); button(p, -1, 27, 11, fr, w); button(p, -1, 13, 11, fr, w)
    return d


def iphone_air(K, F, p):
    d = w, h, t = 74.7, 156.2, 5.64; r = 12.2; y = t / 2
    fr = body(K, p, "", d, F, r, (1.4, 1.4), 1.35, .8, frame_rough=.09)
    m = back_glass(p, d, F, r, .8, .12, .34, edge=.5)
    slab("Deck", w - 7.4, 24.5, 11.4, y - .5, y + 2.5, m, p, .05, 2.2, 0, h / 2 - 16.2, ey1=1.7)
    top = y + 2.5
    lens(K, p, -22.4, h / 2 - 16.2, 8.4, top, 1.9, mat("Trim", F["frame"], 1, .12), .115)
    flash(K, p, 23.4, h / 2 - 16.2, 2.9, top); dot(K, p, 16.8, h / 2 - 16.2, .65, top)
    mark(p, "apple", 15.5, 15.5, 0, -4, y + .17, F["logo"], .8, .12)
    island_front(K, p, d); bottom(K, p, h, 2)
    button(p, 1, 24, 18, fr, w, 2.2); button(p, 1, -16, 19, fr, w, 2.6, proud=.08, name="CameraControl")
    button(p, -1, 44, 7, fr, w, 2.2); button(p, -1, 29, 11, fr, w, 2.2); button(p, -1, 15, 11, fr, w, 2.2)
    return d


def iphone_17(K, F, p):
    d = w, h, t = 71.5, 149.6, 7.95; r = 11.6; y = t / 2
    fr = body(K, p, "", d, F, r, (1.0, 1.0), 1.35, .7)
    m = back_glass(p, d, F, r, .8, .12, .30, edge=.5)
    pill(K, p, 19.6, 38.2, -22.0, h / 2 - 23.0, y - .5, y + 2.0, m, "Deck", 1.5)
    top = y + 2.0; trim = mat("Trim", F["frame"], 1, .2)
    lens(K, p, -22.0, h / 2 - 13.6, 7.9, top, 1.7, trim, .11); lens(K, p, -22.0, h / 2 - 32.4, 7.9, top, 1.7, trim, .11, 1)
    flash(K, p, -5.6, h / 2 - 23.0, 2.9, y + .12); dot(K, p, -5.6, h / 2 - 31, .6, y + .12)
    mark(p, "apple", 15, 15, 0, 0, y + .17, F["logo"], .7, .16)
    island_front(K, p, d); bottom(K, p, h)
    button(p, 1, 23, 18, fr, w); button(p, 1, -18, 19, fr, w, 3.0, proud=.08, name="CameraControl")
    button(p, -1, 42, 7, fr, w); button(p, -1, 27, 11, fr, w); button(p, -1, 13, 11, fr, w)
    return d


def galaxy(K, F, p, d, r, cams, isle, extra, wordz, bezel):
    w, h, t = d; y = t / 2
    fr = body(K, p, "", d, F, r, (.8, .8), bezel, .55, frame_rough=.26)
    m = back_glass(p, d, F, r, .5, .14, .33, edge=.45)
    iw, ih, bx, z = isle
    pill(K, p, iw, ih, bx, z, y - .4, y + 1.5, m, "Deck", 1.0)
    trim = mat("Trim", F["frame"], 1, .22)
    for i, (cx, cz, cr) in enumerate(cams): lens(K, p, cx, cz, cr, y + 1.5, 1.35, trim, .10, i)
    for kind, cx, cz, cr in extra:
        if kind == "lens": lens(K, p, cx, cz, cr, y + .14, 1.5, trim, .10, 1)
        elif kind == "flash": flash(K, p, cx, cz, cr, y + .14, trim)
        else: lathe("LaserAF", [(cr, y), (cr, y + .3), (0, y + .32)], K["black"], p, cx, cz, 40)
    mark(p, "samsung", 24, 4.8, 0, wordz, y + .2, F["logo"], .7, .2)
    punch_front(K, p, d); bottom(K, p, h, 6, 2.2)
    button(p, 1, 14, 13, fr, w, 2.4); button(p, 1, 37, 22, fr, w, 2.4)
    return d


def galaxy_s26_ultra(K, F, p):
    h = 163.6; z0 = h / 2
    c = [(-26.2, z0 - 15.5, 6.9), (-26.2, z0 - 33.0, 6.9), (-26.2, z0 - 50.5, 6.9)]
    return galaxy(K, F, p, (78.1, h, 7.9), 10.2, c, (18.2, 53.4, -26.2, z0 - 33.0),
                  [("laser", -8.6, z0 - 12.2, 2.6), ("lens", -8.6, z0 - 24.2, 5.2), ("flash", -8.6, z0 - 37.2, 2.6)], -58, 1.25)


def galaxy_s26(K, F, p):
    h = 149.6; z0 = h / 2
    c = [(-23.4, z0 - 14.0, 6.2), (-23.4, z0 - 30.0, 6.2), (-23.4, z0 - 46.0, 6.2)]
    return galaxy(K, F, p, (71.7, h, 7.2), 10.8, c, (16.4, 48.6, -23.4, z0 - 30.0), [("flash", -8.0, z0 - 22.0, 2.5)], -53, 1.3)


def pixel_11_pro(K, F, p):
    d = w, h, t = 71.9, 152.7, 8.4; r = 13.0; y = t / 2
    matte = F["name"] == "Obsidian"
    fr = body(K, p, "", d, F, r, (1.6, 1.6), 1.3, .8, frame_rough=.36 if matte else .11)
    back_glass(p, d, F, r, .9, .1, .42, edge=.5)
    z = h / 2 - 25.2
    pill(K, p, 62.6, 23.4, 0, z, y - .5, y + 3.2, fr, "Deck", 1.4)
    pill(K, p, 58.4, 19.2, 0, z, y + 2, y + 3.36, K["black"], "Visor", .3)
    top = y + 3.36
    for i, (bx, cr) in enumerate(((-18.2, 6.6), (-2.6, 6.6), (11.2, 5.4))):
        lathe("LensWell", [(cr, top + .01), (cr * .96, top + .03), (cr * .62, top + .02)], K["barrel"], p, bx, z)
        lathe("LensElement", [(cr * .62, top + .02)] + [(cr * .62 * math.cos(a), top + .02 + cr * .12 * math.sin(a)) for a in [math.pi / 2 * j / 8 for j in range(1, 8)]] + [(0, top + .02 + cr * .12)], K["element2" if i % 2 else "element"], p, bx, z)
    flash(K, p, 22.4, z, 3.5, top - .05); dot(K, p, 17.0, z + 4, .5, top)
    mark(p, "google", 13, 13, 0, 0, y + .16, F["logo"], .85, .16)
    punch_front(K, p, d, 2.2, 7.4); bottom(K, p, h, 4)
    button(p, 1, 30, 10, fr, w); button(p, 1, 9, 21, fr, w)
    return d


def oneplus_15(K, F, p):
    d = w, h, t = 76.7, 161.4, 8.1; r = 11.2; y = t / 2
    fr = body(K, p, "", d, F, r, (.9, .9), 1.15, .6, frame_rough=.36)
    m = back_glass(p, d, F, r, .55, .14, .44, edge=.5)
    cx, cz = -15.4, h / 2 - 25.6
    slab("Deck", 41.5, 41.5, 12.4, y - .5, y + 2.4, fr, p, .05, 1.1, cx, cz)
    slab("DeckFace", 39.6, 39.6, 11.6, y + 1, y + 2.5, m, p, .05, .3, cx, cz)
    top = y + 2.5
    pill(K, p, 16.8, 34.4, cx - 9.4, cz, top - .5, top + .9, K["black"], "Visor", .5)
    for i, dz in enumerate((8.6, -8.6)):
        lathe("LensWell", [(7.0, top + .91), (6.6, top + .94), (4.4, top + .92)], K["barrel"], p, cx - 9.4, cz + dz)
        lathe("LensElement", [(4.4, top + .92)] + [(4.4 * math.cos(a), top + .92 + .8 * math.sin(a)) for a in [math.pi / 2 * j / 8 for j in range(1, 8)]] + [(0, top + 1.72)], K["element2" if i else "element"], p, cx - 9.4, cz + dz)
    lens(K, p, cx + 10.2, cz + 8.8, 7.2, top, 1.0, K["black"], .08)
    flash(K, p, cx + 10.2, cz - 9.4, 3.3, top + .02, K["ring"])
    mark(p, "oneplus", 14, 14, 0, -1, y + .2, F["logo"], .5, .25)
    punch_front(K, p, d, 1.9, 6.4); bottom(K, p, h, 6, 2.2)
    button(p, 1, 20, 11, fr, w, 2.4); button(p, 1, 40, 22, fr, w, 2.4); button(p, -1, 46, 7, fr, w, 2.4)
    return d


def huawei_mate_90_air(K, F, p):
    d = w, h, t = 81.4, 165.0, 6.6; r = 12.0; y = t / 2
    fr = body(K, p, "", d, F, r, (1.2, 1.2), 1.2, .7, frame_rough=.16)
    m = back_glass(p, d, F, r, .7, .2, .30, edge=.6)
    if not WEB:                                # finely fluted back
        nt = m.node_tree; b = nt.nodes["Principled BSDF"]
        co = nt.nodes.new("ShaderNodeTexCoord"); wv = nt.nodes.new("ShaderNodeTexWave"); bp = nt.nodes.new("ShaderNodeBump")
        wv.bands_direction = "X"; wv.inputs["Scale"].default_value = 3.0; bp.inputs["Strength"].default_value = .22; bp.inputs["Distance"].default_value = .01
        nt.links.new(co.outputs["Object"], wv.inputs["Vector"]); nt.links.new(wv.outputs[1], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"])
    z = h / 2 - 34; R = 26.5
    lathe("Deck", [(R + 3.4, y - .2), (R + 2.6, y + .5), (R + 1.4, y + 1.3), (R + .9, y + 2.2), (R + .5, y + 2.6), (R - .7, y + 2.7), (R - 1.2, y + 2.3)], fr, p, 0, z, 160)
    top = y + 2.5
    lathe("Visor", [(R - 1.0, y), (R - 1.0, top - .3), (R - 1.5, top), (0, top + .15)], K["black"], p, 0, z, 160)
    lathe("Medallion", [(10.4, top), (10.4, top + .35), (10.1, top + .5), (0, top + .55)], mat("Medal", F["frame"], 1, .3, grain=.06), p, 0, z, 96)
    panel("MedalMark", 10, 2.5, 0, top + .62, mark_mat("MedalMark", "mark-xmage", F["logo"], .6, .3), p, 0, z)
    for i, a in enumerate((38, 142, 218, 322)):
        bx, dz = 18.2 * math.cos(math.radians(a)), 18.2 * math.sin(math.radians(a)); cr = 5.0
        lathe("LensWell", [(cr, top + .1), (cr * .95, top + .16), (cr * .6, top + .12)], K["barrel"], p, bx, z + dz)
        lathe("LensElement", [(cr * .6, top + .12)] + [(cr * .6 * math.cos(q), top + .12 + .6 * math.sin(q)) for q in [math.pi / 2 * j / 8 for j in range(1, 8)]] + [(0, top + .72)], K["element2" if i % 2 else "element"], p, bx, z + dz)
    pill(K, p, 8.6, 2.6, 0, z + 18.4, top, top + .22, K["flash"], "Flash", .1)
    mark(p, "huawei", 20, 4.4, 0, -48, y + .27, F["logo"], .7, .2)
    punch_front(K, p, d, 1.9, 6.0); bottom(K, p, h, 5)
    button(p, 1, 14, 13, fr, w, 2.2); button(p, 1, 37, 22, fr, w, 2.2)
    return d


def honor_700(K, F, p):
    d = w, h, t = 74.7, 156.0, 7.96; r = 11.0; y = t / 2
    fr = body(K, p, "", d, F, r, (1.0, 1.0), .98, .65, frame_rough=.24)
    m = back_glass(p, d, F, r, .7, .14, .28, edge=.5)
    z = h / 2 - 23.4
    slab("Deck", w - 6, 40, 10.2, y - .4, y + 2.3, fr, p, .05, 1.2, 0, z)
    slab("DeckFace", w - 8.6, 37.4, 9.0, y + 1, y + 2.42, m, p, .05, .3, 0, z)
    top = y + 2.42; trim = mat("Trim", F["frame"], 1, .14)
    lens(K, p, -22.8, z + 8.6, 7.4, top, 1.3, trim, .11); lens(K, p, -22.8, z - 8.6, 7.4, top, 1.3, trim, .11, 1)
    flash(K, p, -11.6, z - 12.6, 1.9, top)
    slab("RearGlass", 37.4, 32.6, 7.2, top - .2, top + .14, K["black"], p, .02, .1, 11.8, z)
    panel("RearScreen", 35.6, 30.8, 6.4, top + .17, screen_mat("RearScreen", "rear-" + ("pink" if F["name"] == "Pink" else "blue")), p, 11.8, z)
    mark(p, "honor", 19, 4.75, 0, -50, y + .2, F["logo"], .5, .25)
    punch_front(K, p, d, 1.9, 6.0); bottom(K, p, h, 5)
    button(p, 1, 14, 13, fr, w, 2.4); button(p, 1, 37, 22, fr, w, 2.4)
    return d


def huawei_osta_o1_pro(K, F, p):
    d = w, h, t = 87.0, 144.1, 6.7; r = 12.4; y = t / 2
    fr = body(K, p, "", d, F, r, (1.1, 1.1), 1.4, .7, frame_rough=.2)
    m = back_glass(p, d, F, r, .7, .14, .22, .3, .5, gradient=[(.0, "#3a2a9e"), (.32, "#5f47c4"), (.62, "#c9c3ea"), (.8, "#e6e5ec")])
    z = h / 2 - 20.5
    pill(K, p, 73, 26.4, 0, z, y - .4, y + 2.2, fr, "Deck", 1.0)
    pill(K, p, 70.8, 24.2, 0, z, y + 1, y + 2.32, mat("DeckGlass", "#e2e1ea", 0, .2, .5), "DeckFace", .3)
    top = y + 2.32
    pill(K, p, 48, 20, -9.8, z, top - .4, top + .6, K["black"], "Visor", .4)
    for i, bx in enumerate((-22.4, -4.2)):
        lathe("LensWell", [(7.2, top + .61), (6.8, top + .66), (4.5, top + .62)], K["barrel"], p, bx, z)
        lathe("LensElement", [(4.5, top + .62)] + [(4.5 * math.cos(q), top + .62 + .8 * math.sin(q)) for q in [math.pi / 2 * j / 8 for j in range(1, 8)]] + [(0, top + 1.42)], K["element2" if i else "element"], p, bx, z)
    flash(K, p, 25, z, 3.0, top, fr)
    mark(p, "osta", 18, 4.5, 0, -46, y + .2, F["logo"], .5, .2)
    punch_front(K, p, d, 2.0, 6.4); bottom(K, p, h, 5)
    button(p, 1, 14, 13, fr, w, 2.2); button(p, 1, 37, 22, fr, w, 2.2)
    return d


def honor_choice_t20(K, F, p):
    d = w, h, t = 78.3, 168.3, 8.8; r = 11.0; y = t / 2
    fr = body(K, p, "", d, F, r, (1.2, 1.2), 2.1, .5, frame_rough=.38)
    m = back_glass(p, d, F, r, .5, .1, .42, edge=.5)
    z = h / 2 - 25
    slab("Deck", w - 5, 44, 10.0, y - .4, y + 1.8, m, p, .05, 1.2, 0, z)
    top = y + 1.8; trim = mat("Trim", F["frame"], 1, .3)
    lens(K, p, -23.4, z + 10, 7.6, top, 1.5, trim, .11)
    for bx, dz, hh in ((-23.4, -10, 0), (-4.2, 0, 4.5)):       # the other two rings are flash and trim, not cameras
        pill(K, p, 15.2, 15.2 + hh, bx, z + dz, top - .3, top + 1.4, trim, "Ring", .3)
        pill(K, p, 13.2, 13.2 + hh, bx, z + dz, top, top + 1.5, K["black"], "RingGlass", .2)
    flash(K, p, -4.2, z, 2.4, top + 1.5)
    mark(p, "honor-choice", 30, 4.6, 0, -56, y + .16, F["logo"], .3, .3)
    punch_front(K, p, d, 2.0, 6.6); bottom(K, p, h, 6, 2.2)
    button(p, 1, 14, 13, fr, w, 2.4); button(p, 1, 37, 22, fr, w, 2.4)
    return d


# ------------------------------------------------------------------ tablets
def ipad_pro_11(K, F, p):
    d = w, h, t = 177.5, 249.7, 5.3; r = 13.5; y = t / 2
    fr = body(K, p, "", d, F, r, (.6, .6), 7.3, .6, frame_rough=.3, screen_r=7.5)
    slab("Back", w - .4, h - .4, r, y - .5, y + .02, mat("Back", F["back"], 1, .36, grain=.08, smudge=.03), p, .05, .5)
    cx, cz = -(w / 2 - 20), h / 2 - 20
    slab("Deck", 27, 27, 8.2, y - .3, y + 1.8, fr, p, .05, .7, cx, cz)
    slab("DeckFace", 24.8, 24.8, 7.2, y + 1, y + 1.95, K["black"], p, .05, .2, cx, cz)
    top = y + 1.95
    lens(K, p, cx - 5.2, cz, 5.6, top, .7, K["ring"], .1); flash(K, p, cx + 6.2, cz + 6, 2.3, top); lathe("Lidar", [(2.6, top), (2.6, top + .05), (0, top + .05)], K["ring"], p, cx + 6.2, cz - 5, 40)
    mark(p, "apple", 27, 27, 0, 0, y + .08, F["logo"], 1, .06)
    bottom(K, p, h, 7, 3)
    button(p, 1, 96, 14, fr, w, 1.8, proud=.3); button(p, 1, 80, 14, fr, w, 1.8, proud=.3)
    return d


def galaxy_tab_s12_plus(K, F, p):
    d = w, h, t = 289.5, 187.8, 5.3; r = 9.5
    fr = body(K, p, "", d, F, r, (.5, .5), 7.0, .6, frame_rough=.3, screen_r=3.5)
    slab("Back", w - .4, h - .4, r, t / 2 - .5, t / 2 + .02, mat("Back", F["back"], 1, .38, grain=.08, smudge=.03), p, .05, .4)
    lathe("FrontCam", [(1.6, -t / 2 - .12), (0, -t / 2 - .16)], K["element"], p, 0, h / 2 - 4.2, 32)
    # S Pen, resting beside the tablet
    pen = empty("Pen", p); white = mat("PenBody", F["frame"], .2, .35)
    o = lathe("PenBarrel", [(0, -72), (.7, -71), (2.6, -62), (4.0, -56), (4.1, -40), (4.1, 70), (3.7, 72), (0, 72.4)], white, pen, 0, 0, 64)
    lathe("PenRing", [(4.14, -46), (4.14, -45.4)], K["steel"], pen, 0, 0, 64)
    pen.rotation_euler = (math.radians(-90), math.radians(0), math.radians(0)); pen.location = ((w / 2 + 13) * S, -t * .2 * S, (-h / 2 + 73) * S)
    return d


# ------------------------------------------------------------------ watches
def strap(p, m, width, flare, cy, ry, rz, case_z, thick=2.6, seg=120, holes=None):
    """A closed band around an elliptical wrist, tapering away from the case."""
    bm = bmesh.new(); rings = []
    a0 = math.asin(min(.98, case_z / rz))
    for i in range(seg + 1):
        a = a0 + (2 * math.pi - 2 * a0) * i / seg     # from top lug, round the back, to the bottom lug
        y, z = cy - ry * math.cos(a), rz * math.sin(a)
        n = Vector((0, -math.cos(a) / ry, math.sin(a) / rz)).normalized()
        edge = min(i, seg - i) / seg
        w = width + (flare - width) * math.exp(-edge * 22)
        ring = []
        for px, pt in outline(w, thick, thick * .46, 5, 2.0):
            ring.append(bm.verts.new((px * S, (y + n.y * pt) * S, (z + n.z * pt) * S)))
        rings.append(ring)
    k = len(rings[0])
    for a, b in zip(rings, rings[1:]):
        for i in range(k): bm.faces.new((a[i], a[(i + 1) % k], b[(i + 1) % k], b[i]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1])
    return finish(bm, "Band", m, p, weighted=False)


def crown(K, p, w, z, m, r=3.7, length=2.6, accent=None):
    bm = bmesh.new(); n = 96; rings = []
    for x, k in ((-1.5, .7), (0, .7), (0, .97), (.25, 1), (length - .4, 1), (length, .93)):
        rings.append([bm.verts.new((x * S, r * k * (1 + (.018 if i % 2 and k == 1 else 0)) * math.cos(2*math.pi*i/n) * S, r * k * (1 + (.018 if i % 2 and k == 1 else 0)) * math.sin(2*math.pi*i/n) * S)) for i in range(n)])
    for a, b in zip(rings, rings[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(rings[-1])
    finish(bm, "Crown", m, p, (w / 2 + .1, 0, z), weighted=False)


def apple_watch_series_12(K, F, p):
    d = w, h, t = 40.0, 46.0, 9.7
    fr = mat("Frame", F["frame"], 1, .3, grain=.08)
    slab("Case", w, h, 12.0, -t / 2 + 1.6, t / 2, fr, p, 2.2, 3.4, es=10, ey0=2.4)
    slab("FrontGlass", w - 1.5, h - 1.5, 11.4, -t / 2 - .1, -t / 2 + 3, K["black"], p, 3.0, .1, es=12, ey0=1.7)
    panel("Screen", w - 6.6, h - 6.6, 8.6, -t / 2 - .12, screen_mat("Screen", "wall-" + F["wall"], 1.1), p, back=False)
    crown(K, p, w, 7.6, fr); button(p, 1, -8.6, 13, fr, w, 3.0, proud=.25)
    strap(p, mat("Band", F["band"], 0, .52, sheen=.25, spec=.35), 23, 30, 27, 26, 32, 20.6)
    return d


def galaxy_watch9(K, F, p):
    d = w, h, t = 43.7, 46.0, 8.6
    fr = mat("Frame", F["frame"], 1, .3, grain=.08)
    slab("Case", w, h, 17.5, -t / 2 + 1.5, t / 2, fr, p, 1.6, 2.6, es=9)
    lathe("Bezel", [(20.6, -t / 2 + 2.0), (20.6, -t / 2 + .5), (20.1, -t / 2), (19.6, -t / 2 + .1)], fr, p, seg=160)
    lathe("FrontGlass", [(19.7, -t / 2 + .2), (19.3, -t / 2 - .1), (0, -t / 2 - .16)], K["black"], p, seg=160)
    panel("Screen", 37.0, 37.0, 18.5, -t / 2 - .19, screen_mat("Screen", "wall-" + F["wall"], 1.1), p, back=False)
    button(p, 1, 8.4, 7, fr, w - 1.1, 3.0, proud=.7); button(p, 1, -8.4, 7, fr, w - 1.1, 3.0, proud=.7)
    strap(p, mat("Band", F["band"], 0, .5, sheen=.25, spec=.35), 20, 27, 27, 26, 32, 21.5)
    return d


# ------------------------------------------------------------------ earbuds
TIP = [(2.6, -3), (3.0, -1.2), (5.4, -1.0), (6.2, -.5), (6.6, .4), (6.6, 1.4), (6.3, 2.6), (5.8, 3.8), (5.1, 5.0), (4.3, 6.0), (3.5, 6.7), (2.8, 7.0), (2.3, 6.9), (2.0, 6.4), (1.9, 5.5)]


def blob(name, parts, material, p, voxel=.28, smooth=14):
    """Fuse simple solids into one moulded shell."""
    bm = bmesh.new()
    for kind, at, size, rot in parts:
        from mathutils import Matrix, Euler
        M = Matrix.Translation([v * S for v in at]) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()
        if kind == "ball": bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=24, radius=1, matrix=M @ Matrix.Diagonal([*[v * S / 2 for v in size], 1]))
        else: bmesh.ops.create_cone(bm, cap_ends=True, segments=40, radius1=size[0] * S / 2, radius2=size[1] * S / 2, depth=size[2] * S, matrix=M)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.parent = p; me.materials.append(material)
    r = o.modifiers.new("Fuse", "REMESH"); r.mode = "VOXEL"; r.voxel_size = voxel * S; r.use_smooth_shade = True
    s = o.modifiers.new("Relax", "SMOOTH"); s.factor = .6; s.iterations = smooth
    if WEB:
        q = o.modifiers.new("Thin", "DECIMATE"); q.ratio = .25
    return o


def airpod(K, F, p, side, white):
    """One AirPods Pro bud. The stem hangs down; the tip points inward and slightly up."""
    b = empty("Bud", p)
    blob("BudShell", [("ball", (0, 0, 9), (15.5, 15.0, 17.0), (0, 0, 0)), ("ball", (side * -3.5, 1.5, 10.5), (13, 12.5, 13.5), (0, 0, 0)),
                      ("cone", (side * 2.6, -1.2, -4.5), (6.0, 6.6, 23), (0, side * -7, 0)), ("ball", (side * 3.95, -1.2, -15.4), (6.0, 6.0, 5), (0, 0, 0))], white, b)
    tip = empty("Tip", b); sil = mat("Silicone", "#ececeb", 0, .42, sss=.4)
    lathe("EarTip", TIP, sil, tip, seg=64)
    lathe("Grille", [(2.0, 6.2), (0, 6.2)], K["dark"], tip, seg=40)
    tip.rotation_euler = (math.radians(12), 0, math.radians(side * 62)); tip.location = (side * -9.2 * S, 5.2 * S, 11.6 * S)
    v = pill(K, b, 2.9, 7.6, 0, 0, -1.4, .15, K["dark"], "Vent", .1); v.rotation_euler = (math.radians(12), 0, math.radians(180 + side * 24)); v.location = (side * 2.9 * S, -6.75 * S, 11.6 * S)
    foot = lathe("StemRing", [(2.6, -.6), (2.6, .5), (2.2, .7), (0, .7)], K["steel"], b, seg=40)
    foot.rotation_euler = (math.radians(-90), 0, 0); foot.location = (side * 3.95 * S, -1.2 * S, -17.2 * S)
    return b


def airpods_pro_3(K, F, p):
    d = w, h, t = 62.2, 47.2, 21.8; cut = 9.5
    white = mat("Back", F["back"], 0, .10, .6, .04, sss=.25)
    full = lambda n: slab(n, w, h, 19, -t / 2, t / 2, white, p, 10.6, 10.6, seg=26, es=14)
    base, lid = full("CaseBase"), full("CaseLid")
    box = slab("Cut", 120, 60, .2, -40, 40, None, p, .01, .01, 0, cut + 30)
    boolean(base, box); boolean(lid, box, "INTERSECT"); drop(box)
    hinge = empty("Hinge", p); hinge.location = (0, t * .42 * S, cut * S)
    lid.parent = hinge; lid.location = (0, -t * .42 * S, -cut * S)
    lathe("Led", [(.7, -t / 2 - .02), (0, -t / 2 - .03)], mat("Led", "#b9f5c4", 0, .3), p, 0, -1, 24)
    buds = [airpod(K, F, p, s, white) for s in (-1, 1)]
    p["parts"] = {"hinge": hinge.name, "buds": [b.name for b in buds]}
    return d


def galaxy_buds4_pro(K, F, p):
    d = w, h, t = 51.0, 51.0, 28.3; cut = 8.0
    shell = mat("Back", F["back"], 0, .3, .2, .1, sss=0 if F["name"] == "Black" else .2)
    base = slab("CaseBase", w, h, 15, -t / 2, t / 2, shell, p, 9, 9, seg=26, es=14)
    box = slab("Cut", 120, 60, .2, -40, 40, None, p, .01, .01, 0, cut + 30); boolean(base, box); drop(box)
    well = slab("Well", w - 12, 30, 9, -t / 2 + 6, t / 2 - 5, None, p, 3, 3, 0, cut + 2); boolean(base, well); drop(well)
    lid = slab("CaseLid", w, h, 15, -t / 2, t / 2, shadowless(mat("LidGlass", "#dfe4ea" if F["name"] != "Black" else "#3b3d42", 0, .04, 1. if WEB else 0., glass=0. if WEB else .92, alpha=.45 if WEB else None)), p, 9, 9, seg=26, es=14)
    box = slab("Cut", 120, 60, .2, -40, 40, None, p, .01, .01, 0, cut + 30); boolean(lid, box, "INTERSECT"); drop(box)
    inner = slab("Inner", w - 3.4, h - 3.4, 13.6, -t / 2 + 1.7, t / 2 - 1.7, None, p, 8, 8, seg=26, es=14); boolean(lid, inner); drop(inner)
    hinge = empty("Hinge", p); hinge.location = (0, t * .44 * S, cut * S)
    lid.parent = hinge; lid.location = (0, -t * .44 * S, -cut * S)
    metal = mat("Blade", F["frame"], 1, .28, grain=.1); buds = []
    for s in (-1, 1):
        b = empty("Bud", p)
        blob("BudShell", [("ball", (0, 1, 7), (16.5, 15, 17), (0, 0, 0)), ("ball", (s * -2.5, 4, 8), (14, 13, 14), (0, 0, 0)), ("cone", (s * 1.2, -3.2, -4), (6.4, 6.8, 21), (0, 0, 0))], shell, b)
        bl = slab("Blade", 6.6, 27, 3.2, -1.0, .6, metal, b, .5, .2); bl.location = (s * 1.2 * S, -7.1 * S, -1.6 * S)
        tip = empty("Tip", b)
        lathe("EarTip", TIP, mat("Silicone", F["back"], 0, .45), tip, seg=64)
        tip.rotation_euler = (math.radians(10), 0, math.radians(s * 48)); tip.location = (s * -7.4 * S, 8.4 * S, 9.4 * S)
        buds.append(b)
    p["parts"] = {"hinge": hinge.name, "buds": [b.name for b in buds]}
    mark(p, "samsung", 16, 3.2, 0, -17, -t / 2 + .3, F["logo"], .5, .3).rotation_euler = (0, 0, math.pi)
    return d


# ------------------------------------------------------------------ power
def cable(p, pts, radius, m, name="Cable", closed=False):
    c = bpy.data.curves.new(name, "CURVE"); c.dimensions = "3D"; c.bevel_depth = radius * S; c.bevel_resolution = 6; c.resolution_u = 24; c.use_fill_caps = True
    sp = c.splines.new("NURBS"); sp.points.add(len(pts) - 1); sp.order_u = 4; sp.use_endpoint_u = True
    for q, v in zip(sp.points, pts): q.co = (*[a * S for a in v], 1)
    o = bpy.data.objects.new(name, c); bpy.context.collection.objects.link(o); o.parent = p; c.materials.append(m)
    return o


def woven(m, around=14, along=900):
    """Braided sleeve: two crossed helices drive the bump."""
    if WEB:
        return m
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    uv = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(uv.outputs["UV"], sp.inputs[0])
    def helix(sign):
        a = nt.nodes.new("ShaderNodeMath"); a.operation = "MULTIPLY"; a.inputs[1].default_value = along; nt.links.new(sp.outputs["X"], a.inputs[0])
        c = nt.nodes.new("ShaderNodeMath"); c.operation = "MULTIPLY_ADD"; c.inputs[1].default_value = sign * around * 2 * math.pi; nt.links.new(sp.outputs["Y"], c.inputs[0]); nt.links.new(a.outputs[0], c.inputs[2])
        s = nt.nodes.new("ShaderNodeMath"); s.operation = "SINE"; nt.links.new(c.outputs[0], s.inputs[0]); return s.outputs[0]
    mx = nt.nodes.new("ShaderNodeMath"); mx.operation = "MAXIMUM"; nt.links.new(helix(1), mx.inputs[0]); nt.links.new(helix(-1), mx.inputs[1])
    bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .55; bp.inputs["Distance"].default_value = .015
    nt.links.new(mx.outputs[0], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"])
    return m


def usbc(K, p, at, rot, white):
    """USB-C plug pointing along local +Z."""
    e = empty("Plug", p)
    slab("PlugShell", 8.3, 6.6, .3, -1.25, 1.25, mat("PlugMetal", "#d2d3d5", 1, .16), e, 1.2, 1.2, 0, 13.2, es=8)
    slab("PlugMouth", 6.9, .2, .05, -.6, .6, K["dark"], e, .05, .05, 0, 16.5)
    slab("PlugBoot", 11.4, 20, 2.0, -2.9, 2.9, white, e, 2.6, 2.6, 0, 0, es=8)
    e.location = [v * S for v in at]; e.rotation_euler = [math.radians(a) for a in rot]
    return e


def apple_40w_adapter(K, F, p):
    d = w, h, t = 36.0, 36.0, 42.0; y = t / 2
    white = mat("Back", F["back"], 0, .16, .5, .05, sss=.2)
    slab("Body", w, h, 7.0, -y, y, white, p, 2.6, 2.6, seg=22, es=10)
    pill(K, p, 9.4, 3.5, 0, 0, -y - .02, -y + 1, K["steel"], "PortRim", .05); pill(K, p, 8.6, 2.7, 0, 0, -y - .05, -y + 1, K["dark"], "Port", .02); pill(K, p, 6.4, .7, 0, 0, -y - .06, -y + 1, K["ring"], "PortTongue", .02)
    for x in (-6.35, 6.35): slab("Prong", 1.5, 6.4, .5, y, y + 16, K["steel"], p, .3, .6, x, 0)
    return d


def apple_magsafe_charger(K, F, p):
    d = w, h, t = 56.0, 56.0, 5.3; y = t / 2; R = w / 2
    alu = mat("Frame", F["frame"], 1, .26, grain=.08); white = mat("Back", F["back"], 0, .3, .2, .1, sss=.2)
    lathe("Puck", [(0, y), (R - 1.2, y), (R - .3, y - .3), (R, y - 1.1), (R, -y + 1.1), (R - .3, -y + .3), (R - 1.2, -y), (R - 2, -y)], alu, p, seg=180)
    lathe("Face", [(R - 1.9, -y + .2), (R - 2.0, -y - .15), (R - 2.4, -y - .28), (0, -y - .3)], white, p, seg=180)
    slab("Neck", 5.2, 9, 1.8, -1.9, 1.9, white, p, 1.6, 1.6, 0, -R - 3.6)
    cord = woven(mat("Cord", "#f1f1f0", 0, .55, sss=.15), 12, 1300)
    cable(p, [(0, 0, -R - 6), (0, 0, -R - 13), (4, 8, -R - 17.6), (22, 20, -R - 18.6), (36, 4, -R - 18.6), (28, -15, -R - 18.6), (4, -21, -R - 18.6), (-22, -18, -R - 18.6), (-36, -2, -R - 18.6)], 1.7, cord)
    usbc(K, p, (-38.9, 6.5, -R - 17.4), (-90, 0, 19), white)
    return d


def apple_usb_c_cable(K, F, p):
    white = mat("Back", F["back"], 0, .28, .3, .08, sss=.2)
    cord = woven(mat("Cord", "#f1f1f0", 0, .55, sss=.15), 12, 2600)
    pts = []; turns = 3.25; n = 60
    for i in range(n + 1):
        a = 2 * math.pi * turns * i / n - .6; r = 41 + 1.7 * i / n * 3 + 1.1 * math.sin(a * .7)
        pts.append((r * math.cos(a), r * math.sin(a), 2.2 + 3.3 * (i / n) * 1.6 + .5 * math.sin(a * 1.7)))
    a0 = (pts[0][0] - 8, pts[0][1] - 26, 3.0); a1 = (pts[-1][0] - 22, pts[-1][1] + 20, 3.0)
    cable(p, [a0, (pts[0][0] - 1, pts[0][1] - 12, 2.6)] + pts + [(pts[-1][0] - 10, pts[-1][1] + 12, 4), a1], 1.75, cord)
    usbc(K, p, (a0[0] - 3.0, a0[1] - 8.6, 3.0), (90, 0, -19), white)
    usbc(K, p, (a1[0] - 6.6, a1[1] + 6.2, 3.0), (-90, 0, 46), white)
    return (110, 110, 8)


# ------------------------------------------------------------------ cases
def shell(phone_id, phone_fin, build, F, p, m, wall, cam, clear=False):
    """Wrap a real phone model in a fitted case with a camera opening."""
    inner = empty("Phone", p); K = kit(); PF = FIN[phone_id][phone_fin]
    d = w, h, t = build(K, PF, inner); r = {71.5: 11.6, 78.1: 10.2}[w]; y = t / 2
    o = slab("Shell", w + 2 * wall, h + 2 * wall, r + wall, -y - .7, y + wall + .1, m, p, .7, 1.5, seg=22)
    cavity = slab("Cavity", w + .1, h + .1, r, -y - 5, y + .22, None, p, .05, .8 if not clear else .4); boolean(o, cavity); drop(cavity)
    cw, ch, cx, cz = cam
    hole = slab("Hole", cw, ch, min(cw, ch) / 2.05, y - 3, y + 9, None, p, .05, .05, cx, cz); boolean(o, hole); drop(hole)
    lip = slab("Lip", cw + 3, ch + 3, min(cw, ch) / 2.05 + 1.5, y + .4, y + wall + 1.5, m, p, .05, .9, cx, cz)
    hole = slab("Hole", cw, ch, min(cw, ch) / 2.05, y - 3, y + 9, None, p, .05, .05, cx, cz); boolean(lip, hole); drop(hole)
    return d, o


def iphone_17_silicone_case(K, F, p):
    m = mat("CaseSkin", F["back"], 0, .55, sheen=.35, spec=.32, grain=.05)
    (w, h, t), _ = shell("iphone-17", F["phone"], iphone_17, F, p, m, 1.7, (24.5, 43.5, -22.0, 149.6 / 2 - 23.0))
    mark_ = panel("CaseMark", 14, 14, 0, t / 2 + 1.86, mark_mat("CaseMark", "mark-apple", F["logo"], 0, .5), p, 0, 0)
    button(p, 1, 23, 19, m, w + 3.4, 4, proud=.7, y=.6); button(p, -1, 42, 9, m, w + 3.4, 4, proud=.7, y=.6)
    button(p, -1, 27, 12, m, w + 3.4, 4, proud=.7, y=.6); button(p, -1, 13, 12, m, w + 3.4, 4, proud=.7, y=.6)
    return (w + 3.4, h + 3.4, t + 3)


def galaxy_s26_ultra_clear_case(K, F, p):
    m = shadowless(mat("CaseClear", "#f4f8fb", 0, .03, 1. if WEB else 0., glass=0. if WEB else 1., ior=1.46, alpha=.25 if WEB else None))
    (w, h, t), _ = shell("galaxy-s26-ultra", F["phone"], galaxy_s26_ultra, F, p, m, 1.4, (42, 60, -18.0, 163.6 / 2 - 33.0), True)
    ring = mat("Magnet", "#e9ebee", .1, .4); y = t / 2 + 1.56
    lathe("MagnetRing", [(28.2, y - .1), (28.2, y + .02), (23.8, y + .02), (23.8, y - .1)], ring, p, 0, -14, 140)
    slab("MagnetLine", 3.2, 15, 1.2, y - .1, y + .02, ring, p, .02, .02, 0, -54)
    return (w + 2.8, h + 2.8, t + 3)


BUILD = {k: globals()[k.replace("-", "_")] for k in FIN}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def build(pid, fin):
    root = empty(pid); root["size"] = BUILD[pid](kit(), FIN[pid][fin], root)
    bpy.context.view_layer.update()
    return root
