"""Blender authoring primitives for the X5 set. Input in Y-up metres from the window.

The material and the logical prop, rather than individual screws or slats, define
an editable batch. The glTF exporter can therefore preserve material slots,
physical dimensions, desk surfaces and obstacles without thousands of objects.
"""
from dataclasses import dataclass, field
from functools import lru_cache
from math import cos, sin, pi, tau, isfinite
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
import bpy
from mathutils import Euler, Matrix, Vector
from x5_plan import scale as plan_scale, transform, yaw as plan_yaw

OFFSET = (-23.0, 0.0, -1.3)
IDENTITY = Matrix.Identity(3)


def world(p):
    return tuple(a + b for a, b in zip(p, OFFSET))


def blender(p):
    x, y, z = world(p)
    return x, -z, y


def linear(color):
    def component(n):
        v = ((color >> n) & 255) / 255.0
        return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return tuple(map(component, (16, 8, 0)))


@dataclass
class Batch:
    vertices: list = field(default_factory=list)
    faces: list = field(default_factory=list)
    smooth: list = field(default_factory=list)
    colors: list = field(default_factory=list)
    uv: list = field(default_factory=list)


@lru_cache(maxsize=512)
def _box(size, radius):
    # Six patches meet at their edges. Keep the central panels flat and use
    # tangent normals at the shoulders of the fillet, even on very thin panels.
    half = [v / 2 for v in size]
    if min(half) <= 0:
        raise ValueError(f'Invalid box dimensions {size}')
    if radius <= 0:
        x, y, z = half
        return [(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),
                (-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)], [
                    (3,2,1,0),(4,5,6,7),(0,1,5,4),(2,3,7,6),(1,2,6,5),(3,0,4,7)]
    r = min(radius, min(half) * .998)
    inner = [s - r for s in half]
    points, indices, faces = [], {}, []
    for a in range(3):
        b, c = (a + 1) % 3, (a + 2) % 3
        for sign in (-1, 1):
            patch = []
            for j in (-2, -1, 1, 2):
                for i in (-2, -1, 1, 2):
                    key = [0, 0, 0]
                    key[a], key[b], key[c] = sign * 2, i, j
                    code = tuple(key)
                    if code not in indices:
                        delta = Vector([v if abs(v) == 2 else 0 for v in key]).normalized() * r
                        indices[code] = len(points)
                        points.append(tuple((s if k > 0 else -s) + d for k, s, d in zip(key, inner, delta)))
                    patch.append(indices[code])
            for row in range(3):
                for col in range(3):
                    i = 4 * row + col
                    face = tuple(patch[k] for k in (i, i+1, i+5, i+4))
                    faces.append(face if sign > 0 else face[::-1])
    return points, faces


@lru_cache(maxsize=64)
def _circle(n):
    return tuple((cos(tau * i / n), sin(tau * i / n)) for i in range(n))


def _rotation(rot):
    if isinstance(rot, Matrix):
        return rot
    return Euler(rot, 'XYZ').to_matrix() if any(rot) else IDENTITY


class Kit:
    def __init__(self):
        self.module = 'shell'
        self.prop = ''
        self.shift = 0.0
        self.mirrors = []
        self.hinges = {}
        self.obstacles, self.lights, self.batches = [], [], {}
        self.materials = {}
        self.prints = {}
        self.templates = {}
        for m in bpy.data.materials:
            key = m.get('spaceShaderKey', '')
            if key.startswith('space-world-texture-') and not m.get('x5Owner'):
                self.templates.setdefault(key.split('-')[3], m)

    def group(self, name):
        self.prop = name

    def hinged(self, name, pivot, swing):
        """Build against the open collision envelope, store the closed pose."""
        if name in self.hinges:
            raise ValueError(f'Duplicate hinge {name}')
        self.group(name)
        self.hinges[name] = transform(self.module, *pivot), swing

    def mat(self, name, color, rough=.65, metal=0, emit=0, alpha=1, texture=None, print_key=None):
        spec = (color, rough, metal, emit, alpha, texture, print_key)
        if spec in self.materials:
            return self.materials[spec]
        if not (0 <= rough <= 1 and 0 <= metal <= 1 and 0 <= alpha <= 1 and emit >= 0):
            raise ValueError(f'Invalid PBR material {name}')
        rgb = linear(color)
        kind = {'mesh': 'fabric', 'stone': None}.get(texture, texture)
        if kind:
            # Preserve the company's existing packed, licensed PBR pairs.
            m = self.templates[kind].copy()
            m.name = 'X5 ' + name
            nodes = m.node_tree.nodes
            mix = next(n for n in nodes if n.type == 'MIX')
            next(i for i in mix.inputs if i.identifier == 'B_Color').default_value = (*rgb, 1)
            for n in nodes:
                if n.type == 'NORMAL_MAP':
                    n.inputs['Strength'].default_value = .34 if texture == 'mesh' else .21
        else:
            m = bpy.data.materials.new('X5 ' + name)
            m.use_nodes = True
            nodes = m.node_tree.nodes
        m['x5Owner'] = True
        m.diffuse_color = (*rgb, alpha)
        m.use_backface_culling = False
        if texture:
            m['spaceFinish'] = texture
        if alpha < 1:
            m['spaceDepthWrite'] = False
            m.surface_render_method = 'BLENDED'
        shader = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
        for key, value in [('Base Color', (*rgb, 1)), ('Roughness', rough),
                           ('Metallic', metal), ('Alpha', alpha), ('Emission Color', (*rgb, 1)),
                           ('Emission Strength', emit)]:
            shader.inputs[key].default_value = value
        self.materials[spec] = m
        return m

    def panel_prints(self):
        """Pack the fictional desktops, keycaps and signage into the editable set.

        The panel art and legend atlases are authored procedurally. The
        Blender scene and GLB have no dependency on the temporary PNGs.
        """
        if self.prints:
            return self.prints
        script = Path(__file__).with_name('x5_panels.mjs').resolve()
        workspace = script.parents[3] / '.tmp/cache/space/x5'
        workspace.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(dir=workspace) as cache:
            run(['node', str(script), cache], check=True)
            for key, rough, metal, luminance in (
                    ('monitor', .41, .20, .93), ('notebook', .56, .18, .68),
                    ('pearl-keys', .61, .09, 0), ('graphite-keys', .61, .62, 0),
                    ('capture-notice', .67, 0, 0), ('company-name', .67, 0, 0),
                    ('sill-id', .7, 0, 0), ('sill-ai', .7, 0, 0), ('sill-real', .7, 0, 0)):
                image = bpy.data.images.load(str(Path(cache) / (key+'.png')), check_existing=False)
                image.name = 'X5 print ' + key
                image['x5Owner'] = True
                image.pack()
                image.filepath_raw = '//x5-' + key + '.png'
                mat = self.mat('406 '+key, 0xffffff, rough=rough, metal=metal, emit=luminance, print_key=key)
                tree = mat.node_tree
                shader = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED')
                tex = tree.nodes.new('ShaderNodeTexImage')
                tex.image = image
                tex.location = shader.location.x-370, shader.location.y
                tree.links.new(tex.outputs['Color'], shader.inputs['Base Color'])
                if luminance:
                    tree.links.new(tex.outputs['Color'], shader.inputs['Emission Color'])
                self.prints[key] = mat
        return self.prints

    def printed_face(self, key, corners):
        stock = self.panel_prints().get(key)
        if stock is None:
            return False
        self.mesh(stock, corners, [(0, 1, 2, 3)], uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
        return True

    def mesh(self, m, verts, faces, smooth=False, surface=False, colors=None, uv=None):
        if not faces:
            return
        key = (self.module, self.prop, m, surface)
        batch = self.batches.setdefault(key, Batch())
        start = len(batch.vertices)
        batch.vertices.extend(blender(transform(self.module, x, y, z + self.shift)) for x, y, z in verts)
        count = len(batch.vertices) - start
        if uv is not None:
            if len(uv) != count or len(batch.uv) != start:
                raise ValueError(f'{self.module}: inconsistent print coordinates')
            batch.uv.extend(uv)
        if colors is not None:
            if len(colors) != count:
                raise ValueError(f'{self.module}: vertex color count mismatch')
            if not batch.colors:
                batch.colors.extend([1.0] * (start * 4))
            for color in colors:
                # Vertex opacity lets a single pane fade between clear and
                # etched glass without coplanar geometry or alpha stripes.
                rgb, alpha = color if isinstance(color, tuple) else (color, 1)
                if not 0 <= alpha <= 1 or alpha < 1 and m.diffuse_color[3] > .99:
                    raise ValueError(f'{self.module}: vertex alpha needs a translucent material')
                batch.colors.extend((*linear(rgb), alpha))
        elif batch.colors:
            batch.colors.extend([1.0] * (count * 4))
        for face in faces:
            if len(face) < 3 or min(face) < 0 or max(face) >= count:
                raise ValueError(f'{self.module}: invalid face {face}, {count} vertices')
            batch.faces.append(tuple(start + j for j in face))
            batch.smooth.append(smooth)

    def _place(self, m, verts, faces, center, rot, smooth=False, surface=False):
        transform, delta = _rotation(rot), Vector(center)
        self.mesh(m, (transform @ Vector(v) + delta for v in verts), faces, smooth, surface)

    def box(self, m, center, size, bevel=0, rot=(0, 0, 0), surface=False):
        vertices, faces = _box(tuple(size), bevel)
        self._place(m, vertices, faces, center, rot, bevel > 0, surface)

    def cyl(self, m, center, radius, height, n=20, top=None, rot=(0, 0, 0)):
        top = radius if top is None else top
        circle = _circle(n)
        h = height / 2
        ring = [(radius * x, -h, radius * z) for x, z in circle]
        cap = [(top * x, h, top * z) for x, z in circle]
        sides = [(i, i+n, (i+1) % n + n, (i+1) % n) for i in range(n)]
        if top == 0:
            cap = [(0, h, 0)]
            sides = [(i, n, (i+1) % n) for i in range(n)]
        if radius == 0:
            ring = [(0, -h, 0)]
            sides = [(0, i+1, (i+1) % n + 1) for i in range(n)]
        self._place(m, ring + cap, sides, center, rot, n >= 8)
        if radius:
            self._place(m, ring, [tuple(range(n))], center, rot)
        if top:
            self._place(m, cap, [tuple(reversed(range(n)))], center, rot)

    def rod(self, m, pointA, pointB, radius, n=10):
        a, b = Vector(pointA), Vector(pointB)
        axis = b - a
        if axis.length > 1e-7:
            self.cyl(m, (a+b) / 2, radius, axis.length, n, rot=axis.to_track_quat('Y', 'Z').to_matrix())

    def ell(self, m, center, radii, n=16, rot=(0, 0, 0)):
        rx, ry, rz = radii
        lat = max(3, n // 2)
        points = [(0, -ry, 0)]
        faces = []
        for j in range(1, lat):
            a = pi * j / lat
            points.extend((rx*x*sin(a), -ry*cos(a), rz*z*sin(a)) for x, z in _circle(n))
        pole = len(points)
        points.append((0, ry, 0))
        for i in range(n):
            f = (i+1) % n
            faces.extend(((0, i+1, f+1), (pole, pole-n+f, pole-n+i)))
            for j in range(lat - 2):
                p = 1 + j*n
                faces.append((p+i, p+i+n, p+f+n, p+f))
        self._place(m, points, faces, center, rot, True)

    def label(self, m, text, center, height, yaw=0):
        font = bpy.data.curves.new('X5 Type', 'FONT')
        font.body, font.align_x, font.align_y = text, 'CENTER', 'CENTER'
        font.resolution_u = 4
        obj = bpy.data.objects.new('X5 Type', font)
        bpy.context.scene.collection.objects.link(obj)
        try:
            obj_eval = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
            glyph = obj_eval.to_mesh()
            scale = height / max(1e-4, obj_eval.dimensions.y)
            self._place(m, [v.co * scale for v in glyph.vertices],
                        [tuple(face.vertices) for face in glyph.polygons], center, (0, yaw, 0))
            obj_eval.to_mesh_clear()
        finally:
            bpy.data.objects.remove(obj, do_unlink=True)
            bpy.data.curves.remove(font)

    def block(self, x1, z1, x2, z2, bottom=0, top=1, yaw=0):
        if not (x1 < x2 and z1 < z2 and bottom < top and isfinite(yaw)):
            raise ValueError(f'{self.module}: invalid obstacle {x1,z1,x2,z2,bottom,top}')
        # Retain the true extents about the rotated centre. Taking the enclosing
        # world box would close the space in front of the diagonal pantry.
        cx, cy, cz = world(transform(self.module, (x1+x2)*.5, 0, (z1+z2)*.5 + self.shift))
        f = plan_scale(self.module)
        rx, rz = (x2-x1)*.5*f, (z2-z1)*.5*f
        box = dict(minX=cx-rx, minY=cy+bottom*f, minZ=cz-rz, maxX=cx+rx, maxY=cy+top*f, maxZ=cz+rz)
        angle = yaw + plan_yaw(self.module)
        if angle:
            box['yaw'] = angle
        self.obstacles.append(box)

    def light(self, center, target, width, height, intensity, color=0xffefd9):
        q = (Vector(target) - Vector(center)).to_track_quat('-Z', 'Y')
        self.lights.append(dict(position=world(center), quaternion=[q.x, q.y, q.z, q.w],
                                color=linear(color), width=width, height=height, intensity=intensity))

    def mirror(self, center, width, height, yaw=0, polish=.7, color=0xa6a5a3):
        x, y, z = center
        f = plan_scale(self.module)
        self.mirrors.append((transform(self.module, x, y, z + self.shift), width*f, height*f,
                             yaw + plan_yaw(self.module), polish, color))

    def emit(self, collection, root, roof):
        for i, (center, w, h, yaw, power, color) in enumerate(self.mirrors):
            plane = bpy.data.meshes.new('X5 Reflection')
            plane.from_pydata([(-w/2, 0, -h/2), (w/2, 0, -h/2),
                               (w/2, 0, h/2), (-w/2, 0, h/2)], [], [(0, 1, 2, 3)])
            plane.materials.append(self.mat('Reflective glass', color, rough=.075, metal=.88))
            obj = bpy.data.objects.new('X5 | Window' if i == 0 else 'X5 | Mirror', plane)
            collection.objects.link(obj)
            obj.location = blender(center)
            obj.rotation_euler.z = yaw
            obj.parent = root
            obj['space_export'] = True
            obj['spaceRuntime'] = 'reflection'
            obj['spaceId'] = f'root/x5/reflection/{i}'
            obj['spacePolish'] = power
            obj['spaceTint'] = color
        groups = {}
        surfaces = []
        for index, ((part, name, m, surface), batch) in enumerate(self.batches.items()):
            parent = roof if part.endswith(('ceiling', '_roof')) else root
            if (part, name) not in groups:
                g = bpy.data.objects.new('X5 | ' + (name or part.replace('_', ' ').title()), None)
                g.parent = parent
                g['space_export'] = True
                g['spaceId'] = 'root/x5/' + (name or part)
                if name in self.hinges:
                    pivot, swing = self.hinges[name]
                    g.location = blender(pivot)
                    g.rotation_euler.z = -swing
                    g['spaceDoorSwing'] = swing
                collection.objects.link(g)
                groups[part, name] = g
            data = bpy.data.meshes.new(m.name)
            if not all(isfinite(c) for v in batch.vertices for c in v):
                raise ValueError(f'{part}: non-finite position')
            data.from_pydata(batch.vertices, [], batch.faces)
            if batch.colors:
                attribute = data.color_attributes.new(name='Finish', type='FLOAT_COLOR', domain='POINT')
                attribute.data.foreach_set('color', batch.colors)
                m = m.copy()
                vertex_color = m.node_tree.nodes.new('ShaderNodeVertexColor')
                vertex_color.layer_name = attribute.name
                shader = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
                # Printed texels replace the constant dye, keeping both the
                # weave and the authored colours in the exported material.
                base = shader.inputs['Base Color']
                if base.is_linked and base.links[0].from_node.type == 'MIX':
                    dye = base.links[0].from_node
                    base = next(i for i in dye.inputs if i.identifier == 'B_Color')
                m.node_tree.links.new(vertex_color.outputs['Color'], base)
                if min(batch.colors[3::4]) < 1:
                    m.node_tree.links.new(vertex_color.outputs['Alpha'], shader.inputs['Alpha'])
            data.materials.append(m)
            data.polygons.foreach_set('use_smooth', batch.smooth)
            if data.validate():
                raise ValueError(f'{part}: invalid topology for {m.name}')
            if batch.uv:
                if len(batch.uv) != len(batch.vertices):
                    raise ValueError(f'{part}: missing print coordinates for {m.name}')
                uv = data.uv_layers.new(name='UVMap', do_init=False)
                uv.data.foreach_set('uv', [v for loop in data.loops for v in batch.uv[loop.vertex_index]])
            elif m.get('spaceFinish'):
                _project_uv(data)
            obj = bpy.data.objects.new(m.name, data)
            collection.objects.link(obj)
            obj.parent = groups[part, name]
            if name in self.hinges:
                obj.location = -obj.parent.location
            obj['spaceId'] = f'root/x5/mesh/{index}'
            obj['space_export'] = True
            obj['spaceCastShadow'] = m.diffuse_color[3] > .99
            obj['spaceReceiveShadow'] = True
            if surface:
                obj['spaceSurface'] = True
                surfaces.append(obj['spaceId'])
        root['spaceSurfaces'] = surfaces
        root['spaceLights'] = self.lights
        root['spaceObstacles'] = self.obstacles


def _project_uv(data):
    """Metric projection on the dominant face axis, identical on adjacent flat panels."""
    uv = data.uv_layers.new(name='UVMap', do_init=False)
    points = [v.co[:] for v in data.vertices]
    coords = []
    for p in data.polygons:
        x, y, z = map(abs, p.normal)
        for idx in p.vertices:
            a, b, c = points[idx]
            coords.extend((a, b) if z >= max(x, y) else (-b, c) if x > y else (a, c))
    uv.data.foreach_set('uv', coords)
