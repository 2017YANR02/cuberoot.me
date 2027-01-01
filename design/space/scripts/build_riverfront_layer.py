"""Build or re-export the meter-aligned riverfront collection of shanghai.blend.

Run Blender in background factory mode, with -- <lujiazui_parts.json>.
To regenerate an unchanged component supply --replace <previous component SHA>.
To export artist edits, open the component in Blender and use -- --export.
For long builds, add --save-only and reopen the checked file for --export
in a fresh Blender process to release the construction buffers.
The base .blend and all its original meshes are deliberately left untouched.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
import argparse
import gc
import struct
import hashlib
import json
import os
import subprocess
import sys

import bpy
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from archive_geometry import check_export_tree
from pack_gltf import _chunks, _read_document, atomic_write, blend_receipt, pack
from refine_lujiazui import add_part, z_up
from refine_peace_crown import ROOT, SOURCE, source_fingerprint, assert_source_unchanged

PART = SOURCE.with_name('shanghai-riverfront.blend')
ASSETS = ROOT / 'core/packages/client/public/assets/space'
OUTPUT = ROOT / '.local-data/space/shanghai-increment'
REVISION = 'riverfront-20261231'


def verify_volume():
    home = Path.home() / 'Developer/cuberoot.me/design/space/scenes'
    if (subprocess.check_output(['sysctl', '-n', 'hw.model'], text=True).strip() != 'Mac17,10'
            or SOURCE != home / 'shanghai.blend' or PART.resolve() != PART
            or SOURCE.stat().st_dev != Path('/System/Volumes/Data').stat().st_dev
            or OUTPUT.resolve() != OUTPUT):
        raise RuntimeError('Check the MacBook Pro and the internal scene directory')


def read_sites(path):
    """Read the one-record-per-line array emitted by lujiazui_parts.mjs."""
    with path.open('rb') as stream:
        # The old writer emitted a single compact array. Keep accepting it.
        first, closed = True, False
        for line in stream:
            line = line.strip()
            if not line:
                continue
            if closed or first and not line.startswith(b'[') or line[-1:] not in (b',', b']'):
                raise ValueError('Invalid riverfront array')
            closed = line.endswith(b']')
            if first and closed:
                yield from json.loads(line)
            else:
                yield json.loads(line[int(first):-1])
            first = False
        if not closed:
            raise ValueError('Truncated riverfront array')


def build(sites, base, previous):
    if bpy.data.filepath:
        raise RuntimeError('Expected a factory session')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.edit.use_global_undo = False
    scene = bpy.context.scene
    scene['space_contract'] = 2
    scene['spaceBase'] = base
    root = bpy.data.objects.new('Shanghai', None)
    scene.collection.objects.link(root)
    root['spaceId'] = 'root'
    root['space_export'] = root['spaceVisible'] = True
    root['spaceSurveyBase'] = base
    collections = {}
    for district in ['bund', 'pudong', 'xuhui']:
        collection = bpy.data.collections.new('Shanghai | ' + district)
        scene.collection.children.link(collection)
        collections[district] = collection
    seen = set()
    for site in sites:
        if site['key'] in seen or site['district'] not in collections:
            raise RuntimeError('Duplicate key or unknown district: ' + site['key'])
        seen.add(site['key'])
        district = site['district']
        collection = collections[district]
        if set(site) - {'ids', 'name', 'key', 'parts', 'district', 'anchor'}:
            raise RuntimeError('Non-building replacement requires a full authoring pass: ' + site['key'])
        parent = bpy.data.objects.new(site['name'], None)
        collection.objects.link(parent)
        parent.parent = root
        parent.location = z_up(np.array([site['anchor']]))[0]
        parent['spaceId'] = f"authored/{district}/{site['key']}"
        parent['spaceName'] = site['name']
        parent['space_export'] = parent['spaceVisible'] = True
        parent['spacePudongSite' if district == 'pudong' else 'spaceBundSite'] = site['key']
        parent['spaceFootprints'] = ','.join(site['ids'])
        for part in site['parts']:
            add_part(part, parent, collection, revision=REVISION, runtime_cutouts=True)
    bpy.context.view_layer.update()
    if not seen or len(root.children) != len(seen):
        raise RuntimeError('Unexpected district')
    validate(scene, base)
    if PART.exists() and (not previous or blend_receipt(PART).get('blendSha256') != previous):
        raise RuntimeError('Component exists or changed. Retain artist edits and re-export instead.')
    # Keep Blender's own backup when replacing the explicitly reviewed version.
    bpy.context.preferences.filepaths.save_version = 1
    # Blender's parallel compressor can briefly retain a second mesh-sized
    # buffer. Save the large component as an ordinary uncompressed .blend.
    # Backup compression can run after the authoring process exits.
    gc.collect()
    if 'FINISHED' not in bpy.ops.wm.save_as_mainfile(filepath=str(PART), compress=False):
        raise RuntimeError('Failed to save the new collection')


def validate(scene, base):
    check_export_tree(scene)
    if scene.get('space_contract') != 2 or scene.get('spaceBase') != base:
        raise RuntimeError('This component belongs to another city')
    root, = [o for o in scene.objects if o.get('spaceId') == 'root']
    if root.get('spaceSurveyBase') != base or root.parent or not root.matrix_world.is_identity:
        raise RuntimeError('Moved city origin')
    sites = []
    lots = set()
    ids = {root['spaceId']}
    for obj in root.children:
        key = obj.get('spaceBundSite') or obj.get('spacePudongSite')
        if not key or key in sites or not obj.children:
            raise RuntimeError('Invalid site ' + obj.name)
        sites.append(key)
        ids.add(obj['spaceId'])
        for lot in filter(None, obj['spaceFootprints'].split(',')):
            if lot in lots:
                raise RuntimeError('Duplicate lot ' + lot)
            lots.add(lot)
        for o in obj.children:
            if o.type != 'MESH' or not o.data.polygons or o.children or len(o.data.materials) != 1:
                raise RuntimeError('Unexpected mesh ' + o.name)
            ids.add(o['spaceId'])
    if len(ids) != len(scene.objects) or not sites:
        raise RuntimeError('Unexpected hierarchy or repeated mesh ID')
    print('RIVERFRONT_CHECKED', len(sites), len(lots), len(ids), flush=True)
    return sorted(sites)


def join_banks(parts, raw, expected):
    """Join textureless static site trees. Never rewrite vertex or index data."""
    doc = root = None
    blocks, emitted = [], set()
    total = 0
    for path in parts:
        with path.open('rb') as stream:
            src, offset = _read_document(stream)
        size = path.stat().st_size - offset
        table = ('meshes', 'materials', 'accessors', 'bufferViews')
        if (set(src) != {'scene', 'scenes', 'nodes', 'buffers', 'asset', *table} or
                src['scene'] != 0 or len(src['scenes']) != 1 or size % 4 or
                src['buffers'] != [{'byteLength': size}]):
            raise ValueError('Expected one embedded buffer and a static riverfront scene')
        scene = src['scenes'][0].copy()
        origin, = scene.pop('nodes')
        nodes = src['nodes']
        group = nodes[origin].copy()
        children = group.pop('children')
        if group['extras']['spaceId'] != 'root':
            raise ValueError('Unexpected riverfront root')
        if doc is None:
            root = dict(group, children=[])
            doc = dict(asset=src['asset'], scene=0, scenes=[dict(scene, nodes=[0])], nodes=[root],
                       meshes=[], materials=[], accessors=[], bufferViews=[])
            emitted.add('root')
        elif ({**group, 'children': root['children']} != root or doc['scenes'][0] != dict(scene, nodes=[0])
              or doc['asset'] != src['asset']):
            raise ValueError('Inconsistent riverfront transform or source')
        # The glTF exporter can place the root before or after its descendants.
        base = len(doc['nodes'])
        node_map = {i: base+i-(i > origin) for i in range(len(nodes)) if i != origin}
        root['children'].extend(node_map[i] for i in children)
        for i, node in enumerate(nodes):
            if i == origin:
                continue
            key = node['extras']['spaceId']
            if key in emitted or 'skin' in node or 'extensions' in node:
                raise ValueError('Duplicate or unsupported riverfront node ' + key)
            emitted.add(key)
            if 'children' in node:
                node['children'] = [node_map[n] for n in node['children']]
            if 'mesh' in node:
                node['mesh'] += len(doc['meshes'])
            doc['nodes'].append(node)
        for mesh in src['meshes']:
            for prim in mesh['primitives']:
                if 'targets' in prim or 'extensions' in prim:
                    raise ValueError('Unexpected riverfront primitive')
                prim['material'] += len(doc['materials'])
                prim['indices'] += len(doc['accessors'])
                for key in prim['attributes']:
                    prim['attributes'][key] += len(doc['accessors'])
        for a in src['accessors']:
            if 'sparse' in a:
                raise ValueError('Unexpected sparse accessor')
            a['bufferView'] += len(doc['bufferViews'])
        for view in src['bufferViews']:
            view['byteOffset'] = view.get('byteOffset', 0) + total
        for key in table:
            doc[key].extend(src[key])
        blocks.append((path, offset, size))
        total += size
    if not doc or emitted != expected:
        raise ValueError('Missing or unexpected sites in batch export')
    doc['buffers'] = [{'byteLength': total}]
    data = json.dumps(doc, separators=(',', ':'), allow_nan=False).encode()
    data += b' ' * (-len(data) % 4)
    length = 28 + len(data) + total
    if length > 0xffffffff:
        raise ValueError('Riverfront component exceeds GLB size limit')
    with raw.open('xb') as output:
        output.write(struct.pack('<4sIII4s', b'glTF', 2, length, len(data), b'JSON'))
        output.write(data)
        output.write(struct.pack('<I4s', total, b'BIN\0'))
        for path, offset, size in blocks:
            with path.open('rb') as stream:
                for block in _chunks(stream, offset, size):
                    output.write(block)
        if output.tell() != length:
            raise ValueError('Riverfront batch length mismatch')


def export_banks(scene, raw, *, release_batches=False):
    expected = {o["spaceId"] for o in scene.objects}
    # Keep whole sites together. Blender otherwise holds the entire binary
    # payload and transient copies at once, even in a fresh export process.
    root, = [obj for obj in scene.objects if obj.get('spaceId') == 'root']
    partitions, batch, weight = [], [], 0
    for site in root.children:
        members = site.children
        faces = sum(len(m.data.polygons) for m in members)
        if batch and weight + faces > 950_000:
            partitions.append(batch)
            batch, weight = [], 0
        batch.extend((site, *members))
        weight += faces
    partitions.append(batch)
    selected = [] if release_batches else list(bpy.context.selected_objects)
    files = []
    try:
        for i, objects in enumerate(partitions):
            bpy.ops.object.select_all(action='DESELECT')
            root.select_set(True)
            for obj in objects:
                obj.select_set(True)
            path = raw.with_name(f'banks-{i}.glb')
            result = bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_yup=True,
                use_selection=True, export_extras=True, export_attributes=True, export_animations=False,
                export_cameras=False, export_lights=False, export_image_format='NONE')
            if 'FINISHED' not in result:
                raise RuntimeError('Riverfront export failed')
            files.append(path)
            if release_batches:
                # Only the disposable background copy. A partition owns
                # complete sites. Keep shared meshes for subsequent sites.
                meshes = [o.data for o in objects if o.type == 'MESH' and o.data.users == 1]
                bpy.data.batch_remove(ids=[*objects, *meshes])
            gc.collect()
            print('BANK_BATCH', i+1, len(partitions), len(objects), path.stat().st_size, flush=True)
    finally:
        bpy.ops.object.select_all(action='DESELECT')
        for obj in selected:
            obj.select_set(True)
    join_banks(files, raw, expected)


def run(args):
    if args.release_batches and not (args.export and bpy.app.background):
        raise RuntimeError('--release-batches requires a background export of a saved file')
    verify_volume()
    token = source_fingerprint()
    base = json.loads((ASSETS/'blender-v1/shanghai.json').read_text())
    if base['sha256'] != json.loads((ASSETS/'shanghai-stream/index.json').read_text())['source']:
        raise RuntimeError('Local stream and master differ')
    if args.export:
        if bpy.data.filepath != str(PART) or bpy.data.is_dirty or args.input or args.replace:
            raise RuntimeError('Open the saved riverfront collection for export')
    else:
        build(read_sites(args.input), base['sha256'], args.replace)
    scene = bpy.context.scene
    sites = validate(scene, base['sha256'])
    receipt = blend_receipt(PART)
    if args.save_only:
        assert_source_unchanged(token)
        print('RIVERFRONT_SAVED', receipt['blendSha256'], flush=True)
        return
    OUTPUT.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=OUTPUT) as tmp:
        raw = Path(tmp) / 'shanghai.glb'
        object_count = len(scene.objects)
        export_banks(scene, raw, release_batches=args.release_batches)
        dest = Path(tmp) / 'packed.glb'
        summary = dict(asset='shanghai', source=str(PART.relative_to(ROOT)), objects=object_count,
                       base=base['sha256'], baseBlendSha256=base['blendSha256'], sites=sites,
                       blender=bpy.app.version_string, **receipt, **pack(raw, dest))
        if summary['textures'] or not receipt.get('blendSha256') or blend_receipt(PART) != receipt:
            raise RuntimeError('Review the saved component and its runtime finishes')
        assert_source_unchanged(token)
        os.replace(dest, OUTPUT/'shanghai.glb')
        atomic_write(OUTPUT/'shanghai.json', (json.dumps(summary, indent=2)+'\n').encode())
        print('RIVERFRONT_EXPORTED', summary['bytes'], receipt['blendSha256'], flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('input', nargs='?', type=Path)
    parser.add_argument('--replace')
    parser.add_argument('--release-batches', action='store_true',
                        help='Release exported geometry in a disposable background session')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--export', action='store_true')
    mode.add_argument('--save-only', action='store_true')
    run(parser.parse_args(sys.argv[sys.argv.index('--')+1:]))
