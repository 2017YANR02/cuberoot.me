"""One-time height refinement of reviewed anonymous shells in the Shanghai master.

Use background Blender with --factory-startup --disable-autoexec. By default only validate
and rehearse the changes in memory. --save-reviewed requires the digest printed
by that rehearsal. A subsequent run cannot reapply an old review.
"""
import argparse
from collections import defaultdict
from hashlib import sha256
import json
from pathlib import Path
import sys

import bpy
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
SOURCE = (HERE.parent / 'scenes/shanghai.blend').resolve()


def source_fingerprint():
    st = SOURCE.stat()
    return st.st_dev, st.st_ino, st.st_size, st.st_mtime_ns, st.st_ctime_ns


def assert_source_unchanged(token):
    require(source_fingerprint() == token, 'Source changed during review')


def building_seed(osm_id):
    value = 0
    for c in osm_id:
        value = (value * 31 + ord(c)) % 9973
    return value


REVIEW = HERE.parent / 'references/shanghai-height-estimates-20261229.json'
MAP = HERE.parents[2] / 'core/packages/client/public/assets/space/shanghai-v1/huangpu.json'
REVISION = 'shanghai_remote_estimates_20261229'


def digest(path):
    h = sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(2 ** 22), b''):
            h.update(block)
    return h.hexdigest()


def require(ok, label):
    if not ok:
        raise RuntimeError(label)


def rehearse(obj, rows):
    """Identify whole prisms by footprint, height and seed, never by seed alone."""
    mesh = obj.data
    require(obj.type == 'MESH' and mesh.users == 1 and obj.matrix_world.is_identity, obj.name)
    attr = mesh.attributes['_BUILDINGDATA']
    require(attr.domain == 'POINT' and attr.data_type == 'FLOAT_VECTOR', attr.name)
    coords = np.empty((len(mesh.vertices), 3), np.float32)
    values = np.empty_like(coords)
    mesh.vertices.foreach_get('co', coords.ravel())
    attr.data.foreach_get('vector', values.ravel())
    require(len(mesh.loops) == 3 * len(mesh.polygons), 'Not triangulated: '+obj.name)
    faces = np.empty((len(mesh.polygons), 3), np.int32)
    mesh.loops.foreach_get('vertex_index', faces.ravel())
    xy = {}
    heights = np.empty(len(rows), np.float32)
    expected = []
    for i, (row, polygon) in enumerate(rows):
        ring = polygon['points']
        require(not polygon.get('holes') and ring[0] == ring[-1], row['id'])
        seed = building_seed(row['id'])
        corners = {(seed, round(x, 2), round(-z, 2)) for x, z in ring}
        require(not corners.intersection(xy), 'Shared corner with colliding seed: '+row['id'])
        xy.update(dict.fromkeys(corners, i))
        expected.append(len(corners))
        heights[i] = row['height']

    selected = np.full(len(coords), -1, np.int32)
    found = [set() for _ in rows]
    for index in np.flatnonzero(np.isin(values[:, 0], list({k[0] for k in xy}))):
        x, y, z = map(float, coords[index])
        key = (int(values[index, 0]), round(x, 2), round(y, 2))
        if key not in xy:
            continue
        i = xy[key]
        require(abs(values[index, 1]-12) < .001 and abs(values[index, 2]+.65) < .001 and
                min(abs(z+.65), abs(z-11.35)) < .001, 'Wrong shell: '+rows[i][0]['id'])
        selected[index] = i
        found[i].add((key, z > 0))

    ids = selected[faces]
    touched = ids[np.max(ids, axis=1) >= 0]
    require(np.all(touched == touched[:, :1]), 'Shared or ambiguous triangle: '+obj.name)
    counts = np.bincount(touched[:, 0], minlength=len(rows))
    for i, (row, _) in enumerate(rows):
        require(counts[i] == row['triangles'] and len(found[i]) == expected[i]*2,
                'Incomplete prism: '+row['id'])
    matched = selected >= 0
    tops = matched & (coords[:, 2] > 0)
    values[matched, 1] = heights[selected[matched]]
    coords[tops, 2] = heights[selected[tops]] - .65
    mesh.vertices.foreach_set('co', coords.ravel())
    attr.data.foreach_set('vector', values.ravel())
    mesh.update()
    # Verify both the geometry and the shader attribute, including every
    # unselected vertex in this batch, after Blender has committed the edit.
    copy = np.empty_like(coords)
    mesh.vertices.foreach_get('co', copy.ravel())
    require(np.array_equal(copy, coords), 'Vertex readback: '+obj.name)
    attr.data.foreach_get('vector', copy.ravel())
    require(np.array_equal(copy, values), 'Attribute readback: '+obj.name)
    return dict(buildings=len(rows), triangles=len(touched), roofVertices=int(np.sum(tops)))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--save-reviewed', metavar='DIGEST')
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    official = Path.home()/'Developer/cuberoot.me/design/space/scenes/shanghai.blend'
    require(bpy.app.background and SOURCE == official and
            SOURCE.stat().st_dev == Path.home().stat().st_dev, 'Expected the Pro internal disk')
    token = source_fingerprint()
    if not bpy.data.is_saved and not bpy.data.is_dirty:
        bpy.ops.wm.open_mainfile(filepath=str(SOURCE), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    require(bpy.data.is_saved and not bpy.data.libraries, 'Expected standalone master')
    require(SOURCE == official and Path(bpy.data.filepath).resolve() == SOURCE
            and SOURCE.stat().st_dev == Path.home().stat().st_dev, 'Wrong source path: '+str(SOURCE))
    require(not bpy.data.is_dirty, 'Unexpected unsaved changes')
    require(scene.get('space_contract') == 2 and scene.get('space_asset') == 'shanghai', 'Wrong scene')
    require(not scene.get(REVISION), 'Already applied')
    stamp = digest(REVIEW)
    review = json.loads(REVIEW.read_text())
    require(digest(SOURCE) == review['sourceBlendSha256'] and digest(MAP) == review['sourceMapSha256'],
            'New source or map. Produce a new independent review.')
    polygons = json.loads(MAP.read_text())['polygons']
    by_mesh = defaultdict(list)
    seen = set()
    for row in review['applied']:
        p = polygons[row['mapIndex']]
        require(p['id'] == row['id'] and p['id'] not in seen and p['kind'] == 'building'
                and not p.get('name') and p['heightSource'] == 'fallback' and p['height'] == 12
                and p['minHeight'] == 0 and row['confidence'] in ('high', 'medium')
                and 0 < row['height'] <= 80 and row['height'] != 12, p['id'])
        by_mesh[row['meshId']].append((row, p))
        seen.add(p['id'])
    objects = [o for o in scene.objects if o.get('space_export') and o.get('spaceId') in by_mesh]
    require(len(objects) == len(by_mesh) and {o['spaceId'] for o in objects} == set(by_mesh),
            'Missing or duplicated export batches')
    results = [rehearse(obj, by_mesh[obj['spaceId']]) for obj in objects]
    summary = dict(meshes=len(objects), review=stamp, **{k:sum(r[k] for r in results) for k in results[0]})
    assert_source_unchanged(token)
    print('HEIGHT_REVIEW '+json.dumps(summary), flush=True)
    if args.save_reviewed:
        require(args.save_reviewed == stamp == digest(REVIEW) and digest(MAP) == review['sourceMapSha256'],
                'Stale height review')
        scene[REVISION] = stamp
        bpy.context.preferences.filepaths.save_version = 0
        assert_source_unchanged(token)
        require('FINISHED' in bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE), compress=True), 'Save failed')
        print('HEIGHT_SAVED '+digest(SOURCE), flush=True)


if __name__ == '__main__':
    main()
