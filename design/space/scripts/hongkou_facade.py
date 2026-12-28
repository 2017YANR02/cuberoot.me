"""Hongkou curtain wall components in local Blender metres, +Z up.

The main shell is always closed on the surveyed footprint. Raised fins,
roof trims and truss members have their own returns. Glazing and visible
office interiors are single panels supported by that shell.
"""
from array import array
from collections import defaultdict
import math
from random import Random

import bpy


REVISION = 'hongkou-river-20261226'
# Linear surface colours. Source materials use the existing day/night rig.
# Only the temporary stand-alone night export enables native glTF emission.
SURFACES = {
    'G_Harbour': ((.053, .086, .122), .34, .28),
    'G_Indigo': ((.028, .046, .078), .38, .34),
    'G_Ink': ((.014, .024, .040), .36, .34),
    'G_Smoke': ((.092, .090, .087), .34, .27),
    'M_Black': ((.019, .023, .031), .44, .52),
    'M_Pewter': ((.137, .158, .175), .53, .34),
    'M_Foil': ((.344, .357, .342), .54, .30),
    'M_Bronze': ((.204, .137, .075), .44, .33),
    'M_Stone': ((.27, .26, .22), .03, .72),
}
# Light output in linear RGB. Give the crown, office and primary structural
# fixtures distinct dimmer groups even when they have similar colour.
LIGHTS = {
    'L_X_Spine': (2.80, 1.86, .74),
    'L_X_White': (4.25, 3.40, 1.82),
    'L_X_Chord': (2.56, 1.60, .56),
    'L_X_Joint': (.83, .55, .29),
    'L_X_Crossbar': (.929, .747, .492),
    'L_X_Silver': (.055, .062, .064),
    'L_X_Transom': (.261, .219, .174),
    'L_Pujiang_Crown': (3.16, 2.34, 1.19),
    'L_Pujiang_Wash': (.64, .375, .127),
    'L_Raffles_Edge': (1.63, 1.17, .68),
    'L_Raffles_Return': (.658, .459, .261),
    'L_Raffles_Crown': (2.61, 1.97, 1.05),
    'L_Raffles_Screen': (.72, .509, .275),
    'L_Raffles_Amber': (.395, .232, .122),
    'L_Ruifeng_Blue': (.086, .28, 1.56),
    'L_Ruifeng_Eave': (1.51, 1.37, 1.12),
    'L_Amber_Rib': (1.80, .85, .284),
    'L_Amber_Grille': (.554, .272, .089),
    'L_Warm_Fin': (1.17, .785, .38),
    'L_Balcony': (.51, .369, .205),
    'L_Reveal': (.17, .11, .056),
    'L_Louvre': (.063, .055, .046),
    'L_WarmOffice': (.337, .254, .144),
    'L_LateOffice': (.698, .541, .325),
    'L_AmberOffice': (.544, .293, .119),
    'L_Blind': (.127, .095, .074),
    'L_SilverOffice': (.203, .228, .251),
    'L_BlueOffice': (.111, .159, .237),
    'L_Clerestory': (1.01, .85, .598),
    'L_White': (2.52, 2.42, 2.14),
}


def surface(key, palette):
    if key in palette:
        return palette[key]
    name = 'HK_' + key
    if name in bpy.data.materials:
        raise RuntimeError('Existing material in the city ' + name)
    if key in LIGHTS:
        power = max(.35, max(LIGHTS[key]) * 1.12)
        rgb, metal, rough = tuple(c / power for c in LIGHTS[key]), .09, .36
    else:
        (rgb, metal, rough), power = SURFACES[key], 0.
    mat = palette[key] = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*rgb, 1)
    mat.metallic, mat.roughness = metal, rough
    mat.use_backface_culling = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    for socket, value in [('Base Color', mat.diffuse_color), ('Metallic', metal),
                          ('Roughness', rough), ('Emission Color', mat.diffuse_color),
                          ('Emission Strength', 0.)]:
        bsdf.inputs[socket].default_value = value
    mat['spaceMaterialId'] = REVISION + '/' + key
    mat['spaceShaderKey'] = 'shanghai-illumination-uniform-v1'
    mat['spaceIllumination'] = power
    return mat


def outline(points):
    """Keep point zero and traverse counterclockwise from above."""
    if len(points) < 3 or len(set(points)) != len(points):
        raise ValueError('Check contour')
    area = sum(ax * by - bx * ay for (ax, ay), (bx, by) in zip(points, points[1:] + points[:1]))
    if abs(area) < 1:
        raise ValueError('Degenerate contour')
    return points if area > 0 else [points[0], *reversed(points[1:])]


def centre(points):
    pairs = list(zip(points, points[1:] + points[:1]))
    weights = [x * v - y * u for (x, y), (u, v) in pairs]
    return tuple(sum((a[j] + b[j]) * w for (a, b), w in zip(pairs, weights)) / (3 * sum(weights))
                 for j in range(2))


class Edge:
    """Coordinates s along a facade, z above the base, d outward, all in m."""
    def __init__(self, model, a, b):
        self.model, self.a, self.b = model, a, b
        self.width = math.dist(a, b)
        self.x = (b[0] - a[0]) / self.width
        self.y = (b[1] - a[1]) / self.width

    def p(self, s, z, d):
        return (self.a[0] + s * self.x + d * self.y,
                self.a[1] + s * self.y - d * self.x, z)

    def pane(self, material, left, right, base, top, d=.02):
        if right <= left or top <= base:
            raise ValueError('Empty panel ' + str((left, right, base, top)))
        self.model.face(material, (self.p(left, base, d), self.p(right, base, d),
                                   self.p(right, top, d), self.p(left, top, d)))

    def member(self, material, start, end, width, d, thickness=.0):
        """Rectangular face, on heavier profiles return all four sides."""
        u, z = start
        v, h = end
        half = width * .5 / math.dist(start, end)
        du, dz = (h-z) * half, (u-v) * half
        corners = ((u+du, z+dz), (v+du, h+dz), (v-du, h-dz), (u-du, z-dz))
        front = [self.p(s, y, d) for s, y in corners]
        self.model.face(material, front)
        if thickness:
            back = [self.p(s, y, d-thickness) for s, y in corners]
            self.model.face(material, back[::-1])
            for i in range(4):
                self.model.face(material, [back[i-1], back[i], front[i], front[i-1]])

    def rail(self, material, z, height, d, start=0., end=None, depth=0.):
        end = self.width if end is None else end
        self.member(material, (start, z), (end, z), height, d, depth)

    def rib(self, material, s, base, top, width, d, depth=0.):
        self.member(material, (s, base), (s, top), width, d, depth)


class Tower:
    """Build contiguous Blender meshes per component, sharing the palette."""
    def __init__(self, points, seed):
        self.centre = centre(points)
        self.ring = outline([(x-self.centre[0], y-self.centre[1]) for x, y in points])
        self.parts = defaultdict(list)
        self.part = 'shell'
        self.rand = Random(seed)

    def face(self, material, points):
        self.parts[self.part].append((material, points))

    def edges(self, ring=None):
        loop = self.ring if ring is None else ring
        return [Edge(self, a, b) for a, b in zip(loop, loop[1:] + loop[:1])]

    def cornice(self, height, profile):
        """A continuous mitred profile around each of the chamfered corners."""
        edges = self.edges()
        joins = []
        for i, curr in enumerate(edges):
            prev = edges[i-1]
            dot = 1 + curr.x*prev.x + curr.y*prev.y
            if dot < .1:
                raise ValueError('Acute return in parapet')
            joins.append(((prev.y+curr.y)/dot, -(prev.x+curr.x)/dot))
        prior = None
        for delta, depth, finish in profile:
            row = [(x+nx*depth, y+ny*depth, height+delta)
                   for (x, y), (nx, ny) in zip(self.ring, joins)]
            if prior:
                for i in range(len(row)):
                    self.face(finish, (prior[i-1], prior[i], row[i], row[i-1]))
            prior = row

    def shell(self, material, base, top, ring=None, *, floor_cap=True, roof_cap=True):
        ring = self.ring if ring is None else ring
        if top <= base:
            raise ValueError('Invalid storey')
        lower = [(x, y, base) for x, y in ring]
        higher = [(x, y, top) for x, y in ring]
        # Do not leave back-to-back internal caps at a change of cladding.
        if floor_cap:
            self.face(material, lower[::-1])
        if roof_cap:
            self.face(material, higher)
        for i in range(len(ring)):
            self.face(material, [lower[i-1], lower[i], higher[i], higher[i-1]])

    def flush(self, parent, group, palette):
        result = []
        for part, faces in self.parts.items():
            vertices, indices, polys, materials, slots = [], {}, [], {}, array('i')
            for material, points in faces:
                poly = []
                for pt in points:
                    if pt not in indices:
                        indices[pt] = len(vertices)
                        vertices.append(pt)
                    poly.append(indices[pt])
                polys.append(poly)
                slots.append(materials.setdefault(material, len(materials)))
            name = parent.name + ' ' + part
            mesh = bpy.data.meshes.new(name)
            mesh.from_pydata(vertices, [], polys)
            for key in materials:
                mesh.materials.append(surface(key, palette))
            mesh.polygons.foreach_set('material_index', slots)
            if mesh.validate():
                raise RuntimeError('Invalid geometry ' + name)
            mesh.update()
            obj = bpy.data.objects.new(name, mesh)
            group.objects.link(obj)
            obj.parent = parent
            obj['spaceName'] = name
            obj['spaceId'] = parent['spaceId'] + '/' + part
            obj['space_export'] = obj['spaceVisible'] = True
            obj['spaceCastShadow'] = obj['spaceReceiveShadow'] = True
            result.append(obj)
        return result


def mullions(edge, base, top, pitch=1.65, metal='M_Pewter', section=.095, d=.107):
    count = max(1, round(edge.width / pitch))
    for n in range(count):
        edge.rib(metal, edge.width * n/count + section*.5, base, top, section, d)
    return count


OFFICES = ('L_WarmOffice', 'L_WarmOffice', 'L_Blind', 'L_Blind', 'L_Blind',
           'L_SilverOffice', 'L_BlueOffice', 'L_LateOffice')
WARM = ('L_WarmOffice', 'L_WarmOffice', 'L_AmberOffice', 'L_AmberOffice',
        'L_LateOffice', 'L_Reveal', 'L_Blind')


def offices(edge, count, bottom, floor, levels, occupancy, choices=OFFICES, spandrel='M_Black',
            d=.043, skip=()):
    """Correlate switched-on bays and blinds by tenant, with unlit floors."""
    random = edge.model.rand
    bay = edge.width / count
    for i in range(levels):
        z = bottom + i*floor
        edge.rail(spandrel, z + floor*.116, floor*.232, d+.022)
        if i in skip:
            edge.rail('L_Louvre', z+floor*.82, .14, d+.027)
            continue
        open_floor = random.random() > .1
        probability = occupancy * random.uniform(.36, 1.64)
        j = 0
        while j < count:
            span = min(count-j, random.choice((1, 1, 2, 2, 3, 4, 5)))
            if open_floor and random.random() < probability:
                lamp = random.choice(choices)
                upper = z + floor*random.uniform(.844, .961)
                cut = random.uniform(.28, .57)
                for k in range(j, j+span):
                    if span > 2 and random.random() < .16:
                        continue
                    x = k*bay
                    edge.pane(lamp, x+.11, x+bay-.085, z+floor*cut, upper, d)
                    if lamp in ('L_LateOffice', 'L_WarmOffice', 'L_AmberOffice') and random.random() < .63:
                        edge.rail('L_Clerestory', upper-.116, .128, d+.012, x+.16, x+bay-.15)
            j += span


def base_storeys(tower, height, ring=None):
    tower.part = 'lobby'
    tower.shell('G_Ink', 0, height, ring)
    for edge in tower.edges(ring):
        w = edge.width
        edge.pane('G_Ink', 0., w, .01, height-.01, .018)
        count = max(1, round(w/4.85))
        module = w/count
        for i in range(count):
            edge.rib('M_Pewter', i*module+.159, .1, height, .315, .238, .24)
            if module > 1.4:
                edge.pane(tower.rand.choice(WARM), i*module+.42, (i+1)*module-.22, 1., height-.9, .047)
                edge.rib('M_Black', (i+.54)*module, 1., height-.9, .13, .068)
        edge.rail('M_Black', height-.38, .72, .46, depth=.48)
        edge.rail('L_Warm_Fin', height-.49, .15, .47)
        edge.rail('M_Stone', .38, .75, .19)

