"""Attach the saved 407 studio to the X5 set, keeping one floor and one walk contract."""
from math import atan2, cos, sin
from pathlib import Path
import bpy
from x5_plan import PLAN
from x5_kit import OFFSET, linear

SOURCE = Path(__file__).resolve().parents[1] / 'scenes/company-407.blend'
A, B = PLAN['studio407']['loop'][:2]
YAW = -atan2(B[1]-A[1], B[0]-A[0])


def point(x, y, z):
    return A[0]+cos(YAW)*x+sin(YAW)*z, y, A[1]-sin(YAW)*x+cos(YAW)*z


def attach(group, root, roof):
    if [A, B] != PLAN['lounge']['loop'][9:11]:
        raise ValueError('407 and the lounge must share the complete jamb edge')
    with bpy.data.libraries.load(str(SOURCE), link=False) as (_, data):
        data.collections = ['AUTHORING']
    authoring = data.collections[0]
    objects = list(authoring.all_objects)
    studio = next(o for o in objects if o.get('spaceId') == 'root')
    ceiling = next(o for o in objects if o.get('spaceRole') == 'roof')
    assert abs(studio.location.x - A[0] - OFFSET[0]) < 1e-5
    assert abs(studio.location.y + A[1] + OFFSET[2]) < 1e-5
    assert abs(studio.rotation_euler.z - YAW) < 1e-5
    root['spaceObstacles'] = [o.to_dict() for o in (*root['spaceObstacles'], *studio['spaceObstacles'])]
    root['spaceSurfaces'] = [*root['spaceSurfaces'], *studio['spaceSurfaces']]
    for prop in ('spaceLights', 'spaceSurfaces', 'spaceObstacles', 'spaceArchitecture', 'reference'):
        del studio[prop]
    studio.parent = root
    studio['spaceId'] = 'root/407'
    ceiling.parent = roof
    ceiling.location = studio.location
    ceiling.rotation_euler = studio.rotation_euler
    del ceiling['spaceRole']
    ceiling['spaceId'] = 'root/407/ceiling'
    # Only the narrow window recess goes into the combined floor. The wide
    # cyclorama, proxy lounge, and preview lights belong to the standalone file.
    collections = list(authoring.children)
    for obj in objects:
        if '窗外取景' in obj.name or (obj.parent and '窗外取景' in obj.parent.name):
            continue
        group.objects.link(obj)
        obj['x5Generated'] = True
        if obj.type == 'MESH' and obj.active_material:
            mat = obj.active_material
            mat['x5Owner'] = True
            # glTF carries dye as a multiplicative base colour factor.
            # A plain Blender mix loses it on export and makes the carpet white.
            if mat.get('spaceFinish') in ('carpet', 'fabric'):
                mix = next(n for n in mat.node_tree.nodes if n.type == 'MIX')
                if mix.blend_type == 'MIX':
                    mix.blend_type = 'MULTIPLY'
                    mix.inputs[0].default_value = 1
                    if mat.get('spaceFinish') == 'carpet':
                        next(i for i in mix.inputs if i.identifier == 'B_Color').default_value = (*linear(0x95918d), 1)
    for collection in [*collections, authoring]:
        bpy.data.collections.remove(collection)
    for obj in objects:
        if not obj.users_collection:
            bpy.data.objects.remove(obj, do_unlink=True)
