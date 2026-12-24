"""Second, incremental Bund pass for the reviewed 2026-12-24 city.

Prepare changes in Blender memory only. The caller can save a separate
candidate for inspection. Never feed an edited .blend back into this pass.
"""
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
from preview_cameras import CITY_CAMERAS, city_camera
from refine_lujiazui import add_part, unpack, z_up
from refine_peace_crown import SOURCE, assert_source_unchanged, source_fingerprint
import refine_pudong

BASE = '95fa1546029049d9ce065ed9b37adb6dfd558fb305df85892e51220a4ccb91b4'
DISTRICT = 'north-bund-20261224'
DETAIL = 'bund-riverside-20261224'
SITE_PARTS = {
    'regent': 47, 'regentInteriors': 49, 'broadway': 29, 'suzhouQuay': 22,
    'waibaiduDetails': 37, 'astor': 32, 'heroes': 25,
}


def matches(mesh, candidate):
    """Compare after Blender has encoded both custom normals in its tangent basis."""
    if (len(mesh.vertices) != len(candidate.vertices) or len(mesh.loops) != len(candidate.loops)
            or len(mesh.polygons) != len(candidate.polygons)):
        return False

    def same(a, b, attr, size, dtype=np.float32):
        first = np.empty(len(a) * size, dtype=dtype)
        second = np.empty_like(first)
        a.foreach_get(attr, first)
        b.foreach_get(attr, second)
        return np.array_equal(first, second)

    return (same(mesh.vertices, candidate.vertices, 'co', 3)
            and same(mesh.loops, candidate.loops, 'vertex_index', 1, np.int32)
            and same(mesh.uv_layers['UVMap'].data, candidate.uv_layers['UVMap'].data, 'uv', 2)
            and same(mesh.corner_normals, candidate.corner_normals, 'vector', 3))


def finish_matches(mat, part):
    key = part['shader']
    return (mat.get('spaceShaderKey') == key and
            mat.use_backface_culling == (not part['doubleSided'] and key not in ('pudong-branches-v1', 'bund-regent-clear-v1')) and
            np.allclose([*mat.diffuse_color[:3], mat.metallic, mat.roughness, mat['spaceIllumination']],
                        [*part['color'], part['metal'], part['rough'], part['illumination']], atol=1e-6, rtol=0))


def check_faces(part):
    # Opposite sides of a structure often share a cap or a deck seam.
    # Catch double emission after welding, before Blender repairs the mesh.
    faces = np.sort(unpack(part, 'indices', 3, '<u4'), axis=1)
    repeated = (faces[:, 0] == faces[:, 1]) | (faces[:, 1] == faces[:, 2])
    _, counts = np.unique(faces.view('V12').ravel(), return_counts=True)
    duplicate = int((counts - 1).sum())
    if repeated.any() or duplicate:
        raise ValueError(f"{part['name']}: {int(repeated.sum())} collapsed and {duplicate} duplicate faces")


def revise(parent, item):
    key = item['key']
    prefix = DISTRICT + '/' + parent['spaceId'] + '/'
    groups = list(parent.users_collection)
    existing = {obj['spaceName']: obj for obj in parent.children}
    names = [p['name'] for p in item['parts']]
    if (item['district'] != 'bund' or parent.get('spaceBundSite') != key
            or parent.get('spaceNorthBundRevision') != DISTRICT or parent.get('spaceRiversideDetail')
            or parent['spaceName'] != item['name'] or ','.join(item['ids']) != parent['spaceFootprints']
            or not np.allclose(parent.location, z_up(np.array([item['anchor']]))[0], atol=.0002, rtol=0)
            or len(groups) != 1 or len(existing) != len(parent.children) or len(existing) != SITE_PARTS[key]
            or len(set(names)) != len(names) or not set(existing).issubset(names)):
        raise RuntimeError(f'Unexpected structure for {key}, missing {set(existing) - set(names)}')
    added, changed = [], []
    for part in item['parts']:
        check_faces(part)
        name = part['name']
        obj = existing.get(name)
        if obj is None:
            added.append(add_part(part, parent, groups[0], revision=DISTRICT))
            continue
        if (obj.type != 'MESH' or obj.children or obj.get('spaceId') != prefix + name
                or obj.data.users != 1 or len(obj.data.materials) != 1
                or obj.data.materials[0].get('spaceMaterialId') != obj['spaceId']):
            raise RuntimeError('Unexpected mesh or shared asset: ' + name)
        source, mat = obj.data, obj.data.materials[0]
        same_finish = finish_matches(mat, part)
        # Retain the original object, hierarchy, transforms and web identity.
        # Replace just its edited data. Unchanged materials also stay linked.
        patch = add_part(part, parent, groups[0], revision=DISTRICT)
        replacement = patch.data.materials[0]
        if same_finish and matches(source, patch.data):
            unused = patch.data
            bpy.data.objects.remove(patch, do_unlink=True)
            bpy.data.meshes.remove(unused)
            bpy.data.materials.remove(replacement)
            continue
        if same_finish:
            patch.data.materials[0] = mat
        obj.data = patch.data
        obj['spaceCastShadow'] = patch['spaceCastShadow']
        bpy.data.objects.remove(patch, do_unlink=True)
        previous_name, material_name = source.name, mat.name
        bpy.data.meshes.remove(source)
        obj.data.name = previous_name
        unused = replacement if same_finish else mat
        if not unused.users:
            bpy.data.materials.remove(unused)
        obj.data.materials[0].name = material_name
        changed.append(name)
    parent['spaceRiversideDetail'] = DETAIL
    return added, dict(site=key, meshes=len(names), changed=changed, added=[o['spaceName'] for o in added],
                       triangles=sum(len(o.data.polygons) for o in parent.children))


def check_cameras(scene, cameras):
    # The preset key is stable, but Blender also addresses preview cameras
    # by their readable names. Fail before building any replacement meshes.
    presets = json.loads(CITY_CAMERAS.read_text(encoding='utf-8'))
    names = {}
    for key, preset in presets.items():
        name = 'Web review | ' + preset['en']
        if name in names and (key in cameras or names[name] in cameras):
            raise ValueError(f'Duplicate review camera {name}: {names[name]}, {key}')
        names[name] = key
    for key in cameras:
        name = 'Web review | ' + presets[key]['en']
        obj = scene.objects.get(name)
        if obj and (obj.type != 'CAMERA' or obj.get('space_review_camera') != key):
            raise RuntimeError('Review name already in use: ' + name)


def prepare(scene, sites, cameras):
    if (not bpy.app.background or Path(bpy.data.filepath).resolve() != SOURCE
            or scene.get('space_asset') != 'shanghai' or scene.get('space_contract') != 2
            or scene.get('spaceRiversideDetail') or not sites or len(set(sites)) != len(sites)):
        raise RuntimeError('Expected a background session with the first Bund pass')
    check_cameras(scene, cameras)
    start = source_fingerprint()
    with SOURCE.open('rb') as src:
        if hashlib.file_digest(src, 'sha256').hexdigest() != BASE:
            raise RuntimeError('The reviewed .blend has changed. Reconcile the affected objects in Blender.')
    assert_source_unchanged(start)
    rigs = export_snapshot(scene)
    edits = [s for s in sites if s in SITE_PARTS]
    additions = [s for s in sites if s not in SITE_PARTS]
    reports, removed = [], {}
    if additions:
        # The original authoring pass still refuses all existing identities.
        _, result = refine_pudong.prepare(scene, additions, [])
        reports, removed = result['sites'], result['removed']
        if result['district'] != 'bund':
            raise RuntimeError('Only Bund additions are supported here')
    before = {o: o.get('spaceId') for o in scene.objects if o.get('space_export')}
    roots = {k: obj for obj, k in before.items() if k}
    fresh = []
    for key in additions:
        roots['authored/bund/' + key]['spaceRiversideDetail'] = DETAIL
    for key in edits:
        # Work one site at a time to bound peak memory for detailed interiors.
        item, = json.loads(subprocess.check_output(['node', str(HERE / 'lujiazui_parts.mjs'), key]))
        if item['key'] != key:
            raise RuntimeError('Wrong site returned')
        extra, summary = revise(roots['authored/bund/' + key], item)
        fresh.extend(extra)
        reports.append(summary)
        del item
    for name in cameras:
        city_camera(scene, name)
    bpy.context.view_layer.update()
    final = {o for o in scene.objects if o.get('space_export')}
    if (final != set(before).union(fresh) or any(o.get('spaceId') != k for o, k in before.items())
            or len({o['spaceId'] for o in fresh} - set(roots)) != len(fresh)
            or export_snapshot(scene) != rigs):
        raise RuntimeError('Changed a scene identity or a hand-aimed rig')
    scene['spaceRiversideDetail'] = DETAIL
    assert_source_unchanged(start)
    return start, dict(district='bund', revision=DETAIL, sites=reports, removed=removed,
                       objects=len(final), rigs=list(rigs))
