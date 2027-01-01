"""406 curtain wall at the north-east corner of the X block, estimated from IMG_4293, IMG_4295 and IMG_4296.

The six square 90 degree views are from the same /space Shanghai camera.
In browser coordinates +X is east, +Z is south. The physical box preserves
some parallax without loading Shanghai's streets into the office scene.
"""
from math import atan2, hypot, pi
from pathlib import Path

import bpy
from mathutils import Vector

CAPTURE = Path(__file__).resolve().parents[3] / '.local-data/space/x5-406-day/panorama'
JAMB = 5.24  # room-local z of the side shelving's last vertical support
BACKDROP = '406 West Bund'
FACES = {
    'N': ((0, 0, -1), (0, 1, 0)), 'E': ((1, 0, 0), (0, 1, 0)),
    'S': ((0, 0, 1), (0, 1, 0)), 'W': ((-1, 0, 0), (0, 1, 0)),
    'U': ((0, 1, 0), (0, 0, 1)), 'D': ((0, -1, 0), (0, 0, -1)),
}


def panes(k, window):
    # Append the return after the existing reflectors. The paired mirrors in
    # the pantry retain their ids, including in the compact export.
    k.module, k.prop, k.shift = 'office_shell', '', 0
    if not k.mirrors or k.mirrors[0][1] != 5.399:
        raise ValueError('The original 406 window is missing')
    k.window_axes = {0: 3, len(k.mirrors): 1}
    k.mirror((2.71, 1.375, (window+JAMB)/2), JAMB-window, 2.749, -pi / 2, .062, 0x071413)


def screens(k, window):
    """Open aluminium screen above and below the return, IMG_4295/4296.

    The metal edge is close to the lens. Individual slots must move against
    the view outside when turning towards the river.
    """
    alloy = k.mat('406 louvre', 0x88847a, rough=.48, metal=.37, emit=.16)
    lip = k.mat('406 sash stop', 0xcac3b5, rough=.37, metal=.23)
    seal = k.mat('406 corner gasket', 0x211f1b, rough=.72)
    k.box(seal, (2.699, 1.375, window+.002), (.009, 2.75, .012))
    # Short sightline from behind the column to the glass-to-glass joint.
    for y in (.865, 1.345, 1.825, 2.305):
        k.box(lip, (2.658, y+.008, window+.168), (.056, .016, .311))
        k.box(seal, (2.697, y+.007, window+.168), (.017, .018, .312))
        for i in range(2):
            z = window+.080+.073*i
            k.cyl(lip, (2.566, y+.003, z), .018, .006, n=16)
            k.cyl(lip, (2.566, y+.013, z), .014, .014, n=6)
            k.cyl(lip, (2.566, y+.023, z), .008, .010, n=12)
    # The return has a deeper sunshade than the head on the long facade.
    for y, depth in ((1.332, .266), (1.832, .536)):
        start = window-depth
        span, mid = JAMB-start, (start+JAMB)/2
        for edge in (2.721, 3.293):
            k.box(alloy, (edge, y, mid), (.009, .013, span))
        # The lower sheet is expanded metal. Its thin inclined strips can
        # be seen edge-on at the corner. Keep the joints open to the street.
        if y < 1.5:
            pitch, stride = .044, span/48
            angle, length = atan2(pitch, stride), hypot(pitch, stride)
            for z in (start, JAMB):
                k.box(alloy, (3.007, y, z), (.572, .011, .005))
            for lane in range(13):
                x = 2.721 + (lane+.5)*pitch
                for step in range(48):
                    sign = 1 if (step+lane) % 2 else -1
                    z = start+(step+.5)*stride
                    k.box(alloy, (x, y, z), (.003, .0075, length+.001),
                          rot=(0, sign*angle, .16))
        else:
            for col in range(12):
                k.box(alloy, (2.748+col*.047, y, mid), (.004, .017, span))
            for row in range(46):
                z = start+.012+row*(span-.024)/45
                k.box(alloy, (3.007, y, z), (.563, .018, .004), rot=(.29, 0, 0))
    # The long facade has a folded leading edge extending up to the grid.
    for i in range(9):
        k.box(alloy, (0, 1.837, window-.038-.049*i), (5.423, .014, .047), rot=(.09, 0, 0))


def face(key):
    normal, up = map(Vector, FACES[key])
    right = normal.cross(up)
    eye = Vector((2.31, 1.58, 2.55))
    return [eye + 28 * (normal + u*right + v*up) for u, v in ((-1,-1), (1,-1), (1,1), (-1,1))]


def image_name(key):
    return f'X5 406 West Bund haze {key}.jpg'


def build(k, window):
    screens(k, window)
    # The first import needs the six local renders. Future rebuilds reuse
    # the packed images in the master, including edits made in Blender.
    k.module, k.prop = 'office_shell', '406-window-view'
    for key in FACES:
        name = image_name(key)
        image = bpy.data.images.get(name)
        if image is None:
            image = bpy.data.images.load(str(CAPTURE / f'westbund-{key}.jpg'), check_existing=False)
            image.name = name
            image.pack()
            image.filepath_raw = '//' + name
        if not image.packed_file or image.size[0] != image.size[1]:
            raise ValueError(f'406 needs six packed square Shanghai renders: {name}')
        mat = k.mat(BACKDROP + ' ' + key, 0, rough=1, emit=1.22, print_key=name)
        mat.use_backface_culling = True
        tree = mat.node_tree
        bsdf = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED')
        bsdf.inputs['Specular IOR Level'].default_value = 0
        tex = tree.nodes.new('ShaderNodeTexImage')
        tex.image, tex.extension = image, 'EXTEND'
        tree.links.new(tex.outputs['Color'], bsdf.inputs['Emission Color'])
        k.mesh(mat, face(key), [(0, 1, 2, 3)], uv=[(0,0), (1,0), (1,1), (0,1)])


def finish(k, group):
    glass = k.mat('406 clear facade', 0xcbdbe0, rough=.07, metal=.20, alpha=.11)
    count = 0
    for obj in group.objects:
        if obj.get('spaceRuntime') == 'reflection':
            idx = int(obj['spaceId'].rsplit('/', 1)[1])
            if idx in k.window_axes:
                obj['spaceWindowAxis'] = k.window_axes[idx]
                obj.data.materials[0] = glass
                obj.name = 'X5 | 406 ' + ('front' if idx == 0 else 'return') + ' glazing'
        if obj.type == 'MESH' and obj.active_material.name.startswith('X5 ' + BACKDROP):
            count += 1
            obj['spaceBackdrop'] = True
            obj['spaceCastShadow'] = obj['spaceReceiveShadow'] = False
            obj.visible_shadow = obj.visible_diffuse = False
    if count != len(FACES):
        raise ValueError('Incomplete 406 daylight capture')


def compact(k):
    """Sample the same packed views as low-resolution vertex colours, with no image requests."""
    source = Path(__file__).resolve().parents[1] / 'scenes/company-original.blend'
    with bpy.data.libraries.load(str(source), link=False) as (_, data):
        data.images = [image_name(key) for key in FACES]
    material = k.mat(BACKDROP, 0xffffff, emit=1.22)
    for key, image in zip(FACES, data.images):
        a, b, _, d = face(key)
        n = 15 if key in ('N', 'E') else 6
        image.scale(n+1, n+1)
        pixels = image.pixels[:]
        def sample(x, y):
            i = (y * (n+1) + x) * 4
            rgb = [round(255 * (12.92*c if c <= .0031308 else 1.055*c**(1/2.4)-.055))
                   for c in pixels[i:i+3]]
            return a+(b-a)*(x/n)+(d-a)*(y/n), (rgb[0]<<16) | (rgb[1]<<8) | rgb[2]
        for x in range(n):
            for y in range(n):
                corners, colors = zip(sample(x,y), sample(x+1,y), sample(x+1,y+1), sample(x,y+1))
                k.quad(material, corners, colors)
