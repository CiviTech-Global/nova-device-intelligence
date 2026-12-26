"""NOVA studio, part 2: lighting, cameras, stills and web models.

    blender -b --factory-startup -P studio/render.py -- stills [product[:finish] ...] [--preview] [--shots pair,back] [--force]
    blender -b --factory-startup -P studio/render.py -- glb    [product ...]
    blender -b --factory-startup -P studio/render.py -- scenes [hero-red ...] [--preview]

Stills are written to studio/out with transparent backgrounds and a path-traced contact shadow.
Finished files are skipped unless --force is given, so an interrupted run can be resumed.
"""
import bpy, json, math, os, sys, time
from mathutils import Vector, Euler
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import devices as D
from devices import S, FIN, lin

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
argv = sys.argv[sys.argv.index("--") + 1:]
flags = {a.split("=")[0]: (a.split("=") + [""])[1] for a in argv if a.startswith("--")}
mode, *targets = [a for a in argv if not a.startswith("--")]
PREVIEW = "--preview" in flags

PHONES = [k for k in FIN if k.split("-")[0] in ("iphone", "galaxy", "pixel", "oneplus", "huawei", "honor") and not any(s in k for s in ("tab", "watch", "buds", "case"))]
SHOTS = {**{k: ["pair", "back", "front", "detail", "side"] for k in PHONES},
         "ipad-pro-11": ["pair", "back", "front", "detail"], "galaxy-tab-s12-plus": ["front", "angle"],
         "apple-watch-series-12": ["angle", "front", "detail"], "galaxy-watch9": ["angle", "front", "detail"],
         "airpods-pro-3": ["open", "front", "detail"], "galaxy-buds4-pro": ["open", "front", "detail"],
         "apple-40w-adapter": ["angle", "front"], "apple-magsafe-charger": ["angle", "front"], "apple-usb-c-cable": ["angle", "detail"],
         "iphone-17-silicone-case": ["angle", "back", "detail"], "galaxy-s26-ultra-clear-case": ["angle", "back", "detail"]}


# ------------------------------------------------------------------ renderer
def renderer(w, h, samples, transparent=True, threshold=.02):
    sc = bpy.context.scene; r = sc.render; r.engine = "CYCLES"; c = sc.cycles
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
        try: prefs.compute_device_type = kind
        except TypeError: continue
        prefs.get_devices()
        gpus = [d for d in prefs.devices if d.type == kind]
        if gpus:
            for d in prefs.devices: d.use = d.type == kind
            c.device = "GPU"; break
    c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = threshold; c.use_denoising = True
    c.denoiser = "OPTIX" if prefs.compute_device_type == "OPTIX" else "OPENIMAGEDENOISE"
    c.denoising_input_passes = "RGB_ALBEDO_NORMAL"; c.max_bounces = 10; c.glossy_bounces = 6; c.transmission_bounces = 10
    c.sample_clamp_indirect = 6; c.caustics_reflective = False; c.caustics_refractive = False; r.use_persistent_data = True
    r.resolution_x, r.resolution_y = w, h; r.film_transparent = transparent
    r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA" if transparent else "RGB"; r.image_settings.color_depth = "8"
    sc.view_settings.view_transform = "Khronos PBR Neutral"; sc.view_settings.look = "None"


# ------------------------------------------------------------------ light
def softbox(name, at, target, w, h, power, color="#ffffff", falloff=.55, visible=True):
    """An emissive card whose brightness rolls off towards its edges, like a real diffuser."""
    me = bpy.data.meshes.new(name); me.from_pydata([(-w/2, -h/2, 0), (w/2, -h/2, 0), (w/2, h/2, 0), (-w/2, h/2, 0)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for l, co in zip(uv.data, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = co
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.location = at
    o.rotation_euler = (Vector(target) - Vector(at)).to_track_quat("Z", "Y").to_euler()   # the lit side is +Z
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    N = lambda t, **k: (lambda n: ([n.inputs.__getitem__(a).__setattr__("default_value", v) for a, v in k.items()], n)[1])(nt.nodes.new(t))
    uvn = N("ShaderNodeUVMap"); sub = N("ShaderNodeVectorMath"); sub.operation = "SUBTRACT"; sub.inputs[1].default_value = (.5, .5, 0)
    ab = N("ShaderNodeVectorMath"); ab.operation = "ABSOLUTE"; sp = N("ShaderNodeSeparateXYZ")
    nt.links.new(uvn.outputs[0], sub.inputs[0]); nt.links.new(sub.outputs[0], ab.inputs[0]); nt.links.new(ab.outputs[0], sp.inputs[0])
    outs = []
    for ax in "XY":
        r = N("ShaderNodeMapRange"); r.interpolation_type = "SMOOTHERSTEP"; r.inputs["From Min"].default_value = .5; r.inputs["From Max"].default_value = .5 * (1 - falloff)
        nt.links.new(sp.outputs[ax], r.inputs["Value"]); outs.append(r.outputs[0])
    mu = N("ShaderNodeMath"); mu.operation = "MULTIPLY"; nt.links.new(outs[0], mu.inputs[0]); nt.links.new(outs[1], mu.inputs[1])
    st = N("ShaderNodeMath"); st.operation = "MULTIPLY"; st.inputs[1].default_value = power; nt.links.new(mu.outputs[0], st.inputs[0])
    em = N("ShaderNodeEmission"); em.inputs["Color"].default_value = (*lin(color), 1); nt.links.new(st.outputs[0], em.inputs["Strength"])
    ge = N("ShaderNodeNewGeometry"); tr = N("ShaderNodeBsdfTransparent"); mx = N("ShaderNodeMixShader")   # one-sided
    nt.links.new(ge.outputs["Backfacing"], mx.inputs[0]); nt.links.new(em.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2])
    ou = N("ShaderNodeOutputMaterial"); nt.links.new(mx.outputs[0], ou.inputs[0]); me.materials.append(m)
    o.visible_camera = False; o.visible_shadow = False
    return o


def world(top, bottom, strength):
    w = bpy.data.worlds.new("Studio"); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree
    bg = nt.nodes["Background"]; co = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); rp = nt.nodes.new("ShaderNodeValToRGB")
    mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = -1
    nt.links.new(co.outputs["Generated"], sp.inputs[0]); nt.links.new(sp.outputs["Z"], mr.inputs["Value"]); nt.links.new(mr.outputs[0], rp.inputs[0]); nt.links.new(rp.outputs[0], bg.inputs[0])
    rp.color_ramp.elements[0].color = (*lin(bottom), 1); rp.color_ramp.elements[1].color = (*lin(top), 1); bg.inputs[1].default_value = strength


def studio(k, floor=True):
    """White-cyclorama product lighting, scaled to the subject (k = subject size / 15 cm)."""
    world("#ffffff", "#77777b", .42)
    c = (0, 0, 7.5 * k)
    P = lambda *v: tuple(a * k for a in v)
    softbox("Key", P(-26, -30, 34), c, 34 * k, 44 * k, 3.1)
    softbox("Front", P(8, -64, 30), c, 40 * k, 60 * k, .75, falloff=.95)
    softbox("RimR", P(27, 5, 14), c, 9 * k, 50 * k, 7.5, falloff=.6)
    softbox("RimL", P(-29, 9, 16), c, 7 * k, 50 * k, 5.5, falloff=.6)
    softbox("Top", P(0, 6, 40), c, 46 * k, 26 * k, 1.5)
    if floor:
        me = bpy.data.meshes.new("Floor"); q = 400; me.from_pydata([(-q, -q, 0), (q, -q, 0), (q, q, 0), (-q, q, 0)], [], [(0, 1, 2, 3)])
        o = bpy.data.objects.new("Floor", me); bpy.context.collection.objects.link(o); o.is_shadow_catcher = True
        me.materials.append(D.mat("FloorWhite", "#f2f2f2", 0, .6))


# ------------------------------------------------------------------ staging
def tree(o):
    return [o] + [c for ch in o.children for c in tree(ch)]


def clone(root):
    m = {}
    for o in tree(root):
        n = o.copy(); bpy.context.collection.objects.link(n); m[o] = n
    for o, n in m.items(): n.parent = m.get(o.parent); n.matrix_parent_inverse = o.matrix_parent_inverse
    return m[root]


def place(o, x=0, y=0, z=0, rz=0, rx=0, ry=0):
    o.location = (x, y, z); o.rotation_euler = [math.radians(a) for a in (rx, ry, rz)]
    bpy.context.view_layer.update()


def corners(roots):
    dg = bpy.context.evaluated_depsgraph_get(); pts = []
    for r in roots:
        for o in tree(r):
            if o.type in ("MESH", "CURVE"):
                e = o.evaluated_get(dg); pts += [e.matrix_world @ Vector(b) for b in e.bound_box]
    return pts


def shoot(roots, az=0, el=5, lens=95, margin=.86, aspect=1., shift=(0, 0), focus=None, fstop=None, look=None, dist=None):
    """Aim a camera from azimuth/elevation and back off until everything fits. Returns pixels per cm at the subject."""
    bpy.context.view_layer.update()
    cam = bpy.data.cameras.new("Cam"); o = bpy.data.objects.new("Cam", cam); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o
    cam.lens = lens; cam.sensor_width = 36; cam.clip_end = 5000; cam.sensor_fit = "HORIZONTAL"
    a, e = math.radians(az), math.radians(el)
    back = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    o.rotation_euler = back.to_track_quat("Z", "Y").to_euler(); q = o.rotation_euler.to_matrix(); right, up = q.col[0], q.col[1]
    tan = 18 / lens
    pts = corners(roots); t = Vector(look) if look else sum(pts, Vector()) / len(pts); d = dist or 60
    if not dist:
        for _ in range(40):
            xs = [((p - t) @ right / (d - (p - t) @ back)) / tan for p in pts]; ys = [((p - t) @ up / (d - (p - t) @ back)) / tan * aspect for p in pts]
            if not look: t += right * (max(xs) + min(xs)) / 2 * tan * d + up * (max(ys) + min(ys)) / 2 * tan * d / aspect
            d *= max((max(xs) - min(xs)) / 2, (max(ys) - min(ys)) / 2) / margin
    o.location = t + back * d
    cam.shift_x, cam.shift_y = shift
    if fstop:
        cam.dof.use_dof = True; cam.dof.aperture_fstop = fstop; cam.dof.focus_distance = (Vector(focus or t) - o.location).dot(-back)
    return d, bpy.context.scene.render.resolution_x / (2 * tan * d)


def stage(pid, root, shot):
    """Pose the product for one shot. Returns the pixels-per-millimetre at its centre."""
    w, h, t = [v * S for v in root["size"]]; z = h / 2 + .02
    phone = pid in PHONES
    if phone or pid == "ipad-pro-11":
        if shot == "pair":
            b = clone(root); place(root, w * .36, -w * .16, z, -13); place(b, -w * .40, w * .22, z, 180 - 21)
            return shoot([root, b], 0, 4.5, 100, .84)
        if shot == "back": place(root, 0, 0, z, 180); return shoot([root], 0, 1.5, 120, .86)
        if shot == "front": place(root, 0, 0, z, 0); return shoot([root], 0, 1.5, 120, .86)
        if shot == "side": place(root, 0, 0, z, 180 + 71); return shoot([root], 0, 3, 110, .86)
        if shot == "detail":
            place(root, 0, 0, z, 180 + 24)
            f = root.matrix_world @ Vector((w * (.30 if pid != "ipad-pro-11" else .39), t / 2 + .2, h * (.33 if pid != "ipad-pro-11" else .42)))
            return shoot([root], -14, 17, 90, look=f - Vector((-.9, 0, .7)) * (1 if phone else .6), dist=27, focus=f, fstop=1.1 if not phone else .9)
    if pid == "galaxy-tab-s12-plus":
        place(root, 0, 0, z, 0 if shot == "front" else 24)
        return shoot([root], 0, 3 if shot == "front" else 8, 110, .88)
    if "watch" in pid:
        zz = 3.25
        if shot == "angle": place(root, 0, 0, zz, 27); return shoot([root], 0, 9, 110, .80)
        if shot == "front": place(root, 0, 0, zz, 0); return shoot([root], 0, 2, 120, .80)
        place(root, 0, 0, zz, 40); f = root.matrix_world @ Vector((w * .35, -t / 2, .4))
        return shoot([root], 6, 14, 90, look=f + Vector((-.5, 0, -.2)), dist=19, focus=f, fstop=1.0)
    if "buds" in pid or "airpods" in pid:
        parts = root["parts"]; hinge = bpy.data.objects[parts["hinge"]]; buds = [bpy.data.objects[n] for n in parts["buds"]]
        air = "airpods" in pid
        if shot == "front":
            for b in buds:
                for o in tree(b): o.hide_render = True
            place(root, 0, 0, z, 16); return shoot([root], 0, 8, 110, .72)
        if shot == "open":
            hinge.rotation_euler = (math.radians(-104 if air else -96), 0, 0)
            if air:
                for i, b in enumerate(buds): b.location = ((-1.35, 1.55)[i], (-.1, -.6)[i], (4.6, 4.1)[i]); b.rotation_euler = [math.radians(a) for a in ((8, -16, 20), (4, 20, -24))[i]]
            else:
                for i, b in enumerate(buds): b.location = ((-1.02, 1.02)[i], -.15, .95)
            place(root, 0, 0, z, 15 if air else 10); return shoot([root], 0, 13, 100, .84)
        for o in tree(root):
            if o.name.startswith(("Case", "Mark", "Led")): o.hide_render = True
        for i, b in enumerate(buds):
            b.location = ((-1.35, 1.35)[i], (.6, -.6)[i], 0); b.rotation_euler = [math.radians(a) for a in ((0, -9, 148 if air else 26), (0, 9, 26))[i]]
        place(root, 0, 0, 2.15, 0); return shoot(buds, 0, 9, 110, .78)
    if pid == "apple-40w-adapter":
        place(root, 0, 0, z, 34 if shot == "angle" else 0); return shoot([root], 0, 16 if shot == "angle" else 6, 110, .70)
    if pid == "apple-magsafe-charger":
        if shot == "angle": place(root, 0, 0, 2.8 + 1.86, -26); return shoot([root], 0, 17, 100, .90)
        place(root, 0, 0, 2.8 + 1.86, 0); return shoot([root], 0, 3, 120, .86)
    if pid == "apple-usb-c-cable":
        place(root, 0, 0, 0, 18)
        if shot == "angle": return shoot([root], 0, 48, 100, .86)
        f = Vector((-6.2, 5.8, .6)); return shoot([root], -20, 30, 90, look=(-3.4, 4.6, .4), dist=22, focus=(-4.6, 5.0, .4), fstop=1.6)
    if "case" in pid:
        if shot == "angle": place(root, 0, 0, z, 180 + 30); return shoot([root], 0, 6, 105, .86)
        if shot == "back": place(root, 0, 0, z, 180); return shoot([root], 0, 1.5, 120, .86)
        place(root, 0, 0, z, 180 + 26); f = root.matrix_world @ Vector((w * .28, t / 2, h * .33)); return shoot([root], -12, 18, 90, look=f - Vector((-.8, 0, .9)), dist=29, focus=f, fstop=1.0)
    raise ValueError((pid, shot))


def stills():
    todo = []
    for tg in targets or list(FIN):
        pid, _, fin = tg.partition(":")
        for f in ([fin] if fin else (list(FIN[pid])[:1] if PREVIEW else FIN[pid])):
            for s in (flags["--shots"].split(",") if "--shots" in flags else SHOTS[pid]):
                if s in SHOTS[pid] and (s != "side" or f == list(FIN[pid])[0]): todo.append((pid, f, s))
    os.makedirs(OUT, exist_ok=True); meta_path = os.path.join(OUT, "scale.json")
    px = 420 if PREVIEW else 1200; t0 = time.time(); done = 0
    for pid, fin, s in todo:
        path = os.path.join(OUT, ("preview-" if PREVIEW else "") + f"{pid}--{fin}--{s}.png")
        if os.path.exists(path) and "--force" not in flags and not PREVIEW: continue
        D.reset(); renderer(px, px, 24 if PREVIEW else 96, threshold=.06 if PREVIEW else .03)
        root = D.build(pid, fin)
        k = max(root["size"]) * S / 15 if "cable" not in pid else .55
        studio(max(k, .42))
        _, ppcm = stage(pid, root, s)
        bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True); done += 1
        if s in ("front", "back"):
            meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
            meta[f"{pid}--{s}"] = {"pxPerMm": round(ppcm * S * (1200 / px), 4), "mm": [round(v, 2) for v in root["size"]]}
            json.dump(meta, open(meta_path, "w"), indent=1)
        print(f"NOVA {done}/{len(todo)} {pid} {fin} {s} {time.time() - t0:.0f}s", flush=True)


# ------------------------------------------------------------------ campaign scenes
def plinth(name, w, d, h, at, color, rough=.45, r=.25):
    m = D.mat(name + "Mat", color, 0, rough, smudge=.05)
    o = D.slab(name, w * 10, d * 10, r * 10, 0, h * 10, m, None, .8, .8, es=5)
    o.rotation_euler = (math.radians(90), 0, 0); o.location = at
    return o


def set_room(color, rough=.5, back=26, radius=12, width=160):
    """A seamless sweep: floor curving up into the wall."""
    n = 28; pts = [(-120, 0)] + [(back - radius + radius * math.sin(math.pi / 2 * i / n), radius - radius * math.cos(math.pi / 2 * i / n)) for i in range(n + 1)] + [(back, 140)]
    vs = [(x, y, z) for y, z in pts for x in (-width, width)]
    me = bpy.data.meshes.new("Sweep"); me.from_pydata(vs, [], [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(len(pts) - 1)])
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new("Sweep", me); bpy.context.collection.objects.link(o); me.materials.append(D.mat("SweepMat", color, 0, rough, spec=.35, smudge=.06, grain=.03))
    return o


def camera_at(eye, look, lens, fstop=None, focus=None):
    cam = bpy.data.cameras.new("Cam"); o = bpy.data.objects.new("Cam", cam); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o
    o.location = eye; o.rotation_euler = (Vector(look) - Vector(eye)).to_track_quat("-Z", "Y").to_euler(); cam.lens = lens; cam.sensor_width = 36; cam.clip_end = 5000; cam.sensor_fit = "AUTO"
    if fstop: cam.dof.use_dof = True; cam.dof.aperture_fstop = fstop; cam.dof.focus_distance = (Vector(focus or look) - Vector(eye)).length
    return o


def isolated(pid, fin, tag):
    """Build a second product without sharing materials with the first."""
    before = set(bpy.data.materials)
    keep = {m: m.name for m in before}
    for m in before: m.name = "~" + str(id(m)) + m.name
    root = D.build(pid, fin)
    for m in set(bpy.data.materials) - before: m.name = tag + m.name
    for m, n in keep.items(): m.name = n
    return root


def scene_hero_red(tall):
    """iPhone 18 Pro in Burgundy, in a deep red room."""
    world("#5a0a15", "#120103", .35); set_room("#7d0d1c", .42, 30, 16)
    b = isolated("iphone-18-pro", "burgundy", "A"); f = clone(b)
    if tall:
        place(b, -2.6, 1.6, 7.52, 180 - 24); place(f, 2.9, -1.4, 7.52, -17)
        camera_at((0, -52, 9.5), (0, 0, 9.6), 62, 5.6, (0, -1, 9))
    else:
        place(b, 5.2, 1.6, 7.52, 180 - 27); place(f, 11.4, -1.6, 7.52, -20)
        camera_at((-2, -66, 9.5), (.6, 0, 7.6), 66, 5.6, (9, -1, 8))
    x = 0 if tall else 8
    softbox("Key", (x - 22, -26, 34), (x, 0, 7), 26, 40, 7.5, "#fff1ec"); softbox("RimR", (x + 24, 8, 33), (x, 0, 9), 7, 40, 24, "#ffd9d4")
    softbox("RimL", (x - 22, 14, 33), (x, 0, 9), 5, 40, 20, "#ffb9b4"); softbox("Front", (x + 6, -60, 26), (x, 0, 8), 34, 44, 1.5, falloff=.9)
    softbox("Wall", (x + 2, 4, 44), (x + 4, 28, 14), 60, 20, 2.2, "#ff8a86")


def scene_hero_black(tall):
    """Galaxy S26 Ultra, low-key: rim light on black."""
    world("#101013", "#000000", .25); set_room("#0b0b0d", .28, 40, 18)
    b = isolated("galaxy-s26-ultra", "cobalt-violet", "A"); f = clone(b)
    if tall:
        place(b, -2.8, 1.6, 8.2, 180 - 30); place(f, 3.1, -1.4, 8.2, -22); camera_at((0, -55, 9.5), (0, 0, 10.2), 62, 5.6, (0, -1, 9))
    else:
        place(b, 5.0, 1.6, 8.2, 180 - 33); place(f, 11.6, -1.6, 8.2, -24); camera_at((-2, -70, 9), (.6, 0, 8.1), 66, 5.6, (9, -1, 8))
    x = 0 if tall else 8
    softbox("Key", (x - 28, -16, 30), (x, 0, 8), 14, 44, 10, "#f3f1ff"); softbox("RimR", (x + 24, 9, 34), (x, 0, 9), 5, 42, 32)
    softbox("RimL", (x - 22, 14, 34), (x, 0, 9), 4, 42, 28); softbox("Top", (x, 8, 40), (x, 0, 8), 40, 14, 5); softbox("Front", (x + 8, -60, 34), (x, 0, 8), 24, 40, .8, falloff=.9)
    softbox("Wall", (x + 4, 16, 40), (x + 4, 40, 12), 60, 14, 3.4, "#b3142b")


def scene_hero_white(tall):
    """Everything that goes with the phone, on white blocks."""
    world("#ffffff", "#c9c9cb", .62); set_room("#ececec", .5, 30, 16)
    white = "#f3f3f2"; x = 0 if tall else 7.2
    plinth("P1", 12, 12, 4.2, (x + 4.4, 2.6, 0), "#b0142a", .38); plinth("P2", 11, 9, 1.6, (x - 7.6, -1.6, 0), white); plinth("P3", 7, 7, 2.6, (x + 11.8 - (3.2 if tall else 0), -5.6 - (2 if tall else 0), 0), white)
    w = isolated("apple-watch-series-12", "black", "W"); place(w, x + 4.6, 2.2, 4.2 + 3.25, 24)
    a = isolated("airpods-pro-3", "white", "P"); pr = a["parts"]; bpy.data.objects[pr["hinge"]].rotation_euler = (math.radians(-104), 0, 0)
    for i, n in enumerate(pr["buds"]):
        b = bpy.data.objects[n]; b.location = ((-1.35, 1.55)[i], (-.1, -.6)[i], (4.6, 4.1)[i]); b.rotation_euler = [math.radians(v) for v in ((8, -16, 20), (4, 20, -24))[i]]
    place(a, x - 7.4, -1.6, 1.6 + 2.38, 16)
    c = isolated("apple-40w-adapter", "white", "C"); place(c, x + 11.8 - (3.2 if tall else 0), -5.6 - (2 if tall else 0), 2.6 + 1.82, 32)
    ph = isolated("iphone-17", "white", "I"); place(ph, x - 2.2, 9.0, 7.5, 180 - 18)
    camera_at((x * .2, -78, 17) if not tall else (0, -68, 15), ((.8 if not tall else 0), 0, 6.4 if not tall else 8.2), 62, 6.3, (x, -1, 6))
    softbox("Key", (x - 30, -26, 40), (x, 0, 5), 36, 46, 5.4); softbox("RimR", (x + 32, 4, 16), (x, 0, 5), 10, 44, 9); softbox("Top", (x, 6, 46), (x, 0, 5), 56, 34, 3.4); softbox("Front", (x + 10, -70, 30), (x, 0, 5), 50, 60, 1.1, falloff=.9)


def scene_range(tall):
    """Twelve phones standing in line, a study of edges and colour."""
    world("#ffffff", "#cfcfd1", .55); set_room("#ededed", .45, 34, 18)
    order = [("pixel-11-pro", "canyon"), ("iphone-17", "lavender"), ("galaxy-s26", "sky-blue"), ("oneplus-15", "sand-storm"), ("iphone-18-pro", "burgundy"), ("huawei-mate-90-air", "rose-gold"), ("honor-700", "blue"), ("iphone-air", "space-black")]
    n = 5 if tall else len(order); order = order[-n:]
    for i, (pid, fin) in enumerate(order):
        r = isolated(pid, fin, "R%d" % i); h = r["size"][1] * S; place(r, (i - (n - 1) / 2) * 5.1, i * -.9, h / 2 + .02, 180 - 40)
    camera_at((-6, -96, 13) if not tall else (-4, -66, 11.5), (0, 0, 8.4 if not tall else 8.8), 70 if not tall else 62, 8, (0, -2, 8))
    softbox("Key", (-32, -26, 40), (0, 0, 7), 40, 46, 5.2); softbox("RimR", (36, 0, 16), (0, 0, 7), 12, 46, 9); softbox("Top", (0, 6, 46), (0, 0, 7), 70, 34, 3.4); softbox("Front", (10, -70, 34), (0, 0, 7), 60, 60, 1.1, falloff=.9)


SCENES = {"hero-red": scene_hero_red, "hero-black": scene_hero_black, "hero-white": scene_hero_white, "range": scene_range}


def scenes():
    os.makedirs(OUT, exist_ok=True)
    for name in [t for t in targets if t in SCENES] or SCENES:
        for tall in (False, True):
            path = os.path.join(OUT, ("preview-" if PREVIEW else "") + f"scene-{name}-{'tall' if tall else 'wide'}.png")
            if os.path.exists(path) and "--force" not in flags and not PREVIEW: continue
            t0 = time.time(); D.reset(); w, h = (1200, 1500) if tall else (2560, 1440); q = .25 if PREVIEW else 1
            renderer(int(w * q), int(h * q), 48 if PREVIEW else 320, transparent=False, threshold=.05 if PREVIEW else .012)
            SCENES[name](tall); bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
            print(f"NOVA scene {name} {'tall' if tall else 'wide'} {time.time() - t0:.0f}s", flush=True)


# ------------------------------------------------------------------ web models
def glb():
    D.WEB = True; out = os.path.join(OUT, "glb"); os.makedirs(out, exist_ok=True)
    for pid in targets or PHONES + ["apple-watch-series-12", "galaxy-watch9"]:
        D.reset(); root = D.build(pid, list(FIN[pid])[0]); del root["size"]
        bpy.ops.export_scene.gltf(filepath=os.path.join(out, pid + ".glb"), export_format="GLB", export_apply=True, export_yup=True, export_animations=False, export_lights=False, export_cameras=False)
        print("NOVA glb", pid, flush=True)


{"stills": stills, "scenes": scenes, "glb": glb}[mode]()
