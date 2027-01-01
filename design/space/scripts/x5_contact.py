"""Static X5 contact lighting. Pack true Cycles visibility into glTF occlusion.

Use the authored scene as the only occluder source. The temporary receivers,
camera and ray visibility flags live in a separate scene. Nothing changes
the originals or the lighting seen by a photographer rendering in Blender.
"""
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector
from x5_furniture_ao import bake_furniture


# Three world coordinates in metres. Independent texture densities preserve
# the fine shadow at the tablet stand without paying this cost on the floor.
LAYERS = (
    ('floor', -22, 11, 38, 26, .018, 1.55, 48),
    ('407', -19.86, 5.08, 4.1, 4.75, .756, .54, 170),
    ('406', -23.88, .78, 4.80, 3.20, .746, .58, 200),
    # The window displays lie above one another. Sample the underside of
    # their props just above each board, with a short radius to avoid baking
    # a dark band from the next shelf into the glass and the front edge.
    ('ledge', -23.88, -.65, 5.5, .30, .8654, .155, 280),
    ('puzzles', -23.88, -.65, 5.5, .30, 1.3454, .145, 220),
    ('lounge', -22.9, 9.20, 3.84, 1.92, .751, .58, 150),
)
FLOOR = {'407 Heather', '406 carpet', 'Lounge herringbone', 'Gallery foyer terrazzo',
         'Lounge dusty rose', 'Lounge linen pile', 'Lounge rose ground',
         'Lounge terracotta', 'Lounge woven charcoal'}


def receiver(material):
    name = material.name.removeprefix('X5 ').split('.')[0]
    if name in FLOOR or name.startswith(('Hall carpet ', 'Rear ribbed carpet')):
        return 'floor'
    if name == '407 Desk laminate':
        return '407'
    if name == '406 ivory laminate':
        return '406'
    if name == 'Sill keyboard ledge':
        return 'ledge'
    if name == 'Sill puzzle display':
        return 'puzzles'
    if name == 'Table light oak':
        return 'lounge'


def register_reflections(objects):
    """Keep the compact real-time reflectors attached to the authored lights.

    A planar render of the whole lounge for every glossy patch is expensive.
    Extract the actual emitter extents in Y-up metres for the two receivers.
    """
    by_name = {o.active_material.name.split('.')[0]: o for o in objects
               if o.type == 'MESH' and o.active_material}

    def points(name):
        obj = by_name[name]
        return [(p.x, -p.y, p.z) for v in obj.data.vertices for p in [obj.matrix_world @ v.co]]

    def line(vertices):
        x, z, y = zip(*vertices)
        return [(max(x)+min(x))*.5, (max(z)+min(z))*.5, min(y), max(y)]

    ruby = points('X5 Table lantern ruby')
    lamp = by_name['X5 Table light oak'].active_material
    lamp['spaceLantern'] = line(ruby)
    # One edge in the tabletop plane determines the projected width.
    lamp['spaceLanternEdge'] = [ruby[1][i]-ruby[0][i] for i in (0, 1)]
    strips = points('X5 Cooler strip')
    middle = line(strips)[1]
    # The rear return and the lounge have the same finish, with different
    # tint and roughness. Blender assigns a suffix according to export order.
    # Require a receiver underneath the emitter instead of guessing by name.
    a = line([p for p in strips if p[1] < middle])
    b = line([p for p in strips if p[1] >= middle])
    matched = False
    for obj in objects:
        if obj.type != 'MESH' or not obj.active_material or obj.active_material.get('spaceFinish') != 'parquet':
            continue
        bounds = [obj.matrix_world @ Vector(p) for p in obj.bound_box]
        if (min(p.x for p in bounds) <= (a[0]+b[0])*.5 <= max(p.x for p in bounds)
                and min(-p.y for p in bounds) <= middle <= max(-p.y for p in bounds)):
            obj.active_material['spaceCoolerA'] = a
            obj.active_material['spaceCoolerB'] = b
            matched = True
    if not matched:
        raise ValueError('X5 cooler light strips are outside the parquet')


def contact_uv(obj, cx, cz, width, depth):
    mesh = obj.data
    active = mesh.uv_layers.active_index
    layer = mesh.uv_layers.new(name='X5 Contact', do_init=False)
    points = [obj.matrix_world @ v.co for v in mesh.vertices]
    uv = [(.5 + (p.x - cx) / width, .5 + (p.y + cz) / depth) for p in points]
    if any(not 0 <= c <= 1 for point in uv for c in point):
        raise ValueError(f'{obj.name} exceeds its contact lighting atlas')
    layer.data.foreach_set('uv', [c for loop in mesh.loops for c in uv[loop.vertex_index]])
    if len(mesh.uv_layers) > 1:
        mesh.uv_layers.active_index = active
        mesh.uv_layers[active].active_render = True
    return layer.name


def add_texture(material, image, uv):
    # The glTF exporter reads this independent socket. Albedo, normals and
    # the active artist UV set remain intact. Cycles handles its own shadows.
    name = 'glTF Material Output'
    group = bpy.data.node_groups.get(name)
    if not group:
        group = bpy.data.node_groups.new(name, 'ShaderNodeTree')
        group.interface.new_socket(name='Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
    tree = material.node_tree
    destination = tree.nodes.new('ShaderNodeGroup')
    destination.node_tree = group
    destination.location = (350, -600)
    source = tree.nodes.new('ShaderNodeUVMap')
    source.uv_map = uv
    source.location = (-450, -600)
    texture = tree.nodes.new('ShaderNodeTexImage')
    texture.image = image
    texture.location = (-225, -600)
    red = tree.nodes.new('ShaderNodeSeparateColor')
    red.location = (100, -600)
    tree.links.new(source.outputs['UV'], texture.inputs['Vector'])
    tree.links.new(texture.outputs['Color'], red.inputs['Color'])
    tree.links.new(red.outputs['Red'], destination.inputs['Occlusion'])
    material['spaceContact'] = True


def bake_contacts(group, cache):
    register_reflections(group.objects)
    scene = bpy.data.scenes.new('X5 contact lighting')
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 12
    scene.cycles.device = 'CPU'
    scene.cycles.use_denoising = True
    scene.cycles.use_adaptive_sampling = False
    scene.cycles.max_bounces = 0
    scene.render.threads_mode = 'FIXED'
    scene.render.threads = 6
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'BW'
    scene.render.dither_intensity = 0
    scene.view_settings.view_transform = 'Raw'

    def add(name, data):
        obj = bpy.data.objects.new(name, data)
        scene.collection.objects.link(obj)
        return obj

    body = bpy.data.materials.new('X5 light blocker')
    probe = bpy.data.materials.new('X5 surface probe')
    probe.use_nodes = True
    nt = probe.node_tree
    ao = nt.nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 8
    emission = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(ao.outputs['AO'], emission.inputs['Color'])
    nt.links.new(emission.outputs[0], next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL').inputs['Surface'])
    quad = bpy.data.meshes.new('X5 probe')
    quad.from_pydata([(-100,-100,0), (100,-100,0), (100,100,0), (-100,100,0)], [], [(0,1,2,3)])
    quad.materials.append(probe)
    plane = add('X5 receiver', quad)
    camera = add('X5 visibility camera', bpy.data.cameras.new('X5 camera'))
    scene.camera = camera
    camera.data.type = 'ORTHO'
    casters, targets = [], {}
    for obj in group.objects:
        if obj.type != 'MESH' or obj.get('spaceRuntime'):
            continue
        layer = receiver(obj.active_material)
        if layer:
            targets.setdefault(layer, []).append(obj)
        # The door handles move with the leaves. Only the jambs and floor
        # springs are fixed, so the threshold stays clean as the doors open.
        if not obj.get('spaceCastShadow') or (obj.parent and obj.parent.get('spaceDoorSwing')):
            continue
        high = max((obj.matrix_world @ Vector(p)).z for p in obj.bound_box)
        if high < .02:
            continue
        duplicate = add(obj.name, obj.data)
        duplicate.matrix_world = obj.matrix_world
        for slot in duplicate.material_slots:
            slot.link = 'OBJECT'
            slot.material = body
        duplicate.visible_camera = False
        casters.append((duplicate, high))

    Path(cache).mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(prefix='contact-', dir=cache) as temp:
        for label, x, z, width, depth, level, radius, density in LAYERS:
            for obj, top in casters:
                obj.hide_render = top <= level
            plane.location.z = level
            camera.data.ortho_scale = max(width, depth)
            camera.location = (x, -z, 5)
            ao.inputs['Distance'].default_value = radius
            scene.render.resolution_x = round(width * density)
            scene.render.resolution_y = round(depth * density)
            scene.render.filepath = str(Path(temp) / f'X5-{label}.png')
            bpy.ops.render.render(scene=scene.name, write_still=True)
            image = bpy.data.images.load(scene.render.filepath, check_existing=False)
            image.colorspace_settings.name = 'Non-Color'
            image['x5Owner'] = True
            image.pack()
            image.filepath_raw = '//' + image.name
            mapped = set()
            for obj in targets[label]:
                uv = contact_uv(obj, x, z, width, depth)
                if obj.active_material not in mapped:
                    add_texture(obj.active_material, image, uv)
                    mapped.add(obj.active_material)
        plane.hide_render = True
        window = bpy.context.window
        previous = window.scene
        try:
            # Background edit-mode operators resolve their active object
            # through the window's view layer, even with context overrides.
            window.scene = scene
            bake_furniture(scene, group, casters, probe, ao.inputs['Distance'], temp, add_texture)
        finally:
            window.scene = previous
    bpy.data.batch_remove(ids=[*scene.objects, camera.data, quad, body, probe, scene])
