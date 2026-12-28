"""Rebuild the reviewed Hongkou footprints in the open Shanghai master.

Run in background Blender on design/space/scenes/shanghai.blend. There is
deliberately no save operation here. An optional --preview writes just the
new night geometry next to a local /space snapshot, never the whole city.
"""
import argparse
from dataclasses import dataclass
from functools import partial
import hashlib
import json
import math
import os
from pathlib import Path
import struct
import subprocess
import sys

import bpy

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from facade_rig import export_snapshot
from hongkou_facade import LIGHTS, REVISION, Tower
import hongkou_towers as towers
from refine_peace_crown import SOURCE, assert_source_unchanged, source_fingerprint
from refine_pudong import MAP, fallback_faces
from refine_shipyard import check_source, make_group

SITE = 'AUTHORING | Hongkou riverfront'
ARCHIVE = 'ARCHIVE | Hongkou riverfront footprints'
KEY = 'spaceHongkouRiverRevision'
GROUND = -.65


@dataclass(frozen=True)
class Site:
    key: str
    name: str
    osm: str
    # Guard vertex order too. Several curtain-wall returns address specific edges.
    contour: str
    height: float
    builder: object
    estimated_height: bool = False


SITES = (
    Site('sdic', 'SDIC Shanghai', 'way/499430059', 'b36b7859baadf0ae', 188., towers.sdic),
    Site('pujiang', 'Pujiang International Finance Plaza', 'way/442978951',
         '39a681a7bf1fc034', 180., towers.pujiang),
    Site('raffles-west', 'Raffles City The Bund West', 'relation/19215204',
         'ee4d1f9970176c02', 263., partial(towers.twin, east=False)),
    Site('raffles-east', 'Raffles City The Bund East', 'way/730914401',
         '8c3ee641344af04f', 263., partial(towers.twin, east=True)),
    Site('river-158', 'Riverside tower 656626158', 'way/656626158',
         '856842264ca761e7', 130., towers.amber, True),
    Site('ruifeng', 'Ruifeng International', 'way/307911305',
         '49e5e6244775e28d', 99.6, towers.ruifeng),
    Site('river-148', 'Riverside block 1322937148', 'way/1322937148',
         '505d3b2353373141', 56., partial(towers.waterfront, height=56., floors=12), True),
    Site('river-157', 'Riverside block 656626157', 'way/656626157',
         '8ebd22e33af3c97e', 54., partial(towers.waterfront, height=54., floors=11), True),
)


def footprints():
    chosen = {site.osm: site for site in SITES}
    outlines = {}
    for poly in json.loads(MAP.read_text())['polygons']:
        osm = poly['id']
        if poly['kind'] != 'building' or osm not in chosen:
            continue
        stamp = hashlib.sha256(json.dumps(poly['points'], separators=(',', ':')).encode()).hexdigest()[:16]
        if (stamp != chosen[osm].contour or osm in outlines or poly.get('holes')
                or poly.get('heightSource') != 'fallback' or poly['height'] != 12 or poly['minHeight'] != 0):
            raise RuntimeError('Review the revised survey of ' + osm)
        outlines[osm] = [(x, -z) for x, z in poly['points'][:-1]]
    if len(outlines) != len(SITES):
        raise RuntimeError('Missing Hongkou footprint')
    return outlines


def add_building(site, points, city, group, palette):
    tower = Tower(points, int(site.osm.split('/')[1]))
    site.builder(tower)
    root = bpy.data.objects.new('HK ' + site.key, None)
    group.objects.link(root)
    root.parent = city
    root.location = (*tower.centre, GROUND)
    root['spaceId'] = 'authored/hongkou/' + site.key
    root['spaceFootprints'] = site.osm
    root['spaceName'] = site.name
    root['spaceSource'] = 'references/hongkou-river.md'
    root['spaceHeightMetres'] = site.height
    root['spaceHeightEstimated'] = site.estimated_height
    root['spaceEstimated'] = ('Height, ' if site.estimated_height else '') + 'floors, setbacks, facade, night lighting'
    root['space_export'] = root['spaceVisible'] = True
    children = tower.flush(root, group, palette)
    heights = [v.co.z for obj in children for v in obj.data.vertices]
    if abs(min(heights)) > .001 or abs(max(heights)-site.height) > .001:
        raise RuntimeError(f'Vertical extent of {site.key} is {min(heights)} to {max(heights)}')
    print('HONGKOU_SITE', site.key, site.osm, tuple(round(p, 3) for p in root.location),
          round(max(heights), 2), len(children), sum(len(o.data.polygons) for o in children), flush=True)
    return [root, *children]


def author(scene):
    """Called in memory. The scene owner handles any separately reviewed save."""
    check_source(scene)
    hw = subprocess.check_output(['sysctl', '-n', 'hw.model'], text=True).strip()
    if hw != 'Mac17,10':
        raise RuntimeError('Verify the approved MacBook Pro before updating Hongkou')
    token = source_fingerprint()
    rings = footprints()
    rigs = export_snapshot(scene)
    before = {o: o.get('spaceId') for o in scene.objects if o.get('space_export')}
    city, = [o for o, key in before.items() if key == 'root']
    if any(abs(city.matrix_world[i][j] - int(i == j)) > .0001 for i in range(4) for j in range(4)):
        raise RuntimeError('Check city world transform')
    occupied = {way for o in before for way in o.get('spaceFootprints', '').split(',') if way}
    if scene.get(KEY) or occupied.intersection(rings):
        raise RuntimeError('Inspect an existing authored site instead of replacing it')
    archive = make_group(scene, ARCHIVE)
    archive.hide_viewport = archive.hide_render = True
    removed = fallback_faces(scene, list(rings), archive, 'hongkou')
    expected = {key: len(points)*4-4 for key, points in rings.items()}
    if removed != expected:
        raise RuntimeError('Review the original fallback triangles')
    group = make_group(scene, SITE)
    palette, added = {}, []
    for site in SITES:
        added.extend(add_building(site, rings[site.osm], city, group, palette))
    bpy.context.view_layer.update()
    live = {o for o in scene.objects if o.get('space_export')}
    if (live != set(before).union(added) or any(o.get('spaceId') != key for o, key in before.items())
            or len({o['spaceId'] for o in added} - set(before.values())) != len(added)
            or export_snapshot(scene) != rigs):
        raise RuntimeError('Unexpected change in exported objects, identifiers or facade light rigs')
    scene[KEY] = REVISION
    scene['spaceHongkouObjectCount'] = len(added)
    print('HONGKOU_DELTA', len(before), len(added), len(rigs), len(palette),
          sum(removed.values()), len(archive.objects), flush=True)
    assert_source_unchanged(token)
    return added, palette


def preview_check(path, added):
    """Verify the exported selection, Y-up locations, emitted lamp powers and cap."""
    with path.open('rb') as handle:
        magic, version, size, length, kind = struct.unpack('<4sIII4s', handle.read(20))
        if (magic, version, size, kind) != (b'glTF', 2, path.stat().st_size, b'JSON'):
            raise RuntimeError('Invalid binary glTF preview')
        gltf = json.loads(handle.read(length))
    if (gltf.get('cameras') or gltf.get('images') or gltf.get('animations')
            or 'KHR_draco_mesh_compression' in gltf.get('extensionsUsed', [])):
        raise RuntimeError('Unexpected dependency in the Hongkou selection')
    nodes = {n.get('extras', {}).get('spaceId'): n for n in gltf['nodes']}
    if set(nodes) != {o['spaceId'] for o in added} or len(gltf['nodes']) != len(added):
        raise RuntimeError('Incomplete selection or unrelated objects in the Hongkou preview')
    for obj in added:
        node = nodes[obj['spaceId']]
        if obj.type == 'EMPTY':
            x, y, z = obj.location
            if math.dist(node['translation'], (x, z, -y)) > .0002:
                raise RuntimeError('Incorrect world origin ' + obj.name)
    found = {}
    for material in gltf['materials']:
        name = material['name']
        if not name.startswith('HK_L_'):
            continue
        strength = material.get('extensions', {}).get('KHR_materials_emissive_strength', {}).get('emissiveStrength', 1.)
        rgb = tuple(c*strength for c in material['emissiveFactor'])
        if math.dist(rgb, LIGHTS[name[3:]]) > .0005:
            raise RuntimeError('Incorrect luminous output ' + name + ' ' + str(rgb))
        found[name] = rgb
    required = {'HK_L_X_White', 'HK_L_X_Chord', 'HK_L_X_Silver', 'HK_L_X_Transom',
                'HK_L_Pujiang_Crown', 'HK_L_Raffles_Crown', 'HK_L_Raffles_Return',
                'HK_L_Amber_Grille', 'HK_L_Ruifeng_Blue'}
    if required.difference(found):
        raise RuntimeError('Missing riverfront lights ' + str(required.difference(found)))
    node = nodes['authored/hongkou/sdic/river-trusses']
    primitives = gltf['meshes'][node['mesh']]['primitives']
    cap, = [p for p in primitives if gltf['materials'][p['material']]['name'] == 'HK_L_X_White']
    if abs(gltf['accessors'][cap['attributes']['POSITION']]['max'][1]-188.) > .001:
        raise RuntimeError('Top SDIC cap lamps omitted')
    count = sum(gltf['accessors'][p['indices']]['count']//3 for m in gltf['meshes'] for p in m['primitives'])
    print('HONGKOU_GLB', size, 'bytes', count, 'triangles', len(found), 'emissive materials',
          'X cap 188m', flush=True)


def export_preview(destination, added, palette, token):
    """Write once. No silent replacements while a reader may be using this file."""
    target = destination.expanduser().absolute()
    root = HERE.parents[2]
    if (target.suffix != '.glb' or not target.stem.startswith('hongkou')
            or target.resolve() != target or target.exists() or not target.parent.is_dir()
            or not target.is_relative_to(root / '.tmp/cache') or os.stat(target.parent).st_dev != SOURCE.stat().st_dev):
        raise RuntimeError('Choose an unused hongkou*.glb path on the internal project cache volume')
    staging = target.with_name('.' + target.stem + '-' + str(os.getpid()) + '.glb')
    if staging.exists():
        raise RuntimeError('Unexpected prior staging file')
    previous = list(bpy.context.selected_objects)
    nodes = [(mat, next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'))
             for mat in palette.values()]
    try:
        for mat, node in nodes:
            node.inputs['Emission Strength'].default_value = mat['spaceIllumination']
        bpy.ops.object.select_all(action='DESELECT')
        for obj in added:
            obj.select_set(True)
        result = bpy.ops.export_scene.gltf(
            filepath=str(staging), export_format='GLB', use_selection=True,
            export_extras=True, export_attributes=True, export_yup=True, export_normals=True,
            export_animations=False, export_cameras=False, export_lights=False,
            export_draco_mesh_compression_enable=False, export_gpu_instances=False,
        )
        if 'FINISHED' not in result:
            raise RuntimeError('glTF export cancelled')
        preview_check(staging, added)
        assert_source_unchanged(token)
        os.link(staging, target)
        print('HONGKOU_PREVIEW', target, flush=True)
    finally:
        for _, node in nodes:
            node.inputs['Emission Strength'].default_value = 0.
        bpy.ops.object.select_all(action='DESELECT')
        for obj in previous:
            obj.select_set(True)
        staging.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--preview', type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    token = source_fingerprint()
    added, palette = author(bpy.context.scene)
    if args.preview:
        export_preview(args.preview, added, palette, token)
    assert_source_unchanged(token)
    print('HONGKOU_SOURCE_UNCHANGED', token, flush=True)


if __name__ == '__main__':
    main()

