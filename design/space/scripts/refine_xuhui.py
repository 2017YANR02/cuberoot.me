"""One-time exterior additions to the existing Shanghai master."""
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
from preview_cameras import city_camera
from refine_lujiazui import z_up, add_part
from refine_peace_crown import SOURCE, source_fingerprint, assert_source_unchanged
from refine_pudong import fallback_faces
from refine_bund_riverside import check_faces

REVISION = 'xuhui-waterfront-20261225'
BASE = '9fcc6bcdb798620f8b3543417e99f7f048da4e1c5893e6f1c4f2268c973f23c4'


def main():
    scene = bpy.context.scene
    if not bpy.app.background or Path(bpy.data.filepath).resolve() != SOURCE or scene.get('spaceXuhuiWaterfront'):
        raise RuntimeError('Expected original Shanghai master')
    start = source_fingerprint()
    with SOURCE.open('rb') as f:
        if hashlib.file_digest(f, 'sha256').hexdigest() != BASE:
            raise RuntimeError('Review the updated Shanghai master first')
    ids = {o:o.get('spaceId') for o in scene.objects if o.get('space_export')}
    city, = [o for o, key in ids.items() if key == 'root']
    rigs = export_snapshot(scene)
    keys = ['alibabaGardens', 'westBundTanks']
    sites = json.loads(subprocess.check_output(['node', str(HERE / 'lujiazui_parts.mjs'), *keys]))
    if [s['key'] for s in sites if s['district'] == 'xuhui'] != keys:
        raise RuntimeError('Unexpected parcels')
    archive = bpy.data.collections.new('ARCHIVE | West Bund before tanks')
    scene.collection.children.link(archive)
    archive.hide_render = archive.hide_viewport = True
    removed = fallback_faces(scene, [key for s in sites for key in s['ids']], archive, 'xuhui')
    collection = bpy.data.collections.new('AUTHORING | West Bund exteriors')
    scene.collection.children.link(collection)
    new = []
    for site in sites:
        parent = bpy.data.objects.new(site['name'], None)
        collection.objects.link(parent)
        parent.parent = city
        parent.location = z_up(np.array([site['anchor']]))[0]
        parent['spaceId'] = 'authored/alibaba-west-bund/' + site['key']
        parent['spaceName'] = site['name']
        parent['space_export'] = parent['spaceVisible'] = True
        parent['spaceFootprints'] = ','.join(site['ids'])
        parent['spaceXuhuiSite'] = site['key']
        parent['spaceEstimated'] = 'Planting, entrance fixtures, tank roof profiles and finishes'
        new.append(parent)
        for part in site['parts']:
            check_faces(part)
            new.append(add_part(part, parent, collection, revision=REVISION))
    for key in ('alibabaRiverside', 'alibabaGate', 'alibabaTanks'):
        city_camera(scene, key)
    bpy.context.view_layer.update()
    live = {o for o in scene.objects if o.get('space_export')}
    if (live != set(ids).union(new) or any(o.get('spaceId') != key for o,key in ids.items())
            or len({o['spaceId'] for o in new} - set(ids.values())) != len(new) or export_snapshot(scene) != rigs):
        raise RuntimeError('Unexpected change to the master or its facade lighting')
    scene['spaceXuhuiWaterfront'] = REVISION
    print('XUHUI', len(new), sum(len(o.data.polygons) for o in new if o.type == 'MESH'), removed, flush=True)
    assert_source_unchanged(start)
    if '--save-reviewed' in sys.argv:
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE), compress=True)


main()
