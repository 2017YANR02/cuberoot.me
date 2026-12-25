"""Incremental authoring pass for the five oil tanks and their surroundings.

Run in background on the reviewed Pro master. Without --save-reviewed this
does all geometry and identity checks without replacing the source file.
The --skyline stage adds close-up planting and western blocks after reopening the
reviewed garden stage. It never regenerates the existing park or tanks.
"""
import argparse
from collections import Counter
import hashlib
import json
import os
from pathlib import Path
import plistlib
import subprocess
import sys

import bpy
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from facade_rig import export_snapshot
from preview_cameras import CITY_CAMERAS, city_camera
from refine_bund_riverside import check_faces
from refine_lujiazui import add_part, archive_children, z_up
from refine_peace_crown import SOURCE, assert_source_unchanged, source_fingerprint
from refine_pudong import fallback_faces, remove_exact_faces, retire_canopies

REPO = HERE.parents[2]
REVISION = 'west-bund-20261225'
MARKER = 'spaceWestBundRevision'
INITIAL = 'xuhui-waterfront-20261225'
PREFIX = 'authored/alibaba-west-bund/'
OLD = {'alibabaGardens': 17, 'westBundTanks': 12}
ATLAS = REPO / 'core/packages/client/public/assets/space/shanghai-v1/xuhui-botany-v1.png'
PLANTING = {'xuhui-tree-v1': (.112, .229, .065), 'xuhui-flower-v1': (.389, .197, .509),
            'xuhui-reed-v1': (.476, .443, .236), 'xuhui-shrub-v1': (.174, .256, .079)}
GLASS = {'xuhui-clear-v1': .175, 'xuhui-curtain-v1': .61}
# Keep each group independently editable. The old master already contains
# the three campus buildings. Only the courtyard and the former, grouped
# tanks are replaced. All other sites here are new authored geometry.
GROUPS = {
    'TANK gardens': ['alibabaGardens', 'westBundTanks', 'westBundGrove', 'westBundLawn'],
    'TANK public spaces': ['westBundSquare', 'westBundGarden', 'westBundPump'],
    'TANK galleries': ['westBundTank' + str(i) for i in range(1, 6)],
    'TANK wildflowers': ['westBundMeadow' + str(i) for i in range(1, 4)],
    'Longteng Avenue': ['westBundRoad' + s for s in ('North', '', 'Dome', 'South')],
    'West Bund promenade': ['westBundRun', 'westBundQuayBeds'],
    'Longhua airfield': ['westBund' + s for s in
                         ('Airfield', 'AirPlaza', 'AirDepot', 'AirLane', 'AirCars', 'AirRotor', 'AirTower')],
    'West Bund Dome': ['westBundDome', 'westBundDomePlaza', 'westBundDomeTower'],
    'Gate M west': ['westBundGate1', 'westBundGate3', 'westBundGatePlaza'],
    'West Bund Theatre': ['westBundTheatre', 'westBundPlayhousePlaza', 'westBundPier'],
    'Gate M east': ['westBundGate2', 'westBundGate4', 'westBundDreamSquare', 'westBundDreamPier', 'westBundDockStage'],
}


SKYLINE = {
    'TANK botanical detail': ['westBundMeadowBulbs', 'westBundMeadowSilver'],
    'West Bund AI district': ['westBundTwinWest', 'westBundTwinEast', 'westBundAIPlaza'],
    'Lumina Shanghai': ['westBundLumina', 'westBundLuminaPodium'],
    'West Bund Media Port': ['westBundMediaTencent', 'westBundMediaNobu', 'westBundMediaArcade'],
}
EXTENDED = 'west-bund-skyline-20261225'


def sha(path):
    with path.open('rb') as file:
        return hashlib.file_digest(file, 'sha256').hexdigest()


def check_source(scene):
    expected = Path.home() / 'Developer/cuberoot.me/design/space/scenes/shanghai.blend'
    if (not bpy.app.background or SOURCE != expected or expected.resolve() != SOURCE
            or Path(bpy.data.filepath).resolve() != SOURCE or scene.get('space_asset') != 'shanghai'
            or scene.get('space_contract') != 2 or scene.get('spaceXuhuiWaterfront') != INITIAL):
        raise RuntimeError('Expected the Shanghai master with the existing Xuhui campus')
    volume = plistlib.loads(subprocess.check_output(['diskutil', 'info', '-plist', '/System/Volumes/Data']))
    machine = subprocess.check_output(['sysctl', '-n', 'hw.model'], text=True).strip()
    if (not volume.get('Internal') or SOURCE.stat().st_dev != os.stat('/System/Volumes/Data').st_dev
            or machine != 'Mac17,10'):
        raise RuntimeError('Use the internal MacBook Pro volume')


def finish(obj, shader, image):
    material, = obj.data.materials
    if shader not in PLANTING and shader not in GLASS:
        return
    nodes = material.node_tree.nodes
    shader_node, = [n for n in nodes if n.type == 'BSDF_PRINCIPLED']
    material.surface_render_method = 'DITHERED'
    material.use_backface_culling = False
    if shader in GLASS:
        obj['spaceCastShadow'] = obj.visible_shadow = False
        shader_node.inputs['Alpha'].default_value = GLASS[shader]
        material.diffuse_color = (*material.diffuse_color[:3], GLASS[shader])
        return
    # The alpha atlas stays inside the .blend. One packed file is used by
    # all independent plant batches and exported once per city.
    texture = nodes.new('ShaderNodeTexImage')
    texture.image = image
    texture.location = (shader_node.location.x - 375, shader_node.location.y + 75)
    nodes.active = texture
    material.node_tree.links.new(texture.outputs['Color'], shader_node.inputs['Base Color'])
    material.node_tree.links.new(texture.outputs['Alpha'], shader_node.inputs['Alpha'])
    material.diffuse_color = (*PLANTING[shader], 1)
    material['spaceSurfaceProvenance'] = 'CubeRoot West Bund procedural planting, xuhui-botany.mjs'


def snapshots(scene):
    return {o:o.get('spaceId') for o in scene.objects if o.get('space_export')}


def cameras(scene):
    entries = json.loads(CITY_CAMERAS.read_text())
    names = [k for k in entries if k == 'alibabaTanks' or k.startswith(('tank', 'westBund'))]
    found = [city_camera(scene, name) for name in names]
    if len(set(found)) != len(names) or any(camera.get('space_review_camera') != name
            or camera.get('space_export') for camera, name in zip(found, names)):
        raise ValueError('Camera mapping mismatch')
    return names


def garden_inputs(scene, before, archive, city):
    roots = {o.get('spaceXuhuiSite'):o for o in before if o.get('spaceXuhuiSite')}
    if (set(roots) != set(OLD) or any(o.parent != city or before[o] != PREFIX + key
            or len(o.children) != OLD[key] or any(c not in before or c.type != 'MESH'
            or not before[c].startswith(INITIAL + '/') for c in o.children) for key,o in roots.items())):
        raise ValueError('Review the campus and tank objects before replacing their children')
    previous = set(roots['westBundTanks']['spaceFootprints'].split(','))
    archived = {o for root in roots.values() for o in root.children}
    for old in roots.values():
        archive_children(old, archive)
    image = bpy.data.images.load(str(ATLAS), check_existing=False)
    image.name = 'Xuhui | leaves and flowers'
    image.pack()
    if not image.packed_file or list(image.size) != [1792, 1792]:
        raise ValueError('Expected packed 4 by 4 planting atlas')
    return roots, previous, archived, image


def author(scene, skyline):
    before = snapshots(scene)
    city, = [o for o, key in before.items() if key == 'root']
    rigs = export_snapshot(scene)
    groups = SKYLINE if skyline else GROUPS
    revision = EXTENDED if skyline else REVISION
    archive = bpy.data.collections.new('ARCHIVE | West Bund before ' + ('towers' if skyline else 'gardens'))
    scene.collection.children.link(archive)
    archive.hide_render = archive.hide_viewport = True
    if skyline:
        # Leave the previous park entirely intact, including subsequent
        # artist edits, and share its existing packed foliage sampler.
        roots, previous, archived = {}, set(), set()
        image = bpy.data.images['Xuhui | leaves and flowers']
        if not image.packed_file or list(image.size) != [1792, 1792]:
            raise ValueError('Expected the existing packed foliage atlas')
    else:
        roots, previous, archived, image = garden_inputs(scene, before, archive, city)
    wanted = []
    removed = Counter()
    added = []
    report = {}
    for label, part_ids in groups.items():
        # Bound the lifetime of authoring buffers. A batch only includes the
        # listed new parts, never the rest of the city.
        source = json.loads(subprocess.check_output(['node', str(HERE/'lujiazui_parts.mjs'), *part_ids]))
        if [s['key'] for s in source if s['district'] == 'xuhui'] != part_ids:
            raise ValueError('Unexpected West Bund parcels')
        collection = bpy.data.collections.new('AUTHORING | ' + label)
        scene.collection.children.link(collection)
        for site in source:
            key = site['key']
            wanted.extend(site['ids'])
            if skyline and (site.get('canopies') or site.get('lawns')):
                raise ValueError('Review overlapping landscape geometry before importing ' + key)
            if site.get('canopies'):
                # Coordinates around 10 km must be rounded at the same
                # precision as the stored Blender transforms, before the
                # millimetre-based identity check. Never select by proximity.
                points = np.asarray(site['canopies'], dtype='<f4').tolist()
                archived.update(retire_canopies(scene, points, archive))
                removed['canopies'] += len(points)
            if site.get('lawns'):
                # This strip is in the south-west grass batch, not root/34
                # (the batch for the old central Pudong garden).
                lawn, = [o for o in before if before[o] == 'root/76']
                removed['lawn faces'] += remove_exact_faces(lawn, site['lawns'], archive)
            if site.get('walks') or site.get('drive') or site.get('ground'):
                raise RuntimeError('Unexpected change to shared roads or city ground')
            if key in roots:
                parent = roots[key]
                for group in list(parent.users_collection):
                    group.objects.unlink(parent)
                parent.name = site['name']
            else:
                parent = bpy.data.objects.new(site['name'], None)
                parent.parent = city
                parent['spaceId'] = PREFIX + key
                parent['space_export'] = parent['spaceVisible'] = True
                added.append(parent)
            collection.objects.link(parent)
            parent.location = z_up(np.array([site['anchor']]))[0]
            parent['spaceName'] = site['name']
            parent['spaceFootprints'] = ','.join(site['ids'])
            parent['spaceXuhuiSite'] = parent['spaceBundSite'] = key
            parent['spaceEstimated'] = 'Exterior study from site plans and imagery. Not survey geometry.'
            triangles = 0
            for piece in site['parts']:
                check_faces(piece)
                obj = add_part(piece, parent, collection, revision=revision)
                finish(obj, piece['shader'], image)
                triangles += len(obj.data.polygons)
                added.append(obj)
            report[key] = [len(site['parts']), triangles]
        print('WEST_BUND_GROUP', label, list(report.items())[-len(source):], flush=True)
    if not previous.issubset(wanted) or len(set(wanted)) != len(wanted):
        raise RuntimeError('Old tank footprint not accounted for or overlapping sites')
    if skyline:
        occupied = {way for o in before for way in o.get('spaceFootprints', '').split(',') if way}
        if occupied.intersection(wanted):
            raise ValueError('An authored site is already using a tower footprint')
    removed.update(fallback_faces(scene, sorted(set(wanted)-previous), archive, 'xuhui'))
    views = cameras(scene)
    bpy.context.view_layer.update()
    after = snapshots(scene)
    old = set(before) - archived
    if (set(after) != old.union(added) or any(after[o] != before[o] for o in old)
            or len({after[o] for o in added} - set(before.values())) != len(added)
            or export_snapshot(scene) != rigs or any(o.get('space_export') for o in archive.objects)):
        raise RuntimeError('Unexpected change to identifiers, lighting or the archived collection')
    scene[MARKER] = revision
    for field, count in [('Sites', len(report)), ('Meshes', sum(q[0] for q in report.values())),
                         ('Triangles', sum(q[1] for q in report.values()))]:
        key = 'spaceWestBund' + field
        scene[key] = count + (scene[key] if skyline else 0)
    print('WEST_BUND', len(before), len(after), len(rigs), len(views), len(report),
          scene['spaceWestBundMeshes'], scene['spaceWestBundTriangles'], dict(removed), flush=True)


def save(token, expected):
    if not expected or sha(SOURCE) != expected:
        raise RuntimeError('Review and back up the current source before saving')
    assert_source_unchanged(token)
    backup = REPO / '.local-data/space/xuhui-tank-20261225/before' / (expected + '.snapshot')
    if not backup.exists():
        backup.parent.mkdir(exist_ok=True, parents=True)
        subprocess.run(['cp', '-c', '-p', str(SOURCE), str(backup)], check=True)
    if sha(backup) != expected:
        raise RuntimeError('Snapshot checksum mismatch')
    bpy.context.preferences.filepaths.save_version = 0
    staged = SOURCE.with_name('.shanghai-west-bund-' + str(os.getpid()) + '.blend')
    if staged.exists():
        raise RuntimeError('Occupied staging name, original unchanged')
    # Keep packed textures and relative paths beside the canonical master.
    # Check again after compression to preserve simultaneous authoring.
    assert_source_unchanged(token)
    result = bpy.ops.wm.save_as_mainfile(filepath=str(staged), compress=True, copy=True)
    if 'FINISHED' not in result or staged.stat().st_size < .95 * token[0]:
        raise RuntimeError('Unexpected Blender output, original unchanged')
    with bpy.data.libraries.load(str(staged), link=False) as (data, _):
        names = (*GROUPS, *SKYLINE) if bpy.context.scene.get(MARKER) == EXTENDED else GROUPS
        if not all('AUTHORING | ' + name in data.collections for name in names):
            raise RuntimeError('Missing a West Bund collection, original unchanged')
    if sha(SOURCE) != expected:
        raise RuntimeError('Another author saved the scene, original unchanged')
    assert_source_unchanged(token)
    os.replace(staged, SOURCE)
    print('WEST_BUND_SAVED', SOURCE.stat().st_size, sha(SOURCE), flush=True)


def verify(scene):
    sites = {o.get('spaceXuhuiSite'):o for o in scene.objects if o.get('space_export') and o.get('spaceXuhuiSite')}
    parts = [c for o in sites.values() for c in o.children if c.get('space_export')]
    plants = [o.data.materials[0] for o in parts if o.data.materials[0].get('spaceShaderKey') in PLANTING]
    cards = [n for m in plants for n in m.node_tree.nodes if n.type == 'TEX_IMAGE']
    required = GROUPS | SKYLINE if scene.get(MARKER) == EXTENDED else GROUPS
    if (scene.get(MARKER) not in (REVISION, EXTENDED) or len(sites) != scene['spaceWestBundSites']
            or set(sites) != {k for keys in required.values() for k in keys}
            or any(root.get('spaceBundSite') != key for key,root in sites.items())
            or len({c['spaceId'] for c in parts}) != scene['spaceWestBundMeshes']
            or sum(len(c.data.polygons) for c in parts) != scene['spaceWestBundTriangles']
            or not plants or len(cards) != len(plants) or len({n.image for n in cards}) != 1
            or not cards[0].image.packed_file):
        raise RuntimeError('Unexpected West Bund authoring state')
    print('WEST_BUND_VERIFIED', len(snapshots(scene)), len(export_snapshot(scene)), len(sites),
          len(parts), scene['spaceWestBundTriangles'], len(plants))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--source-sha256')
    parser.add_argument('--save-reviewed', action='store_true')
    parser.add_argument('--verify', action='store_true')
    parser.add_argument('--skyline', action='store_true')
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    scene = bpy.context.scene
    check_source(scene)
    if args.verify:
        verify(scene)
        return
    if args.skyline:
        if scene.get(MARKER) != REVISION:
            raise RuntimeError('The skyline stage requires the reviewed garden stage')
        verify(scene)
    elif scene.get(MARKER):
        raise RuntimeError('Edit the existing West Bund collection directly')
    token = source_fingerprint()
    if args.source_sha256 and sha(SOURCE) != args.source_sha256:
        raise RuntimeError('Review the updated source fingerprint')
    author(scene, args.skyline)
    verify(scene)
    assert_source_unchanged(token)
    if args.save_reviewed:
        save(token, args.source_sha256)


if __name__ == '__main__':
    main()
