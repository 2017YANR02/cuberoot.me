"""Add stable web behavior tags to a baseline without replacing edited geometry."""
import json
import os
from pathlib import Path
import bpy

scene = bpy.context.scene
key = scene.get('space_asset')
if not key or scene.get('space_schema') != 1:
    raise RuntimeError('Expected a Space source project')
if scene.get('space_contract') is not None:
    raise RuntimeError('Only unversioned source projects can be upgraded')
cache = os.environ.get('SPACE_CACHE')
if not cache:
    raise RuntimeError('Set SPACE_CACHE to the verified bootstrap metadata directory')
report = json.loads((Path(cache) / (key + '.json')).read_text(encoding='utf-8'))
if report['schemaVersion'] != 2 or report['key'] != key or report.get('errors'):
    raise RuntimeError('Expected a matching schema 2 capture without errors')
metadata = {node['id']: node['extras'] for node in report['nodes']}
if not metadata or len(metadata) != len(report['nodes']) or not report['materialMetadata']:
    raise RuntimeError('Incomplete capture or duplicate object IDs')
if (metadata.keys() - {obj.get('spaceId') for obj in scene.objects}
        or report['materialMetadata'].keys() - {mat.get('spaceMaterialId') for mat in bpy.data.materials}):
    raise RuntimeError('Capture references objects or materials missing from this scene')
updated = 0
for obj in scene.objects:
    props = metadata.get(obj.get('spaceId'))
    if props:
        for name, value in props.items():
            obj[name] = value
        updated += 1
for material in bpy.data.materials:
    props = report['materialMetadata'].get(material.get('spaceMaterialId'))
    if props:
        for name, value in props.items():
            material[name] = value
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            area.spaces.active.overlay.show_relationship_lines = False
            area.spaces.active.overlay.show_extras = False
scene['space_contract'] = 2
# Blender creates a .blend1 backup; never reconstruct the user's geometry here.
bpy.context.preferences.filepaths.save_version = max(1, bpy.context.preferences.filepaths.save_version)
bpy.ops.wm.save_as_mainfile(filepath=bpy.data.filepath, compress=True)
print('SPACE_UPGRADE_RESULT ' + json.dumps({'asset': key, 'taggedObjects': updated}))
