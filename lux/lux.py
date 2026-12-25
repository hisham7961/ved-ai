"""lux.py · realistic scenes with real materials and light (Blender Cycles as a Python module, free, output is ours).

Units: 1 unit = 10 cm. The camera looks along +Y: things nearer the viewer have a smaller Y. Z is up. Ground is z=0.
    from lux import *
    new(1080, 1350); world('interior', .25); ...; camera((0,-14,3), (0,0,2), lens=85, focus=(0,0,1), f=4); render('out.png', preview=True)
Everything returns the Blender object, so anything bpy can do is still available.
"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import seat; seat.take(os.path.dirname(os.path.abspath(__file__)))      # قبل Blender لا بعده
import bpy, bmesh, fcntl, glob, json, math, os, random, sys, time
import numpy as np
from mathutils import Vector, Matrix, noise as mnoise
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
HDR = glob.glob(os.path.join(os.path.dirname(bpy.__file__), '5.*', 'datafiles', 'studiolights', 'world'))
HDR = HDR or [p for root in (os.path.join(HERE, 'env'), sys.prefix) for p in glob.glob(os.path.join(root, 'lib/python3*/site-packages/bpy/5.*/datafiles/studiolights/world'))]
if not HDR: raise SystemExit('خرائط الضوء غير موجودة: شغّل المشهد ببايثون البيئة التي فيها bpy (lux/env/bin/python)')
HDR = HDR[0]
sin, cos, pi, rad = math.sin, math.cos, math.pi, math.radians


def rgb(c, a=1.0):
    """'#RRGGBB' (as designers write it) or a tuple -> linear RGBA"""
    if isinstance(c, str):
        v = [int(c.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4)]
        c = [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v]
    return (*c[:3], a)


# ── scene ─────────────────────────────────────────────────────────────
def new(w=1080, h=1350, look='AgX - Medium High Contrast', exposure=0.0, gamma=1.0, bounces=6):
    """look: 'None' (soft) | 'AgX - Base Contrast' | 'AgX - Medium High Contrast' | 'AgX - High Contrast' | 'AgX - Punchy' | 'AgX - Greyscale'"""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; r, c = s.render, s.cycles
    r.engine = 'CYCLES'; c.device = 'CPU'; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.use_adaptive_sampling = True
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = bounces, 3, 4, 8, 12
    c.caustics_reflective = c.caustics_refractive = False; c.blur_glossy = .6; c.sample_clamp_indirect = 8
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = look; s.view_settings.exposure = exposure; s.view_settings.gamma = gamma
    r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.image_settings.color_depth = '16'; r.film_transparent = False
    return s


def world(hdr='interior', strength=.3, turn=0, seen=None):
    """Light from around. hdr: city courtyard forest interior night studio sunrise sunset (CC0), or a colour. seen: the colour the camera sees behind everything."""
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; n.clear()
    out, bg = n.new('ShaderNodeOutputWorld'), n.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = strength
    if hdr.startswith('#'): bg.inputs['Color'].default_value = rgb(hdr)
    else:
        env, mp, tc = n.new('ShaderNodeTexEnvironment'), n.new('ShaderNodeMapping'), n.new('ShaderNodeTexCoord')
        env.image = bpy.data.images.load(os.path.join(HDR, hdr + '.exr')); mp.inputs['Rotation'].default_value[2] = rad(turn)
        l.new(tc.outputs['Generated'], mp.inputs['Vector']); l.new(mp.outputs['Vector'], env.inputs['Vector']); l.new(env.outputs['Color'], bg.inputs['Color'])
    if seen:
        b2, mix, lp = n.new('ShaderNodeBackground'), n.new('ShaderNodeMixShader'), n.new('ShaderNodeLightPath'); b2.inputs['Color'].default_value = rgb(seen)
        l.new(lp.outputs['Is Camera Ray'], mix.inputs['Fac']); l.new(bg.outputs[0], mix.inputs[1]); l.new(b2.outputs[0], mix.inputs[2]); l.new(mix.outputs[0], out.inputs[0])
    else: l.new(bg.outputs[0], out.inputs[0])
    return w


def aim(o, target):
    o.rotation_euler = (Vector(target) - o.location).to_track_quat('-Z', 'Y').to_euler(); return o


def camera(loc=(0, -16, 3), target=(0, 0, 2), lens=85, focus=None, f=0, shift=(0, 0)):
    """lens in mm (85-135 = calm and expensive, 35 = room). f: aperture, 0 = all sharp; focus: point that stays sharp. shift moves the frame without tilting lines."""
    c = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', c); bpy.context.collection.objects.link(o); o.location = loc; aim(o, target)
    c.lens = lens; c.shift_x, c.shift_y = shift; c.clip_end = 1000
    if f: c.dof.use_dof = True; c.dof.aperture_fstop = f / 10; c.dof.focus_distance = (Vector(focus or target) - o.location).length
    bpy.context.scene.camera = o; return o


def area(loc, target=(0, 0, 0), size=(4, 4), power=400, color='#FFFFFF', spread=180, seen=False):
    """Softbox. Bigger = softer. seen=False hides the lamp itself from the camera (its reflection stays)."""
    d = bpy.data.lights.new('area', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = size; d.energy = power; d.color = rgb(color)[:3]; d.spread = rad(spread)
    o = bpy.data.objects.new('area', d); bpy.context.collection.objects.link(o); o.location = loc; o.visible_camera = seen; return aim(o, target)


def sun(frm=(-6, -8, 9), target=(0, 0, 0), strength=4, color='#FFE8CC', soft=1.2):
    """Direct sun, for hard beautiful shadows. soft: degrees (0.5 crisp, 4 hazy)."""
    d = bpy.data.lights.new('sun', 'SUN'); d.energy = strength; d.color = rgb(color)[:3]; d.angle = rad(soft); o = bpy.data.objects.new('sun', d); bpy.context.collection.objects.link(o); o.location = frm; return aim(o, target)


def spot(loc, target, power=800, color='#FFFFFF', angle=35, blend=.6, radius=.3):
    d = bpy.data.lights.new('spot', 'SPOT'); d.energy = power; d.color = rgb(color)[:3]; d.spot_size = rad(angle); d.spot_blend = blend; d.shadow_soft_size = radius
    o = bpy.data.objects.new('spot', d); bpy.context.collection.objects.link(o); o.location = loc; return aim(o, target)


# ── materials ─────────────────────────────────────────────────────────
def mat(color='#DDDDDD', rough=.5, metal=0, spec=.5, coat=0, coat_rough=.08, trans=0, ior=1.45, sss=0, sss_radius=(1, .4, .25), sss_scale=.1, sheen=0, aniso=0, emit=0, emit_color=None, alpha=1, name='m'):
    """Principled material. Returns the material; .node_tree has nodes 'P' (principled)."""
    m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes.get('Principled BSDF') or next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); p.name = 'P'
    for k, v in {'Base Color': rgb(color), 'Roughness': rough, 'Metallic': metal, 'Specular IOR Level': spec, 'Coat Weight': coat, 'Coat Roughness': coat_rough, 'Transmission Weight': trans, 'IOR': ior, 'Subsurface Weight': sss, 'Subsurface Radius': sss_radius, 'Subsurface Scale': sss_scale, 'Sheen Weight': sheen, 'Anisotropic': aniso, 'Emission Strength': emit, 'Emission Color': rgb(emit_color or color), 'Alpha': alpha}.items():
        if k in p.inputs: p.inputs[k].default_value = v
    return m


def _nodes(m): return m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes['P']


def _coords(n, l, scale=(1, 1, 1), space='Object', rot=(0, 0, 0)):
    tc, mp = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = scale; mp.inputs['Rotation'].default_value = [rad(a) for a in rot]; l.new(tc.outputs[space], mp.inputs['Vector']); return mp.outputs['Vector']


def _noise(n, l, vec, scale, detail=6, rough=.55, distort=0):
    t = n.new('ShaderNodeTexNoise'); l.new(vec, t.inputs['Vector']); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = detail; t.inputs['Roughness'].default_value = rough; t.inputs['Distortion'].default_value = distort; return t.outputs['Fac'] if 'Fac' in t.outputs else t.outputs[0]


def _ramp(n, l, fac, stops):
    r = n.new('ShaderNodeValToRGB'); l.new(fac, r.inputs['Fac']); e = r.color_ramp.elements
    while len(e) > 1: e.remove(e[-1])
    e[0].position, e[0].color = stops[0][0], rgb(stops[0][1])
    for p, c in stops[1:]: x = e.new(p); x.color = rgb(c)
    return r.outputs['Color']


def bump(m, scale=30, strength=.15, detail=3, stretch=(1, 1, 1), space='Object', dist=.02):
    """Fine surface relief: without it plaster, stone and fabric look like plastic."""
    n, l, p = _nodes(m); f = _noise(n, l, _coords(n, l, stretch, space), scale, detail); b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = strength; b.inputs['Distance'].default_value = dist
    old = p.inputs['Normal'].links; l.new(f, b.inputs['Height'])
    if old: l.new(old[0].from_socket, b.inputs['Normal'])
    l.new(b.outputs['Normal'], p.inputs['Normal']); return m


def mottle(m, colors, scale=2, detail=5, stretch=(1, 1, 1), low=.35, high=.65):
    """Uneven colour, two or three close tones."""
    n, l, p = _nodes(m); k = len(colors) - 1; l.new(_ramp(n, l, _noise(n, l, _coords(n, l, stretch), scale, detail), [(low + (high - low) * i / k, c) for i, c in enumerate(colors)]), p.inputs['Base Color']); return m


def plaster(color='#E9E1D4', dark=None, rough=.88, relief=.10):
    """Quiet mineral wall. dark: a tone very close to color (default 5% darker); far tones look like camouflage."""
    m = mat(color, rough, spec=.2, name='plaster'); mottle(m, [dark or shade(color, .94), color], .32, 2, low=.3, high=.7); return bump(m, 34, relief, 3)


def stone(color='#D9CBB6', vein='#BFAA8C', rough=.55, scale=1, layers=7, pits=.5):
    """Travertine / limestone: horizontal layers with small pits."""
    m = mat(color, rough, spec=.35, name='stone'); n, l, p = _nodes(m); v = _coords(n, l, (scale, scale, scale * layers))
    l.new(_ramp(n, l, _noise(n, l, v, 1.3, 5, .6, .5), [(.3, vein), (.5, color), (.72, shade(color, 1.06))]), p.inputs['Base Color'])
    b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = pits; b.inputs['Distance'].default_value = .03; l.new(_ramp(n, l, _noise(n, l, v, 5, 4, .7), [(.36, '#000000'), (.44, '#FFFFFF')]), b.inputs['Height']); l.new(b.outputs['Normal'], p.inputs['Normal']); return m


def marble(color='#F1EEE9', vein='#8E8A86', rough=.12, scale=1.0, turn=(20, 35, 30), thin=.03, soft=.35, coat=.3):
    """Fine branching veins on a calm ground. scale up = more veins. thin: width of the sharp vein; soft: strength of the cloudy halo around it."""
    m = mat(color, rough, spec=.5, coat=coat, name='marble'); n, l, p = _nodes(m); v = _coords(n, l, (scale * .45,) * 3, rot=turn)
    def vein_of(s, w, off):
        a = n.new('ShaderNodeMapping'); a.inputs['Location'].default_value = (off, off * 1.7, off * .6); l.new(v, a.inputs['Vector']); f = _noise(n, l, a.outputs[0], s, 5, .58, .9)
        q = n.new('ShaderNodeMath'); q.operation = 'SUBTRACT'; l.new(f, q.inputs[0]); q.inputs[1].default_value = .5; b = n.new('ShaderNodeMath'); b.operation = 'ABSOLUTE'; l.new(q.outputs[0], b.inputs[0]); return _ramp(n, l, b.outputs[0], [(0, '#FFFFFF'), (w, '#404040'), (w * 3.2, '#000000')])
    A, B = vein_of(.9, thin, 0), vein_of(2.1, thin * .5, 5); halo = _ramp(n, l, _noise(n, l, v, .8, 3), [(.45, '#000000'), (.75, '#FFFFFF')])
    def mix(base, tint, fac, k):
        x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; g = n.new('ShaderNodeMath'); g.operation = 'MULTIPLY'; l.new(fac, g.inputs[0]); g.inputs[1].default_value = k; l.new(g.outputs[0], x.inputs[0]); s = [q for q in x.inputs if q.type == 'RGBA']
        if isinstance(base, tuple): s[0].default_value = base
        else: l.new(base, s[0])
        s[1].default_value = tint; return [q for q in x.outputs if q.type == 'RGBA'][0]
    c = mix(rgb(color), rgb(mixc(color, vein, .45)), halo, soft); c = mix(c, rgb(vein), A, .9); c = mix(c, rgb(vein), B, .55); l.new(c, p.inputs['Base Color']); return m


def metal(color='#C9A25B', rough=.22, brushed=True, aniso=.6, stretch=(1, 1, 60)):
    """Brass #C9A25B, champagne #D8C3A0, steel #C8CCD0, copper #B87350, black #1B1C1F."""
    m = mat(color, rough, metal=1, aniso=aniso if brushed else 0, name='metal'); return bump(m, 9, .05, 6, stretch) if brushed else m


def glass(color='#FFFFFF', rough=0.0, ior=1.45, frosted=False): return mat(color, .28 if frosted else rough, trans=1, ior=ior, spec=.5, name='glass')


def satin(color='#EADFD3', rough=.38): m = mat(color, rough, spec=.45, sheen=.4, aniso=.5, name='satin'); return bump(m, 220, .04, 2)


def velvet(color='#2B1060'): return bump(mat(color, .95, spec=.1, sheen=1, name='velvet'), 300, .1, 2)


def paper(color='#F6F1E8', rough=.9): return bump(bump(mat(color, rough, spec=.15, sss=.05, name='paper'), 40, .12, 10, dist=.01), 260, .10, 3, dist=.005)


def water(color='#EAF6F7', ripple=.25, scale=1.2, detail=3):
    m = mat(color, .02, trans=1, ior=1.33, name='water'); return bump(m, scale, ripple, detail, dist=.12)


def shade(c, k): v = rgb(c)[:3]; return tuple(min(1, x * k) for x in v)
def mixc(a, b, t): a, b = rgb(a)[:3], rgb(b)[:3]; return tuple(x + (y - x) * t for x, y in zip(a, b))


# ── shapes ────────────────────────────────────────────────────────────
def _add(me, m=None, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True, bevel=0, seg=4, name='o'):
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = [rad(a) for a in rot]
    if m: me.materials.append(m)
    if smooth:
        for q in me.polygons: q.use_smooth = True
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = rad(35); b.harden_normals = True
    return o


def box(size=(1, 1, 1), loc=(0, 0, 0), m=None, bevel=.03, rot=(0, 0, 0)):
    """loc = centre of its BASE."""
    me = bpy.data.meshes.new('box'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts); bmesh.ops.translate(bm, vec=(0, 0, size[2] / 2), verts=bm.verts); bm.to_mesh(me); bm.free(); return _add(me, m, loc, rot, True, bevel)


def cylinder(r=1, h=1, loc=(0, 0, 0), m=None, bevel=.03, r2=None, seg=128, rot=(0, 0, 0)):
    me = bpy.data.meshes.new('cyl'); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h); bmesh.ops.translate(bm, vec=(0, 0, h / 2), verts=bm.verts); bm.to_mesh(me); bm.free(); return _add(me, m, loc, rot, True, bevel)


def sphere(r=1, loc=(0, 0, 0), m=None, seg=96):
    me = bpy.data.meshes.new('sph'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r); bm.to_mesh(me); bm.free(); return _add(me, m, loc)


def plane(size=(40, 40), loc=(0, 0, 0), m=None, rot=(0, 0, 0), cuts=0):
    me = bpy.data.meshes.new('pl'); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=max(1, cuts), y_segments=max(1, cuts), size=.5); bmesh.ops.scale(bm, vec=(size[0], size[1], 1), verts=bm.verts); bm.to_mesh(me); bm.free(); return _add(me, m, loc, rot)


def sweep(m, width=60, depth=14, height=30, r=5, front=-20):
    """Seamless studio backdrop: floor that curves up into the wall. The wall stands at y=depth."""
    pts = [(front, 0)] + [(depth - r + r * sin(a), r - r * cos(a)) for a in np.linspace(0, pi / 2, 24)] + [(depth, height)]
    me = bpy.data.meshes.new('sweep'); V = [(x, y, z) for x in (-width / 2, width / 2) for y, z in pts]; k = len(pts); me.from_pydata(V, [], [(i, i + 1, k + i + 1, k + i) for i in range(k - 1)]); return _add(me, m)


def outline(polys, thick=.3, m=None, loc=(0, 0, 0), rot=(90, 0, 0), bevel=.02, res=3, name='shape'):
    """Extruded flat shape from polygons [(x,y)...]; a polygon inside another is a hole. rot (90,0,0) stands it up facing the camera."""
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = max(0, thick / 2 - bevel); c.bevel_depth = bevel; c.bevel_resolution = res
    for P in polys:
        s = c.splines.new('POLY'); s.points.add(len(P) - 1); s.use_cyclic_u = True
        for q, (x, y) in zip(s.points, P): q.co = (x, y, 0, 1)
    o = bpy.data.objects.new(name, c); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = [rad(a) for a in rot]
    if m: c.materials.append(m)
    return o


def arch_wall(w=30, h=22, opening=(6, 11), x=0, thick=1.6, y=6, m=None, bevel=.05, pointed=0, sill=0):
    """Wall with an arched opening (w,h of the opening). pointed 0 = round, .3 = slightly pointed. sill lifts the opening."""
    a, b = opening; r = a / 2; top = b - r; A = [(x - r, sill), (x - r, sill + top)] + [(x - r * cos(t), sill + top + r * sin(t) * (1 + pointed)) for t in np.linspace(0, pi, 49)[1:-1]] + [(x + r, sill + top), (x + r, sill)]
    if sill <= 0: P = [[(-w / 2, 0), (x - r, 0)] + A[1:-1] + [(x + r, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)]]
    else: P = [[(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)], A[::-1]]
    return outline(P, thick, m, (0, y, 0), (90, 0, 0), bevel, name='arch')


def cloth(size=(12, 12), loc=(0, 0, 0), m=None, height=.7, folds=.55, seed=1, rot=(0, 0, 0), cuts=260, flow=(1, .25), flat=None):
    """Draped satin lying or hanging: long soft folds that run along `flow`. flat=(x,y,r): keep it calm around this point (where a product stands)."""
    o = plane(size, loc, m, rot, cuts); fx, fy = flow
    for v in o.data.vertices:
        x, y = v.co.x, v.co.y; q = Vector((x * folds * fx + seed * 7.1, y * folds * fy, seed)); w = mnoise.noise(Vector((x * .12, y * .12, seed * 3.3))) * 2.2
        z = 1 - abs(mnoise.noise(q + Vector((w, w * .4, 0)))) * 2; z = z * .75 + .25 * mnoise.noise(q * 2.3); k = 1
        if flat: d = math.hypot(x - flat[0], y - flat[1]); k = min(1, max(0, (d - flat[2]) / (flat[2] * 1.2))); k = k * k * (3 - 2 * k)
        v.co.z = z * height * k
    s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 1; return o


def leaf_gobo(frm, target=(0, 0, 0), n=26, spread=3.2, size=1.1, seed=3, dist=.5):
    """Leaves between the sun at `frm` and the scene: only their shadows are seen. dist 0..1 along the way (nearer the scene = crisper)."""
    R = random.Random(seed); a, b = Vector(frm), Vector(target); c = a.lerp(b, dist); q = (b - a).to_track_quat('-Z', 'Y'); m = mat('#000000', 1)
    for _ in range(n):
        L = size * R.uniform(.6, 1.4); P = [(t * L - L / 2, .16 * L * sin(pi * t) ** .8) for t in np.linspace(0, 1, 14)]; P += [(x, -y) for x, y in P[::-1][1:-1]]
        o = outline([P], .01, m, bevel=0); o.location = c + q @ Vector((R.gauss(0, spread * .6), R.gauss(0, spread * .6), R.uniform(-.6, .6))); o.rotation_euler = (q @ Matrix.Rotation(R.uniform(0, 2 * pi), 3, 'Z').to_quaternion()).to_euler(); o.visible_camera = False


def window_gobo(frm, target=(0, 0, 0), panes=(2, 3), pane=(1.5, 1.9), bar=.22, dist=.45, turn=0, arch=False):
    """A window between the sun and the scene: its light falls in panes on the wall. Everything outside the window is dark."""
    a, b = Vector(frm), Vector(target); q = (b - a).to_track_quat('-Z', 'Y') @ Matrix.Rotation(rad(turn), 3, 'Z').to_quaternion(); W, H = panes[0] * (pane[0] + bar), panes[1] * (pane[1] + bar); holes = []
    for i in range(panes[0]):
        for j in range(panes[1]):
            x, y = -W / 2 + i * (pane[0] + bar) + bar / 2, -H / 2 + j * (pane[1] + bar) + bar / 2; holes.append([(x, y), (x, y + pane[1]), (x + pane[0], y + pane[1]), (x + pane[0], y)])
    o = outline([[(-40, -40), (40, -40), (40, 40), (-40, 40)], *holes], .05, mat('#000000', 1), bevel=0); o.location = a.lerp(b, dist); o.rotation_euler = q.to_euler(); o.visible_camera = False; return o


# ── the real pack, the real logo ──────────────────────────────────────
def product(png, h, loc=(0, 0, 0), kind='round', turn=0, gloss=.3, deep=None, coat=.25, side=None, lift=1.0):
    """The REAL photo of the pack, untouched, on a body that has real depth: it takes light, casts shadow and is reflected.
    h: height in units. loc: centre of its base. kind 'round' (bottle, tube, jar) or 'box' (deep = depth). lift brightens the photo slightly if the scene is dark."""
    im = Image.open(png).convert('RGBA'); a = np.asarray(im.resize((round(im.width * 420 / im.height), 420), Image.LANCZOS))[..., 3] > 110; ys = np.where(a.any(1))[0]; k = h / (ys[-1] - ys[0] + 1); mid = a.shape[1] / 2
    img = bpy.data.images.load(os.path.abspath(png)); m = mat('#FFFFFF', gloss, spec=.5, coat=coat, coat_rough=.12, name='pack'); n, l, p = _nodes(m); t = n.new('ShaderNodeTexImage'); t.image = img; t.interpolation = 'Cubic'; t.extension = 'EXTEND'
    if lift != 1: g = n.new('ShaderNodeBrightContrast'); hs = n.new('ShaderNodeHueSaturation'); hs.inputs['Value'].default_value = lift; l.new(t.outputs['Color'], hs.inputs['Color']); l.new(hs.outputs['Color'], p.inputs['Base Color'])
    else: l.new(t.outputs['Color'], p.inputs['Base Color'])
    H0, W0 = a.shape; me = bpy.data.meshes.new('pack'); V, F, UV = [], [], []
    if kind == 'box':
        xs = np.where(a.any(0))[0]; x0, x1 = (xs[0] - mid) * k, (xs[-1] + 1 - mid) * k; d = deep or (x1 - x0) * .5; e = .012 * h
        o = box((x1 - x0, d, h), (0, 0, 0), mat(side or '#EFEDEA', .55, name='side'), .012 * h); o.data.materials.append(m)
        l.new(t.outputs['Alpha'], p.inputs['Alpha']); f = plane((W0 * k, H0 * k), (0, -d / 2 - .002, h / 2 - ((ys[0] + ys[-1] + 1) / 2 - H0 / 2) * 0), m, (90, 0, 0)); uv = f.data.uv_layers.new(name='uv')
        for q in f.data.polygons:
            for li in q.loop_indices: c = f.data.vertices[f.data.loops[li].vertex_index].co; uv.data[li].uv = (c.x / (W0 * k) + .5, c.y / (H0 * k) + .5)
        r = bpy.data.objects.new('pack', None); bpy.context.collection.objects.link(r); o.parent = f.parent = r; f.location.x = 0; f.location.z = (H0 / 2 - (H0 - 1 - ys[-1])) * k; r.location = loc; r.rotation_euler[2] = rad(turn); return r
    A = 40; rows = list(ys[::3]) + ([ys[-1]] if (ys[-1] - ys[0]) % 3 else [])
    for y in rows:
        q = np.where(a[y])[0]; c, r = (q[0] + q[-1] + 1) / 2, (q[-1] - q[0] + 1) / 2 + .35
        for j in range(A):
            th = 2 * pi * j / A - pi / 2; X = c + r * cos(th); V.append(((X - mid) * k, r * sin(th) * k * (deep or 1), (ys[-1] + 1 - y) * k)); UV.append((min(max(X, q[0] + .8), q[-1] + .2) / W0, 1 - (y + .5) / H0))
    for i in range(len(rows) - 1):
        for j in range(A): F.append((i * A + j, i * A + (j + 1) % A, (i + 1) * A + (j + 1) % A, (i + 1) * A + j))
    F += [tuple(range(A)), tuple(range((len(rows) - 1) * A, len(rows) * A))[::-1]]; me.from_pydata(V, [], F); uv = me.uv_layers.new(name='uv')
    for q in me.polygons:
        for li in q.loop_indices: uv.data[li].uv = UV[me.loops[li].vertex_index]
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return _add(me, m, loc, (0, 0, turn))


def trace(png, colors=None, up=3, simplify=.35, least=30):
    """Outlines of a logo from its alpha. colors: {'name': '#hex', ...} splits it by nearest colour. Returns {'name': [polygons]}, centred, 1 = its width."""
    import contourpy, shapely
    im = Image.open(png).convert('RGBA'); im = im.resize((im.width * up, im.height * up), Image.BICUBIC); px = np.asarray(im).astype(float); al = px[..., 3] / 255; W, H = im.size; out = {}
    if colors:
        K = [np.array([int(c.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)]) for c in colors.values()]; D = np.stack([((px[..., :3] - c) ** 2).sum(-1) for c in K]); near = D.argmin(0)
    for i, nme in enumerate(colors or {'all': 0}):
        z = np.pad(np.where(near == i, al, 0) if colors else al, 2); polys = []
        for L in contourpy.contour_generator(z=z).lines(.5):
            if len(L) < least: continue
            g = shapely.Polygon(L).simplify(simplify * up / 3) if len(L) > 3 else None
            if g is None or g.is_empty or abs(g.area) < least * up: continue
            polys.append([((x - 2 - W / 2) / W, -(y - 2 - H / 2) / W) for x, y in list(g.exterior.coords)[:-1]])
        out[nme] = polys
    return out


def logo3d(png, width, thick=.4, mats=None, colors=None, loc=(0, 0, 0), rot=(90, 0, 0), bevel=.03, skip=()):
    """The logo as an object. loc = its centre. mats: one material, or {'name': material} matching colors."""
    T = trace(png, colors); r = []
    for nme, P in T.items():
        if nme in skip or not P: continue
        r.append(outline([[(x * width, y * width) for x, y in q] for q in P], thick, mats[nme] if isinstance(mats, dict) else mats, loc, rot, bevel, 4, 'logo-' + nme))
    return r


def _runs():
    """سجل التشغيل وحارس المساحة من المستودع (tools/runs.py)، أو None حين يعمل المحرّك وحده."""
    import importlib.util
    for root in (os.environ.get('STUDIO_ROOT'), os.path.dirname(HERE), '/home/user/ved-ai'):
        f = root and os.path.join(root, 'tools/runs.py')
        if f and os.path.isfile(f):
            s = importlib.util.spec_from_file_location('studio_runs', f); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m


# ── render ────────────────────────────────────────────────────────────
PEEK = dict(width=432, samples=12)     # قيس ٢٠٢٦-١٢-٢٤: القفل مشغول ٥٩ دقيقة من ٦٠، وتلت وقته للمعاينات
FINAL = dict(samples=10)      # سقف عيّنات النهائي مع إزالة الضجيج. مشهد يحتاج أكثر: LUX_SPP=full


def _front(nice=0):
    """القفل عنق الزجاجة: من يمسكه يُقدَّم على بناء المشاهد وتركيب الصفحات التي تجري معه."""
    for t in os.listdir('/proc/self/task'):
        try: os.setpriority(os.PRIO_PROCESS, int(t), nice)
        except (OSError, ValueError): pass          # خيط انتهى، أو بيئة لا تسمح
    try:                                            # النواة تقسم الوقت بين الجلسات بالتساوي (autogroup)، فأولوية الخيط لا تتعدّى جلسته: الأولوية للجلسة نفسها
        with open('/proc/self/autogroup', 'w') as f: f.write(str(nice))
    except OSError: pass


def render(path, preview=True, samples=None, scale=None, threads=4):
    """preview: small and quick (a few seconds). Final: 1440 wide (the page is composed at 2160 over it). Renders queue one after another across all artists, so keep them few."""
    book = _runs(); why = book and book.room('Blender')
    if why: book.event('Blender', 'space', op='render'); raise SystemExit(why)
    s = bpy.context.scene; r = s.render; w = r.resolution_x; k = scale or ((540 if preview else 1440) / w); n = samples or (32 if preview else 52)
    if preview and n > 4 and os.environ.get('LUX_PEEK') != 'big': k, n = min(k, PEEK['width'] / w), min(n, PEEK['samples'])      # خريطة العمق (٤ عيّنات) لا تُقيَّد
    if not preview and os.environ.get('LUX_SPP') != 'full': n = min(n, FINAL['samples'])      # قيس ٢٠٢٦-١٢-٢٤ على ماء وبلاط، وأكريليك ومعدن: ٩ عيّنات مقابل ٦٤ فرقها ٠٫٧٥ درجة من ٢٥٥ ولا يُرى، وثلث الوقت يعود
    r.resolution_percentage = round(k * 100); s.cycles.samples = n
    s.cycles.adaptive_threshold = .05 if preview else .018; r.threads_mode = 'FIXED'; r.threads = threads; r.filepath = os.path.abspath(path); s.cycles.use_guiding = False
    t0 = time.time(); light = r.resolution_x * k <= 560 and n <= PEEK['samples']      # ثوانٍ معدودة: مسار ثانٍ، فلا تنتظر دقائق وراء تصيير نهائي (قيس: ١٤٤ إلى ٢٦٧ ث انتظاراً لسبع ثوانٍ)
    with open(os.path.join(HERE, ('render.' + (os.environ.get('LUX_LANE') or ('pack' if os.path.basename(sys.argv[0] if sys.argv else '').startswith('pk') else 'depth' if 'final' in sys.argv else 'peek')) + '.lock') if light else 'render.lock'), 'w') as f:      # LUX_LANE: مسار ثالث لعمل ينتظره الجميع. وخريطة عمق النهائي بمسارها: كانت تنتظر المعاينات ٢٠٠ ث لعشر ثوانٍ وتحبس عاملها (٢٥ ديسمبر)
        fcntl.flock(f, fcntl.LOCK_EX); t1 = time.time(); _front(-4 if light else -6); so = os.dup(1); null = os.open(os.devnull, os.O_WRONLY); os.dup2(null, 1)
        try: bpy.ops.render.render(write_still=True)
        finally: os.dup2(so, 1); os.close(so); os.close(null); _front(0)
    if book: book.event('Blender', seconds=time.time() - t1, op='preview' if preview else 'final')
    print(f'{path} · {r.resolution_x * r.resolution_percentage // 100}px · {s.cycles.samples} spp · waited {t1 - t0:.0f}s · rendered {time.time() - t1:.0f}s', flush=True)
