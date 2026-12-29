"""Standalone North Bund night-lighting increment for a loaded Hongkou scene.

The script adds one namespaced collection in memory and can export only that
collection to a disposable GLB. It never saves the loaded Blender file. The
new meshes sit on the existing Hongkou world coordinates so a film can load
the result beside the reviewed Hongkou asset.

Run from Blender after importing the reviewed Hongkou GLB, for example:

    blender --background --python-expr \
      "import bpy; bpy.ops.import_scene.gltf(filepath='hongkou.glb')" \
      --python hongkou_night_lighting.py -- --preview .tmp/cache/hongkou-night-lighting.glb

The generated collection contains irregular office windows, broken podium
outline lines, and low water reflection strips. The deterministic hash keeps
the window rhythm stable between exports without creating a repeated grid.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import sys

import bpy
from mathutils import Vector


REVISION = 'hongkou-night-lighting-20261227'
COLLECTION_NAME = 'PREVIEW | Hongkou night lighting'
ROOT_PREFIX = 'authored/hongkou/'
CAMERA_BLENDER = Vector((779.33, -704.04, 1.98))
GROUND_Z = -0.65


# Site heights follow the reviewed Hongkou reference. Widths and depths are
# read from the loaded meshes, so this module remains compatible with a later
# facade refinement that keeps the same root identities.
SITES = {
    'sdic': {'height': 188.0, 'floor': 5.35, 'podium': 10.4, 'bay': 2.55},
    'pujiang': {'height': 180.0, 'floor': 4.3, 'podium': 9.5, 'bay': 2.45},
    'raffles-west': {'height': 263.0, 'floor': 4.75, 'podium': 27.0, 'bay': 2.70},
    'raffles-east': {'height': 263.0, 'floor': 4.75, 'podium': 27.0, 'bay': 2.70},
    'river-158': {'height': 130.0, 'floor': 4.35, 'podium': 8.0, 'bay': 2.35},
    'ruifeng': {'height': 99.6, 'floor': 4.35, 'podium': 7.0, 'bay': 2.35},
    'river-148': {'height': 56.0, 'floor': 4.35, 'podium': 7.0, 'bay': 2.65},
    'river-157': {'height': 54.0, 'floor': 4.35, 'podium': 7.0, 'bay': 2.65},
}


MATERIALS = {
    'warm': ((1.0, 0.49, 0.15, 1.0), 3.8),
    'amber': ((1.0, 0.24, 0.055, 1.0), 4.6),
    'cool': ((0.18, 0.39, 1.0, 1.0), 2.3),
    'podium': ((1.0, 0.28, 0.08, 1.0), 5.4),
    'reflection': ((1.0, 0.16, 0.035, 1.0), 1.75),
}


def _material(key: str):
    name = 'HK_NIGHT_' + key.upper()
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
    color, strength = MATERIALS[key]
    mat.diffuse_color = color
    bsdf = next(node for node in mat.node_tree.nodes if node.type == 'BSDF_PRINCIPLED')
    if 'Base Color' in bsdf.inputs:
        bsdf.inputs['Base Color'].default_value = color
    if 'Emission Color' in bsdf.inputs:
        bsdf.inputs['Emission Color'].default_value = color
    if 'Emission Strength' in bsdf.inputs:
        bsdf.inputs['Emission Strength'].default_value = strength
    mat['spaceMaterialId'] = REVISION + '/' + key
    mat['spaceShaderKey'] = 'shanghai-illumination-uniform-v1'
    mat['spaceIllumination'] = strength
    mat['spaceNightLightingRole'] = key
    return mat


def _hash(site: str, floor: int, bay: int, salt: str = '') -> float:
    digest = hashlib.sha256(f'{REVISION}/{site}/{floor}/{bay}/{salt}'.encode()).digest()
    return int.from_bytes(digest[:8], 'big') / float(1 << 64)


def _root_objects(scene):
    found = {}
    for obj in scene.objects:
        sid = obj.get('spaceId')
        if isinstance(sid, str) and sid.startswith(ROOT_PREFIX) and sid.count('/') == 2:
            key = sid.rsplit('/', 1)[-1]
            if key in SITES:
                if key in found:
                    raise RuntimeError('Duplicate Hongkou root: ' + key)
                found[key] = obj
    missing = set(SITES) - set(found)
    if missing:
        raise RuntimeError('Import the reviewed Hongkou GLB first. Missing: ' + ', '.join(sorted(missing)))
    return found


def _world_bounds(root):
    vertices = []
    for child in root.children_recursive:
        if child.type != 'MESH' or child.data is None:
            continue
        vertices.extend(child.matrix_world @ vertex.co for vertex in child.data.vertices)
    if not vertices:
        raise RuntimeError('Hongkou root has no mesh vertices: ' + root.name)
    xs = [v.x for v in vertices]
    ys = [v.y for v in vertices]
    zs = [v.z for v in vertices]
    return min(xs), max(xs), min(ys), max(ys), min(zs), max(zs)


def _mesh(name, vertices, faces, material, collection, sid):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.data.materials.append(material)
    obj['spaceId'] = sid
    obj['spaceName'] = name
    obj['spaceNightLightingRevision'] = REVISION
    obj['spaceOverlay'] = 'hongkou-night-lighting'
    obj['space_export'] = True
    obj['spaceVisible'] = True
    obj['spaceCastShadow'] = False
    obj['spaceReceiveShadow'] = False
    return obj


def _quad(a, b, c, d):
    return [a, b, c, d]


def _windows(site, root, bounds, collection, mat):
    min_x, max_x, min_y, max_y, min_z, max_z = bounds
    cfg = SITES[site]
    # Use the broad side facing the supplied film camera. For a near-square
    # footprint the camera-facing Y side gives a less artificial silhouette.
    x_span, y_span = max_x - min_x, max_y - min_y
    camera_dx, camera_dy = CAMERA_BLENDER.x - (min_x + max_x) / 2, CAMERA_BLENDER.y - (min_y + max_y) / 2
    if x_span >= y_span:
        side_y = max_y if camera_dy >= 0 else min_y
        direction = 1.0 if camera_dy >= 0 else -1.0
        along_start, along_span = min_x, x_span
        normal_axis = 'y'
    else:
        side_x = max_x if camera_dx >= 0 else min_x
        direction = 1.0 if camera_dx >= 0 else -1.0
        along_start, along_span = min_y, y_span
        normal_axis = 'x'
    bay_count = max(3, min(64, round(along_span / cfg['bay'])))
    floor_count = max(1, round((cfg['height'] - cfg['podium']) / cfg['floor']))
    depth = 0.055 * direction
    buckets = {key: ([], []) for key in ('warm', 'amber', 'cool')}
    window_count = 0
    for floor in range(floor_count):
        z0 = max(min_z + cfg['podium'] + floor * cfg['floor'] + .47, GROUND_Z + 1.0)
        z1 = min(z0 + cfg['floor'] * (.48 + .14 * _hash(site, floor, 0, 'height')), max_z - .30)
        if z1 <= z0:
            continue
        bay = along_span / bay_count
        index = 0
        while index < bay_count:
            # Keep gaps and groups irregular. Long dark runs mark lobbies and
            # plant rooms, while one- and two-bay groups read as occupied rooms.
            if _hash(site, floor, index, 'off') < .43:
                index += 1 + int(_hash(site, floor, index, 'skip') > .78)
                continue
            group = 1 + int(_hash(site, floor, index, 'group') > .67)
            width = bay * (group * (.52 + .18 * _hash(site, floor, index, 'width')))
            left = along_start + (index + .18 + .10 * _hash(site, floor, index, 'left')) * bay
            right = min(along_start + (index + group - .13) * bay, left + width)
            if right <= left:
                index += group
                continue
            kind = 'cool' if _hash(site, floor, index, 'temp') < .18 else ('amber' if _hash(site, floor, index, 'amber') < .16 else 'warm')
            material = mat[kind]
            if normal_axis == 'y':
                vertices = [(left, side_y + depth, z0), (right, side_y + depth, z0),
                            (right, side_y + depth, z1), (left, side_y + depth, z1)]
            else:
                vertices = [(side_x + depth, left, z0), (side_x + depth, right, z0),
                            (side_x + depth, right, z1), (side_x + depth, left, z1)]
            bucket_vertices, bucket_faces = buckets[kind]
            offset = len(bucket_vertices)
            bucket_vertices.extend(vertices)
            bucket_faces.append(_quad(offset, offset + 1, offset + 2, offset + 3))
            window_count += 1
            index += group
    objects = []
    for kind, (vertices, faces) in buckets.items():
        if not faces:
            continue
        sid = f'preview/hongkou-night-lighting/{site}/window/{kind}'
        objects.append(_mesh(f'HK night {site} windows {kind}', vertices, faces, mat[kind], collection, sid))
    return objects, window_count


def _podium(site, bounds, collection, material):
    min_x, max_x, min_y, max_y, min_z, _ = bounds
    z = max(min_z + SITES[site]['podium'], GROUND_Z + 2.5)
    # Slightly inset corners prevent a single glowing rectangle from reading
    # as a billboard. Four runs leave short, natural breaks at the corners.
    inset = .75
    x0, x1, y0, y1 = min_x + inset, max_x - inset, min_y + inset, max_y - inset
    thickness = .075
    segments = [((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)),
                ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))]
    vertices, faces = [], []
    segment_count = 0
    for index, (a, b) in enumerate(segments):
        if index % 3 == 2:
            # Keep a dark service-side break on each podium.
            continue
        ax, ay = a
        bx, by = b
        dx, dy = bx - ax, by - ay
        length = math.hypot(dx, dy)
        nx, ny = -dy / length * thickness, dx / length * thickness
        segment = [(ax + nx, ay + ny, z), (bx + nx, by + ny, z),
                   (bx - nx, by - ny, z), (ax - nx, ay - ny, z)]
        offset = len(vertices)
        vertices.extend(segment)
        faces.append(_quad(offset, offset + 1, offset + 2, offset + 3))
        segment_count += 1
    if not faces:
        return [], segment_count
    sid = f'preview/hongkou-night-lighting/{site}/podium'
    return [_mesh(f'HK night {site} podium outline', vertices, faces, material, collection, sid)], segment_count


def _reflection(site, bounds, collection, material):
    min_x, max_x, min_y, max_y, _, _ = bounds
    x_span, y_span = max_x - min_x, max_y - min_y
    camera_dx, camera_dy = CAMERA_BLENDER.x - (min_x + max_x) / 2, CAMERA_BLENDER.y - (min_y + max_y) / 2
    if x_span >= y_span:
        along_start, along_span = min_x, x_span
        side = max_y if camera_dy >= 0 else min_y
        direction = 1.0 if camera_dy >= 0 else -1.0
        horizontal = True
    else:
        along_start, along_span = min_y, y_span
        side = max_x if camera_dx >= 0 else min_x
        direction = 1.0 if camera_dx >= 0 else -1.0
        horizontal = False
    count = max(3, min(12, round(along_span / 13.0)))
    vertices, faces = [], []
    strip_count = 0
    for index in range(count):
        u0 = along_start + (index + .08 + .14 * _hash(site, 0, index, 'refl-left')) * along_span / count
        u1 = min(along_start + (index + .78 + .15 * _hash(site, 0, index, 'refl-right')) * along_span / count, along_start + along_span)
        if u1 <= u0:
            continue
        z = .025 + index * .009
        depth = direction * (.6 + 1.8 * _hash(site, 0, index, 'refl-depth'))
        width = .12 + .20 * _hash(site, 0, index, 'refl-width')
        if horizontal:
            quad = [(u0, side + depth, z), (u1, side + depth, z),
                    (u1, side + depth + direction * width, z),
                    (u0, side + depth + direction * width, z)]
        else:
            quad = [(side + depth, u0, z), (side + depth, u1, z),
                    (side + depth + direction * width, u1, z),
                    (side + depth + direction * width, u0, z)]
        offset = len(vertices)
        vertices.extend(quad)
        faces.append(_quad(offset, offset + 1, offset + 2, offset + 3))
        strip_count += 1
    if not faces:
        return [], strip_count
    sid = f'preview/hongkou-night-lighting/{site}/reflection'
    return [_mesh(f'HK night {site} river reflections', vertices, faces, material, collection, sid)], strip_count


def build(scene=None):
    scene = scene or bpy.context.scene
    roots = _root_objects(scene)
    old = bpy.data.collections.get(COLLECTION_NAME)
    if old is not None:
        raise RuntimeError('Night-lighting preview collection already exists. Start from a fresh imported GLB.')
    collection = bpy.data.collections.new(COLLECTION_NAME)
    scene.collection.children.link(collection)
    mats = {key: _material(key) for key in MATERIALS}
    generated = []
    reports = []
    for site, root in roots.items():
        bounds = _world_bounds(root)
        windows, window_count = _windows(site, root, bounds, collection, mats)
        podium, podium_count = _podium(site, bounds, collection, mats['podium'])
        reflection, reflection_count = _reflection(site, bounds, collection, mats['reflection'])
        generated.extend(windows + podium + reflection)
        reports.append({'site': site, 'windows': window_count, 'podiumSegments': podium_count,
                        'reflectionStrips': reflection_count, 'bounds': [round(v, 4) for v in bounds]})
    scene['spaceHongkouNightLightingRevision'] = REVISION
    print('HONGKOU_NIGHT_LIGHTING', json.dumps({'revision': REVISION, 'objects': len(generated), 'sites': reports}, ensure_ascii=False), flush=True)
    return collection, generated, reports


def _check_output(path: Path):
    root = Path(__file__).resolve().parents[3]
    target = path.expanduser().resolve()
    if target.suffix != '.glb' or not target.is_relative_to(root / '.tmp/cache'):
        raise RuntimeError('Preview must be an unused .tmp/cache/*.glb path')
    if target.exists():
        raise RuntimeError('Refusing to replace an existing preview: ' + str(target))
    target.parent.mkdir(parents=True, exist_ok=True)
    return target


def export_preview(path: Path, collection, generated):
    target = _check_output(path)
    staging = target.with_name('.' + target.stem + '-' + str(os.getpid()) + '.glb')
    previous = list(bpy.context.selected_objects)
    try:
        bpy.ops.object.select_all(action='DESELECT')
        for obj in generated:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = generated[0]
        result = bpy.ops.export_scene.gltf(
            filepath=str(staging), export_format='GLB', use_selection=True,
            export_extras=True, export_attributes=True, export_yup=True,
            export_normals=True, export_animations=False, export_cameras=False,
            export_lights=False, export_draco_mesh_compression_enable=False,
            export_gpu_instances=False,
        )
        if 'FINISHED' not in result:
            raise RuntimeError('glTF export cancelled')
        os.link(staging, target)
        print('HONGKOU_NIGHT_PREVIEW', target, flush=True)
    finally:
        bpy.ops.object.select_all(action='DESELECT')
        for obj in previous:
            if obj.name in bpy.data.objects:
                obj.select_set(True)
        staging.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--preview', type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
    collection, generated, reports = build()
    if args.preview:
        export_preview(args.preview, collection, generated)
    print('HONGKOU_NIGHT_LIGHTING_READY', json.dumps({'revision': REVISION, 'objects': len(generated), 'reports': reports}), flush=True)


if __name__ == '__main__':
    main()
