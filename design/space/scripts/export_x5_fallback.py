"""Generate the lazy company fallback from the project's X5 Blender authoring kit.

Run on the Pro with Blender --background --factory-startup --disable-autoexec
--python-exit-code 1 --python design/space/scripts/export_x5_fallback.py [-- --check].
Only authored geometry, solid colours and room contract metadata are exported.
Read the 407 authoring collection for its geometry and material colours. No scene is saved.
"""
from collections import Counter, defaultdict
from importlib import import_module
import json
from math import atan2, cos, hypot, sin
from pathlib import Path
import sys

import numpy as np
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import refine_company_x5 as x5
import x5_daylight
from x5_kit import Kit, _rotation, world
from x5_plan import scale as placement_scale, transform, yaw as placement_yaw

TARGET = x5.REPO / 'core/packages/client/app/[lang]/space/space-company-fallback.ts'
BOX, CYLINDER, CUSHION, OVAL, TABLE_END = range(5)
ZERO = (0, 0, 0)
REFLECTIONS = {'Lounge opal diffuser', 'Rear opal film', 'Rear shadow film', 'Rear smoked glass',
               '406 opal light panel', 'Tablet glass wear', 'Vinyl acrylic', x5_daylight.BACKDROP}


def fit(points, orient=False):
    """Fit tilted screens and cushions in their own axes, keeping walls vertical."""
    rotation = ZERO
    if orient:
        _, axes = np.linalg.eigh(np.cov(points.T))
        # Stabilise axis signs so re-exports do not spin symmetric components.
        for axis in axes.T:
            if axis[np.argmax(abs(axis))] < 0:
                axis *= -1
        if np.linalg.det(axes) < 0:
            axes[:, 0] *= -1
        points = points @ axes
        rotation = Matrix(axes.tolist()).to_euler('XYZ')
    lo, hi = points.min(axis=0), points.max(axis=0)
    center = (hi + lo) / 2
    return (axes @ center if orient else center), hi - lo, rotation


def upright(points, yaw):
    """Use the long edges of a rotated tabletop without tilting its support plane."""
    c, s = cos(yaw), sin(yaw)
    axes = np.array(((c, 0, s), (0, 1, 0), (-s, 0, c)))
    center, size, _ = fit(points @ axes)
    return axes @ center, size, (0, yaw, 0)


class Proxy(Kit):
    def panel_prints(self):
        # The compact room uses the original, layered vector placeholders.
        return {}

    def __init__(self):
        super().__init__()
        self.palette = {}
        self.parts = defaultdict(list)
        self.props = set()
        self.counts = Counter()
        self.ends = {}
        self.tyre = None
        self.slabs = []
        self.sheets = defaultdict(lambda: ({}, []))
        self.parquet = -1
        self.reflections = {}
        self.have_hall = False

    def mat(self, name, color, rough=.65, metal=0, emit=0, alpha=1, texture=None):
        # A few shared PBR finishes allow instancing across differently coloured props.
        if texture == 'wood' and color == 0xFFFFFF:
            # Untinted oak normally receives its colour from the shared wood map.
            color = 0x9A7B60
        return name, color, (.25 if rough < .35 else .55 if rough < .7 else .88), (
            .65 if metal > .4 else 0), emit, alpha

    def point(self, x, y, z):
        return world(transform(self.module, x, y, z + self.shift))

    def finish(self, m):
        index = self.palette.setdefault(m[1:], len(self.palette))
        if m[0] in REFLECTIONS:
            self.reflections[index] = 'X5 ' + m[0]
        return index

    def slab(self, m, rim, low, high, surface=False):
        """Extrude only the actual floor or ceiling outline, including recesses."""
        index = self.finish(m)
        if m[0] == 'Lounge herringbone':
            self.parquet = index
        role = 2 if surface else int(self.module.endswith(('ceiling', '_roof')))
        coords = (self.point(x, 0, z) for x, z in rim)
        f = placement_scale(self.module)
        self.slabs.append([role, index, round(low*1000*f), round(high*1000*f),
                           *(round(v*1000) for x, _, z in coords for v in (x, z))])

    def quad(self, m, points, colors, surface=False):
        """Four painted corners. Adjacent strips reuse points but may have different colours."""
        index = self.finish(m)
        vertices, quads = self.sheets[int(surface), index, self.prop if self.prop in self.hinges else '']
        corners, tints = [], []
        digits = 1 if m[0] in {'Gallery glossy jacket', 'Gallery matte canvas', 'Gallery clear glass',
                                'Hall printed panels'} else None
        if index in self.reflections:
            digits = 2
        for p, color in zip(points, colors):
            key = tuple(round(v*1000, digits) for v in self.point(*p))
            corners.append(vertices.setdefault(key, len(vertices)))
            rgb, alpha = color if isinstance(color, tuple) else (color, m[-1])
            tints.append(int(rgb)*256 + round(alpha*255))
        if len(set(corners)) != 4:
            raise ValueError(f'Degenerate fallback quad in {m[0]}')
        quads.append(corners + (tints[:1] if len(set(tints)) == 1 else tints))

    def color_grid(self, m, points, colors, height, width):
        """Resample the authored colour grid, including its exact outer edges."""
        cols = np.count_nonzero(points[:, 1] == points[0, 1])
        order = np.arange(len(points)).reshape(-1, cols)
        if not np.all(points[order, 1] == points[order[:, :1], 1]):
            raise ValueError(f'Expected horizontal colour rows in {m[0]}')
        def samples(length, limit):
            return np.linspace(0, length-1, min(length, limit)).round().astype(int)
        grid = order[np.ix_(samples(len(order), height), samples(cols, width))]
        for low, high in zip(grid, grid[1:]):
            for a, b, c, d in zip(low, low[1:], high[1:], high):
                corners = [a, b, c, d]
                self.quad(m, points[corners], [colors[j] for j in corners])

    def add(self, kind, m, center, size, rot=ZERO, surface=False):
        coords = self.point(*center)
        angle = placement_yaw(self.module)
        if angle:
            rot = Matrix.Rotation(angle, 3, 'Y') @ _rotation(rot)
        index = self.finish(m)
        if isinstance(rot, Matrix):
            rot = rot.to_euler('XYZ')
        # Layered LCD and printed graphics are less than 1 mm apart.
        fine = self.module == 'devices' or m[0] in {
            'Gallery glossy jacket', '406 ivory laminate', 'Gallery graphite', 'Rear booking key', 'Rear booking panel'}
        def mm(v):
            n = round(v*1000, 2) if fine else round(v*1000)
            return int(n) if n == int(n) else n
        angles = [mm(a) for a in rot]
        while angles and angles[-1] == 0:
            angles.pop()
        f = placement_scale(self.module)
        row = [-kind-1 if surface else kind, index, *(mm(v) for v in coords),
               *(max(.075 if fine else 1, mm(v*f)) for v in size), *angles]
        if self.prop:
            self.props.add(self.prop)
        self.parts[self.prop or self.module].append(row)

    def box(self, m, center, size, bevel=0, rot=ZERO, surface=False):
        depth, width, length = sorted(size)
        lever = m[0] == '406 graphite powder coat' and width >= .02 and length >= .14
        marking = self.module == 'rear' and m[0] in {'Rear warm plaster', 'Rear reader LED'}
        # Compact solids include the desktop cube and the monitor's knuckle.
        if surface or lever or marking or depth >= .04 or width * length >= .004 or length >= .6 or (m[4] and length >= .065):
            self.add(CUSHION if bevel >= .014 else BOX, m, center, size, rot, surface)

    def cyl(self, m, center, radius, height, n=20, top=None, rot=ZERO):
        diameter = 2*radius if top is None else radius + top
        if m[0] == '406 desk inserts' and center[1] < .01 and diameter > .03:
            # Single leveller assembly, including the screw and upper socket.
            self.add(CYLINDER, m, (center[0], .012, center[2]), (diameter, .024, diameter), rot)
        elif m[0] == 'Chair caster tread' and diameter > .04:
            # The paired tyres share an axle. A single wheel sits between the two.
            if self.tyre is None:
                self.tyre = Vector(center)
            else:
                wheel = Vector(center)
                width = height + (wheel-self.tyre).length
                self.add(CYLINDER, m, (wheel+self.tyre)/2, (diameter, width, diameter), rot)
                self.tyre = None
        elif (diameter >= .08 or height * diameter >= .0018 or self.module == 'chairs' and height > .03
              or m[0] == '406 insulated mug mint' and diameter >= .07
              or m[0] == 'Lounge rubber' and center[1] < .01):
            self.add(CYLINDER, m, center, (diameter, height, diameter), rot)

    def rod(self, m, pointA, pointB, radius, n=10):
        a, b = Vector(pointA), Vector(pointB)
        axis = b - a
        # Include the spindle of each door lever. Its outer end is collidable.
        spindle = m[0] in {'406 graphite powder coat', 'Rear graphite aluminium', 'Pantry chrome',
                           '406 display back'} and radius >= .008
        suspension = radius >= .0035 and min(a.y, b.y) > 2.5 and abs(axis.y) > .075
        cup = m[0] == 'Smoked oven door' and min(a.y, b.y) > 2.3
        sign = n == 6 and radius >= .005 and min(a.y, b.y) > 2.5 and m[0] in {
            'Lounge black track', 'Lounge hanger wire', 'Gallery exit LED'}
        if sign or cup or suspension or radius >= .005 and axis.length >= (.04 if spindle else .075):
            self.add(CYLINDER, m, (a+b)/2, (radius*2, axis.length, radius*2),
                     axis.to_track_quat('Y', 'Z').to_euler('XYZ'))

    def ell(self, m, center, radii, n=16, rot=ZERO):
        if max(radii) >= .042 or m[4] and max(radii) >= .015 or m[0] == 'Lounge black track':
            self.add(OVAL, m, center, [v*2 for v in radii], rot)

    def label(self, m, text, center, height, yaw=0):
        # Only the public room number and floor sign are used for navigation.
        if not (self.module == 'office_entry' and text == '406'
                or self.module == 'gallery' and text in ('4', 'F')):
            return
        x, y, z = center
        glyphs = {'4': 'bcfg', '0': 'abcdef', '6': 'acdefg', 'F': 'aefg'}
        for i, char in enumerate(text):
            for segment, (dx, dy) in zip('abcdefg', ((0, 2), (1, 1), (1, -1), (0, -2),
                                                       (-1, -1), (-1, 1), (0, 0))):
                if segment in glyphs[char]:
                    w, h = (.44, .085) if dx == 0 else (.085, .46)
                    offset = ((i-(len(text)-1)/2)*.64 + dx*.205)*height
                    self.add(BOX, m, (x+cos(yaw)*offset, y+dy*.225*height, z-sin(yaw)*offset),
                             (w*height, h*height, .001), (0, yaw, 0))

    def frame(self, m, points, inner, axis_a):
        """Preserve the opening of an offset light, diffuser or booth shell."""
        lo, hi = points.min(axis=0), points.max(axis=0)
        for axis in (axis_a, 2):
            for start, end in ((lo[axis], inner[:, axis].min()), (inner[:, axis].max(), hi[axis])):
                center, size = (lo+hi)/2, hi-lo
                center[axis], size[axis] = (start+end)/2, end-start
                if axis == 2:
                    size[axis_a] = np.ptp(inner[:, axis_a])
                    center[axis_a] = inner[:, axis_a].min()+size[axis_a]/2
                self.add(BOX, m, center, size)

    def sill(self, m, points):
        # Three spans follow the shelf's notch around the round office pillar.
        sections = points.reshape(-1, 4, 3)
        notch = np.argmin(sections[:, 1, 2])
        for a, b, sample in ((0, 1, 0), (1, -2, notch), (-2, -1, -1)):
            left, right = sections[a, 0, 0], sections[b, 0, 0]
            center, size, _ = fit(sections[sample])
            center[0], size[0] = (left+right)/2, right-left
            self.add(BOX, m, center, size)

    def upholstery(self, m, rings, profile, paired=False):
        """Keep the return of a bent cushion without boxing in the seat."""
        guides = rings[:, profile]
        color = [m[1]] * 4
        for first, last in zip(guides, guides[1:]):
            for i in range(len(profile)):
                self.quad(m, (first[i-1], last[i-1], last[i], first[i]), color)
        if paired:
            for i in range(len(profile)//2 - 1):
                cap = [i, i+1, -i-2, -i-1]
                self.quad(m, guides[0, cap], color)
                self.quad(m, guides[-1, cap[::-1]], color)

    def mesh(self, m, verts, faces, smooth=False, surface=False, colors=None):
        name = m[0]
        self.counts[name] += 1
        # Omit sparse decals, seams and cables whose combined bounds would fill air.
        if name in {'406 cable jacket', 'Sill glass detail', '406 etched squares',
                    'Table veneer', 'Table glides', 'Leaf midrib', 'Pod safety pictograms', 'Lounge ivory piping',
                    'Lounge ochre piping', 'Lounge rubber', 'Vinyl leather binding'}:
            return
        if name.startswith('Hall carpet '):
            # The authored carpet contains individually clipped yarn courses.
            # Keep its two exact contours from the shared walkable floor plan.
            if name == 'Hall carpet 2' and not self.have_hall:
                if colors:
                    rgb = np.asarray(colors, dtype=int)[:, None] >> np.array([16, 8, 0])
                    m = (name, int(np.median(rgb & 255, axis=0) @ [65536, 256, 1]), *m[2:])
                for area in ('corridor', 'east'):
                    self.slab(m, x5.PLAN[area]['loop'], -.09, 0, surface)
                self.have_hall = True
            return
        points = np.asarray(list(verts), dtype=float)
        if not len(points):
            return
        if name in {'Lounge herringbone', 'Lounge exposed soffit', 'Rear shadow bulkhead', 'Hall soffit'}:
            n = len(points) // 2
            if n >= 3 and len(faces) == n+2 and len(faces[0]) == n:
                top, bottom = points[:n], points[n:]
                if (np.ptp(top[:, 1]) == np.ptp(bottom[:, 1]) == 0
                        and np.array_equal(top[:, ::2], bottom[:, ::2])):
                    self.slab(m, top[:, ::2], bottom[0, 1], top[0, 1], surface)
                    return
        if self.module == 'commons_ceiling':
            if len(points) in (42, 62) and ('acoustic felt' in name or name == 'Lounge exposed soffit'):
                # Follow the skewed acoustic islands, preserving the narrow
                # seams and the passage of each column through the ceiling.
                rim = points[:20, ::2].reshape(4, 5, 2)[:, (0, 4)].reshape(-1, 2)
                self.slab(m, rim, points[:, 1].min(), points[:, 1].max())
                return
            if (name in {'Lounge charcoal valance', 'Lounge black track', 'Lounge exposed soffit'}
                    and len(faces) == len(points)-2):
                # The fixed perimeter trim has four vertices at each mitre.
                # A single box would span the clear space between wall bends.
                outline = np.concatenate((points[::4, ::2], points[::-4, ::2]))
                self.slab(m, outline, points[0, 1], points[1, 1])
                return
            if name == 'Lounge pendant ivory' and len(points) == 16:
                self.frame(m, points, points[-4:], 0)
                return
        if smooth and (self.module, len(points)) in {('rear', 34), ('corridor', 20)}:
            # The rounded plaster and skirting at both hallway entrances.
            rim = list(points[::2, ::2])
            if self.module == 'rear':
                rim.append((points[0, 0], points[-1, 2]))
            self.slab(m, rim, points[0, 1], points[1, 1])
            return
        if name == 'Hall printed panels':
            # Keep the roll-up and diamond flush with their angled support.
            # A box around the banner would extend into the walking lane.
            if max(np.ptp(points, axis=0)) < .06:
                return
            if len(points) == 7:
                faces = [(0, 1, 3, 5)]  # Small die-cut signs on the shelf.
            elif len(points) == 4:
                faces = [(0, 1, 2, 3)]
        if name in {'Rear opal film', 'Rear shadow film', 'Rear smoked glass',
                    'Gallery clear glass', 'Hall printed panels'}:
            for face in faces:
                if len(face) == 4:
                    self.quad(m, points[list(face)], [colors[j] if colors else m[1] for j in face])
            return
        if name == 'Gallery matte canvas':
            # Keep the pigment stops and discard intermediate spline samples.
            self.color_grid(m, points, colors, 14, 7)
            return
        if name == 'Cooler condensation':
            self.color_grid(m, points, colors, 6, 4)
            return
        if self.module == 'pantry':
            if name == 'Pantry ribbed glaze':
                self.color_grid(m, points, colors, 2, 13)
                return
            if name == 'Warm quartz':
                self.frame(m, points, points.reshape(-1, 24, 3)[4], 0)
                return
            if name == 'Pantry chrome' and len(points) == 216:
                inner = points.reshape(-1, 24, 3)[5]
                self.frame(m, points, inner, 0)
                center, size, _ = fit(inner)
                center[1], size[1] = points[:, 1].min()+.002, .004
                self.add(BOX, m, center, size)
                return
            if name == 'Pantry chrome' and len(points) == 420:
                # Preserve air below the tap's curved neck.
                rings = points.reshape(-1, 20, 3)[::4]
                centers = rings.mean(axis=1)
                radius = np.linalg.norm(rings[0, 0]-centers[0])
                for a, b in zip(centers, centers[1:]):
                    self.rod(m, a, b, radius)
                return
        center, size, rot = fit(points)
        if self.module == 'window':
            # Loose bead chains, key legends and printed ribbons have no solid fill.
            if len(points) > 200 and name in {'Sill powder coat', 'Sill satin metal', 'Sill blush'}:
                return
            if size[0] > 5 and name in {'Sill powder coat', 'Sill warm edge trim', 'Sill satin metal',
                                        'Sill keyboard ledge', 'Sill puzzle display'}:
                if name == 'Sill warm edge trim' and colors:
                    m = (name, colors[0], *m[2:])
                self.sill(m, points)
                return
        if self.module == 'office_ceiling' and name in {'406 satin white trim', '406 air diffuser blade'}:
            rings = points.reshape(-1, 4, 3)
            self.frame(m, points, rings[np.argmin(np.ptp(rings[:, :, 0], axis=1))], 0)
            return
        if name in {'Pod ivory enamel', 'Pod shaded enamel'} and size[1] > 2:
            # Each transverse section has a constant X, independent of tessellation.
            inner = points[np.flatnonzero(points[:, 0] != points[-1, 0])[-1]+1:]
            self.frame(m, points, inner, 1)
            return
        if name.startswith('Pod ') and size[1] > 1.9 and size[0] > .0001:
            return  # Preserve the single clear centre pane, omit its bevel and gasket.
        if name == 'Table light oak' and size[1] < .0001:
            # The kit authors each semicircle as two fans around a shared centre.
            x, y, z = points[-1]
            if not surface:
                self.ends[x, z] = y
            else:
                dx, _, dz = points[0] - points[-1]
                diameter, bottom = 2*hypot(dx, dz), self.ends.pop((x, z))
                self.add(TABLE_END, m, (x, (y+bottom)/2, z), (diameter, y-bottom, diameter),
                         (0, atan2(dx, dz), 0), True)
            return
        if name == 'Vinyl acrylic':
            # Preserve the slopes and the flat top for the reflected lamps.
            # The two 3 mm radii can share one strip at this scale.
            for i, j in ((0, 2), (2, 5), (5, 7), (7, 9)):
                self.quad(m, points[[2*i, 2*i+1, 2*j+1, 2*j]], [m[1]] * 4)
            for s in (0, 1):
                self.quad(m, points[[s, 10+s, 14+s, 18+s]], [m[1]] * 4)
            return
        if self.module == 'plants' and name.startswith(('Ficus ', 'Forest ', 'Plant ', 'Silver ', 'Fern ')):
            if name == 'Ficus bark':
                self.rod(m, points[:9].mean(axis=0), points[-9:].mean(axis=0), .022)
            elif self.counts[name] % 8 == 1:
                center, size, rot = fit(points, True)
                self.add(OVAL, m, center, np.maximum(size, (.012, .055, .12)), rot)
            return
        if name.startswith('Wing chair ') and len(points) >= 1000:
            # The inner hide and hard outer shell share a 25-point half-ring.
            # A bounding box for the ivory shell would hide all of the leather.
            rings = points.reshape(-1, 50, 3)
            self.upholstery(m, rings[[0, 4, 7, 12, 16, 21, -1]],
                            [0, 4, 8, 12, 16, 20, 24, 25, 29, 33, 37, 41, 45, 49], True)
            return
        if name == 'Lounge graphite weave':
            # x5_couch._loft connects the first two rings with (0, n, n+1, 1)
            # and appends two cap centres. The backrest and seat differ in
            # resolution. Keep their corners when reducing the curved elbow.
            n = faces[0][1]
            rings = points[:-2].reshape(-1, n, 3)
            profile = list(range(n))
            while len(profile) > 10:
                section = rings[0, profile]
                a = np.roll(section, -1, axis=0) - section
                b = np.roll(section, 1, axis=0) - section
                profile.pop(int(np.argmin(np.linalg.norm(np.cross(a, b), axis=1))))
            guides = np.linspace(0, len(rings) - 1, min(8, len(rings))).round().astype(int)
            self.upholstery(m, rings[guides], profile)
            return
        if name == 'Gallery glossy jacket':
            # Preserve the large fields of colour and motifs on each sleeve.
            # Tilting a fitted box around a square print can spin it in-plane.
            if len(points) == 4 and min(size[1:]) > .04:
                self.quad(m, points, colors)
            elif len(points) == 20 and size[2] > .07:
                normal = Vector(np.cross(points[1]-points[0], points[2]-points[0]))
                ink = (name, colors[0], *m[2:])
                self.add(CYLINDER, ink, center, (size[2], .00025, size[2]),
                         normal.to_track_quat('Y', 'Z').to_euler('XYZ'))
            return
        if name == 'Lounge black ash' and size[0] > .9 and size[1] > .01:
            # The swept rim of the tray rises above its inner contact plane.
            size[1] = points[-1, 1] - points[:, 1].min()
            center[1] = points[-1, 1] - size[1]/2
        detail = (name.startswith('LCD ') and max(size) >= .025
                  or self.module == 'devices' and name.endswith('keycaps') and len(points) == 24)
        if not surface and not detail and sorted(size)[1]*max(size) < .003 and max(size) < .22:
            return
        if name == '406 printed cloth' and size[1] < .001 and max(size) > .60:
            # Decals are clustered on one side. Fitting their principal axes
            # would rotate the level cloth off the desk and wash out its blue.
            self.add(BOX, m, center, size)
            return
        if colors is not None:
            samples = list(colors)
            if any(isinstance(c, tuple) for c in samples):
                # The Blender kit accepts absolute vertex alpha for glass fades.
                samples, alphas = zip(*(c if isinstance(c, tuple) else (c, 1) for c in samples))
                m = (*m[:-1], round(sum(alphas)/len(alphas), 3))
            rgb = np.asarray(samples, dtype=int)[:, None] >> np.array([16, 8, 0])
            color = int(np.rint((rgb & 255).mean(axis=0)) @ [65536, 256, 1])
            m = (name, color, *m[2:])
        if name == 'Rear ribbed carpet':
            # Keep both curved boundaries, simplifying each woven course down
            # to one trapezoid with the mean tint of its individual patches.
            if surface:
                self.quad((name, 0xFFFFFF, *m[2:]), points[[0, 1, -2, -1]], [m[1]]*4, True)
            return
        if name == 'Chair moulded spine' and size[1] > .28:
            # Split the L-shaped beam at the elbow. A single tilted bounding
            # box extends into the 45 cm passage between the chair and blinds.
            elbow = points[:, 1].min() + .09
            for part in (points[points[:, 1] <= elbow+.03], points[points[:, 1] >= elbow-.03]):
                self.add(CUSHION, m, *fit(part))
            return
        if name == 'Chair graphite nylon' and len(points) in (360, 208):
            # Keep both backrest frames open around their mesh centres.
            upper = len(points) == 360
            axis = points.reshape(-1, 10 if upper else 8, 3).mean(axis=1)
            rim = axis[[0, 8, 14, 19, 25, 30] if upper else [0, 6, 13, 19]]
            diameter = .024 if upper else .028
            for a, b in zip(rim, np.roll(rim, -1, axis=0)):
                edge = Vector(b-a)
                self.add(CYLINDER, m, (a+b)/2, (diameter, edge.length+.012, diameter),
                         edge.to_track_quat('Y', 'Z').to_euler('XYZ'))
            return
        if name == 'Chair sage throw':
            # Keep the outer edge in the narrow east passage. Fit the inside
            # at desktop height, excluding the draped hem and curved crown.
            outer = center[0] + size[0]/2
            inner = points[(points[:, 1] >= .66) & (points[:, 1] <= .75), 0].min()
            center[0], size[0] = (outer+inner)/2, outer-inner
            self.add(CUSHION, m, center, size)
            return
        if self.module in ('devices', 'chairs') or name == 'Lounge standby LCD':
            center, size, rot = fit(points, True)
            if name in {'Chair tension mesh', 'Chair lumbar mesh'}:
                size[np.argmin(size)] = .004
                self.add(CUSHION, m, center, size, rot)
                return
        if self.module == 'pods' and name == 'Gallery warm oak':
            dx, _, dz = points[-4:].mean(axis=0) - points[:4].mean(axis=0)
            center, size, rot = upright(points, atan2(dx, dz))
        if name == 'Lounge vermilion weave':
            dx, _, dz = points[-1] - points[-2]  # Centres of the two end caps.
            center, size, rot = upright(points, atan2(-dz, dx))
        if name == 'Lounge satin black steel' and len(points) == 26 and size[1] > .24:
            # Use the centres of the splayed feet, leaving air beneath the seat.
            self.rod(m, points[-2], points[-1], .016)
            return
        if name == 'Lounge woven charcoal' and len(points) > 100:
            return  # Curving woven threads, with no solid face between them.
        if (name == 'Lounge linen pile' or name == 'Lounge porcelain white' and surface
                or name.startswith(('Wing chair ', 'Pouf ')) and len(points) > 100):
            edges = np.diff(points[:-2], axis=0)
            dx, _, dz = edges[np.argmax(np.linalg.norm(edges, axis=1))]
            center, size, rot = upright(points, atan2(-dz, dx))
        kind = BOX
        if self.module in ('chairs', 'sofa', 'nooks', 'couch', 'table') and min(size) >= .02:
            kind = CUSHION
        if name == 'Nook turned maple' or self.module == 'plants' or (size[0] >= .06 and abs(size[0]-size[2]) < .003
                                      and self.module in ('sofa', 'pods', 'desks', 'coolers', 'vinyl')):
            kind = CYLINDER
        if name.startswith(('Chair apple', 'Chair mushroom')):
            # Leave the bowl seat open. The top ring of the curved back is behind the seat.
            back = points[points[:, 1] > center[1]+.08]
            dx, _, dz = back.mean(axis=0) - center
            yaw = atan2(dx, dz)
            center, size, rot = upright(points, yaw)
            center[1] = points[:, 1].min()+.037
            size[1] = .075
            p, s, _ = upright(back, yaw)
            s[1] = points[:, 1].max() - center[1]
            p[1] = center[1]+s[1]/2
            self.add(CUSHION, m, p, s, rot)
        if name == 'Table enamel' and len(points) == 140:
            # Bent tubular chair runners, represented by their two actual legs.
            for start, end in ((0, 60), (130, 70)):
                self.rod(m, points[start:start+10].mean(axis=0), points[end:end+10].mean(axis=0), .009)
            return
        self.add(kind, m, center, size, rot, surface)


def row(values):
    return json.dumps(values, separators=(',', ':'), allow_nan=False)


def tables(k):
    yield 'const shape = ' + row(dict(box=BOX, cylinder=CYLINDER, cushion=CUSHION, oval=OVAL, tableEnd=TABLE_END)) + ';'
    yield 'const props = new Set<string>(' + row(sorted(k.props)) + ');'
    pivots = {name: [*world(pivot), swing] for name, (pivot, swing) in k.hinges.items()}
    yield 'const hinges: Record<string, number[]> = ' + row(pivots) + ';'
    yield f'const parquet = {k.parquet};'
    yield 'const reflectionNames: Record<number, string> = ' + row(k.reflections) + ';'
    yield '// sRGB, roughness, metalness, emission, opacity'
    yield 'const finishes: number[][] = ['
    for color, *finish in k.palette:
        yield f'  [0x{color:06x},' + row(finish)[1:] + ','
    yield '];'
    yield '// Shape (-shape-1 for a surface), finish, world XYZ + size (mm), XYZ rotation (mrad), further centres (mm)'
    yield 'const parts: Record<string, number[][]> = {'
    for name, rows in k.parts.items():
        yield '  ' + row(name) + ': ['
        copies = defaultdict(list)
        for values in rows:
            copies[tuple(values[:2]+values[5:])].append(values[2:5])
        for key, centers in copies.items():
            for start in range(0, len(centers), 6):
                p, *others = centers[start:start+6]
                values = [*key[:2], *p, *key[2:]]
                if others:
                    values += [0]*(11-len(values)) + [v for center in others for v in center]
                yield '    ' + row(values) + ','
        yield '  ],'
    yield '};'
    yield '// Role (wall, roof or surface), finish, bottom and top, then XZ perimeters (mm)'
    yield 'const slabs: Slab[] = ['
    groups = defaultdict(list)
    for slab in k.slabs:
        groups[tuple(slab[:4])].append(slab[4:])
    for header, rims in groups.items():
        yield '  ' + row(header)[:-1] + ',['
        for rim in rims:
            yield '    ' + row(rim) + ','
        yield '  ]],'
    yield '];'
    yield '// Surface, finish, XYZ (mm), then quads with either one or four sRGB + alpha colours'
    yield 'const sheets: Sheet[] = ['
    for (surface, finish, hinge), (vertices, quads) in k.sheets.items():
        yield f'  [{row(hinge)},{surface},{finish},['
        coords = list(vertices)
        for i in range(0, len(coords), 6):
            yield '    ' + row(coords[i:i+6])[1:-1] + ','
        yield '  ],['
        for quad in quads:
            yield '    ' + row(quad[:4])[:-1] + ',' + ','.join(f'0x{c:08x}' for c in quad[4:]) + '],'
        yield '  ]],'
    yield '];'
    yield '// The walk controller, lights and mirror planes use metres.'
    yield 'const bounds: number[][] = ['
    for box in k.obstacles:
        bounds = [round(box[key], 6) for key in ('minX', 'minY', 'minZ', 'maxX', 'maxY', 'maxZ')]
        if box.get('yaw'):
            bounds.append(round(box['yaw'], 6))
        yield '  ' + row(bounds) + ','
    yield '];'
    yield 'const lights = ['
    for light in k.lights:
        yield '  ' + row({key: [round(v, 7) for v in value] if isinstance(value, (list, tuple)) else value
                          for key, value in light.items()}) + ','
    yield '];'
    yield 'const mirrors: number[][] = ['
    for i, (center, *params) in enumerate(k.mirrors):
        yield '  ' + row([*world(center), *params, k.window_axes.get(i, 0)]) + ','
    yield '];'


def studio407(k):
    """Derive the compact room from the edited master, including its actual door swing.

    Batch meshes contain many independent solids (e.g. frame and lintel).
    Fitting their combined bounds would close the door in the fallback.
    """
    import bpy
    from x5_kit import OFFSET
    from x5_studio import SOURCE, YAW
    with bpy.data.libraries.load(str(SOURCE), link=False) as (_, data):
        data.collections = ['AUTHORING']
    source = data.collections[0]
    bpy.context.scene.collection.children.link(source)
    bpy.context.view_layer.update()
    root = next(o for o in source.all_objects if o.get('spaceId') == 'root')
    k.obstacles.extend(box.to_dict() for box in root['spaceObstacles'])
    k.prop, k.shift = '', 0

    def islands(mesh):
        parent = list(range(len(mesh.vertices)))
        def find(i):
            while parent[i] != i:
                parent[i] = parent[parent[i]]
                i = parent[i]
            return i
        for edge in mesh.edges:
            a, b = edge.vertices
            parent[find(a)] = find(b)
        pieces = defaultdict(list)
        for i in range(len(parent)):
            pieces[find(i)].append(i)
        return pieces.values()

    def srgb(v):
        return round(255 * (v * 12.92 if v <= .0031308 else 1.055 * v**(1/2.4) - .055))

    for obj in source.all_objects:
        if obj.type != 'MESH' or '窗外取景' in obj.parent.name:
            continue
        k.module = 'studio407_ceiling' if obj.parent.parent.get('spaceRole') == 'roof' else 'studio407'
        mat = obj.active_material
        name = mat.name.removeprefix('X5 ').split('.')[0]
        red, green, blue, alpha = mat.diffuse_color
        color = {'407 bund': 0xb4c7d1, '407 banner': 0x372270, '407 Heather': 0x95918d}.get(
            name, srgb(red)*65536 + srgb(green)*256 + srgb(blue))
        finish = k.mat(name, color, alpha=alpha, emit=1 if name == '407 LED' else 0)
        mesh = obj.data
        xyz = np.array([obj.matrix_world @ v.co for v in mesh.vertices])[:, [0, 2, 1]]
        xyz[:, 2] *= -1
        xyz -= OFFSET
        surface = bool(obj.get('spaceSurface'))
        # Kit.cyl authors the two end caps as separate, flat polygons.
        caps = {min(face.vertices) for face in mesh.polygons if len(face.vertices) > 4}
        for ids in islands(mesh):
            if ids[0] in caps:
                continue
            points = xyz[ids]
            if len(ids) == 4:
                if name in ('407 Black ripstop', '407 banner'):
                    k.quad(finish, points, [color] * 4)
                continue
            if name == '407 bund':
                for face in mesh.polygons:
                    k.quad(finish, xyz[list(face.vertices)], [color] * 4)
                continue
            # Recover parallel rings so oblique lamp ribs and tripods keep their axis.
            half = len(ids) // 2
            if half >= 5 and len(ids) % 2 == 0:
                offsets = points[half:] - points[:half]
                axis = offsets.mean(axis=0)
                height = np.linalg.norm(axis)
                if height > 1e-6 and np.max(np.abs(offsets - axis)) < 1e-5:
                    radius = np.linalg.norm(points[0] - points[:half].mean(axis=0))
                    if radius >= .04 or (radius >= .005 and height > .055):
                        angles = Vector(axis).to_track_quat('Y', 'Z').to_euler('XYZ')
                        k.add(CYLINDER, finish, points.mean(axis=0), (2*radius, height, 2*radius), angles)
                    continue
            # Keep panels and uprights aligned to the studio, even for near-square tops.
            center, size, angles = upright(points, YAW)
            thin, width, length = sorted(size)
            if not surface and length < .12 and width * length < .004:
                continue
            kind = BOX
            if name == '407 Diffusion silk' or (thin > .012 and width < length*.33):
                center, size, angles = fit(points, True)
            if len(ids) > 95 and thin > .036 and width > .06 and not surface:
                kind = CUSHION
            # Kit.ell has two poles and a stack of latitude rings.
            if len(ids) in {n*(n//2 - 1) + 2 for n in range(8, 41, 2)}:
                kind = OVAL
            if name == '407 Diffusion silk':
                # The minimum-variance axis is the normal of the fabric disk.
                basis = _rotation(angles)
                angles = (basis @ Matrix.Rotation(1.570796327, 3, 'Z')).to_euler()
                size, kind = size[[1, 0, 2]], CYLINDER
            k.add(kind, finish, center, size, angles, surface)


def main():
    args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    if args and args != ['--check']:
        raise ValueError('Expected --check or no arguments')
    k = Proxy()
    x5.shell(k)
    for part in x5.OFFICE + x5.COMMON:
        k.module, k.prop, k.shift = part, '', x5.WINDOW if part in x5.OFFICE else 0
        import_module('x5_' + part).build(k)
    studio407(k)
    x5.rig(k)
    x5_daylight.panes(k, x5.WINDOW)
    x5_daylight.compact(k)
    if not (k.lights and k.obstacles and k.mirrors and any(r[0] < 0 for r in k.parts['desks'])):
        raise ValueError('Incomplete X5 room contract')
    if not k.have_hall or k.parquet < 0 or k.ends or k.tyre is not None:
        raise ValueError('Incomplete hallway, parquet, tabletop or caster geometry')
    if set(k.reflections.values()) != {'X5 ' + name for name in REFLECTIONS}:
        raise ValueError('Missing X5 light source or glass for reflections')
    if sum(name.startswith('406 ') for name in k.props) != 4:
        raise ValueError('Unexpected number of 406 devices')
    if len(k.hinges) != 2 or not k.hinges.keys() <= k.props:
        raise ValueError('X5 paired doors need both pivots')
    before = TARGET.read_text()
    start, end = '// BEGIN X5 TABLES\n', '// END X5 TABLES\n'
    if before.count(start) != 1 or before.count(end) != 1:
        raise ValueError('Fallback table markers missing or duplicated')
    after = before.split(start)[0] + start + '\n'.join(tables(k)) + '\n' + end + before.split(end)[1]
    if args:
        if before != after:
            raise ValueError('Regenerate X5 fallback tables')
    elif before != after:
        TARGET.write_text(after)
    print(len(after), 'bytes', len(k.palette), 'finishes', {name: len(rows) for name, rows in k.parts.items()})


if __name__ == '__main__':
    main()
