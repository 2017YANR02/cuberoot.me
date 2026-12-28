"""Match local door/window changes against live Blender triangles.

Update only the matching faces. Existing room lights, authored additions and
manual meshes such as Jin Mao's forecourt remain on their original parents.
"""
from base64 import b64encode
from collections import Counter, defaultdict
import hashlib
import json
from pathlib import Path
import subprocess

import bpy
import numpy as np

from refine_lujiazui import add_part, part_mesh, unpack, z_up
from refine_mandarin import archive_mesh, match, cut_mesh
from refine_pudong import exported_object
from archive_geometry import archive_branch

HERE = Path(__file__).resolve().parent
KEY = 'spaceRiverfrontOpenings'
ROOTS = {
    'pearl': 'root/133',
    'peninsulaBund': 'authored/bund/peninsulaBund',
    'jinmao': 'root/132/0',
    'swfc': 'root/132/1',
    'shanghaiTower': 'root/132/2',
}

# These door leaves move as complete meshes. Only the listed, reviewed
# replacements are permitted and the object and material IDs are retained.
DOORS = {'China Merchants Steam Navigation foyer lights': (8, 12),
         'Bund 12 entrance glazing': (24, 24),
         'Russo-Chinese Bank figured door glass': (2, 10)}
OBSOLETE = {'westBundTank3': {'TANK 3 ink', 'TANK 3 pane'}, 'westBundTank4': {'TANK 4 ink'},
            'jinmaoCourts': {'Jin Mao sunken courtyards cafe-dark', 'Jin Mao sunken courtyards charcoal'}}


def patch_part(root, part, faces, collection, revision, number):
    selected, mapped = np.unique(faces.ravel(), return_inverse=True)
    suffix = '' if number == 1 else ' ' + str(number)
    detail = dict(part, name=f"Opening{suffix} | {part['name']}")
    detail['indices'] = b64encode(mapped.astype('<u4').tobytes())
    for field, width in (('position', 3), ('normal', 3), ('uv', 2)):
        detail[field] = b64encode(unpack(part, field, width)[selected].tobytes())
    return add_part(detail, root, collection, revision=revision)


def signatures(positions, faces):
    # Work in building-local coordinates and retain the original float32
    # values. Even submillimetre bevels on a door must survive a cut.
    points = np.array(positions, dtype='<f4', copy=True)
    points[points == 0] = 0
    return np.ascontiguousarray(points[faces]).reshape(-1, 9).view('V36').ravel().tolist()


def existing(obj):
    if obj.type != 'MESH' or not obj.matrix_basis.is_identity or obj.modifiers:
        raise RuntimeError('Inspect modified geometry: ' + obj.name)
    data = obj.data
    points = np.empty((len(data.vertices), 3), dtype='<f4')
    data.vertices.foreach_get('co', points.ravel())
    faces = np.empty((len(data.polygons), 3), dtype='<i4')
    data.loops.foreach_get('vertex_index', faces.ravel())
    return signatures(points, faces)


def difference(meshes, part):
    # Compare per material. A coincident pane on a different draw batch
    # must never hide a missing wall or cause the wrong face to be cut.
    before = [triangle for mesh in meshes for triangle in existing(mesh)]
    positions = z_up(unpack(part, 'position', 3))
    faces = unpack(part, 'indices', 3, '<u4')
    after = signatures(positions, faces)
    removed = match(before, Counter(after))
    added = match(after, Counter(before))
    if not removed and not added:
        return None
    if before and len(removed) == len(before) and DOORS.get(part['name']) != (len(before), len(after)):
        raise RuntimeError('Full mesh replacement is outside this operation: ' + part['name'])
    # The reviewed digest binds the change to the exact oriented triangles,
    # including their local placement relative to the original facade.
    digest = hashlib.sha256()
    for direction, data, indices in ((b'-', before, removed), (b'+', after, added)):
        for key in sorted(data[i] for i in indices):
            digest.update(direction + key)
    report = [len(before), len(removed), len(added), digest.hexdigest()]
    return report, removed, faces[added], after


def edit(scene, key, revision, *, review=False, source=None):
    found = [o for o in scene.objects if o.type == 'EMPTY' and o.get('space_export')
             and key in (o.get('spaceBundSite'), o.get('spacePudongSite'))]
    if len(found) != 1 or (key in ROOTS and found[0].get('spaceId') != ROOTS[key]):
        raise RuntimeError('Ambiguous or unexpected building: ' + key)
    root, = found
    if root.get(KEY) not in (None, revision):
        raise RuntimeError('Unexpected opening revision on ' + key)
    number = root.get('spaceOpeningPass', int(KEY in root)) + 1
    change_id = key if number == 1 else key + '@' + str(number)
    if source is None:
        source, = json.loads(subprocess.check_output(['node', str(HERE / 'lujiazui_parts.mjs'), key]))
    if source['key'] != key or source['name'] != root.get('spaceName', root.name) or not np.allclose(
            z_up(np.array([source['anchor']]))[0], root.location, rtol=0, atol=.0005):
        raise RuntimeError('Building placement or identity changed: ' + key)
    children = [c for c in root.children if c.get('space_export') and c.type == 'MESH']
    # Include reveals from earlier passes when comparing a second floor.
    # Treat coincident faces as a multiset, even across separate objects.
    by_name = defaultdict(list)
    for mesh in children:
        by_name[mesh.get('spaceOpeningSource', mesh['spaceName'])].append(mesh)
    parts = {p['name']: p for p in source['parts']}
    if len(parts) != len(source['parts']) or len({c['spaceName'] for c in children}) != len(children):
        raise RuntimeError('Ambiguous material groups on old facade: ' + key)
    # Mandarin has hand-edited mullions. Only the guest-room glazing is
    # common to this pass and its original Blender finish schedule.
    if key == 'mandarin':
        parts = {'Mandarin Oriental moCool': parts['Mandarin Oriental moCool']}
    omitted = set(by_name) - set(parts)
    if omitted and key not in ('jinmao', 'swfc', 'mandarin') and omitted != OBSOLETE.get(key):
        raise RuntimeError('Existing wall material omitted: ' + key)
    changes = {}
    for name in sorted(omitted & OBSOLETE.get(key, set())):
        mesh, = by_name[name]
        before = existing(mesh)
        digest = hashlib.sha256()
        for signature in sorted(before):
            digest.update(b'-' + signature)
        changes[name] = ([len(before), len(before), 0, digest.hexdigest()], [], [], [])
    for name, part in parts.items():
        delta = difference(by_name[name], part)
        if delta:
            changes[name] = delta
    report = {name: item[0] for name, item in changes.items()}
    print('SHELL_REVIEW', change_id, json.dumps(report, sort_keys=True), flush=True)
    if review:
        return
    approved = json.loads((HERE / 'riverfront_openings.json').read_text())
    if not report or approved.get(change_id) != report:
        raise RuntimeError('Unexpected opening geometry: ' + key)
    archive = bpy.data.collections.new('ARCHIVE | Before opening ' + change_id)
    scene.collection.children.link(archive)
    archive.hide_render = archive.hide_viewport = True
    for name, (_, removed, additions, target) in changes.items():
        meshes = by_name[name]
        if name not in parts:
            archive_branch(meshes[0], archive)
            continue
        if name in DOORS and len(removed) == len(meshes[0].data.polygons):
            mesh, = meshes
            archive_mesh(mesh, archive)
            new = part_mesh(parts[name])
            new.materials.append(mesh.data.materials[0])
            mesh.data = new
            if existing(mesh) != target:
                raise RuntimeError('Moved door differs from review: ' + name)
            continue
        current = []
        offset = 0
        for mesh in meshes:
            end = offset + len(mesh.data.polygons)
            indices = [i - offset for i in removed if offset <= i < end]
            if len(indices) == len(mesh.data.polygons):
                raise RuntimeError('Review removal of an entire surface: ' + mesh.name)
            if indices:
                cut_mesh(mesh, indices, archive)
            current.extend(existing(mesh))
            offset = end
        if len(additions):
            collection = (meshes[0] if meshes else root).users_collection[0]
            piece = patch_part(root, parts[name], additions, collection, revision, number)
            piece['spaceOpeningSource'] = name
            historic = root.get('spaceBundHeritageRevision')
            if historic:
                prefix = historic + '/' + key
            elif revision in (root.get('spaceNorthBundRevision'), root.get('spaceLujiazuiRevision')):
                prefix = revision + '/' + root['spaceId']
            else:
                prefix = 'riverfront-openings-20261226/' + root['spaceId']
            piece['spaceId'] = prefix + '/' + piece['spaceName']
            piece.data.materials[0]['spaceMaterialId'] = piece['spaceId']
            current.extend(existing(piece))
        if Counter(current) != Counter(target):
            raise RuntimeError('Result differs from reviewed door/window planes: ' + name)
    root[KEY] = revision
    root['spaceOpeningPass'] = number
    result = [c for c in root.children if c.get('space_export') and c.type == 'MESH']
    root['spaceOpenedTriangles'] = sum(len(c.data.polygons) for c in result)
    if key == 'mandarin':
        root['spaceMandarinFaces'] = root['spaceOpenedTriangles']
    if root.get('spaceBundHeritageRevision'):
        scene['spaceBundHeritageMeshes'] += len(result) - len(children)
        scene['spaceBundHeritageTriangles'] += sum(r[2] - r[1] for r in report.values())
    if revision in (root.get('spaceNorthBundRevision'), root.get('spaceLujiazuiRevision')):
        root['spaceRiverfrontMeshes'] = len(result)
        root['spaceRiverfrontTriangles'] = root['spaceOpenedTriangles']
    bpy.context.view_layer.update()


def move_suite(scene):
    """Move the existing level-95 room seven bays, clear of the mega-column."""
    root = exported_object(scene, 'authored/pudong/jhotelSuite')
    tower = exported_object(scene, ROOTS['shanghaiTower'])
    if (tower.get('spaceOpeningPass') != 2 or root.get('spaceSuiteBay') is not None
            or not np.allclose(root.location, (186.51707, -1979.06921, 402.092), rtol=0, atol=.001)):
        raise RuntimeError('Review the original room position and the five glazing bays')
    source, = json.loads(subprocess.check_output(['node', str(HERE / 'lujiazui_parts.mjs'), 'jhotelSuite']))
    parts = {p['name']: p for p in source['parts']}
    rooms = [c for c in root.children if c.get('space_export')]
    if (len(rooms) != len(parts) or set(parts) != {o['spaceName'] for o in rooms}
            or not np.allclose(source['anchor'], (195.18779, 402.092, 1967.98679), rtol=0, atol=.001)):
        raise RuntimeError('Review the destination or material groups of the suite')
    angle = 7 * np.pi / 40
    c, s = np.cos(angle), np.sin(angle)
    rotation = np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]])
    pivot = np.array([-4.1, 2.3, 39.15])
    archive = bpy.data.collections.new('ARCHIVE | J Hotel before bay 47')
    archive.hide_viewport = archive.hide_render = True
    scene.collection.children.link(archive)
    for obj in rooms:
        part = parts[obj['spaceName']]
        original = np.frombuffer(b''.join(existing(obj)), dtype='<f4').reshape(-1, 3)
        moved = z_up(unpack(part, 'position', 3))[unpack(part, 'indices', 3, '<u4')].reshape(-1, 3)
        # Compare corners rather than indices. A new UV light bake can split
        # a welded vertex without changing either of its adjacent faces.
        if original.shape != moved.shape or obj.data.users != 1 or len(obj.data.materials) != 1:
            raise RuntimeError('Unexpected suite topology: ' + obj.name)
        delta = moved - ((original - pivot) @ rotation.T + pivot)
        changed = np.linalg.norm(delta, axis=1) > .0001
        if changed.any():
            # The two stacks of folded drapery move 101 and 83 mm towards
            # the window to clear the retained round post at the divider.
            local = (original[changed] - pivot) @ rotation_for_bay(40)
            travel = delta[changed] @ rotation_for_bay(47)
            if (np.any(np.abs(local[:, 0] - .48) > .13) or np.any(np.abs(local[:, 1] + 3.965) > .51)
                    or np.any(np.abs(travel[:, 1:]) > .0001)
                    or not np.all(np.isclose(travel[:, 0], -.101, atol=.0001)
                                  | np.isclose(travel[:, 0], -.083, atol=.0001))):
                raise RuntimeError('Unexpected changes beyond the divider: ' + obj.name)
        archive_mesh(obj, archive)
        backup = next(x for x in archive.objects if x.get('archivedSpaceId') == obj['spaceId'])
        world = obj.matrix_world.copy()
        backup.parent = None
        backup.matrix_world = world
        data = part_mesh(part)
        data.materials.append(obj.data.materials[0])
        obj.data = data
    root.location = z_up(np.array([source['anchor']]))[0]
    root['spaceSuiteBay'] = 47
    bpy.context.view_layer.update()
    print('SUITE_RELOCATED', len(rooms), list(root.location), flush=True)


def rotation_for_bay(start):
    angle = (2 * start + 5) * np.pi / 80 - np.pi
    c, s = np.cos(angle), np.sin(angle)
    return np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]])


def validate(scene, revision):
    for root in scene.objects:
        if not root.get('space_export') or root.get(KEY) != revision:
            continue
        total = sum(len(c.data.polygons) for c in root.children if c.get('space_export') and c.type == 'MESH')
        if root.get('spaceOpenedTriangles') != total:
            raise RuntimeError('Opened facade changed: ' + root.name)
        print('OPENINGS_VERIFIED', root['spaceId'], total, flush=True)
