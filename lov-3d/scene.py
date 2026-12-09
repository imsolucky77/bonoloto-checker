"""LŌV Ferments — 3D test still: the four kombucha cans, the scoby jar and a LŌV glass on a concrete counter, shelves of
ferments blurred behind. Everything is modelled in code (bpy 5.3, Cycles CPU).
Run: python scene.py [--preview] [--out out/still.png] [--frame N]"""
import bpy, bmesh, math, os, sys
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
ARGS = sys.argv[1:]
PREVIEW = '--preview' in ARGS
OUT = ARGS[ARGS.index('--out') + 1] if '--out' in ARGS else os.path.join(HERE, 'out', 'still.png')

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ---------------- helpers ----------------
def lathe(name, prof, steps=128, smooth=True):
    """prof = [(r, z), ...] spun around Z."""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    vs = [bm.verts.new((r, 0, z)) for r, z in prof]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=math.tau, steps=steps, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob)
    if smooth:
        for p in me.polygons: p.use_smooth = True
        me.set_sharp_from_angle(angle=math.radians(35))
    return ob
def mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; return m, m.node_tree.nodes, m.node_tree.links
def bsdf_of(nodes): return nodes['Principled BSDF']
def face_cam(ob, cam_xy):
    dx, dy = cam_xy[0] - ob.location.x, cam_xy[1] - ob.location.y
    ob.rotation_euler.z = math.atan2(dx, -dy)
def around_u(nodes, links):
    """u = .5 + atan2(x, -y) / tau (front of the object faces -Y), v = z (object space)."""
    tc = nodes.new('ShaderNodeTexCoord'); sp = nodes.new('ShaderNodeSeparateXYZ'); links.new(tc.outputs['Object'], sp.inputs[0])
    ny = nodes.new('ShaderNodeMath'); ny.operation = 'MULTIPLY'; ny.inputs[1].default_value = -1; links.new(sp.outputs['Y'], ny.inputs[0])
    at = nodes.new('ShaderNodeMath'); at.operation = 'ARCTAN2'; links.new(sp.outputs['X'], at.inputs[0]); links.new(ny.outputs[0], at.inputs[1])
    u = nodes.new('ShaderNodeMath'); u.operation = 'MULTIPLY_ADD'; u.inputs[1].default_value = 1 / math.tau; u.inputs[2].default_value = .5; links.new(at.outputs[0], u.inputs[0])
    return u.outputs[0], sp.outputs['Z']
def map_v(nodes, links, z, z0, z1):
    mr = nodes.new('ShaderNodeMapRange'); mr.clamp = False; links.new(z, mr.inputs['Value'])
    mr.inputs['From Min'].default_value = z0; mr.inputs['From Max'].default_value = z1; return mr.outputs['Result']
def img_node(nodes, path, ext='EXTEND'):
    n = nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(path); n.extension = ext; n.interpolation = 'Cubic'; return n
def uv_vec(nodes, links, u, v):
    c = nodes.new('ShaderNodeCombineXYZ'); links.new(u, c.inputs['X']); links.new(v, c.inputs['Y']); return c.outputs[0]

# ---------------- materials ----------------
def can_material(key):
    m, N, L = mat('can_' + key); b = bsdf_of(N)
    u, z = around_u(N, L); Z0, Z1 = .0125, .1115
    v = map_v(N, L, z, Z0, Z1)
    im = img_node(N, os.path.join(HERE, 'tex', f'can_{key}.png'), 'REPEAT'); L.new(uv_vec(N, L, u, v), im.inputs['Vector'])
    # label mask: 1 between Z0 and Z1
    m0 = N.new('ShaderNodeMath'); m0.operation = 'GREATER_THAN'; m0.inputs[1].default_value = Z0; L.new(z, m0.inputs[0])
    m1 = N.new('ShaderNodeMath'); m1.operation = 'LESS_THAN'; m1.inputs[1].default_value = Z1; L.new(z, m1.inputs[0])
    mask = N.new('ShaderNodeMath'); mask.operation = 'MULTIPLY'; L.new(m0.outputs[0], mask.inputs[0]); L.new(m1.outputs[0], mask.inputs[1])
    col = N.new('ShaderNodeMix'); col.data_type = 'RGBA'; L.new(mask.outputs[0], col.inputs['Factor']); col.inputs['A'].default_value = (.78, .79, .8, 1); L.new(im.outputs['Color'], col.inputs['B'])
    L.new(col.outputs['Result'], b.inputs['Base Color'])
    for inp, a, bb in (('Metallic', 1.0, .05), ('Roughness', .18, .42)):
        mx = N.new('ShaderNodeMix'); mx.data_type = 'FLOAT'; L.new(mask.outputs[0], mx.inputs['Factor']); mx.inputs['A'].default_value = a; mx.inputs['B'].default_value = bb; L.new(mx.outputs['Result'], b.inputs[inp])
    b.inputs['Coat Weight'].default_value = .25; b.inputs['Coat Roughness'].default_value = .2
    return m
def shadow_pass(N, L, tint=(1, 1, 1)):
    """Let light rays through glass/liquid (shadow-ray trick) so what sits inside the jar is lit without caustics."""
    out = N['Material Output']; surf = out.inputs['Surface'].links[0].from_socket
    lp = N.new('ShaderNodeLightPath'); tr = N.new('ShaderNodeBsdfTransparent'); tr.inputs['Color'].default_value = (*tint, 1)
    mx = N.new('ShaderNodeMixShader'); L.new(lp.outputs['Is Shadow Ray'], mx.inputs['Fac']); L.new(surf, mx.inputs[1]); L.new(tr.outputs[0], mx.inputs[2])
    L.new(mx.outputs[0], out.inputs['Surface'])
def glass_material(name='glass', rough=.0):
    m, N, L = mat(name); b = bsdf_of(N)
    b.inputs['Base Color'].default_value = (1, 1, 1, 1); b.inputs['Transmission Weight'].default_value = 1; b.inputs['Roughness'].default_value = rough; b.inputs['IOR'].default_value = 1.5
    shadow_pass(N, L, (.92, .94, .93))
    return m
def liquid_material(name, col, absorb, dens):
    m, N, L = mat(name); b = bsdf_of(N)
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Transmission Weight'].default_value = 1; b.inputs['Roughness'].default_value = 0; b.inputs['IOR'].default_value = 1.33
    va = N.new('ShaderNodeVolumeAbsorption'); va.inputs['Color'].default_value = (*absorb, 1); va.inputs['Density'].default_value = dens
    L.new(va.outputs[0], N['Material Output'].inputs['Volume'])
    shadow_pass(N, L, col)
    return m
def scoby_material():
    m, N, L = mat('scoby'); b = bsdf_of(N)
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 90; nz.inputs['Detail'].default_value = 6
    ramp = N.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = (.78, .58, .36, 1); ramp.color_ramp.elements[1].color = (.95, .84, .66, 1)
    L.new(nz.outputs['Fac'], ramp.inputs[0]); L.new(ramp.outputs[0], b.inputs['Base Color'])
    b.inputs['Subsurface Weight'].default_value = 1; b.inputs['Subsurface Radius'].default_value = (1, .55, .25); b.inputs['Subsurface Scale'].default_value = .006
    b.inputs['Roughness'].default_value = .4
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .25; L.new(nz.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m
def simple(name, col, rough=.5, metal=0., spec=.5):
    m, N, L = mat(name); b = bsdf_of(N); b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m

# ---------------- the counter, wall, shelves ----------------
bpy.ops.mesh.primitive_plane_add(size=4, location=(0, .8, 0)); counter = bpy.context.object; counter.name = 'counter'
cm, N, L = mat('concrete'); b = bsdf_of(N)
nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 60; nz.inputs['Detail'].default_value = 10; nz.inputs['Roughness'].default_value = .65
ramp = N.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = (.13, .125, .12, 1); ramp.color_ramp.elements[1].color = (.24, .235, .22, 1)
L.new(nz.outputs['Fac'], ramp.inputs[0]); L.new(ramp.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .62
bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .08; L.new(nz.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
counter.data.materials.append(cm)
bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 1.05, 1.5), rotation=(math.pi / 2, 0, 0)); wall = bpy.context.object
wall.data.materials.append(simple('wall', (.62, .6, .56), .9))
wood = simple('wood', (.42, .22, .10), .45)
jar_far = glass_material('glass_far', .05)
CONTENTS = [(.35, .12, .04), (.55, .33, .08), (.62, .42, .10), (.22, .08, .03), (.75, .55, .18), (.45, .2, .06)]
for zi, (zsh, xs) in enumerate([(.34, (-.75, .05)), (.80, (-.5, .45))]):
    bpy.ops.mesh.primitive_cube_add(size=1, location=((xs[0] + xs[1]) / 2, .93, zsh)); sh = bpy.context.object; sh.scale = (xs[1] - xs[0], .2, .03); sh.data.materials.append(wood)
    x = xs[0] + .06; k = 0
    while x < xs[1] - .05:
        r = .045 + .03 * ((k * 7 + zi * 3) % 3) / 2; h = .16 + .1 * ((k * 5 + zi) % 4) / 3
        jar = lathe(f'shelfjar{zi}{k}', [(0, 0), (r, 0), (r, h), (r * .8, h + .015), (r * .8, h + .04), (0, h + .04)], steps=48)
        jar.location = (x + r, .9, zsh + .015); jar.data.materials.append(simple(f'cont{zi}{k}', CONTENTS[(k + zi) % 6], .15))
        lid = lathe(f'lid{zi}{k}', [(0, h + .04), (r * .82, h + .04), (r * .82, h + .06), (0, h + .06)], steps=48); lid.location = jar.location; lid.data.materials.append(simple('gold', (.8, .62, .3), .3, 1.))
        x += 2 * r + .03; k += 1

# ---------------- camera ----------------
cam_d = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (.0, -.9, .15); target = Vector((0, .06, .105))
cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam_d.lens = 56; cam_d.sensor_fit = 'VERTICAL'; cam_d.sensor_height = 30
cam_d.dof.use_dof = True; cam_d.dof.aperture_fstop = 2.2; cam_d.dof.focus_distance = (Vector((0, .02, .08)) - cam.location).length
CAM_XY = (cam.location.x, cam.location.y)

# ---------------- the cans ----------------
CAN = [(.0, 0), (.026, 0), (.031, .003), (.0332, .011), (.0332, .111), (.0295, .1185), (.0276, .1215), (.0281, .1228), (.0270, .1232), (.0262, .1195), (0, .1195)]
CAN_IN = [(0, .0045), (.022, .0045), (.026, 0)]
positions = {'baya': (-.155, .02), 'clara': (-.105, .16), 'sunny': (.125, .19), 'tropical': (.16, .035)}
for key, (x, y) in positions.items():
    ob = lathe('can_' + key, CAN + [], steps=160); ob.location = (x, y, 0)
    ob.data.materials.append(can_material(key)); face_cam(ob, CAM_XY); ob.rotation_euler.z += {'baya': .1, 'clara': -.05, 'sunny': .08, 'tropical': -.1}[key]
    tab = lathe('tab_' + key, [(0, .1196), (.009, .1196), (.009, .1203), (0, .1203)], steps=24); tab.location = (x + .008, y, 0); tab.data.materials.append(simple('alu', (.8, .8, .82), .2, 1.))

# ---------------- the scoby jar ----------------
JX, JY = .035, .1
outer = [(0, 0), (.054, 0), (.0585, .006), (.0590, .160), (.0545, .171), (.0505, .176), (.0512, .179), (.0505, .182), (.0512, .185), (.0505, .188), (.0508, .192), (.0478, .192), (.0478, .176), (.0560, .162), (.0560, .010), (.050, .0065), (0, .0065)]
jar = lathe('jar', outer, steps=128); jar.location = (JX, JY, 0); jar.data.materials.append(glass_material())
liq = lathe('jar_tea', [(0, .0068), (.0498, .0068), (.0556, .011), (.0557, .148), (0, .148)], steps=96); liq.location = (JX, JY, 0)
liq.data.materials.append(liquid_material('tea', (1, .86, .6), (.96, .72, .32), 30))
smat = scoby_material()
import random; random.seed(5)
for i in range(12):   # the stacked scoby layers: parallel discs that settle flatter towards the top (no overlaps -> clean refraction)
    z = .050 + i * .0074; tilt = .16 - i * .009; th = .0040 + random.uniform(0, .0012)
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=.0468 - .0015 * (i % 3 == 1), depth=th, location=(JX, JY, z), rotation=(tilt * .3, tilt, random.uniform(0, 6)))
    d = bpy.context.object; d.name = f'scoby{i}'; d.data.materials.append(smat)
    bv = d.modifiers.new('bev', 'BEVEL'); bv.width = .0016; bv.segments = 3
    sub = d.modifiers.new('sub', 'SUBSURF'); sub.levels = 1; sub.render_levels = 2
    tx = bpy.data.textures.new(f'sc{i}', 'CLOUDS'); tx.noise_scale = .015
    dp = d.modifiers.new('disp', 'DISPLACE'); dp.texture = tx; dp.strength = .0008; dp.mid_level = .5
    for p in d.data.polygons: p.use_smooth = True

# ---------------- the LŌV glass ----------------
GX, GY = -.045, -.06
tumbler = [(0, 0), (.0318, 0), (.0330, .003), (.0362, .088), (.0344, .088), (.0316, .007), (0, .007)]
g = lathe('tumbler', tumbler, steps=128); g.location = (GX, GY, 0); g.data.materials.append(glass_material('glass2'))
gl = lathe('tumbler_kombucha', [(0, .0073), (.0314, .0073), (.0336, .066), (0, .066)], steps=96); gl.location = (GX, GY, 0)
gl.data.materials.append(liquid_material('kombucha', (.98, .86, .5), (.95, .78, .35), 6))
dec = lathe('decal', [(.03475, .028), (.03595, .072)], steps=128); dec.location = (GX, GY, 0); face_cam(dec, CAM_XY)
dm, N, L = mat('decal'); b = bsdf_of(N); u, z = around_u(N, L); v = map_v(N, L, z, .028, .072)
im = img_node(N, os.path.join(HERE, 'tex', 'glass_decal.png'), 'CLIP'); L.new(uv_vec(N, L, u, v), im.inputs['Vector'])
b.inputs['Base Color'].default_value = (.03, .03, .035, 1); b.inputs['Roughness'].default_value = .5
tr = N.new('ShaderNodeBsdfTransparent'); mix = N.new('ShaderNodeMixShader'); L.new(im.outputs['Alpha'], mix.inputs['Fac']); L.new(tr.outputs[0], mix.inputs[1]); L.new(b.outputs[0], mix.inputs[2])
L.new(mix.outputs[0], N['Material Output'].inputs['Surface']); dec.data.materials.append(dm)

# ---------------- light ----------------
def area(name, loc, size, energy, col=(1, 1, 1), look=(0, .05, .1), shape='RECTANGLE', sy=None):
    ld = bpy.data.lights.new(name, 'AREA'); ld.energy = energy; ld.size = size; ld.color = col; ld.shape = shape
    if sy: ld.size_y = sy
    ob = bpy.data.objects.new(name, ld); sc.collection.objects.link(ob); ob.location = loc
    ob.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return ob
area('window', (-1.3, .25, .75), 1.4, 260, (1, .97, .92), sy=1.0)
area('fill', (.9, -1.0, .35), .9, 40, (.95, .97, 1))
area('rim', (.4, .7, .6), .5, 35, (1, .95, .88))
area('top', (0, -.1, 1.2), .8, 25)
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
bg = world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.86, .87, .88, 1); bg.inputs['Strength'].default_value = .45

# ---------------- render ----------------
r = sc.render; r.engine = 'CYCLES'; sc.cycles.device = 'CPU'
r.resolution_x, r.resolution_y = 1080, 1350; r.resolution_percentage = 40 if PREVIEW else 100
sc.cycles.samples = 24 if PREVIEW else 96; sc.cycles.use_denoising = True
sc.cycles.max_bounces = 16; sc.cycles.transmission_bounces = 14; sc.cycles.glossy_bounces = 6; sc.cycles.transparent_max_bounces = 16
sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False; sc.cycles.blur_glossy = 1.0
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = -.6
r.image_settings.file_format = 'PNG'; r.filepath = OUT
if '--blend' in ARGS: bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'out', 'lov_scene.blend'))
bpy.ops.render.render(write_still=True)
print('rendered', OUT)
