"""Add the MIFA 1862 building and the photographed Large Eight interior to Shanghai.

Run in Blender background mode on the reviewed master. The default run checks
the combined scene in memory. --save-reviewed requires --source-sha256.
Never import an existing film or a shot camera into the public environment.
"""
import argparse
import hashlib
import os
from pathlib import Path
import plistlib
import subprocess
import sys

import bpy

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from facade_rig import export_snapshot
from refine_peace_crown import SOURCE, assert_source_unchanged, source_fingerprint
from refine_pudong import fallback_faces

HALL = 'AUTHORING | Large Eight, Shipyard 1862'
YARD = 'AUTHORING | MIFA 1862 and riverside'
ARCHIVE = 'ARCHIVE | Shipyard footprint, way 166110060'
REVISION = 'shipyard-1862-20261225'
KEY = 'spaceShipyard1862Revision'
OSM = 'way/166110060'
# Origin: centre of the three bays of 104, projected to the finished floor.
ANCHOR = (1031.18531, -753.48724, 3.)
AZIMUTH = -3.14059812383


def check_source(scene):
    expected = Path.home() / 'Developer/cuberoot.me/design/space/scenes/shanghai.blend'
    if (not bpy.app.background or SOURCE != expected or SOURCE.resolve() != expected
            or Path(bpy.data.filepath).resolve() != SOURCE or scene.get('space_asset') != 'shanghai'
            or scene.get('space_contract') != 2):
        raise RuntimeError('Open the canonical Shanghai master on the Pro internal disk')
    hw = subprocess.check_output(['sysctl', '-n', 'hw.model'], text=True).strip()
    vol = plistlib.loads(subprocess.check_output(['diskutil', 'info', '-plist', '/System/Volumes/Data']))
    if not hw.startswith('Mac') or not vol['Internal'] or os.stat(SOURCE).st_dev != os.stat('/System/Volumes/Data').st_dev:
        raise RuntimeError('Check host and internal data volume before editing Shanghai')


def make_group(scene, name):
    if name in bpy.data.collections:
        raise RuntimeError('Unexpected existing increment: ' + name)
    group = bpy.data.collections.new(name)
    scene.collection.children.link(group)
    return group


def mark(group, builder, parent, name, role):
    origin = builder(group)
    origin.parent = parent
    origin.location = ANCHOR
    origin.rotation_euler.z = AZIMUTH
    root_id = 'authored/pudong/' + role
    origin['spaceFootprints'] = OSM
    origin['spaceEstimated'] = 'Plans and photograph estimates of heights, bays, interior, lighting and planting'
    origin['spaceId'] = root_id
    origin['spaceName'] = name
    origin['space_export'] = origin['spaceVisible'] = True
    members = [origin]
    for obj in group.objects:
        if obj is origin:
            continue
        if obj.type == 'LIGHT':
            obj['space_export'] = False
            continue
        if obj.parent != origin or obj.type != 'MESH' or not obj.data.polygons or not obj.data.materials:
            raise RuntimeError('Unexpected component ' + obj.name)
        obj['spaceName'] = obj.name
        obj['spaceId'] = REVISION + '/' + root_id + '/' + obj.name
        obj['space_export'] = obj['spaceVisible'] = True
        obj['spaceReceiveShadow'] = True
        obj['spaceCastShadow'] = obj.visible_shadow
        members.append(obj)
        for mat in obj.data.materials:
            mat['spaceMaterialId'] = REVISION + '/' + role + '/' + mat.name
            mat['spaceShaderKey'] = 'mifa-1862'
            bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
            if 'spaceIllumination' not in mat:
                mat['spaceIllumination'] = bsdf.inputs['Emission Strength'].default_value
            if mat.get('spaceGlazing'):
                mat.surface_render_method = 'DITHERED'
                mat.use_backface_culling = False
    return members


def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def save(token, sha):
    if not sha or digest(SOURCE) != sha:
        raise RuntimeError('Review the current Shanghai master and provide its fingerprint')
    assert_source_unchanged(token)
    # The backup is outside the live collection of .blend sources and is never an authoring input.
    archive = HERE.parents[2] / '.local-data/space/shipyard-1862-20261225/before'
    archive.mkdir(parents=True, exist_ok=True)
    previous = archive / (sha + '.snapshot')
    if not previous.exists():
        subprocess.run(['cp', '-c', '-p', str(SOURCE), str(previous)], check=True)
    if digest(previous) != sha:
        raise RuntimeError('Backup check failed')
    assert_source_unchanged(token)
    bpy.context.preferences.filepaths.save_version = 0
    # Write out beside the original so Blender keeps packed data and relative texture paths.
    staged = SOURCE.with_name('.shanghai-1862-' + str(os.getpid()) + '.blend')
    if staged.exists():
        raise RuntimeError('Unexpected staged file')
    result = bpy.ops.wm.save_as_mainfile(filepath=str(staged), compress=True, copy=True)
    if 'FINISHED' not in result or staged.stat().st_size < token[0] * .8:
        raise RuntimeError('Unexpected file size, leaving original in place')
    with bpy.data.libraries.load(str(staged), link=False) as (data, _):
        if not {HALL, YARD, ARCHIVE}.issubset(data.collections):
            raise RuntimeError('Missing collections, leaving original in place')
    assert_source_unchanged(token)
    os.replace(staged, SOURCE)
    print('Saved Shanghai master', digest(SOURCE), flush=True)


def main():
    import large_eight
    import yard1862
    parser = argparse.ArgumentParser()
    parser.add_argument('--source-sha256')
    parser.add_argument('--save-reviewed', action='store_true')
    parser.add_argument('--verify', action='store_true')
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
    scene = bpy.context.scene
    check_source(scene)
    token = source_fingerprint()
    rigs = export_snapshot(scene)
    before = {o: o.get('spaceId') for o in scene.objects if o.get('space_export')}
    city, = [o for o, key in before.items() if key == 'root']
    footprint, = [o for o, key in before.items() if key == 'root/33']
    print('BASELINE', len(before), len(set(before.values())), scene.get('spaceXuhuiWaterfront'), flush=True)
    if args.verify:
        venue = [o for name in (YARD, HALL) for o in bpy.data.collections[name].objects if o in before]
        if ('SH1862 15 Foundation' not in bpy.data.objects or scene.get(KEY) != REVISION or len(footprint.data.polygons) != 4292
                or not {HALL, YARD, ARCHIVE}.issubset(bpy.data.collections.keys())
                or len(venue) != scene.get('spaceShipyardObjectCount')
                or len({o.get('spaceId') for o in venue}) != len(venue)
                or not all(image.packed_file for image in bpy.data.images if image.name.startswith('SH1862_'))):
            raise RuntimeError('Unexpected saved state')
        print('SHIPYARD_VERIFIED', len(before), len(rigs), [len(bpy.data.collections[k].objects) for k in (HALL, YARD, ARCHIVE)])
        return
    if scene.get(KEY) or len(footprint.data.polygons) != 4304:
        raise RuntimeError('Review the original footprint. An authored site should be edited directly.')
    archive = make_group(scene, ARCHIVE)
    archive.hide_render = archive.hide_viewport = True
    removed = fallback_faces(scene, [OSM], archive, 'shipyard')
    if removed != {OSM: 12} or len(footprint.data.polygons) != 4292:
        raise RuntimeError('Footprint did not match the 12 surveyed triangles')
    added = mark(make_group(scene, YARD), yard1862.build, city, 'MIFA 1862', 'shipyard1862')
    added += mark(make_group(scene, HALL), large_eight.build, city, 'Large Eight, Unit 104', 'largeEight')
    bpy.context.view_layer.update()
    live = {o for o in scene.objects if o.get('space_export')}
    if (live != set(before).union(added) or any(o.get('spaceId') != key for o, key in before.items())
            or len({o['spaceId'] for o in added} - set(before.values())) != len(added) or export_snapshot(scene) != rigs):
        raise RuntimeError('Check authored objects and original facade rigs')
    scene[KEY] = REVISION
    scene['spaceShipyardObjectCount'] = len(added)
    print('SHIPYARD', len(before), len(added), len(rigs), removed, flush=True)
    assert_source_unchanged(token)
    if args.save_reviewed:
        save(token, args.source_sha256)


if __name__ == '__main__':
    main()

