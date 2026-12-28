"""Cut only the new openings and add the hotel details to the Shanghai master.

The original curved facades and bank garden are already artist-editable
Blender meshes. Compare oriented triangles in their original local frames.
Do not reimport either building or replace the neighbouring landscape.
"""
from base64 import b64encode
from collections import Counter
import json
from pathlib import Path
import subprocess
import sys

import bpy
import bmesh
from mathutils import Vector
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from facade_rig import export_snapshot
from refine_bund_entrances import archive_mesh
from refine_lujiazui import add_part, unpack, z_up
from refine_shipyard import check_source, make_group
from refine_peace_crown import assert_source_unchanged, source_fingerprint

REVISION = 'mandarin-pudong-20261226'
KEY = 'spaceMandarinRevision'
HOTEL = 'authored/pudong/mandarin'
GARDEN = 'authored/pudong/mandarinGarden'
ROOMS = ('mandarinEntry', 'mandarinLobby', 'mandarinSuite')
# The facade cuts have been checked against the 124-edge hotel volume. The
# twelve guestroom triangles are the six panes between verticals 92 and 98.
CUTS = {'frame 839096': 115, 'frame b6c2bf': 3128, 'moClear': 728, 'moCool': 12}


def signatures(positions, faces):
    # 0.1 mm retains the orientation and station of small mullions. Integer
    # keys treat +0 and -0 identically across the Blender/Three axis change.
    points = np.rint(positions * 10000).astype('<i4')
    return np.ascontiguousarray(points[faces]).reshape(-1, 9).view('V36').ravel().tolist()


def existing(obj):
    if obj.type != 'MESH' or not obj.matrix_basis.is_identity or obj.modifiers:
        raise RuntimeError('Inspect modified geometry: ' + obj.name)
    data = obj.data
    positions = np.empty((len(data.vertices), 3), dtype='<f4')
    data.vertices.foreach_get('co', positions.ravel())
    faces = np.empty((len(data.polygons), 3), dtype='<i4')
    data.loops.foreach_get('vertex_index', faces.ravel())
    return signatures(positions, faces)


def match(batch, keep):
    """Consume a multiset so even coincident faces have unambiguous counts."""
    extra = []
    for i, key in enumerate(batch):
        if keep[key] > 0:
            keep[key] -= 1
        else:
            extra.append(i)
    return extra


def cut_mesh(obj, indices, archive):
    if obj.data.users != 1 or not obj.data.uv_layers or not obj.data.has_custom_normals:
        raise RuntimeError('Review the imported hotel surface ' + obj.name)
    archive_mesh(obj, archive)
    original = len(obj.data.polygons)
    bm = bmesh.new()
    try:
        bm.from_mesh(obj.data)
        bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[bm.faces[i] for i in indices], context='FACES')
        bm.to_mesh(obj.data)
    finally:
        bm.free()
    obj.data.update()
    if (len(obj.data.polygons) != original - len(indices) or not obj.data.uv_layers
            or not obj.data.has_custom_normals):
        raise RuntimeError('Opening damaged UVs or split normals: ' + obj.name)


def open_hotel(root, source, archive):
    target = Counter()
    for part in source['parts']:
        target.update(signatures(z_up(unpack(part, 'position', 3)), unpack(part, 'indices', 3, '<u4')))
    changes = {}
    for obj in root.children:
        if not obj.get('space_export'):
            continue
        indices = match(existing(obj), target)
        if indices:
            changes[obj] = indices
    cuts = {o['spaceName'].removeprefix('Mandarin Oriental '): len(f) for o, f in changes.items()}
    if any(target.values()) or cuts != CUTS or len(cuts) != len(changes):
        raise RuntimeError('Unreviewed exterior change: ' + repr(cuts))
    for obj, indices in changes.items():
        cut_mesh(obj, indices, archive)
    print('MANDARIN_OPENINGS', cuts, flush=True)


def garden_details(root, source, collection):
    keep = Counter()
    for obj in root.children:
        if obj.get('space_export'):
            keep.update(existing(obj))
    if sum(keep.values()) != 41520:
        raise RuntimeError('Garden base has changed')
    additions = []
    for part in source['parts']:
        positions = unpack(part, 'position', 3)
        faces = unpack(part, 'indices', 3, '<u4')
        extra = match(signatures(z_up(positions), faces), keep)
        if not extra:
            continue
        # Extract only the added vertices. Leave every old material, UV,
        # normal and park instance attached to its original Blender object.
        vertices, indices = np.unique(faces[extra].ravel(), return_inverse=True)
        detail = dict(part, name='MO garden | ' + part['name'].removeprefix('Garden of the bank and hotel '))
        detail['indices'] = b64encode(indices.astype('<u4').tobytes())
        for key, width in (('position', 3), ('normal', 3), ('uv', 2)):
            detail[key] = b64encode(unpack(part, key, width)[vertices].tobytes())
        additions.append(add_part(detail, root, collection, revision=REVISION))
    if any(keep.values()) or not additions:
        raise RuntimeError('New landscape does not include the intact authored garden')
    return additions


def lamps(root, config, collection):
    if root.get('facadeLighting') or root.get('spaceFacadeRig') or len(config['lamps']) != 6:
        raise RuntimeError('Inspect the existing facade lighting')
    root['facadeLighting'] = config
    root['spaceFacadeRig'] = REVISION
    for slot, item in enumerate(config['lamps']):
        name = 'MO Pudong | wash ' + str(slot + 1)
        light = bpy.data.lights.new(name, 'SPOT')
        obj = bpy.data.objects.new(name, light)
        collection.objects.link(obj)
        obj.parent = root
        position, target = z_up(np.array([item['position'], item['target']]))
        obj.location = position
        obj.rotation_euler = Vector(target - position).to_track_quat('-Z', 'Y').to_euler()
        light.color = item['color']
        light.spot_size = 2 * item['angle']
        light.spot_blend = item['penumbra']
        light.use_custom_distance = True
        light.cutoff_distance = item['distance']
        light.energy = item['intensity'] * .05
        light.shadow_soft_size = .15
        obj['space_export'] = False
        obj['spaceFacadeSlot'] = slot
        obj['spaceCandela'] = float(item['intensity'])
        obj['spaceLightingEstimate'] = 'Estimated aggregate wash for the curved hotel and residence facades'


def validate(scene):
    if scene.get(KEY) != REVISION:
        raise RuntimeError('Unexpected Mandarin Oriental revision')
    roots = {o.get('spaceId'): o for o in scene.objects if o.get('space_export') and o.type == 'EMPTY'}
    if roots[GARDEN].get('facadeLighting') or roots[HOTEL].get('spaceFacadeRig') != REVISION:
        raise RuntimeError('Mandarin Oriental lighting is on the wrong building')
    for name in ('mandarin', 'mandarinGarden', *ROOMS):
        root = roots['authored/pudong/' + name]
        parts = [o for o in root.children if o.get('space_export')]
        if root.get('spacePudongSite') != name or not parts or any(not o.data.uv_layers for o in parts):
            raise RuntimeError('Missing geometry at ' + name)
        faces = sum(len(o.data.polygons) for o in parts)
        if faces != root.get('spaceMandarinFaces'):
            raise RuntimeError('Incomplete geometry at ' + name)
        print('MANDARIN_VERIFIED', name, len(parts), faces, flush=True)


def author(scene):
    check_source(scene)
    token = source_fingerprint()
    # GPU instances inherit the identity of the batch in the GLB. Preserve
    # every instance, but only the batch itself is individually addressable.
    before = {o:o.get('spaceId') for o in scene.objects if o.get('space_export')}
    ids = {key:o for o, key in before.items() if key}
    if scene.get(KEY) or any('authored/pudong/' + key in ids for key in ROOMS):
        raise RuntimeError('Edit the existing Mandarin Oriental rooms in Blender')
    rigs = export_snapshot(scene)
    keys = ('mandarin', 'mandarinGarden', *ROOMS)
    payload = subprocess.check_output(['node', str(HERE / 'lujiazui_parts.mjs'), *keys])
    sites = json.loads(payload)
    if [s['key'] for s in sites] != list(keys) or any(s['district'] != 'pudong' for s in sites):
        raise RuntimeError('Expected the Pudong hotel and its garden')
    for uid, site in zip((HOTEL, GARDEN), sites):
        parent = ids[uid]
        if (parent.parent != ids['root'] or parent.get('spaceFootprints') != ','.join(site['ids'])
                or (Vector(z_up(np.array([site['anchor']]))[0]) - parent.location).length > .001
                or max(abs(x) for x in parent.rotation_euler) > .0001
                or any(abs(s-1) > .0001 for s in parent.scale)):
            raise RuntimeError('Authored site has moved ' + uid)
    archive = make_group(scene, 'ARCHIVE | Mandarin Oriental before doors and river room')
    archive.hide_viewport = archive.hide_render = True
    collection = make_group(scene, 'AUTHORING | Mandarin Oriental and riverside garden')
    open_hotel(ids[HOTEL], sites[0], archive)
    additions = garden_details(ids[GARDEN], sites[1], collection)
    lamps(ids[HOTEL], sites[0]['facade']['facadeLighting'], collection)
    for site in sites[2:]:
        if site['ids']:
            raise RuntimeError('Interiors should not replace any other building')
        parent = bpy.data.objects.new(site['name'], None)
        collection.objects.link(parent)
        parent.parent = ids['root']
        parent.location = z_up(np.array([site['anchor']]))[0]
        parent['spaceId'] = 'authored/pudong/' + site['key']
        parent['spacePudongSite'] = site['key']
        parent['spaceName'] = site['name']
        parent['spaceFootprints'] = ''
        parent['space_export'] = parent['spaceVisible'] = True
        parent[KEY] = REVISION
        ids[parent['spaceId']] = parent
        additions.append(parent)
        for part in site['parts']:
            additions.append(add_part(part, parent, collection, revision=REVISION))
    for site in sites:
        # The hotel only lost its original closed panels. The garden retains
        # its original meshes. Both totals must agree with the reviewed union.
        ids['authored/pudong/' + site['key']]['spaceMandarinFaces'] = sum(
            len(unpack(p, 'indices', 3, '<u4')) for p in site['parts'])
    bpy.context.view_layer.update()
    after = export_snapshot(scene)
    live = {o for o in scene.objects if o.get('space_export')}
    if (live != set(before).union(additions) or any(o.get('spaceId') != k for o,k in before.items())
            or len({o['spaceId'] for o in additions} - set(before.values())) != len(additions)
            or not after.pop(HOTEL, None) or after != rigs):
        raise RuntimeError('Unrelated object or lighting change')
    scene[KEY] = REVISION
    assert_source_unchanged(token)
