"""Refresh the X5 studio set in an existing company scene. Dry run unless --apply <sha256>.

Run Blender headless on the Pro's current company-*.blend in design/space/scenes.
The first pass archives the old room geometry. Later passes replace only named
generated objects. A saved version is always backed up before the first edit.
"""
from hashlib import sha256
from importlib import import_module
from math import atan2, hypot, radians, tan
from pathlib import Path
import json
import shutil
import sys

import bpy
from mathutils import Quaternion, Vector

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
sys.path.insert(0, str(HERE))
from x5_kit import Kit
import x5_daylight
import x5_studio
from x5_plan import PLAN, transform
from x5_contact import bake_contacts
from x5_corridor import light_hall
from preview_cameras import aim, room_cameras

STUDIO = 'X5 | 406 and shared lounge'
ARCHIVE = 'ARCHIVE | Before X5 reconstruction'
OFFICE = ('window', 'desks', 'devices', 'chairs', 'office_ceiling')
COMMON = ('office_entry', 'corridor', 'pantry', 'coolers', 'pods', 'table', 'vinyl',
          'plants', 'sofa', 'couch', 'nooks', 'gallery', 'rear', 'commons_ceiling')
WINDOW = 2.4


def lounge_shell(k, oak, paint):
    # The same survey defines the walk polygon, the parquet perimeter and the
    # back of the millwork. The foyer and both halls have their own floor.
    lounge = PLAN['lounge']
    loop, height = lounge['loop'], lounge['ceiling']
    n = len(loop)
    pairs = [(i, (i+1) % n) for i in range(n)]
    if sum(loop[i][0]*loop[j][1] - loop[j][0]*loop[i][1] for i, j in pairs) <= 0:
        raise ValueError('Expected a counterclockwise XZ floor boundary')
    verts = [(x, y, z) for y in (0, -.09) for x, z in loop]
    faces = [tuple(reversed(range(n))), tuple(range(n, 2*n))]
    faces.extend((i, j, j+n, i+n) for i, j in pairs)
    k.mesh(oak, verts, faces, surface=True)
    for index in lounge['backingEdges']:
        i, j = pairs[index]
        x1, z1 = loop[i]
        x2, z2 = loop[j]
        dx, dz = x2-x1, z2-z1
        length, thickness = hypot(dx, dz), .10
        angle = atan2(-dz, dx)
        # Place wall thickness outside the finished clear space.
        cx = (x1+x2 + thickness*dz/length) / 2
        cz = (z1+z2 - thickness*dx/length) / 2
        k.box(paint, (cx, height/2, cz), (length, height, thickness), rot=(0, angle, 0))
        k.block(cx-length/2, cz-thickness/2, cx+length/2, cz+thickness/2, top=height, yaw=angle)


def shell(k):
    paint = k.mat('Warm eggshell', 0xf8f3e9, rough=.84)
    skirting = k.mat('Powder coated base', 0x403f40, metal=.10, rough=.38)
    reveal = k.mat('Recess', 0x282930, rough=.86)
    carpet = k.mat('406 carpet', 0x85827f, rough=.99, texture='carpet')
    oak = k.mat('Lounge herringbone', 0xf2debf, rough=.405, texture='parquet')
    k.module = 'office_shell'
    k.box(carpet, (0, -.046, 4.5), (5.4, .092, 4.2), surface=True)
    k.mirror((0, 1.375, WINDOW-.01), 5.399, 2.749, 0, .062, 0x071413)
    for side in (-1, 1):
        # The return is glazed up to the jamb. Its walk barrier stays intact.
        jamb = x5_daylight.JAMB if side == 1 else WINDOW
        k.box(paint, (side*2.754, 1.397, (jamb+6.6)/2), (.108, 2.794, 6.6-jamb))
        k.box(skirting, (side*2.693, .044, 4.5), (.014, .088, 4.2))
        k.box(reveal, (side*2.698, .093, 4.5), (.004, .010, 4.2))
        k.block(side*2.754-.054, WINDOW, side*2.754+.054, 6.6, top=2.75)
    # Pillar is partly embedded in the east partition. Approximate the round
    # cross-section by a short stack of strips for the walk controller.
    k.cyl(paint, (2.494, 1.375, 2.952), .328, 2.75, n=64)
    k.cyl(skirting, (2.494, .043, 2.952), .331, .086, n=64)
    for i in range(-3, 4):
        k.block(2.494 - (.331**2 - (.093*i)**2)**.5, 2.9055+.093*i,
                2.70, 2.9985+.093*i, top=2.75)
    k.module = 'office_roof'
    k.box(paint, (0, 2.84, 4.5), (5.4, .09, 4.2))
    k.module = 'shell'
    lounge_shell(k, oak, paint)


def rig(k, *, studio=False):
    # Keep all six visible diffusers. Their combined rectangular source
    # remains active as the camera crosses the narrow glazed doorway.
    k.light(transform('office_roof', .25, 2.715, 4.20), transform('office_roof', .25, .70, 4.201),
            4.8, 3.5, 2.48, 0xfff4e1)
    light_hall(k, PLAN, studio)
    k.light(x5_studio.point(1.18, 2.70, -2.05), x5_studio.point(1.18, .72, -2.048),
            2.29, 3.51, 2.6 if not studio else 3.75, 0xfff6e9)
    # Drive both rows of recessed lights as one continuous source. The
    # landing is rotated with the gallery, including the far service door.
    landing = PLAN['foyer']
    a, b, c, d = landing['loop']
    cx, cz = (a[0]+c[0])*.5, (a[1]+c[1])*.5
    span = hypot(d[0]-a[0], d[1]-a[1])
    k.light((cx, landing['ceiling']-.048, cz), (cx+.001*(b[0]-a[0]), .25, cz+.001*(b[1]-a[1])),
            span-.76, 1.01, 2.04, 0xfff7ec)
    # The short end bay is oblique to the main room. The soffit stops
    # before the ribbed landing, where the brighter pots light the floor.
    k.light(transform('rear', 1.43, 2.59, -1.08), transform('rear', 1.43, .10, -1.079),
            3.22, 1.58, 3.16 if studio else 2.51, 0xfff4e4)
    if not studio:
        # One fixed emitter per ceiling bay. Sorting individual lamps
        # by camera distance produced visible exposure steps on a dolly shot.
        k.light((-2.36, 3.05, 5.68), (-2.36, .4, 5.681), 9.4, 1.08, 2.84, 0xfff7ec)
        k.light((.12, 3.48, 10.99), (.12, .70, 10.991), 9.20, 4.1, 1.78, 0xfff1e7)
        k.light((-.24, 3.48, 17.36), (-.24, .70, 17.361), 7.50, 6.35, 1.46, 0xfff0e4)
        # The last lit bay follows the turned bank of cabinets. At 18–31 s
        # the floor is brighter at the two booths than under the central raft.
        k.light(transform('nooks', 2.83, 2.89, 18.20), transform('nooks', 3.11, .38, 18.20),
                4.86, 1.51, 2.14, 0xffead4)
        return
    for x, z in ((-5.8, 5.61), (-2.75, 5.61), (.20, 5.61)):
        k.light((x, 2.83, z), (x, .4, z+.001), 2.34, .84, 3.6, 0xfff7ec)
    for x in (-3.00, .05, 3.04):
        for z in (10.11, 14.48, 19.48):
            k.light((x, 2.46 if x < -2 else 2.66, z), (x, .7, z+.001), 2.72, 2.46, 3.45, 0xffefe0)
    k.light((-6.57, 2.30, 14.68), (-6.57, .3, 14.69), 1.1, 1.2, 3.6)
    k.light(transform('pantry', 4.47, 2.13, 11.34), transform('pantry', 4.90, 1.18, 11.34),
            .42, 2.62, 5, 0xffe5c5)


def archive_room(scene, root):
    # The island and contract anchors remain in place. Never infer an historic
    # export from a file name alone or overwrite an unrelated Blender asset.
    if not bpy.data.collections.get(ARCHIVE):
        archive = bpy.data.collections.new(ARCHIVE)
        scene.collection.children.link(archive)
        archive.hide_viewport = archive.hide_render = True
        keep = {root, *(o for o in scene.objects if o.get('spaceRole') in ('roof', 'back', 'floor'))}
        for obj in scene.objects:
            if obj.name == 'island':
                keep.update([obj, *obj.children_recursive])
        if len(keep) < 4 or len([o for o in scene.objects if o.get('space_export')]) not in (180, 237):
            raise RuntimeError('Unexpected company source. Inspect the authored set before migrating.')
        for obj in list(scene.objects):
            if not obj.get('space_export') or obj in keep:
                continue
            obj['space_export'] = False
            archive.objects.link(obj)
            for c in list(obj.users_collection):
                if c != archive:
                    c.objects.unlink(obj)
    old = bpy.data.collections.get(STUDIO)
    if old:
        if any(not o.get('x5Generated') for o in old.objects):
            raise RuntimeError('Unexpected manual additions to X5. Keep authored objects outside the generated group.')
        for obj in list(old.objects):
            data = obj.data
            bpy.data.objects.remove(obj, do_unlink=True)
            if data and not data.users:
                bpy.data.batch_remove(ids=[data])
        bpy.data.collections.remove(old)
        for m in list(bpy.data.materials):
            if m.get('x5Owner') and not m.users:
                bpy.data.materials.remove(m)
        for image in list(bpy.data.images):
            if image.get('x5Owner') and not image.users:
                bpy.data.images.remove(image)
    out = bpy.data.collections.new(STUDIO)
    authoring = next(c for c in scene.collection.children if c.name.startswith('AUTHORING'))
    authoring.children.link(out)
    return out


def set_preview(scene, key, lights):
    preview = next(c for c in scene.collection.children if c.name.startswith('PREVIEW'))
    for name, (pos, target) in room_cameras(key).items():
        cam = scene.objects.get(name)
        if cam is None:
            cam = bpy.data.objects.new(name, bpy.data.cameras.new(name))
            preview.objects.link(cam)
        aim(cam, pos, target)
        cam.data.type, cam.data.sensor_fit = 'PERSP', 'VERTICAL'
        fov = {'406 workstation': 61, '406 window': 48, '406 corner': 48}.get(name, 64)
        cam.data.lens = cam.data.sensor_height / (2 * tan(radians(fov) / 2))
        cam.data.clip_start = .018
        if name == 'Living room':
            scene.camera = cam
    for obj in list(preview.objects):
        if obj.type == 'LIGHT' and obj.get('x5Generated'):
            data = obj.data
            bpy.data.objects.remove(obj, do_unlink=True)
            if not data.users:
                bpy.data.lights.remove(data)
    for i, spec in enumerate(lights):
        data = bpy.data.lights.new(f'X5 studio {i+1}', 'AREA')
        data.shape, data.size, data.size_y = 'RECTANGLE', spec['width'], spec['height']
        data.color = spec['color']
        data.energy = spec['intensity'] * spec['width'] * spec['height'] * 2.8
        obj = bpy.data.objects.new(data.name, data)
        preview.objects.link(obj)
        obj['x5Generated'] = True
        x, y, z = spec['position']
        obj.location = (x, -z, y)
        qx, qy, qz, qw = spec['quaternion']
        obj.rotation_euler = (Quaternion((1, 0, 0), radians(90)) @ Quaternion((qw, qx, qy, qz))).to_euler()
        obj['space_export'] = False
    scene.render.resolution_x, scene.render.resolution_y = 1920, 1080
    scene.render.resolution_percentage = 100
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                view = area.spaces.active
                view.clip_start = .015
                view.region_3d.view_perspective = 'CAMERA'
                view.overlay.show_overlays = False
                view.shading.color_type = 'MATERIAL'


def main():
    scene = bpy.context.scene
    source = Path(bpy.data.filepath).resolve()
    key = scene.get('space_asset')
    if key not in ('company-original', 'company-island', 'company-shanghai') or scene.get('space_contract') != 2:
        raise ValueError('Expected a company contract-v2 Blender scene')
    if source != Path.home() / 'Developer/cuberoot.me/design/space/scenes' / (key + '.blend'):
        raise ValueError('Expected the internal Pro checkout')
    args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    signature = sha256(source.read_bytes()).hexdigest()
    if args and args != ['--apply', signature]:
        raise ValueError('Expected --apply with the current source SHA-256 or no arguments for preview')
    root = next(o for o in scene.objects if o.get('spaceId') == 'root' and o.get('space_export'))
    roof = next(o for o in scene.objects if o.get('spaceRole') == 'roof' and o.get('space_export'))
    group = archive_room(scene, root)
    kit = Kit()
    shell(kit)
    for part in OFFICE + COMMON:
        kit.module, kit.prop, kit.shift = part, '', WINDOW if part in OFFICE else 0
        import_module('x5_' + part).build(kit)
    rig(kit)
    x5_daylight.panes(kit, WINDOW)
    x5_daylight.build(kit, WINDOW)
    kit.emit(group, root, roof)
    x5_daylight.finish(kit, group)
    root['spaceArchitecture'] = 'x5-406'
    preview = Kit()
    rig(preview, studio=True)
    set_preview(scene, key, preview.lights)
    for obj in group.objects:
        obj['x5Generated'] = True
    bpy.context.view_layer.update()
    x5_studio.attach(group, root, roof)
    bpy.context.view_layer.update()
    bake_contacts(group, REPO / '.tmp/cache/space/x5')
    ids = [o.get('spaceId') for o in scene.objects if o.get('space_export') and o.get('spaceId')]
    if len(ids) != len(set(ids)) or len([i for i in ids if i.startswith('root/x5/406 ')]) != 4:
        raise RuntimeError('Duplicate node or unexpected device count')
    info = dict(asset=key, objects=len(group.objects), materials=len(kit.materials),
                triangles=sum(len(o.data.loop_triangles) for o in group.objects if o.type == 'MESH'),
                obstacles=len(root["spaceObstacles"]), surfaces=len(root['spaceSurfaces']), original=signature)
    if args:
        backup = REPO / '.local-data/space/x5-406' / 'pre-update/source' / source.name
        backup.parent.mkdir(parents=True, exist_ok=True)
        if not backup.exists():
            shutil.copy2(source, backup)
        if sha256(source.read_bytes()).hexdigest() != signature:
            raise RuntimeError('Scene was concurrently updated')
        bpy.context.preferences.filepaths.save_version = 0
        if 'FINISHED' not in bpy.ops.wm.save_as_mainfile(filepath=str(source), compress=True):
            raise RuntimeError('Could not save the company source')
        info['updated'] = sha256(source.read_bytes()).hexdigest()
    print('X5_RESULT', json.dumps(info))


if __name__ == '__main__':
    main()
