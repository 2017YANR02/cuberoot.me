"""First incremental Lujiazui authoring pass on the current Shanghai .blend.

In background Blender, call prepare(scene) for review. Save only a reviewed
increment with save(scene). Later edits belong in the authored objects.
"""
from base64 import b64decode
import hashlib
import json
from pathlib import Path
import subprocess
import sys

import bpy
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from facade_rig import export_snapshot
from preview_cameras import city_camera
from refine_peace_crown import SOURCE, source_fingerprint, assert_source_unchanged

REVISION = 'lujiazui-20261219'
KEY = 'spaceLujiazuiRevision'
_prepared = None


def unpack(part, field, size, dtype='<f4'):
    values = np.frombuffer(b64decode(part[field], validate=True), dtype=dtype).reshape(-1, size)
    if not values.size or not np.isfinite(values).all():
        raise ValueError('Invalid ' + field + ' for ' + part['name'])
    return values


def z_up(values):
    return np.column_stack((values[:, 0], -values[:, 2], values[:, 1]))


def part_mesh(part):
    name = part['name']
    positions = z_up(unpack(part, 'position', 3))
    normals = z_up(unpack(part, 'normal', 3))
    faces = unpack(part, 'indices', 3, '<u4')
    uv = unpack(part, 'uv', 2).copy()
    if len(positions) != len(normals) or len(positions) != len(uv) or faces.max() >= len(positions):
        raise ValueError('Inconsistent buffer lengths for ' + name)
    # glTF export inverts V. Recover the original Three.js coordinates,
    # including metre-scale UVs outside [0, 1], on the next web load.
    uv[:, 1] = 1 - uv[:, 1]
    data = bpy.data.meshes.new(name)
    data.from_pydata(positions.tolist(), [], faces.tolist(), shade_flat=False)
    if data.validate():
        raise ValueError('Mesh required repairs: ' + name)
    data.update()
    layer = data.uv_layers.new(name='UVMap')
    layer.data.foreach_set('uv', uv[faces].ravel())
    data.normals_split_custom_set_from_vertices(normals.tolist())
    return data


def add_part(part, parent, collection, *, revision=REVISION, runtime_cutouts=False):
    name = part['name']
    data = part_mesh(part)
    obj = bpy.data.objects.new(name, data)
    collection.objects.link(obj)
    obj.parent = parent
    obj['spaceId'] = revision + '/' + parent['spaceId'] + '/' + name
    obj['spaceName'] = name
    obj['space_export'] = obj['spaceVisible'] = True
    glazed = part['shader'] in ('bund-regent-clear-v1', 'pudong-glass-structural-v1', 'pudong-pontoon-guides-v1', 'pudong-glass-tower-skin-v1', 'pudong-outline-light-v1', 'pudong-glass-pleat-v1')
    obj['spaceCastShadow'] = not glazed
    obj['spaceReceiveShadow'] = True
    if part['shader'] == 'pudong-branches-v1' and not runtime_cutouts:
        # Reuse the packed CC0 branch atlas. A private material copy protects
        # the earlier Alibaba campus from subsequent changes to this site.
        source = next(m for m in bpy.data.materials if m.get('spaceSurfaceProvenance', '')
                      .startswith('Poly Haven tree_small_02,') and m.get('spaceShaderKey') != part['shader'])
        mat = source.copy()
        mat.name = name
    else:
        mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = not part.get('doubleSided', False) and part['shader'] != 'pudong-branches-v1'
    mat['spaceMaterialId'] = obj['spaceId']
    mat['spaceShaderKey'] = part['shader']
    mat['spaceIllumination'] = part['illumination']
    node = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    mat.diffuse_color = node.inputs['Base Color'].default_value = (*part['color'], 1)
    mat.metallic = node.inputs['Metallic'].default_value = part['metal']
    mat.roughness = node.inputs['Roughness'].default_value = part['rough']
    if 'transparent' in part:
        # The current handoff records the actual shader settings. In particular
        # night outlines can be transparent with opacity 1, unlike window glass.
        obj['spaceCastShadow'] = bool(part['castShadow'])
        obj['spaceReceiveShadow'] = bool(part['receiveShadow'])
        obj['spaceRenderOrder'] = int(part['renderOrder'])
        mat['spaceDepthWrite'] = bool(part['depthWrite'])
        if part['transparent']:
            mat.surface_render_method = 'DITHERED'
            mat.diffuse_color = (*part['color'], part['opacity'])
            node.inputs['Alpha'].default_value = part['opacity']
    elif glazed:
        mat.use_backface_culling = False
        mat.surface_render_method = 'DITHERED'
        mat.diffuse_color = (*part['color'], .23)
        node.inputs['Alpha'].default_value = .23
    data.materials.append(mat)
    return obj


def archive_children(root, archive, *, selected=None):
    from archive_geometry import archive_branch
    holder = bpy.data.objects.new(root.name + ' imported geometry', None)
    archive.objects.link(holder)
    holder.matrix_world = root.matrix_world.copy()
    holder['space_export'] = False
    for obj in list(root.children) if selected is None else selected:
        archive_branch(obj, archive)
        obj.parent = holder


def prepare(scene):
    global _prepared
    if (Path(bpy.data.filepath).resolve() != SOURCE.resolve() or scene.get('space_asset') != 'shanghai'
            or scene.get('space_contract') != 2 or not bpy.app.background):
        raise RuntimeError('Load the saved canonical Shanghai source first')
    if scene.get(KEY):
        raise RuntimeError('Lujiazui increment already applied. Edit the authored objects directly.')
    token = source_fingerprint()
    # 5.2 may mark the scene dirty even on background load. Require the exact
    # saved revision instead of trusting the interactive dirty flag.
    with SOURCE.open('rb') as stream:
        digest = hashlib.file_digest(stream, 'sha256').hexdigest()
    if digest != '558a1809c4608d8f77523d505756e2f19e58d5a7fc8a3fd350bc17ca82dae8a9':
        raise RuntimeError('Source has changed since review. Reconcile edits first.')
    before = {o: o.get('spaceId') for o in scene.objects if o.get('space_export')}
    rigs = export_snapshot(scene)
    pearl, = [o for o, key in before.items() if key == 'root/133']
    if ({o.get('spaceId') for o in pearl.children} != {f'root/133/{i}' for i in range(16)}
            or any(o.type != 'MESH' for o in pearl.children)
            or {o.data.materials[0].get('spaceMaterialId') for o in pearl.children}
                != {'material-40', 'material-41', 'material-42'}):
        raise RuntimeError('Unexpected Pearl edits. Inspect before archiving.')
    groups = json.loads(subprocess.check_output(['node', str(HERE/'lujiazui_parts.mjs')]))
    targets = {'Oriental Pearl': pearl}
    archive = bpy.data.collections.new('ARCHIVE | Lujiazui simplified geometry (not exported)')
    scene.collection.children.link(archive)
    old = {o for o in pearl.children}
    archive_children(pearl, archive)
    archive.hide_render = archive.hide_viewport = True
    added = []
    for group in groups:
        root = targets[group['name']]
        anchor = z_up(np.array([group['anchor']]))[0]
        if not np.allclose(anchor, root.matrix_world.translation, atol=.001, rtol=0):
            raise RuntimeError('Anchor changed: ' + group['name'])
        collection = bpy.data.collections.new('AUTHORING | ' + group['name'])
        scene.collection.children.link(collection)
        for part in group['parts']:
            added.append(add_part(part, root, collection))
        root[KEY] = REVISION
    for key in ('pearl', 'pearlDeck', 'pearlBase'):
        city_camera(scene, key)
    scene[KEY] = REVISION
    bpy.context.view_layer.update()
    after = [o for o in scene.objects if o.get('space_export')]
    added_ids = {o['spaceId'] for o in added}
    if (set(after) != (set(before) - old) | set(added)
            or len(added_ids) != len(added) or added_ids.intersection(before.values())
            or any(o.get('spaceId') != key for o, key in before.items() if o not in old)
            or export_snapshot(scene) != rigs):
        raise RuntimeError('Unexpected change to city identities or lights')
    bounds = [p[2] for o in pearl.children for p in o.bound_box]
    if abs(min(bounds)) > .001 or abs(max(bounds)-468) > .001:
        raise RuntimeError('Pearl vertical bounds changed')
    assert_source_unchanged(token)
    _prepared = token, rigs
    return {'revision': REVISION, 'archived': len(old), 'added': len(added),
            'triangles': sum(len(o.data.polygons) for o in added), 'objects': len(after),
            'pearlBounds': [min(bounds), max(bounds)], 'lightRigs': list(rigs)}


def save(scene):
    if _prepared is None or scene.get(KEY) != REVISION:
        raise RuntimeError('Review the prepared scene first')
    token, rigs = _prepared
    if export_snapshot(scene) != rigs:
        raise RuntimeError('Light rig changed')
    assert_source_unchanged(token)
    versions = bpy.context.preferences.filepaths.save_version
    try:
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE), compress=True)
    finally:
        bpy.context.preferences.filepaths.save_version = versions
