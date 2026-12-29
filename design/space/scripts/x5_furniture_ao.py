"""Pack local visibility for the bent X5 upholstery and deep millwork.
The planar floor probe cannot represent a sofa's sides or the shelves
above each other. Unwrap only a throwaway copy. The real meshes keep
their metric fabric coordinates and their artist normals and colours.
"""
from math import radians
from pathlib import Path

import bpy


def _batch(material):
    name = material.name.removeprefix('X5 ').split('.')[0]
    if material.get('spaceFinish') == 'fabric':
        if name.startswith('Lounge ') and 'acoustic' in name:
            return 'joinery'
        return 'cloth'
    if material.get('spaceFinish') == 'wood':
        return 'joinery'
    if name in {'Nook ivory laminate', 'Pod graphite carpet', '406 moulded drawers',
                'Warm quartz', 'Hall blue interior', 'Hall quiet worktop'}:
        return 'joinery'


def _unwrap(scene, objects, probe, size):
    # Preserve an exact loop correspondence through edit mode, including
    # UV seams between connected faces and the two sides of an inset door.
    vertices, faces, smooth = [], [], []
    for obj in objects:
        base = len(vertices)
        vertices.extend(obj.matrix_world @ v.co for v in obj.data.vertices)
        for p in obj.data.polygons:
            faces.append(tuple(base + i for i in p.vertices))
            smooth.append(p.use_smooth)
    mesh = bpy.data.meshes.new('X5 temporary charts')
    mesh.from_pydata(vertices, [], faces)
    mesh.polygons.foreach_set('use_smooth', smooth)
    mesh.materials.append(probe)
    proxy = bpy.data.objects.new(mesh.name, mesh)
    scene.collection.objects.link(proxy)
    mesh.uv_layers.new(name='Unfolding', do_init=False)
    layer = scene.view_layers[0]
    layer.update()
    layer.objects.active = proxy
    for ob in layer.objects:
        ob.select_set(ob == proxy, view_layer=layer)
    bpy.ops.object.mode_set(mode='EDIT')
    try:
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=radians(58), island_margin=3 / size,
                                 margin_method='FRACTION', correct_aspect=False)
    finally:
        bpy.ops.object.mode_set(mode='OBJECT')
    if len(mesh.loops) != sum(len(o.data.loops) for o in objects):
        raise ValueError('The contact bake changed the X5 upholstery topology')
    return proxy


def bake_furniture(scene, group, casters, probe, radius, temp, add_texture):
    # One dispatch per atlas, with a narrow distance limit so projecting
    # chair arms shade the seat but the roof never darkens the whole room.
    scene.cycles.samples = 4
    tree = probe.node_tree
    target = tree.nodes.new('ShaderNodeTexImage')
    tree.nodes.active = target
    batches = {}
    for obj in group.objects:
        if obj.type != 'MESH' or not obj.active_material:
            continue
        batch = _batch(obj.active_material)
        if batch and not obj.active_material.get('spaceContact'):
            batches.setdefault(batch, []).append(obj)
    for label, size, distance in [('cloth', 1536, .32), ('joinery', 1536, .56)]:
        objects = batches[label]
        own = {o.data for o in objects}
        for ob, _ in casters:
            ob.hide_render = ob.data in own
        proxy = _unwrap(scene, objects, probe, size)
        radius.default_value = distance
        image = bpy.data.images.new('X5-' + label, width=size, height=size, alpha=False)
        # Empty chart margins must be near neutral after mip filtering.
        image.generated_color = (.91, .91, .91, 1.)
        image.colorspace_settings.name = 'Non-Color'
        target.image = image
        path = Path(temp) / f'X5-{label}.png'
        if 'FINISHED' not in bpy.ops.object.bake(type='EMIT', margin=3, use_clear=False):
            raise RuntimeError(f'Failed to bake X5 {label}')
        image.save_render(str(path), scene=scene)
        target.image = None
        bpy.data.images.remove(image)
        image = bpy.data.images.load(str(path), check_existing=False)
        image.colorspace_settings.name = 'Non-Color'
        image['x5Owner'] = True
        image.pack()
        image.filepath_raw = '//' + image.name
        mesh = proxy.data
        uv = [0.] * (2 * len(mesh.loops))
        mesh.uv_layers.active.data.foreach_get('uv', uv)
        start = 0
        for obj in objects:
            count = 2 * len(obj.data.loops)
            layers = obj.data.uv_layers
            active = layers.active_index
            layer = layers.new(name='X5 Furniture', do_init=False)
            layer.data.foreach_set('uv', uv[start:start + count])
            start += count
            if len(layers) > 1:
                layers.active_index = active
                layers[active].active_render = True
            m = obj.active_material
            if not m.get('spaceContact'):
                add_texture(m, image, layer.name)
                m['spaceFurnitureAO'] = True
        bpy.data.batch_remove(ids=[proxy, mesh])
