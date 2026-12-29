"""Build the editable Xiliandao beacon project in the current Pro checkout.

Run in a clean background instance of Blender. See references/liandao-positions.md.
X is to starboard looking ashore, Y runs up the first leg, and Z is metres above
the observed sea surface. The WebGL view uses the identical local origin.
"""
from collections import defaultdict
from hashlib import sha256
import json
from math import atan2, cos, pi, radians, sin, tan
from pathlib import Path
import plistlib
from random import Random
import subprocess
import sys

import bpy
import bmesh
from mathutils import Vector, Euler

SCRIPTS = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPTS))
import liandao_tower
import liandao_village
import liandao_quay

REPO = SCRIPTS.parents[2]
SOURCE = SCRIPTS.parent / 'scenes' / 'liandao.blend'
STAMP = REPO / '.local-data/space/liandao-generated.sha256'
SITE = json.loads((REPO / 'core/packages/client/app/[lang]/space/atlas/liandao.json').read_text())
A = radians(SITE['turn'])
BEND = SITE['first']
END = BEND + SITE['second']
DECK = SITE['deck']
R = 5.54
rng = Random(11942843)


def verify_location():
    if not bpy.app.background or bpy.data.filepath:
        raise RuntimeError('Start a fresh Blender process with --background --factory-startup')
    expected = Path.home() / 'Developer/cuberoot.me/design/space/scenes'
    if SOURCE.parent != expected or SOURCE.resolve() != SOURCE or SOURCE.is_symlink():
        raise RuntimeError('The Space source must be in the local checkout on the Pro')
    machine = subprocess.check_output(['system_profiler', 'SPHardwareDataType', '-json'])
    machine = json.loads(machine)['SPHardwareDataType'][0]['machine_name']
    volume = subprocess.check_output(['df', str(SOURCE.parent)], text=True).splitlines()[-1].split()[0]
    disk = plistlib.loads(subprocess.check_output(['diskutil', 'info', '-plist', volume]))
    if machine != 'MacBook Pro' or not disk.get('Internal'):
        raise RuntimeError('Use the internal drive on the MacBook Pro')
    if SOURCE.exists() and (not STAMP.exists() or sha256(SOURCE.read_bytes()).hexdigest() != STAMP.read_text().strip()):
        raise RuntimeError('The editable Liandao file has changed by hand. Preserve those edits.')


def make_material(key, tint, roughness=.81, metallic=0):
    m = bpy.data.materials.new('Liandao.' + key)
    m.use_nodes = True
    shader = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    m.diffuse_color = shader.inputs['Base Color'].default_value = (*liandao_tower._linear(tint), 1)
    m.roughness = shader.inputs['Roughness'].default_value = roughness
    m.metallic = shader.inputs['Metallic'].default_value = metallic
    return m


def add_collection(parent, name):
    c = bpy.data.collections.new(name)
    parent.children.link(c)
    return c


def link(parent, name, data):
    obj = bpy.data.objects.new(name, data)
    parent.objects.link(obj)
    return obj


class Batch:
    def __init__(self):
        self.v = []
        self.f = []

    def face(self, *points):
        i = len(self.v)
        self.v.extend(points)
        self.f.append(tuple(range(i, i + len(points))))

    def beam(self, a, b, width, height=None):
        a, b = Vector(a), Vector(b)
        d = (b - a).normalized()
        n = d.cross(Vector((0, 0, 1)) if abs(d.z) < .93 else Vector((1, 0, 0))).normalized()
        t = d.cross(n)
        h, w = (height or width) * .5, width * .5
        ring = [-n * w - t * h, n * w - t * h, n * w + t * h, -n * w + t * h]
        self.face(*(a + r for r in reversed(ring)))
        self.face(*(b + r for r in ring))
        for r, s in zip(ring, ring[1:] + ring[:1]):
            self.face(a + r, a + s, b + s, b + r)

    def mesh(self, mat):
        geo = bpy.data.meshes.new(mat.name)
        geo.from_pydata(self.v, [], self.f)
        geo.materials.append(mat)
        geo.update()
        return geo


def at(d, x, z):
    """Chainage and signed offset, including the bisector at the bend."""
    if d == BEND:
        return x, BEND - x * tan(A / 2), z
    if d < BEND:
        return x, d, z
    return (x * cos(A) + (d - BEND) * sin(A),
            BEND - x * sin(A) + (d - BEND) * cos(A), z)


def ramp(a, b, d):
    k = max(0, min(1, (d - a) / (b - a)))
    return k * k * (3 - 2 * k)


def level(d):
    return DECK + (4.30 - DECK) * ramp(60, 294, d)


def curb(d):
    return R - (R - 3.50) * ramp(10, 23, d)


def extent(d, sign):
    return SITE['head'] + ((SITE['outside'] if sign < 0 else SITE['inside']) - SITE['head']) * ramp(2, 34, d)


# Split surfaces at the exact road joints and at the mitre of the two legs.
def road():
    out = defaultdict(Batch)
    top, joints, breakwall, rim = 'Deck', 'Joints', 'Seawall', 'Coping'
    slopes, sill, chalk, rail = 'Backing', 'Scour', 'Panels', 'Rails'
    # Ten-metre vehicle access openings alongside the landing apron.
    gates = {BEND + start for start in (105, 260, 465, 650)}
    line = [0, 2, 5, 8, 10, 12, 14, 16, 18, 20, 23, 26, 30, 34]
    line += list(range(40, BEND - 8, 5)) + [BEND] + list(range(BEND + 10, END, 5)) + [END]
    for d, e in zip(line, line[1:]):
        def span(material, a, b):
            out[material].face(a(d), b(d), b(e), a(e))

        def edge(s, dx, h):
            return lambda q: at(q, s * (curb(q) + dx), level(q) + h)

        def slope(s, x, z):
            return lambda q: at(q, s * (curb(q) + (extent(q, s) - curb(q)) * x),
                                level(q) * (1 - z) - z * .84)

        span(top, edge(-1, -.02, 0), edge(1, -.02, 0))
        if d > 0:
            out[joints].beam(at(d, -curb(d) + .24, level(d) + .001),
                             at(d, curb(d) - .24, level(d) + .001), .023, .003)
        for s in (-1, 1):
            def side(m, a, b):
                span(m, a, b) if s == 1 else span(m, b, a)
            # Low inner coping, winter-storm wall on the sea side.
            gate = s > 0 and (d in gates or d - 5 in gates)
            h = .001 if gate else .98 if s < 0 or d < 18 else .13
            exterior = 'OuterRed' if d < 16 else breakwall
            side(breakwall, edge(s, -.32, -.025), edge(s, -.32, h))
            side(rim, edge(s, -.32, h), edge(s, 0, h))
            side(exterior, edge(s, 0, h), edge(s, 0, -1.02))
            if d == 16 and s == 1:
                out[rim].beam(edge(s, -.16, 0)(e), edge(s, -.16, .98)(e), .32)
            if d >= 23 and s == 1:
                # Pale grouted inner slope, apron seams and waterline rubble.
                side(chalk, edge(s, 0, -.16), slope(s, .65, .64))
                side('Toe', slope(s, .65, .64), slope(s, .83, .68))
                side(sill, slope(s, .83, .68), slope(s, 1, 1))
                out['Expansion'].beam(edge(s, 0, -.14)(d), slope(s, .65, .64)(d), .047, .037)
                if d == 23:
                    out[slopes].face(edge(s, 0, -.16)(d), slope(s, .65, .64)(d),
                                     slope(s, .83, .68)(d), slope(s, 1, 1)(d), edge(s, 0, -8.1)(d))
            else:
                side(slopes, edge(s, -.08, -.93), slope(s, 1, 1))
            # A long thin steel handrail catches highlights along the ramp.
            if s > 0 and d >= 18 and not gate:
                for z in (.48, .90):
                    out[rail].beam(edge(s, -.225, z)(d), edge(s, -.225, z)(e), .052)
                for f in ((0, .5, 1) if e in gates else (0, .5)):
                    p = Vector(edge(s, -.225, .13)(d)).lerp(Vector(edge(s, -.225, .13)(e)), f)
                    out[rail].beam(p, p + Vector((0, 0, .795)), .062)
            if s < 0 and d >= 20:
                out[joints].beam(edge(s, -.77, .009)(d), edge(s, -.77, .009)(e), .037, .01)
    def arc(a, r, h):
        return r * sin(a), -r * cos(a), DECK + h
    for i in range(96):
        a, b = pi * (i / 96 - .5), pi * ((i + 1) / 96 - .5)
        out[top].face((0, 0, DECK), arc(a, R, 0), arc(b, R, 0))
        for m, (r1, h1), (r2, h2) in [
            (breakwall, (R - .32, -.02), (R - .32, .98)),
            (rim, (R - .32, .98), (R + .03, .98)),
            ('OuterRed', (R + .03, .98), (R, -.96)),
            (slopes, (R - .01, -.92), (SITE['head'], -DECK - .84))]:
            out[m].face(arc(a, r1, h1), arc(a, r2, h2), arc(b, r2, h2), arc(b, r1, h1))
    # Small gates leading away from the light.
    for x in (-2.45, 2.45):
        out[rail].beam((x, 12, DECK), (x, 12, DECK + 1.07), .105)
        for j in range(3):
            out['Safety'].beam((x, 12, DECK + j * .30 + .13), (x, 12, DECK + j * .30 + .27), .11)
    for x in (-4.49, -3.43, 3.43, 4.49):
        for j in range(6):
            out['Safety' if j % 2 else 'OuterRed'].beam(
                (x - .49, 12, DECK + .20 + j * .112), (x + .49, 12, DECK + .20 + j * .112), .24, .117)
        for k in (-.36, .36):
            out[joints].beam((x + k, 11.73, DECK + .088), (x + k, 12.27, DECK + .088), .145, .176)
    return out

# Three crossing beams form the twisted H of a Chinese armour unit. Build
# the chamfer only once per pigment, then share its mesh across all placements.
PALETTE = [
    ('Vermilion', 'fa332b'), ('Lemon', 'ffd739'), ('Mint', '39c785'),
    ('Lagoon', '3fd6ae'), ('Azure', '31b5f0'), ('Blue', '4bbaff'),
    ('Pink', 'fa97c3'), ('Shell', 'd5b9ac'), ('Basalt', '49403c'),
    ('Slate', '423d39'), ('Barnacles', '655e53'), ('Lichen', '44432c'),
    ('Kelp', '353926'), ('Rust', '5b4637'), ('Wet', '3c332e')]


def armour_unit(mat, detailed):
    b = Batch()
    b.beam((-.6, 0, 0), (.6, 0, 0), .57)
    twist = .53
    for sign in (-1, 1):
        b.beam((sign * .46, -.71, -sign * twist), (sign * .46, .71, sign * twist), .565)
    geo = b.mesh(mat)
    if detailed:
        bm = bmesh.new()
        bm.from_mesh(geo)
        bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=.0001)
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=.025, segments=1, affect='EDGES')
        bm.to_mesh(geo)
        bm.free()
        geo.update()
    return geo


def armour(parent):
    mats = [make_material('Armour.' + key, tint, .79 if i < 11 else .48) for i, (key, tint) in enumerate(PALETTE)]
    meshes = {}

    def place(index, pos, rotation, scale, detailed):
        key = (index, detailed)
        if key not in meshes:
            meshes[key] = armour_unit(mats[index], detailed)
        ob = link(parent, PALETTE[index][0], meshes[key])
        ob.location = pos
        ob.rotation_euler = rotation
        ob.scale = tuple(scale * rng.uniform(.974, 1.026) for _ in range(3))

    def color(row, d, u, land=False):
        if row < 8 and d < 13.45 + row * .15:
            return row
        if land:
            return rng.choice([9, 10, 10, 10, 13])
        if u < .585:
            return rng.choice([10, 10, 8]) if d > 15 else 8
        if u < .755:
            return rng.choice([8, 9, 9, 10])
        if u < .905:
            return rng.choice([11, 11, 12, 12, 9])
        return rng.choice([14, 14, 13, 13, 8])

    def near(row, x, y, azimuth, u, d):
        # The cross pieces stand proud of the core and drop into the space
        # in the row below them. Keep the first paint bands close to level.
        noise = .072 + .55 * (u ** 3)
        z = level(d) + .39 - (level(d) + .81) * (u ** 1.23)
        r = rng.uniform
        ang = Euler((.39 + r(-noise, noise), .27 + r(-noise, noise),
                     azimuth + .35 + r(-noise, noise)))
        place(color(row, d, u), (x + r(-noise, noise), y + r(-noise, noise), z + r(-noise, noise)),
              ang, 1.01, True)

    rows = 14
    for row in range(rows):
        u = (row + .575) / rows
        r = R + (SITE['head'] - R) * u
        n = round(pi * r / 1.377)
        for i in range(n):
            a = pi * ((i + .28 + .41 * (row % 2)) / n - .5)
            near(row, r * sin(a), -r * cos(a), a, u, 0)
        for sign in (-1, 1):
            for i in range(20 if sign < 0 else 17):
                d = (i + .34 + .31 * ((row + sign) % 2)) * 1.38
                reach = extent(d, sign)
                if sign > 0 and d > 14:
                    reach += 1.17 * ramp(14, 23, d)
                x = sign * (curb(d) + (reach - curb(d)) * u)
                near(row, x, d, sign * pi / 2, u, d)

    # Use low-poly castings further up the dyke.
    # At the mitre the start and end are trimmed by the offset, so no opening
    # appears between the two banks when seen from above.
    for sign in (-1, 1):
        outer = sign < 0
        for row in range(9 if outer else 2):
            u = (row + .5) / 9 if outer else .88 + row * .08
            size = 1.40 if outer else .92
            begin = 27.65 if outer else 23.17
            x = sign * (3.5 + ((SITE['outside'] if outer else SITE['inside']) - 3.5) * u)
            offset = x * tan(A / 2)
            for leg, first, last in [(0, begin, BEND - offset), (1, BEND + offset, END if outer else BEND + 90)]:
                count = max(1, round((last - first) / (size * 1.395)))
                for i in range(count):
                    d = first + (i + .48) * (last - first) / count
                    h = level(d)
                    z = h - (h + .36) * u + rng.uniform(-.18, .18)
                    if not outer:
                        z += .60
                    ax = x + rng.uniform(-.19, .19)
                    if leg == 0:
                        pos = ax, d, z
                    else:
                        pos = ax * cos(A) + (d - BEND) * sin(A), BEND - ax * sin(A) + (d - BEND) * cos(A), z
                    tilt = rng.uniform(-.22, .22)
                    place(color(30, d, u, not outer), pos, (.30 + tilt, -.26, sign * pi / 2 - leg * A + tilt),
                          size, False)


def preview(scene):
    p = add_collection(scene.collection, 'PREVIEW')
    light = bpy.data.lights.new('Coast sunlight', 'SUN')
    light.energy, light.angle = 3.95, .029
    sun = link(p, 'Day', light)
    sun.location = 95, -95, 148
    sun.rotation_euler = (-sun.location).to_track_quat('-Z', 'Y').to_euler()
    world = bpy.data.worlds.new('Coastal light')
    world.use_nodes = True
    world.node_tree.nodes.get('Background').inputs['Color'].default_value = (.49, .69, .98, 1)
    scene.world = world
    patch = Batch()
    patch.face((-10000, -10000, 0), (10000, -10000, 0), (10000, 10000, 0), (-10000, 10000, 0))
    link(p, 'Tide datum | replacement in browser', patch.mesh(make_material('SeaPreview', '324b5e', .365, .16)))
    cam = bpy.data.cameras.new('Photographic match')
    cam.lens, cam.sensor_width = SITE['focalLength'], 36
    cam.clip_end = 16000
    obj = link(p, 'Liandao | Photo', cam)
    convert = lambda x: Vector((x[0], -x[2], x[1]))
    obj.location = convert(SITE['eye'])
    obj.rotation_euler = (convert(SITE['target']) - obj.location).to_track_quat('-Z', 'Y').to_euler()
    scene.camera = obj
    scene.render.resolution_x, scene.render.resolution_y = 1920, 1280
    scene.render.resolution_percentage = 100
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                space = area.spaces.active
                space.region_3d.view_perspective = 'CAMERA'
                space.camera = obj
                space.clip_end = 16000
                space.overlay.show_overlays = False
                space.shading.color_type = 'MATERIAL'
                space.shading.show_cavity = True


def build():
    verify_location()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene['space_asset'], scene['space_schema'], scene['space_contract'] = 'liandao', 1, 2
    scene['georeference'] = json.dumps(SITE, sort_keys=True)
    scene.unit_settings.system = 'METRIC'
    tower = liandao_tower.build()
    for part in tower.objects:
        part.location.z = DECK
        part.scale = (1.058, 1.058, SITE['tower'] / 12.7)
    liandao_village.build(*at(END, 0, 0)[:2], A)
    liandao_quay.build(A)
    deck = add_collection(scene.collection, 'Liandao | Breakwater')
    shades = {'Deck': 'b1a79e', 'Joints': '655e5a', 'Seawall': 'ebe5dc', 'Coping': 'f4ede7',
              'OuterRed': 'c73831', 'Backing': '292625', 'Scour': '62514a', 'Panels': 'd9c9bf',
              'Toe': '978575', 'Rails': '537486', 'Expansion': '978c85', 'Safety': 'f7b22e'}
    for key, part in road().items():
        link(deck, 'Pier | ' + key, part.mesh(make_material('Pier.' + key, shades[key])))
    armour(add_collection(scene.collection, 'Liandao | Armour'))
    art = add_collection(scene.collection, 'AUTHORING')
    for child in list(scene.collection.children):
        if child != art:
            art.children.link(child)
            scene.collection.children.unlink(child)
    # Blender only combines GPU instances that share an actual object parent.
    # Keep individual castings editable and preserve culling by grouping by reach.
    groups = {}
    for obj in list(scene.objects):
        if obj.type != 'MESH':
            continue
        obj['space_export'] = True
        if obj.data.users > 1 and obj.parent is None:
            reach = 0 if obj.location.y < 35 else 1 if obj.location.y < BEND else 2
            key = obj.data.name, reach
            if key not in groups:
                holder = link(obj.users_collection[0], obj.data.name + ' | ' + str(reach), None)
                holder['space_export'] = True
                groups[key] = holder
            obj.parent = groups[key]
    preview(scene)
    bpy.context.view_layer.update()
    print('LIANDAO | objects', len(scene.objects), 'unique meshes', len(bpy.data.meshes), flush=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE), compress=True)
    STAMP.parent.mkdir(exist_ok=True, parents=True)
    STAMP.write_text(sha256(SOURCE.read_bytes()).hexdigest() + '\n')


if __name__ == '__main__':
    build()
