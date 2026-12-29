"""Run with blender scene.blend --background --python this.py."""
import json
import os
import re
import sys
import bpy
from pathlib import Path
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parents[1]
repository = root.parents[1]
sys.path.insert(0, str(Path(__file__).parent))
from pack_gltf import atomic_write, blend_receipt, pack
from facade_rig import export_facade_rigs
from archive_geometry import check_export_tree

scene = bpy.context.scene
key = scene.get('space_asset')
if not isinstance(key, str) or not re.fullmatch(r'shanghai|liandao|(minimal|modern|cyberpunk|vintage|italian|penthouse|japanese|company)-(original|island|shanghai)', key):
    raise RuntimeError('Unknown Space asset key')
# The author may have mounted the large files outside this checkout.
# Keep the manifest portable even when Blender opens the physical file.
source = root / 'scenes' / (key + '.blend')
if scene.get('space_schema') != 1 or scene.get('space_contract') != 2 or source.resolve() != Path(bpy.data.filepath).resolve():
    raise RuntimeError('Open the saved contract-v2 Space source in design/space/scenes first')
output = repository / 'core/packages/client/public/assets/space/blender-v1'
if key == 'shanghai' and os.environ.get('CUBEROOT_SPACE_STAGE') == '1':
    # Keep the previous GLB and its matching tiles live while the new city
    # is being packed and compared with the lossless high-resolution meshes.
    output = repository / '.local-data/space/shanghai-stage'
    if output.resolve() != output:
        raise RuntimeError('Shanghai staging directory must stay inside the project')


def clean_master():
    return (bpy.app.background and bpy.data.is_saved and not bpy.data.is_dirty
            and not bpy.data.libraries and Path(bpy.data.filepath) == source and source.resolve() == source)


stamp = os.environ.pop('CUBEROOT_SPACE_BLEND_STAMP', None) if key == 'shanghai' and clean_master() else None
output.mkdir(parents=True, exist_ok=True)
bpy.context.view_layer.update()
if key == 'shanghai':
    check_export_tree(scene)
facade_rigs = export_facade_rigs(scene)
bpy.ops.object.select_all(action='DESELECT')
selected = []
for obj in scene.objects:
    if obj.get('space_export'):
        # A last replaced footprint leaves an addressable node with no
        # vertices. Blender's attribute exporter otherwise tries to read
        # its zero-length POINT layer. Keep the node, and only detach the
        # unused attribute in this export process, never in the saved file.
        if key == 'shanghai' and obj.type == 'MESH' and not obj.data.vertices:
            unused = obj.data.attributes.get('_BUILDINGDATA')
            if unused and unused.domain == 'POINT' and not unused.data:
                obj.data.attributes.remove(unused)
        obj.hide_set(False); obj.select_set(True); selected.append(obj)
if not selected:
    raise RuntimeError('No exportable Space objects')
target = output / (key + '.glb')
with TemporaryDirectory(prefix='cuberoot-space-export-') as directory:
    temporary = Path(directory) / (key + '.glb')
    bpy.ops.export_scene.gltf(filepath=str(temporary), export_format='GLB', use_selection=True,
        export_extras=True, export_attributes=True, export_yup=True,
        export_animations=False, export_cameras=False, export_lights=False,
        export_gpu_instances=True, export_image_format='AUTO')
    summary = {'asset': key, 'source': str(source.relative_to(repository)).replace('\\', '/'), 'objects': len(selected), 'facadeRigs': facade_rigs, 'blender': bpy.app.version_string, **pack(temporary, target)}
if key == 'shanghai':
    summary.update(blend_receipt(source, stamp if clean_master() else None))
atomic_write(output / (key + '.json'), (json.dumps(summary, indent=2) + '\n').encode('utf-8'))
print('SPACE_EXPORT_RESULT ' + json.dumps(summary))
