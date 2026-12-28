"""Author selected Shanghai sites once in the current, edited Shanghai scene.

Run in background Blender with -- <site keys>. After reviewing the geometry,
use --save-reviewed with the same keys. Existing authored sites are immutable
to this importer. Further edits belong in the saved Blender objects.
"""
import argparse
from collections import Counter
from pathlib import Path
import subprocess
import sys
import json

import bpy
import bmesh
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from facade_rig import export_snapshot
from preview_cameras import city_camera
from refine_bund_entrances import archive_mesh
from refine_lujiazui import archive_children, add_part, unpack, z_up, KEY, REVISION
from refine_peace_crown import SOURCE, source_fingerprint, assert_source_unchanged

MAP = HERE.parents[2] / 'core/packages/client/public/assets/space/shanghai-v1/huangpu.json'


def building_seed(osm_id):
    value = 0
    for c in osm_id:
        value = (value * 31 + ord(c)) % 9973
    return value


def fallback_faces(scene, ids, archive, district='pudong'):
    """Match the captured footprint, including buried caps, never a bounding box."""
    polygons = [p for p in json.loads(MAP.read_text())['polygons'] if p['kind'] == 'building' and p['id'] in ids]
    if {p['id'] for p in polygons} != set(ids) or len(set(ids)) != len(ids):
        raise RuntimeError('Missing or duplicate site IDs')
    selected = {}
    expected, removed = Counter(), Counter()
    for p in polygons:
        rings = [p['points'], *p.get('holes', [])]
        if any(r[0] != r[-1] for r in rings):
            raise RuntimeError('Unexpected open ring: ' + p['id'])
        count = sum(len(r) - 1 for r in rings)
        expected[p['id']] += 4 * count - 4 + 4 * (len(rings) - 1)
        corners = {(round(x, 2), round(-z, 2), round(y - .65, 2)) for r in rings
                   for x, z in r for y in (p['minHeight'], p['height'])}
        selected.setdefault(building_seed(p['id']), []).append((p['id'], corners))
    for obj in list(scene.objects):
        if obj.type != 'MESH' or not obj.get('space_export') or '_BUILDINGDATA' not in obj.data.attributes:
            continue
        data = obj.data
        values = np.empty((len(data.vertices), 3), dtype=np.float32)
        data.attributes['_BUILDINGDATA'].data.foreach_get('vector', values.ravel())
        indices = np.flatnonzero(np.isin(values[:, 0], list(selected)))
        if not len(indices):
            continue
        hits = {}
        for index in indices:
            xyz = tuple(round(x, 2) for x in data.vertices[int(index)].co)
            options = {key for key, corners in selected[int(values[index, 0])] if xyz in corners}
            if options:
                hits[index] = options
        if not hits:
            continue
        delete = set()
        for face in data.polygons:
            if face.vertices[0] not in hits:
                continue
            common = set.intersection(*(hits.get(i, set()) for i in face.vertices))
            if len(common) > 1:
                raise RuntimeError('Ambiguous face: ' + obj.name)
            if common:
                removed[common.pop()] += 1
                delete.add(face.index)
        if not delete:
            continue
        # One hidden snapshot per source batch, even if successive sites
        # in other districts use the same material batch.
        if not any(o.get('archivedSpaceId') == obj['spaceId'] for o in archive.objects):
            archive_mesh(obj, archive)
            archive.objects[-1].name = district.title() + ' before | ' + obj.name
        original = len(data.polygons)
        mesh = bmesh.new()
        try:
            mesh.from_mesh(data)
            mesh.faces.ensure_lookup_table()
            bmesh.ops.delete(mesh, geom=[mesh.faces[i] for i in delete], context='FACES')
            mesh.to_mesh(data)
        finally:
            mesh.free()
        data.update()
        if len(data.polygons) != original - len(delete) or '_BUILDINGDATA' not in data.attributes:
            raise RuntimeError('Unexpected edit to city mesh: ' + obj.name)
    if expected != removed:
        raise RuntimeError(f'Check site geometry. Expected {expected}, removed {removed}')
    return removed



def exported_object(scene, path):
    # Early Blender archives can still carry the original spaceId. Only
    # the one live mesh or instance holder may be edited.
    live = [o for o in scene.objects if o.get('space_export') and o.get('spaceId') == path]
    if len(live) != 1:
        raise RuntimeError(f'Expected one live object at {path}, found {len(live)}')
    return live[0]


def retire_canopies(scene, points, archive):
    """Move only triangle-centroid trees over replanted parcels into the archive."""
    holder = exported_object(scene, 'root/148')
    key = lambda xyz: tuple(round(v, 3) for v in xyz)
    # Match Blender's float32 storage before rounding. A double-precision
    # centroid near the West Bund can fall on the other side of a millimetre.
    expected = Counter(key(tuple(float(np.float32(v)) for v in (x, -z, y))) for x, y, z in points)
    chosen = [c for c in holder.children if key(c.location) in expected]
    if (Counter(key(c.location) for c in chosen) != expected
            or any(c.get('spaceId') or not c.get('space_export') for c in chosen)
            or len(holder.children) != holder.get('spaceInstanceCount')):
        raise RuntimeError('Check the park canopy batch')
    old = bpy.data.objects.new('Binjiang Park | original canopy instances', None)
    archive.objects.link(old)
    old.matrix_world = holder.matrix_world.copy()
    old['space_export'] = False
    for child in chosen:
        for c in list(child.users_collection):
            c.objects.unlink(child)
        archive.objects.link(child)
        child.parent = old
        child['space_export'] = False
    holder['spaceInstanceCount'] -= len(chosen)
    return chosen


def replace_plaza_ground(scene, source, archive):
    """Open the background plane around the actual court and stair flight."""
    obj = exported_object(scene, 'root/1')
    old = obj.data
    original = len(old.vertices) == 4 and len(old.polygons) == 2
    if (not original and not obj.get('spaceCourtOpening')) or obj.get('spaceRenderOrder') != -1:
        raise RuntimeError('Expected city backdrop with known cuts')
    points = unpack(source, 'position', 3).astype(np.float64)
    uv = unpack(source, 'uv', 2).copy()
    faces = unpack(source, 'indices', 3, '<u4')
    if (len(uv) != len(points) or faces.max() >= len(points)
            or len(faces) != len(points) - 2 + 2 * source['courts']):
        raise RuntimeError('Unexpected ground triangulation')
    # The backing mesh has its own rotation and scale. Retain its four
    # original corners exactly; transform only the new inner edge.
    matrix = np.array(obj.matrix_world.inverted(), dtype=np.float64)
    vertices = z_up(points)
    for i, (x, y, _) in enumerate(points):
        if max(abs(x), abs(y)) < 100000:
            vertices[i] = (matrix @ [x - 2000, y - 6000, -1, 1])[:3]
            vertices[i, 1] = 0.
    # Re-triangulate the combined courts while keeping every previous
    # control point, including any hand edits, in its original location.
    if not original:
        for v in old.vertices:
            if np.min(np.linalg.norm(vertices - np.array(v.co), axis=1)) > .006:
                raise RuntimeError('Ground update would move an existing edge')
    archive_mesh(obj, archive)
    mesh = bpy.data.meshes.new('Shanghai | pavement with sunken courts')
    mesh.from_pydata(vertices.tolist(), [], faces.tolist())
    if mesh.validate():
        raise RuntimeError('Invalid pavement cut')
    mesh.update()
    uv[:, 1] = 1. - uv[:, 1]
    layer = mesh.uv_layers.new(name='UVMap')
    layer.data.foreach_set('uv', uv[faces].ravel())
    mesh.materials.append(old.materials[0])
    obj.data = mesh
    obj['spaceCourtOpening'] = True


def replace_paving(scene, sources, archive, *, driving=False, lawn=False):
    """Keep all but the exact landscape or roadway triangles replaced by a new site."""
    path, suffix = ('root/2/2', 'bund-street-false-true') if driving else ('root/2/3', 'bund-street-true-false')
    if lawn:
        # Original 0..2 km square grass batch above both sunken courtyards.
        path = 'root/34'
    original = exported_object(scene, path)
    mesh = original.data
    if not lawn and not mesh.materials[0].get('spaceShaderKey', '').endswith(suffix):
        raise RuntimeError('Unexpected street material on ' + path)
    return remove_exact_faces(original, sources, archive)


def remove_exact_faces(original, sources, archive):
    # Remove only triangles from the former capture. Unrelated hand edits
    # remain intact and any moved or missing source triangle stops the import.
    mesh = original.data
    data = np.empty((len(mesh.vertices), 3), dtype=np.float32)
    mesh.vertices.foreach_get('co', data.ravel())

    def facet(triangle):
        return tuple(sorted(tuple(v) for v in triangle))

    wanted = Counter(facet(t) for s in sources
                     for t in z_up(unpack(s, 'position', 3)).reshape(-1, 3, 3))
    vertices = {v for f in wanted for v in f}
    candidates = {i for i, v in enumerate(data) if tuple(v) in vertices}
    hits = []
    for poly in mesh.polygons:
        if poly.vertices[0] not in candidates:
            continue
        key = facet(data[list(poly.vertices)])
        if wanted[key]:
            wanted[key] -= 1
            hits.append(poly.index)
    if sum(wanted.values()) or not hits:
        raise RuntimeError('Unmatched landscape or street faces: ' + str(sum(wanted.values())))
    if not any(o.get('archivedSpaceId') == original['spaceId'] for o in archive.objects):
        archive_mesh(original, archive)
    bm = bmesh.new()
    try:
        bm.from_mesh(mesh)
        bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[bm.faces[i] for i in hits], context='FACES')
        bm.to_mesh(mesh)
    finally:
        bm.free()
    mesh.update()
    return len(hits)


def preserve_lobby(children, archive):
    """Keep the imported lower walls behind the hand-built portal screens."""
    for finish in ('glass', 'piers', 'recess'):
        path = 'authored/jin-mao/jin-mao-tier-01-' + finish
        obj, = [item for item in children if item.get('spaceId') == path]
        archive_mesh(obj, archive)
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        try:
            bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces],
                                   dist=.00001, plane_co=(0, 0, 12.12),
                                   plane_no=(0, 0, 1), clear_outer=True)
            if not bm.faces or max(v.co.z for v in bm.verts) > 12.121:
                raise RuntimeError('Failed to isolate Jin Mao lobby: ' + finish)
            bm.to_mesh(obj.data)
            obj.data.update()
        finally:
            bm.free()


def trim_skywalk(children, archive):
    """Keep the authored walking surface and its UVs, inside the new jambs."""
    import refine_swfc_skywalk as hall
    import refine_swfc_top as top
    for path in ('swfc-floor-finish-20260913/floor', 'swfc-top-20260910/root/132/1/SWFC soffit panels'):
        obj, = [item for item in children if item.get('spaceId') == path]
        archive_mesh(obj, archive)
        part = hall.Mesh()
        for polygon in hall.parts_of(obj):
            clipped = top.clip(top.clip(polygon, 0, -27.5, True), 0, 27.5, False)
            hall.face(part, clipped)
        if not part.faces:
            raise RuntimeError('Empty skywalk after trimming ' + path)
        hall.install(obj, part)


def prepare(scene, sites, cameras, *, author_revision=None, source=None):
    if (not bpy.app.background or Path(bpy.data.filepath).resolve() != SOURCE
            or scene.get('space_contract') != 2 or scene.get('space_asset') != 'shanghai'
            or scene.get(KEY) != REVISION):
        raise RuntimeError('Open the current Shanghai source with the Oriental Pearl revision')
    original = {o: o.get('spaceId') for o in scene.objects if o.get('space_export')}
    # One authoring key must never be applied twice, even if its district
    # label changes in a later catalogue.
    roots = {f'authored/{area}/{key}' for key in sites for area in ('bund', 'pudong', 'xuhui')}
    if roots.intersection(original.values()) or len(set(sites)) != len(sites):
        raise RuntimeError('This site is already authored. Edit it in Blender.')
    start = source_fingerprint()
    rigs = export_snapshot(scene)
    city, = [o for o, key in original.items() if key == 'root']
    if source is None:
        source = json.loads(subprocess.check_output(['node', str(HERE / 'lujiazui_parts.mjs'), *sites]))
    if [s['key'] for s in source] != sites:
        raise RuntimeError('Authoring input mismatch')
    districts = {item.get('district', 'pudong') for item in source}
    if len(districts) != 1 or not districts.issubset({'bund', 'pudong', 'xuhui'}):
        raise RuntimeError('Author one known district per pass')
    district = districts.pop()
    bund = district in ('bund', 'xuhui')
    revision = author_revision or ('north-bund-20261224' if bund else REVISION)
    label = f'ARCHIVE | {district.title()} district batches (not exported)'
    archive = scene.collection.children.get(label)
    if archive is None:
        archive = bpy.data.collections.new(label)
        scene.collection.children.link(archive)
        archive.hide_viewport = archive.hide_render = True
    removed = fallback_faces(scene, [key for site in source if 'replace' not in site for key in site['ids']], archive, district)
    lawns = [lawn for s in source for lawn in s.get('lawns', [])]
    if lawns:
        removed['lawn triangles'] = replace_paving(scene, lawns, archive, lawn=True)
    for site in source:
        if 'channel' in site:
            for i, batch in enumerate(site['channel']):
                obj = exported_object(scene, f'root/4/{i}')
                removed[f'channel {i} triangles'] = remove_exact_faces(obj, [batch], archive)
    walks = [s['walks'] for s in source if 'walks' in s]
    if walks:
        removed['footway triangles'] = replace_paving(scene, walks, archive)
    drives = [s['drive'] for s in source if 'drive' in s]
    if drives:
        removed['driveway triangles'] = replace_paving(scene, drives, archive, driving=True)
    retired = set()
    for item in source:
        if item.get('canopies'):
            retired.update(retire_canopies(scene, item['canopies'], archive))
            removed['park canopy instances'] = len(retired)
        if 'ground' in item:
            replace_plaza_ground(scene, item['ground'], archive)
    new, report = [], []
    for site in source:
        collection = bpy.data.collections.new('AUTHORING | ' + site['name'])
        scene.collection.children.link(collection)
        if 'replace' in site:
            # Reuse each edited parent, its transform and the exact set of
            # reviewed children outside this particular scope of replacement.
            path = site['replace']
            parent, = [o for o, key in original.items() if key == path]
            children = list(parent.children)
            expected = {f'{path}/{i}' for i in range(len(children))}
            if path == 'root/147/8/20':
                # No. 33 already has its own local frame and a fitted window
                # pass. Keep that frame and archive precisely its six meshes.
                expected = {f'{path}/{i}' for i in range(5)}
                expected.add('shanghai-landmarks-20260908/' + path + '/Former British Consulate fitted window muntins')
                if not bund or parent.get('spaceBundSite') or site['key'] != 'waitanyuan':
                    raise RuntimeError('Expected unmodified Bund 33')
            elif path == 'root/132/2':
                expected = {f'{path}/{i}' for i in range(4)}
                expected.update('shanghai-landmarks-20260908/' + path + '/Shanghai Tower ' + suffix for suffix in
                                ('crown inner skin', 'physical floor and vertical grid', 'recessed crown structure'))
            elif path == 'root/132/0':
                # Floors 1 and 2 have a detailed portal, canopy and lighting
                # study. Only the cladding above this datum is superseded.
                preserve_lobby(children, archive)
                expected = {f'authored/jin-mao/jin-mao-tier-{i:02d}-{finish}' for i in range(1, 13)
                            for finish in ('glass', 'piers', 'recess', 'steel') if i > 1 or finish == 'steel'}
                expected.update('authored/jin-mao/jin-mao-crown-' + s for s in ('glazing', 'metalwork', 'tie-rods'))
                children = [c for c in children if original.get(c) in expected]
            elif path == 'root/132/1':
                expected = {f'{path}/{i}' for i in range(4)}
                expected.update(('shanghai-landmarks-20260908/root/132/1/SWFC aperture soffit battens',
                                 'shanghai-landmarks-20260908/root/132/1/SWFC curtain wall mullions and floor rails',
                                 'swfc-top-20260911/root/132/1/SWFC canopy coating',
                                 'swfc-top-20260910/root/132/1/SWFC top glass'))
                trim_skywalk(children, archive)
                children = [c for c in children if original.get(c) in expected]
            if (parent.type != 'EMPTY' or parent.get('spaceName', parent.name) != site['name']
                    or parent.get('spacePudongSite') or not children
                    or any(c.type != 'MESH' or c.children for c in children)
                    or {original.get(c) for c in children} != expected):
                raise RuntimeError('Expected original assembly: ' + path)
            retired.update(children)
            archive_children(parent, archive, selected=children)
            removed['replaced meshes'] += len(children)
            if path == 'root/132/0':
                parent['reconstruction'] = dict(height=420.5, floors=88, lobbyFloors=2,
                    sectionFloors=[16, 12, 11, 9, 9, 7, 6, 5, 4, 3, 2, 1, 1], penthouseTiers=4,
                    estimated=['plan setbacks', 'spire metalwork', 'lighting'])
            if path == 'root/132/2':
                parent['spaceFacadeDetail'] = dict(height=632., twistDegrees=120., crownInnerSkin=True,
                    bays=144, verticalCourses=117, skyGardens=21, transferBelts=8, turbineGroups=3,
                    estimated=['exterior finish', 'crown cut', 'interior fixtures', 'lighting'])
        else:
            parent = bpy.data.objects.new(site['name'], None)
            collection.objects.link(parent)
            parent.parent = city
            parent['spaceId'] = f'authored/{district}/' + site['key']
            parent['spaceName'] = site['name']
            parent['space_export'] = parent['spaceVisible'] = True
            new.append(parent)
        parent.location = z_up(np.array([site['anchor']]))[0]
        parent['spaceBundSite' if bund else 'spacePudongSite'] = site['key']
        parent['spaceFootprints'] = ','.join(site['ids'])
        if 'walksAndDrives' in site:
            parent['spaceFootways'] = ','.join(map(str, site['walksAndDrives']))
        parent['spaceNorthBundRevision' if bund else KEY] = revision
        # Authored additions may have their own lights even outside the Bund.
        if 'facade' in site and 'replace' not in site:
            for field, value in site['facade'].items():
                if value is not None:
                    parent[field] = value
        parts = [add_part(part, parent, collection, revision=revision) for part in site['parts']]
        if site['key'] == 'waitanyuan':
            # Bund 33 has new modeled joinery and custom arch and brick
            # materials. The 2026-09 counts cover only the old fitted inserts
            # and UV-mapped stone. Keep those counts with the retired meshes.
            if parent.get('spaceFacadeRig') or parent.get('bundNumber') != 33:
                raise RuntimeError('Unexpected Bund 33 identity or hand-aimed lighting rig')
            archive['bund33PreviousDetail'] = parent['spaceFacadeDetail'].to_dict()
            for field in ('frontage', 'groundBayPitch', 'groundOpeningWidth', 'facadeLighting', 'reconstruction'):
                parent[field] = site['facade'][field]
            shaders = [material['spaceShaderKey'] for part in parts for material in part.data.materials]
            if not all(f'bund-waitanyuan-{key}-v1' in shaders for key in ('arch', 'brick', 'pane', 'tile', 'blind')):
                raise RuntimeError('Former consulate arch, brick, glazing, roof or shutters missing')
            parent['spaceFacadeDetail'] = dict(bundNumber='33', fittedWindows=0,
                stoneMeshes=sum('bund-stone' in shader for shader in shaders),
                galleryBays=5, modeledJoinery=True, estimated=['bay depths', 'lighting', 'landscaping'])
        new.extend(parts)
        report.append(dict(site=site['key'], meshes=len(parts),
                           triangles=sum(len(obj.data.polygons) for obj in parts)))
    for name in cameras:
        city_camera(scene, name)
    bpy.context.view_layer.update()
    final = {obj for obj in scene.objects if obj.get('space_export')}
    if (final != set(original).difference(retired).union(new) or any(obj.get('spaceId') != key for obj, key in original.items() if obj not in retired)
            or len({o['spaceId'] for o in new} - set(original.values())) != len(new)
            or export_snapshot(scene) != rigs):
        raise RuntimeError('Unexpected identity or facade light changes')
    assert_source_unchanged(start)
    return start, dict(district=district, revision=revision, sites=report, removed=removed, objects=len(final), rigs=list(rigs))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('sites', nargs='+')
    parser.add_argument('--camera', action='append', default=[])
    parser.add_argument('--save-reviewed', action='store_true')
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
    start, report = prepare(bpy.context.scene, args.sites, args.camera)
    print(report['district'].upper() + ' ' + json.dumps(report), flush=True)
    if args.save_reviewed:
        assert_source_unchanged(start)
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE), compress=True)


if __name__ == '__main__':
    main()
