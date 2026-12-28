"""West Liandao breakwater beacon, reconstructed from the supplied drone photo.

All heights are in metres above the pier deck. Dimensions, hidden maintenance
fittings and the optical assembly are visual estimates. Call build() in Blender.
"""

from collections import defaultdict
from math import cos, pi, sin, tau

import bpy
from mathutils import Vector


BASE_Z = 4.30
GALLERY = 8.33
OPTIC = 10.54
FRONT = -pi / 24
LADDER = 3 * pi / 4


def _point(a, r, h, side=0):
    """Bearing zero faces the sea (-Y), positive side follows the circumference."""
    return (sin(a) * r + cos(a) * side, -cos(a) * r + sin(a) * side, h)


def _linear(tint):
    def channel(byte):
        x = byte / 255
        return x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4

    return tuple(channel(b) for b in bytes.fromhex(tint))


def _palette():
    materials = {}

    def add(name, tint, rough, metal=0, *, alpha=1, glow=0):
        mat = bpy.data.materials.new('Liandao.' + name)
        mat.use_nodes = True
        shader = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        rgb = _linear(tint)
        mat.diffuse_color = (*rgb, alpha)
        mat.roughness = shader.inputs['Roughness'].default_value = rough
        mat.metallic = shader.inputs['Metallic'].default_value = metal
        shader.inputs['Base Color'].default_value = (*rgb, 1)
        if alpha < 1:
            # Single skin panes. Standard glTF alpha blending keeps the optic
            # visible even in viewers without refraction or a reflection probe.
            shader.inputs['Alpha'].default_value = alpha
            mat.surface_render_method = 'BLENDED'
            mat.use_backface_culling = False
        if glow:
            shader.inputs['Emission Color'].default_value = (*rgb, 1)
            shader.inputs['Emission Strength'].default_value = glow
        materials[name] = mat

    add('Vermilion', 'eb3926', .66)
    add('Limewash', 'f5f5ef', .72)
    add('Concrete', 'bdbab1', .86)
    add('Enamel', 'f02415', .22, .12)
    add('Oxblood', '9e241d', .39, .27)
    add('Rail', 'e6e9e6', .34, .24)
    add('Zinc', 'a5aeaf', .36, .57)
    add('Gasket', '484c50', .51, .07)
    add('Casement', '4a6676', .21, .27)
    add('Glazing', 'a7d4e0', .10, .12, alpha=.25)
    add('Brass', 'ba8a4e', .26, .64)
    add('Prism', 'cce6da', .14, .18, alpha=.46)
    add('Lens', 'ffe8ba', .19, glow=.72)
    return materials


class _Mesh:
    """One mesh per finish, flat end caps and smooth revolved surfaces."""

    def __init__(self):
        self.vertices = []
        self.faces = []
        self.smooth = []

    def _row(self, points):
        start = len(self.vertices)
        self.vertices.extend(points)
        return list(range(start, len(self.vertices)))

    def _face(self, indices, smooth=False):
        self.faces.append(tuple(indices))
        self.smooth.append(smooth)

    def _bridge(self, a, b, smooth=False, *, closed=True):
        for i in range(0 if closed else 1, len(a)):
            self._face((a[i - 1], a[i], b[i], b[i - 1]), smooth)

    def spin(self, profile, n=72, *, loop=False, arc=None, caps=False):
        """Turn a bottom-to-top (radius, height) profile, optionally over part of a circle."""
        if arc is None:
            angles = [tau * i / n for i in range(n)]
        else:
            start, end = arc
            angles = [start + (end - start) * i / n for i in range(n + 1)]
        rows = [self._row(_point(a, r, z) for a in angles) for r, z in profile]
        for i in range(0 if loop else 1, len(rows)):
            rounded = abs(profile[i - 1][1] - profile[i][1]) > 1e-6
            self._bridge(rows[i - 1], rows[i], rounded, closed=arc is None)
        if loop and arc is not None:
            self._face(row[0] for row in rows)
            self._face(row[-1] for row in reversed(rows))
        if caps:
            self._face(reversed(rows[0]))
            self._face(rows[-1])

    def ring(self, radius, height, tube, n=80):
        self.spin([(radius + tube * cos(i * pi / 4), height + tube * sin(i * pi / 4))
                   for i in range(8)], n, loop=True)

    def rod(self, start, end, radius, n=8):
        p, q = Vector(start), Vector(end)
        axis = (q - p).normalized()
        x = axis.orthogonal().normalized() * radius
        y = axis.cross(x)
        rim = [x * cos(tau * i / n) + y * sin(tau * i / n) for i in range(n)]
        a = self._row(p + v for v in rim)
        b = self._row(q + v for v in rim)
        self._bridge(a, b, True)
        self._face(reversed(a))
        self._face(b)

    def prism(self, angle, width, profile, side=0):
        left, right = [self._row(_point(angle, r, z, u) for r, z in profile)
                       for u in (side - width / 2, side + width / 2)]
        self._bridge(right, left)
        self._face(left)
        self._face(reversed(right))

    def box(self, angle, radius, height, width, depth, size_z, side=0):
        a, b = radius - depth / 2, radius + depth / 2
        low, high = height - size_z / 2, height + size_z / 2
        self.prism(angle, width, [(a, low), (b, low), (b, high), (a, high)], side)

    def link(self, collection, material):
        mesh = bpy.data.meshes.new(material.name)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.polygons.foreach_set('use_smooth', self.smooth)
        mesh.materials.append(material)
        mesh.update()
        obj = bpy.data.objects.new(material.name, mesh)
        obj.location.z = BASE_Z
        obj['space_export'] = True
        collection.objects.link(obj)


def _shaft(m):
    white, red, trim = m['Limewash'], m['Vermilion'], m['Rail']
    m['Concrete'].spin([(1.78, 0), (1.78, .10), (1.739, .15), (1.69, .15)], 96, caps=True)
    red.spin([(1.72, .15), (1.72, .21), (1.70, .245), (1.70, .265)], 96)
    # Leave a full-depth gap for the door on the landward side.
    red.spin([(1.70, .265), (1.665, 2.17)], 86, arc=(pi + 5*pi/48, 3*pi - 5*pi/48))
    red.spin([(1.665, 2.17), (1.665, 2.225)], 96)
    white.spin([(1.665, 2.225), (1.705, 2.225), (1.74, 2.253), (1.74, 2.34),
                (1.725, 2.37), (1.627, 2.421), (1.603, 2.47), (1.548, 5.22)], 96)
    trim.spin([(1.60, 2.45), (1.63, 2.48), (1.63, 2.535), (1.60, 2.55)], 96)
    # Two reveals span the paint boundary. Angles share the shaft's 96 segment grid.
    for a, b, count in ((FRONT + pi/12, FRONT + 5*pi/12, 16),
                        (FRONT + 7*pi/12, FRONT + 23*pi/12, 64)):
        white.spin([(1.548, 5.22), (1.539, 5.81)], count, arc=(a, b))
        red.spin([(1.539, 5.81), (1.531, 6.19)], count, arc=(a, b))
    red.spin([(1.531, 6.19), (1.50, 7.91)], 96)
    for angle in (FRONT, FRONT + pi/2):
        for u in (-.438, .438):
            white.box(angle, 1.476, 5.705, .13, .34, 1.02, u)
        white.box(angle, 1.493, 6.225, 1.037, .34, .127)
        white.box(angle, 1.54, 5.177, 1.08, .415, .125)
        trim.box(angle, 1.56, 5.101, 1.027, .32, .037)
        m['Gasket'].box(angle, 1.365, 5.70, .785, .028, .965)
        for side in (-1, 1):
            m['Casement'].box(angle, 1.405, 5.70, .31, .027, .854, side * .185)
            trim.box(angle, 1.438, 5.70, .042, .09, .92, side * .354)
            trim.box(angle, 1.435, 5.70 + side * .446, .72, .095, .049)
        trim.box(angle, 1.465, 5.70, .065, .105, .896)

    # Weather door, raised jambs, drip flashing, ventilation and dog handle.
    m['Concrete'].box(pi, 1.807, .13, 1.32, .65, .26)
    for u in (-.525, .525):
        white.box(pi, 1.646, 1.22, .111, .32, 1.97, u)
    white.box(pi, 1.68, 2.176, 1.2, .32, .09)
    m['Zinc'].box(pi, 1.754, 2.229, 1.25, .395, .035)
    m['Gasket'].box(pi, 1.551, 1.218, .979, .045, 1.931)
    trim.box(pi, 1.593, 1.195, .903, .046, 1.828)
    m['Gasket'].box(pi, 1.619, 1.795, .606, .016, .249)
    for i in range(5):
        trim.prism(pi, .616, [(1.618, 1.70 + i*.048), (1.665, 1.679 + i*.048),
                               (1.665, 1.695 + i*.048), (1.618, 1.72 + i*.048)])
    for z in (.47, 1.20, 1.91):
        m['Zinc'].box(pi, 1.637, z, .128, .052, .082, -.421)
    m['Zinc'].box(pi, 1.63, 1.16, .074, .036, .22, .334)
    m['Gasket'].rod(_point(pi, 1.63, 1.20, .334), _point(pi, 1.71, 1.20, .334), .021)
    m['Gasket'].rod(_point(pi, 1.71, 1.20, .334), _point(pi, 1.71, 1.20, .205), .019)


def _gallery(m):
    white, rail, zinc = m['Limewash'], m['Rail'], m['Zinc']
    # Open the walk at the head of the iron steps, leaving a continuous outer curb.
    # Keep both radial seams on the 96-sided grid so the walk meets the curb
    # and the shaft edge-to-edge, including at the two jambs of the hatch.
    hatch = 3 * tau / 96
    white.spin([(1.50, 7.91), (1.50, GALLERY)], 96, caps=True)
    white.spin([(1.50, 7.91), (1.89, 7.91), (1.89, GALLERY), (1.50, GALLERY)],
               90, loop=True, arc=(LADDER + hatch, LADDER + tau - hatch))
    white.spin([(1.89, 7.91), (1.965, 7.91), (2.012, 7.96), (2.012, 8.232),
                (2.054, 8.267), (2.054, 8.304), (2.029, GALLERY), (1.89, GALLERY)],
               96, loop=True)
    for i in range(10):
        a = FRONT + tau * i / 10
        if abs(a - LADDER) > .24:
            white.prism(a, .232, [(1.471, 7.495), (1.628, 7.495), (1.877, 7.824),
                                   (1.877, 7.923), (1.471, 7.923)])
            white.box(a, 1.725, 7.865, .295, .422, .105)
    for i in range(26):
        z = .42 + .308 * i
        outer = 1.841 - .016 * z
        for side in (-.207, .207):
            zinc.rod(_point(LADDER, outer - .25, z, side), _point(LADDER, outer, z, side), .014)
        zinc.rod(_point(LADDER, outer, z, -.22), _point(LADDER, outer, z, .22), .016)
    # Small spring-loaded hatch cover, shown open against the guard rail.
    zinc.box(LADDER, 1.894, 8.515, .746, .034, .37)
    for side in (-.245, .245):
        rail.box(LADDER, 1.871, 8.512, .031, .021, .309, side)
        zinc.box(LADDER, 1.894, 8.351, .082, .089, .05, side)

    for i in range(16):
        a = i * tau / 16 + pi / 16
        rail.box(a, 1.946, 8.355, .118, .116, .05)
        rail.rod(_point(a, 1.946, 8.375), _point(a, 1.946, 9.343), .022)
        for side in (-.04, .04):
            zinc.box(a, 1.946, 8.386, .019, .019, .012, side)
    rail.ring(1.946, 8.834, .017)
    rail.ring(1.946, 9.34, .026)


def _lantern(m):
    white, rail, red = m['Limewash'], m['Rail'], m['Oxblood']
    white.spin([(1.078, GALLERY), (1.078, 8.42), (1.052, 8.455), (1.025, 8.469),
                (1.025, 9.783), (1.054, 9.81), (1.054, 9.907), (1.022, 9.93)], caps=True)
    # Rear access to the lantern drum, with drip cap and hinges.
    m['Gasket'].box(pi, 1.028, 9.105, .671, .058, 1.215)
    rail.box(pi, 1.066, 9.105, .59, .033, 1.145)
    rail.box(pi, 1.057, 9.741, .762, .215, .036)
    for z in (8.667, 9.539):
        m['Zinc'].box(pi, 1.096, z, .112, .037, .057, -.27)
    m['Zinc'].box(pi, 1.11, 9.038, .05, .058, .135, .227)
    red.spin([(.991, 9.93), (.991, 9.986), (.96, 10.003)], caps=True)
    for i in range(10):
        a = (i + .5) * tau / 10
        red.box(a, .966, OPTIC, .054, .079, 1.105)
        for z in (10.037, 11.04):
            red.box(a, .963, z, .085, .104, .068)
            m['Zinc'].box(a, 1.021, z, .018, .015, .018)
    glass = m['Glazing']
    for i in range(10):
        a, b = (i - .5) * tau / 10, (i + .5) * tau / 10
        glass._face(glass._row([_point(a, .951, 9.993), _point(b, .951, 9.993),
                                _point(b, .951, 11.094), _point(a, .951, 11.094)]))

    # Fixed lamp with a broad bull's-eye band and stepped upper/lower prisms.
    red.spin([(.337, 10.003), (.337, 10.041), (.239, 10.067), (.184, 10.143),
              (.184, 10.209), (.282, 10.226), (.282, 10.253)], 40, caps=True)
    brass = m['Brass']
    brass.spin([(.25, 10.253), (.25, 10.28), (.132, 10.306), (.132, 10.326)], 36, caps=True)
    m['Lens'].spin([(.114, 10.326), (.126, 10.352), (.126, 10.728), (.114, 10.754)], 36, caps=True)
    lower = [(.213, -.274)]
    for i in range(5):
        z = -.274 + i * .037
        r = .229 + i * .009
        lower.extend([(r + .020, z + .004), (r, z + .037)])
    profile = lower + [(.284, -.071), (.293, -.039), (.296, 0), (.293, .039), (.284, .071)]
    profile.extend((r, -z) for r, z in reversed(lower))
    m['Prism'].spin([(r, OPTIC + z) for r, z in profile], 48)
    for z in (10.271, 10.809):
        brass.spin([(.238, z - .017), (.238, z + .017)], 36, caps=True)
    for i in range(4):
        a = pi/4 + i * pi/2
        brass.rod(_point(a, .272, 10.239), _point(a, .272, 10.853), .01)
    red.spin([(.28, 10.826), (.28, 10.855), (.193, 10.886), (.122, 10.924),
              (.122, 11.09)], 36, caps=True)


def _roof(m):
    cap, trim = m['Enamel'], m['Oxblood']
    trim.spin([(.997, 11.087), (.997, 11.124), (1.113, 11.135), (1.113, 11.185)], caps=True)
    cap.spin([(1.143, 11.185), (1.143, 11.261), (1.124, 11.284), (1.076, 11.296),
              (1.064, 11.41), (1.036, 11.537), (.991, 11.662), (.93, 11.78),
              (.854, 11.889), (.765, 11.991), (.66, 12.084), (.546, 12.164),
              (.422, 12.227), (.294, 12.265)], 80, caps=True)
    trim.spin([(.451, 12.213), (.451, 12.279)], 48, caps=True)
    cap.spin([(.443, 12.279), (.443, 12.598), (.479, 12.617),
              (.479, 12.655), (.44, 12.68), (.216, 12.7)], 48, caps=True)
    for i in range(20):
        trim.box(i * tau / 20, .442, 12.535, .067, .009, .077)
    trim.spin([(.108, 12.70), (.108, 12.746), (.062, 12.798), (.062, 12.857)], 24, caps=True)
    cap.spin([(.032, 12.857), (.027, 13.422), (.018, 13.974)], 12, caps=True)
    m['Zinc'].spin([(.018, 13.974), (.005, 14.10)], 10, caps=True)


def build():
    """Add the lighthouse to the current scene without changing the view or saving."""
    parts = defaultdict(_Mesh)
    _shaft(parts)
    _gallery(parts)
    _lantern(parts)
    _roof(parts)
    collection = bpy.data.collections.new('Liandao | Lantern')
    bpy.context.scene.collection.children.link(collection)
    materials = _palette()
    for key, mesh in parts.items():
        mesh.link(collection, materials[key])
    return collection
