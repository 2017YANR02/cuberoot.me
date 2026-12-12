"""Blender host only. Geometry and labels come from the checked-out CubeRoot engine."""
import base64
import hashlib
import json
import math
from pathlib import Path
import random
import sys
import time

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector
import numpy as np

REQUEST = json.load(sys.stdin)
DIR = Path(REQUEST['dir'])
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 3
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 3
scene.cycles.diffuse_bounces = 1
scene.cycles.glossy_bounces = 2
scene.render.use_persistent_data = True
scene.render.resolution_x = WIDTH = 640
scene.render.resolution_y = HEIGHT = 544
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.image_settings.compression = 20
scene.view_settings.view_transform = 'Khronos PBR Neutral'
scene.world = bpy.data.worlds.new("Room")
scene.world.use_nodes = True
sky = scene.world.node_tree.nodes.get("Background")
sky.inputs['Color'].default_value = (0.94, 0.96, 1., 1.)
RIGHT_HANDED = Matrix.Rotation(math.pi / 2, 3, 'X')


def link(name, data):
    ob = bpy.data.objects.new(name, data)
    scene.collection.objects.link(ob)
    return ob


def material(name, rgb, roughness=.4):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs['Base Color'].default_value = (*rgb, 1.)
    shader.inputs['Roughness'].default_value = roughness
    return mat


def shader(mat):
    return mat.node_tree.nodes.get("Principled BSDF").inputs


# Nominal linear diffuse colours. Vary plastic dye per cube, never independently per sticker.
DYES = {
    'white': (.86, .87, .87), 'yellow': (.97, .82, .008),
    'red': (.81, .019, .027), 'orange': (.99, .18, .009),
    'blue': (.009, .124, .75), 'green': (.007, .53, .069)
}
plastic = {k: material(k, v) for k, v in DYES.items()}
dark = material('Mechanism', (.023, .03, .04))
slots = {}


def unpack(encoded, dtype, stride):
    return np.frombuffer(base64.b64decode(encoded), dtype).reshape((-1, stride))


def assemble(part):
    # Reuse each detailed mould. Attach material slots by *physical facelet index*.
    vertices = unpack(part['vertices'], '<f4', 3) / REQUEST['mold']['half']
    normals = unpack(part['normals'], '<f4', 3)
    ids = unpack(part['surfaces'], '<f4', 2)[:, 0].astype(int)
    faces = unpack(part['triangles'], '<u4', 3)
    if not np.all(ids[faces] == ids[faces[:, 0], None]):
        raise ValueError('Mixed face materials')
    surfaces, inverse = np.unique(ids[faces[:, 0]], return_inverse=True)
    mesh = bpy.data.meshes.new(part['kind'])
    mesh.from_pydata(vertices.tolist(), [], faces.tolist())
    for _ in surfaces:
        mesh.materials.append(dark)
    mesh.polygons.foreach_set('material_index', inverse.astype(np.int32))
    mesh.polygons.foreach_set('use_smooth', np.ones(len(faces), dtype=bool))
    mesh.normals_split_custom_set_from_vertices(normals.tolist())
    mesh.update()
    for i, slot in enumerate(part['slots']):
        ob = link(f"{part['kind']}-{i}", mesh)
        basis = Matrix(np.array(slot['basis']).reshape(4, 4).T[:3, :3].tolist())
        ob.rotation_mode = 'QUATERNION'
        ob.rotation_quaternion = (RIGHT_HANDED @ basis).to_quaternion()
        for j, sid in enumerate(surfaces):
            if sid >= 3:
                continue
            idx = slot['indices'][sid]
            if idx < 0 or idx in slots:
                raise ValueError('Unmapped face')
            s = ob.material_slots[j]
            s.link = 'OBJECT'
            slots[idx] = s


for piece in REQUEST['mold']['pieces']:
    assemble(piece)
bpy.ops.mesh.primitive_cube_add(size=1.55)
bpy.context.object.data.materials.append(dark)
bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -1.003))
floor = material('Table', (.2, .2, .2), .62)
bpy.context.object.data.materials.append(floor)
nodes = floor.node_tree.nodes
grain = nodes.new('ShaderNodeTexNoise')
grain.inputs['Scale'].default_value = 2.5
floor.node_tree.links.new(nodes.new('ShaderNodeTexCoord').outputs['Object'], grain.inputs[0])
mix = nodes.new('ShaderNodeMixRGB')
floor.node_tree.links.new(grain.outputs['Fac'], mix.inputs[0])
floor.node_tree.links.new(mix.outputs[0], shader(floor)['Base Color'])

camera = link('Perspective', bpy.data.cameras.new('Lens'))
scene.camera = camera
camera.data.sensor_width = 36
lamps = [link(name, bpy.data.lights.new(name, 'AREA')) for name in ('Key', 'Fill')]
neutral, amber, blue = (1., .97, .93), (1., .56, .27), (.54, .78, 1.0)
# Sky radiance, then two physical emitters (position, width, watts, linear tint).
lights = {
    'soft': (.42, ((2, -4, 6), 5, 470, neutral), ((4, 2, 3), 4, 150, neutral)),
    'warm': (.21, ((1, -4, 5), 4, 535, amber), ((4, 2, 3), 3, 150, amber)),
    'cool': (.24, ((2, -4, 6), 4, 520, blue), ((4, 2, 3), 4, 165, blue)),
    'split': (.16, ((-2, -4, 3), 3, 380, amber), ((4, 1, 3), 3, 320, blue)),
    'side': (.10, ((-3, -4, 4), 2, 640, neutral), ((4, 2, 1), 2, 25, neutral)),
    'gloss': (.36, ((2, -3, 6), 4, 350, neutral), (None, 2, 190, neutral)),
    'back': (.11, ((-3, 4, 4), 3, 790, blue), ((2, -2, 3), 3, 56, amber)),
    'dim': (.065, ((1, -4, 6), 3, 97, neutral), ((4, 2, 3), 3, 24, neutral)),
}
# Project corners directly from world coordinates, independently of the image detector.
corners = [(-1, 1, 1), (-1, -1, 1), (1, -1, 1), (1, 1, 1),
           (-1, -1, -1), (1, -1, -1), (1, 1, -1)]


def pixel(p):
    q = world_to_camera_view(scene, camera, Vector(p))
    return {'x': q.x * WIDTH - .5, 'y': (1 - q.y) * HEIGHT - .5}


def configure(row):
    rng = random.Random(row['seed'])
    if len(slots) != len(row['colors']):
        raise ValueError('Wrong sticker count')
    for index, color in enumerate(row['colors']):
        slots[index].material = plastic[color]
    yaw = math.radians(rng.uniform(31, 59))
    tilt = math.radians(rng.uniform(24, 43))
    distance = rng.uniform(8.5, 14)
    camera.location = Vector((math.sin(yaw)*math.cos(tilt), -math.cos(yaw)*math.cos(tilt), math.sin(tilt))) * distance
    camera.data.lens = distance * rng.uniform(5.15, 6.45)
    camera.data.shift_x, camera.data.shift_y = rng.uniform(-.07, .07), rng.uniform(-.04, .04)
    rotation = (-camera.location).to_track_quat('-Z', 'Y').to_matrix()
    camera.rotation_mode = 'QUATERNION'
    camera.rotation_quaternion = (rotation @ Matrix.Rotation(math.radians(rng.uniform(-9, 9)), 3, 'Z')).to_quaternion()
    scene.cycles.seed = row['seed'] % 100000
    roughness = rng.uniform(.14, .44)
    tint = {}
    for name, rgb in DYES.items():
        color = [min(1., v * rng.uniform(.84, 1.16)) for v in rgb]
        if name == 'white':
            color = [.88, .88, .86]
        tint[name] = color
        s = shader(plastic[name])
        s['Base Color'].default_value = (*color, 1.)
        s['Roughness'].default_value = roughness
        s['Coat Weight'].default_value = max(0, .46 - roughness)
        s['Coat Roughness'].default_value = roughness * .7
    table = rng.choice([(.12, .085, .06), (.28, .31, .35), (.04, .044, .062), (.49, .32, .18), (.65, .69, .7)])
    mix.inputs[1].default_value = (*[v*.55 for v in table], 1.)
    mix.inputs[2].default_value = (*[v*1.3 for v in table], 1.)
    sky_power, *emitters = lights[row['mode']]
    sky.inputs['Strength'].default_value = sky_power
    for lamp, (pos, width, power, tint_light) in zip(lamps, emitters):
        at = Vector((0, 0, 0))
        if pos is None:
            # Reflection of a rectangular softbox on the top face.
            at.z = 1
            reflected = (camera.location - at).normalized()
            pos = at + 4 * Vector((-reflected.x, -reflected.y, reflected.z))
        lamp.location = pos
        lamp.rotation_euler = (at - lamp.location).to_track_quat('-Z', 'Y').to_euler()
        lamp.data.size, lamp.data.color, lamp.data.energy = width, tint_light, power
    bpy.context.view_layer.update()
    projected = list(map(pixel, corners))
    if any(not (0 <= p['x'] < WIDTH and 0 <= p['y'] < HEIGHT) for p in projected):
        raise ValueError('Projection outside image ' + row['id'])
    return {'corners': projected, 'width': WIDTH, 'height': HEIGHT,
            'camera': list(camera.location), 'lens': camera.data.lens,
            'dyes': tint, 'roughness': roughness, 'table': table, 'sky': sky_power,
            'lights': [[list(l.location), l.data.size, l.data.energy, list(l.data.color)] for l in lamps]}


for row in REQUEST['rows']:
    start = time.monotonic()
    label = configure(row)
    target = DIR / 'images' / (row['id'] + '.png')
    temp = target.with_suffix('.part.png')
    scene.render.filepath = str(temp)
    bpy.ops.render.render(write_still=True)
    label.update(version=bpy.app.version_string, sha256=hashlib.sha256(temp.read_bytes()).hexdigest(),
                 seconds=round(time.monotonic()-start, 3))
    temp.replace(target)
    stamp = DIR / 'labels' / (row['id'] + '.json')
    tmp = stamp.with_suffix('.part')
    tmp.write_text(json.dumps(label))
    tmp.replace(stamp)
    print('PHOTO', row['id'], label['seconds'], flush=True)
