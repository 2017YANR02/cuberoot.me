"""Render the two 6:5 backgrounds for the personal cube archive.

Run Blender in background mode from a scratch directory with
`blender -b --factory-startup --python /path/to/render_cabinet.py`.
Encode niche.png and unlit.png as WebP for public/images/cube-archive/cabinet.
The page overlays the model, accession number and localized brass plate text.
"""
import bpy as b
from math import pi
from mathutils import Vector
import os

if not b.app.background:
    raise RuntimeError('Run this script with blender -b')
b.ops.wm.read_factory_settings(use_empty=True)
sc = b.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.samples = 20
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 4
sc.cycles.diffuse_bounces = 2
sc.render.resolution_x = 840
sc.render.resolution_y = 700
sc.render.resolution_percentage = int(os.getenv('CABINET_SCALE', '90'))
sc.render.image_settings.file_format = 'PNG'
sc.world = b.data.worlds.new('Day')
sc.world.color = (0.135, 0.128, 0.12)
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'

def mat(name, base, rough=0.41, metal=0, grain=None, light=0):
    m = b.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    new = nt.nodes.new
    link = nt.links.new
    s = nt.nodes.get('Principled BSDF')
    s.inputs['Base Color'].default_value = (*base, 1)
    s.inputs['Metallic'].default_value = metal
    s.inputs['Roughness'].default_value = rough
    if light:
        s.inputs['Emission Color'].default_value = (*base, 1)
        s.inputs['Emission Strength'].default_value = light
    if grain:
        tc = new('ShaderNodeTexCoord')
        v = new('ShaderNodeVectorMath')
        v.operation = 'MULTIPLY'
        v.inputs[1].default_value = grain
        link(tc.outputs['Object'], v.inputs[0])
        n = new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = 1
        n.inputs['Detail'].default_value = 5
        n.inputs['Roughness'].default_value = 0.62
        n.inputs['Distortion'].default_value = 0.35
        link(v.outputs[0], n.inputs[0])
        r = new('ShaderNodeValToRGB')
        for p, k, t in [(0.25, 0.19, r.color_ramp.elements[0]), (0.75, 1.45, r.color_ramp.elements[1])]:
            t.position = p
            t.color = (*(x * k for x in base), 1)
        link(n.outputs[0], r.inputs[0])
        link(r.outputs[0], s.inputs['Base Color'])
        bump = new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = 0.16
        bump.inputs['Distance'].default_value = 0.003
        link(n.outputs[0], bump.inputs['Height'])
        link(bump.outputs[0], s.inputs['Normal'])
    return m
walnut = mat('Oiled walnut', (0.155, 0.05, 0.02), 0.4, 0, (1.5, 42, 65))
upright = mat('Posts', (0.128, 0.044, 0.018), 0.4, 0, (52, 29, 1.5))
bronze = mat('Bronze', (0.47, 0.248, 0.082), 0.34, 0.86)
gold = mat('Brass', (0.78, 0.47, 0.17), 0.43, 0.62, (2, 56, 125))
black = mat('Foot', (0.026, 0.02, 0.013), 0.32, 0.38)
felt = mat('Deep green', (0.022, 0.061, 0.05), 0.86, 0, (172, 192, 156))
silk = mat('Velvet bed', (0.016, 0.027, 0.023), 0.74, 0, (256, 221, 185))
light = mat('Opal', (1, 0.68, 0.33), 0.32, 0.28, None, 6)

def finish(o, m, k):
    o.data.materials.append(m)
    if k:
        f = o.modifiers.new('Edge radius', 'BEVEL')
        f.width = k
        f.segments = 4
        f.harden_normals = True
        o.modifiers.new('Surface', 'WEIGHTED_NORMAL')
    return o

def box(loc, dim, m, k=0.007):
    b.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = b.context.object
    o.dimensions = dim
    b.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o, m, k)

def disc(loc, r, z, m, k=0.004):
    b.ops.mesh.primitive_cylinder_add(vertices=144, radius=r, depth=z, location=loc)
    return finish(b.context.object, m, k)

def lamp(kind, loc, to, power, size, col, angle=90):
    b.ops.object.light_add(type=kind, location=loc)
    source = b.context.object
    source.rotation_euler = (Vector(to) - source.location).to_track_quat('-Z', 'Y').to_euler()
    source.data.energy = power
    source.data.color = col
    if kind == 'AREA':
        source.data.shape = 'DISK'
        source.data.size = size
    else:
        source.data.shadow_soft_size = size
        source.data.spot_size = angle * pi / 180
        source.data.spot_blend = 0.97


# The camera crops the outer edges so adjacent bays share a divider.
w = 3
h = 2.5
box((0, 2.06, h / 2), (3.2, 0.085, h + 0.1), felt)
box((0, 1, 0.207), (3.1, 2, 0.414), walnut, 0.012)
box((0, 1, h + 0.136), (3.1, 2, 0.32), walnut)
for sign in (-1, 1):
    box((sign * 1.5, 1.053, 1.44), (0.102, 2.1, 2.055), upright, 0.013)
    box((sign * 1.47, 0.007, 1.44), (0.007, 0.014, 2.025), bronze, 0.002)
    box((sign * 1.425, 1.985, 1.44), (0.042, 0.068, 2.05), bronze)
for z in [0.04, 0.38]:
    box((0, -0.002, z), (3.2, 0.008, 0.011), bronze, 0.002)
box((0, -0.008, 0.207), (2.59, 0.024, 0.282), black, 0.011)
box((0, -0.027, 0.207), (2.57, 0.019, 0.268), gold, 0.009)
for x in (-1.205, 1.205):
    bolt = disc((x, -0.041, 0.209), 0.021, 0.013, bronze, 0.004)
    bolt.rotation_euler.x = pi / 2
    slot = box((x, -0.048, 0.209), (0.028, 0.005, 0.005), black, 0.001)
    slot.rotation_euler.y = x * 0.51
for z, r, depth, m in [(0.44, 0.85, 0.056, black), (0.473, 0.864, 0.018, bronze), (0.515, 0.88, 0.068, black), (0.548, 0.881, 0.009, gold), (0.561, 0.862, 0.019, silk)]:
    disc((0, 1.04, z), r, depth, m)
for z, r, depth, m in [(2.443, 0.324, 0.04, black), (2.418, 0.31, 0.015, bronze), (2.408, 0.256, 0.01, light)]:
    disc((0, 1.12, z), r, depth, m)
lamp('AREA', (0, 1.15, 2.368), (0, 1.14, 0.2), 33, 0.47, (1, 0.76, 0.52))
lamp('SPOT', (0, 0.91, 2.32), (0, 1.94, 1.48), 51, 0.23, (1, 0.78, 0.5), 98)
lamp('AREA', (-1.6, -3, 3), (0, 1.5, 1.41), 63, 3.5, (1, 0.845, 0.7))
lamp('AREA', (0.05, -2, 0.35), (0, 0.1, 0.4), 36, 3.8, (1, 0.945, 0.87))
b.ops.object.camera_add(location=(0, -5.45, 1.53))
cam = b.context.object
sc.camera = cam
cam.rotation_euler.x = pi / 2
cam.data.lens = 36 * 5.45 / w
cam.data.shift_y = (1.25 - 1.53) / w
lamp('AREA', (-2, -2, 0.4), (0, 0.1, 0.1), 12, 2.75, (1, 0.84, 0.7))
sc.render.filepath = os.path.join(os.getcwd(), 'niche.png')
b.ops.render.render(write_still=True)

# Leave the light from the room on when switching off the cabinet lamps.
for o in sc.objects:
    if o.type == 'LIGHT' and o.location.y > 0:
        o.data.energy = 0
light.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value = 0
sc.render.filepath = os.path.join(os.getcwd(), 'unlit.png')
b.ops.render.render(write_still=True)
