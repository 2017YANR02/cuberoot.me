"""Export only additive, footprint-free Pudong sites from the reviewed master.

Run in background Blender after refine_riverfront.py --add ... --save-reviewed
in the same command, or reopen the saved file and pass the same --add list.
The full-city GLB and its index remain untouched.
"""
import argparse
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from archive_geometry import check_export_tree
from pack_gltf import atomic_write, blend_receipt, pack
from refine_peace_crown import ROOT, SOURCE, assert_source_unchanged, source_fingerprint
from refine_shipyard import check_source


def export_increment(sites):
    scene = bpy.context.scene
    check_source(scene)
    token = source_fingerprint()
    check_export_tree(scene)
    assets = ROOT / 'core/packages/client/public/assets/space'
    base = json.loads((assets / 'blender-v1/shanghai.json').read_text())
    if json.loads((assets / 'shanghai-stream/index.json').read_text())['source'] != base['sha256']:
        raise RuntimeError('The local stream does not match the city export')
    # Instanced legacy trees and traffic can have no individual spaceId.
    # Count them, but require a unique ID only for our own selection.
    exported = [o for o in scene.objects if o.get('space_export')]
    root, = [o for o in exported if o.get('spaceId') == 'root']
    selected = [root]
    for site in sites:
        group, = [o for o in exported if o.get('spaceId') == 'authored/pudong/' + site]
        children = [o for o in group.children if o.get('space_export')]
        if (group.parent != root or group.type != 'EMPTY' or group.get('spacePudongSite') != site
                or group.get('spaceFootprints') or group.get('spaceFootways') or not children
                or any(o.type != 'MESH' or not o.get('spaceId') or o.children or not o.data.polygons for o in children)
                or group.get('spaceRiverfrontMeshes') != len(children)
                or group.get('spaceRiverfrontTriangles') != sum(len(o.data.polygons) for o in children)):
            raise RuntimeError('Expected a reviewed, purely additive site: ' + site)
        selected.extend([group, *children])
    ids = {o['spaceId'] for o in selected}
    if (len(exported) != base['objects'] + len(selected) - 1 or len(sites) != len(set(sites))
            or len(ids) != len(selected) or sum(o.get('spaceId') in ids for o in exported) != len(ids)):
        raise RuntimeError('Include all new sites exactly once since the previous full export')
    print('SPACE_INCREMENT_CHECKED', len(exported), len(selected), sites, flush=True)
    output = ROOT / '.local-data/space/shanghai-increment'
    if output.resolve() != output:
        raise RuntimeError('Keep incremental exports on the internal disk')
    output.mkdir(parents=True, exist_ok=True)
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    for obj in selected:
        obj.hide_set(False)
        obj.select_set(True)
    if set(bpy.context.selected_objects) != set(selected):
        raise RuntimeError('The Blender selection differs from the reviewed sites')
    with TemporaryDirectory(dir=output) as directory:
        raw = Path(directory) / 'shanghai.glb'
        result = bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', use_selection=True,
            export_extras=True, export_attributes=True, export_yup=True,
            export_animations=False, export_cameras=False, export_lights=False,
            export_gpu_instances=True, export_image_format='AUTO')
        if 'FINISHED' not in result:
            raise RuntimeError('Blender did not export the requested sites')
        assert_source_unchanged(token)
        summary = {'asset': 'shanghai', 'source': str(SOURCE.relative_to(ROOT)), 'objects': len(selected),
                   'base': base['sha256'], 'sites': sites, 'blender': bpy.app.version_string,
                   **pack(raw, output / 'shanghai.glb')}
    if summary['textures']:
        raise RuntimeError('External textures require a full export')
    # The selection cannot attest to the unchanged geometry in the older base.
    summary.update(blend_receipt(SOURCE))
    assert_source_unchanged(token)
    atomic_write(output / 'shanghai.json', (json.dumps(summary, indent=2) + '\n').encode())
    print('SPACE_INCREMENT ' + json.dumps(summary), flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--add', required=True, nargs='+', metavar='SITE')
    parser.add_argument('--save-reviewed', help=argparse.SUPPRESS)
    export_increment(parser.parse_args(sys.argv[sys.argv.index('--')+1:]).add)
