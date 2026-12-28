"""Moored fishing boats at Xiliandao, Lianyungang. Metres, Z up, bow toward -Y.

The harbour photograph establishes the silhouettes and paint. Stations, working
gear and dimensions are estimates for a 24 m boat, not a surveyed vessel.
"""
from math import cos, sin, tau

import bpy
from mathutils import Vector


PAINT, OXIDE, WHITE, GLASS, STEEL, RUBBER, RED, NET = range(8)
_HULLS = (
    ("Blue", "215d99", .46, .14),
    ("Red", "a13d30", .54, .12),
    ("Weathered iron", "65534a", .75, .28),
)
_FITTINGS = (
    ("Red oxide", "703529", .72, .08),
    ("Ivory enamel", "ebe9d9", .48, .08),
    ("Bridge glass", "193747", .18, .32),
    ("Galvanised rig", "97958a", .48, .58),
    ("Tyres", "212329", .86, .00),
    ("Signal cloth", "eb3022", .67, .00),
    ("Net green", "376d65", .83, .00),
)


def _material(label, rgb, roughness, metallic):
    name = "Liandao | " + label
    material = bpy.data.materials.get(name)
    if material is None:
        material = bpy.data.materials.new(name)
        material.use_nodes = True
        shader = next(node for node in material.node_tree.nodes if node.type == 'BSDF_PRINCIPLED')
        values = (channel / 255 for channel in bytes.fromhex(rgb))
        linear = tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in values)
        material.diffuse_color = shader.inputs["Base Color"].default_value = (*linear, 1.)
        material.roughness = shader.inputs["Roughness"].default_value = roughness
        material.metallic = shader.inputs["Metallic"].default_value = metallic
    return material


class _Boat:
    """Collect everything in one mesh so copies can share a single datablock."""

    def __init__(self):
        self.vertices = []
        self.faces = []
        self.slots = []
        self.smooth = []

    def ring(self, points):
        start = len(self.vertices)
        self.vertices.extend(points)
        return list(range(start, len(self.vertices)))

    def face(self, slot, indices, smooth=False):
        self.faces.append(tuple(indices))
        self.slots.append(slot)
        self.smooth.append(smooth)

    def join(self, slot, lower, upper, smooth=False):
        for i in range(len(lower)):
            self.face(slot, (lower[i-1], lower[i], upper[i], upper[i-1]), smooth)

    def box(self, slot, x, y, z, width, depth, height):
        corners = [(x + i * width / 2, y + j * depth / 2)
                   for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        bottom, top = (self.ring((a, b, h) for a, b in corners) for h in (z-height/2, z+height/2))
        self.join(slot, bottom, top)
        self.face(slot, bottom[::-1])
        self.face(slot, top)

    def rod(self, slot, a, b, radius, sides=4, *, tip=None, caps=False):
        # The thin stays and braces terminate inside another fitting.
        p, q = Vector(a), Vector(b)
        axis = (q - p).normalized()
        u = axis.orthogonal().normalized()
        v = axis.cross(u)
        rays = [u * cos(tau*i/sides) + v * sin(tau*i/sides) for i in range(sides)]
        lower = self.ring(tuple(p + d * radius) for d in rays)
        upper = self.ring(tuple(q + d * (tip if tip is not None else radius)) for d in rays)
        self.join(slot, lower, upper, sides >= 5)
        if caps:
            self.face(slot, lower[::-1])
            self.face(slot, upper)

    def stay(self, a, b, sag=0):
        if sag:
            mid = (Vector(a) + Vector(b)) * .5
            mid.z -= sag
            self.rod(RUBBER, a, mid, .027, 3)
            self.rod(RUBBER, mid, b, .027, 3)
        else:
            self.rod(RUBBER, a, b, .027, 3)

    def buoy(self, x, y, z, tyre=False):
        # Circular fenders and the striped lifebuoys both hang in the YZ plane.
        count, tube, radius = (9, .118, .36) if tyre else (12, .087, .308)
        rings = []
        for i in range(count):
            angle = tau*i/count
            rings.append(self.ring(
                (x+tube*sin(t), y+(radius+tube*cos(t))*cos(angle), z+(radius+tube*cos(t))*sin(angle))
                for t in (tau*j/5 for j in range(5))))
        for i in range(count):
            color = RUBBER if tyre else (WHITE if i%3 == 0 else RED)
            self.join(color, rings[i], rings[i-1], True)

    def link(self, variant):
        label = "Liandao trawler | " + _HULLS[variant][0]
        triangles = sum(len(face)-2 for face in self.faces)
        if triangles > 4200:
            raise ValueError(f"{label} exceeds the fleet budget with {triangles} triangles")
        mesh = bpy.data.meshes.new(label)
        mesh.from_pydata(self.vertices, [], self.faces)
        for spec in (_HULLS[variant], *_FITTINGS):
            mesh.materials.append(_material(*spec))
        mesh.polygons.foreach_set("material_index", self.slots)
        mesh.polygons.foreach_set("use_smooth", self.smooth)
        mesh.update()
        obj = bpy.data.objects.new(label, mesh)
        obj["space_export"] = True
        bpy.context.collection.objects.link(obj)
        return obj


# Longitudinal position, half beam, sheer and horizontal rake at the keel.
_STATIONS = (
    (-12., .08, 1.31, 1.76), (-11.4, .81, 1.03, 1.38),
    (-10.1, 1.77, .64, .95), (-8.4, 2.48, .29, .58),
    (-6.2, 2.96, .09, .27), (-3., 3.18, 0, .05),
    (.5, 3.20, 0, 0), (4.2, 3.15, 0, -.03),
    (7.8, 3.01, .03, -.10), (10.7, 2.86, .12, -.32),
    (12., 2.55, .18, -.52),
)


def _hull(boat, variant):
    # Loft the shell from keel to sheer, then turn the cap inward to the deck.
    # Along the length, each strip follows the sheer except the level boot stripe.
    perimeter = [(side*w, y, rise, rake) for side in (1, -1)
                 for y, w, rise, rake in _STATIONS[::side]]
    ring = boat.ring((x*.32, y+rake, -1.36) for x, y, _, rake in perimeter)
    boat.face(OXIDE, ring[::-1])
    for width, shift, z, rise_scale, slot, smooth in (
        (.66, .76, -.98, .10, OXIDE, True),
        (.86, .45, -.46, .08, OXIDE, True),
        (.91, .28, .08, 0., OXIDE, True),
        (.93, .25, .19, 0., WHITE, False),
        (.985, .06, 1.53, .89, PAINT, True),
        (1., .00, 1.60, .94, PAINT, True),
        (1., .00, 1.74, .97, RUBBER, False),
        (.99, .00, 1.94, 1., PAINT, False),
        (.94, .12, 1.94, 1., WHITE if variant != 2 else STEEL, False),
        (.93, .14, 1.23, .68, PAINT, False),
    ):
        upper = boat.ring((x*width, y+shift*rake, z+rise*rise_scale)
                          for x, y, rise, rake in perimeter)
        boat.join(slot, ring, upper, smooth)
        ring = upper
    for i in range(len(_STATIONS)-1):
        boat.face(STEEL if variant else NET, (ring[i], ring[i+1], ring[-2-i], ring[-1-i]))

    for s in (-1, 1):
        # Anchor openings, freeing ports and oxide streaks on the outer plating.
        # Interpolate within each pair of stations so the details follow the bow.
        for i in range(2, 10):
            def plate(t, h):
                a, b = _STATIONS[i:i+2]
                y, w, sheer, rake = (p+t*(q-p) for p, q in zip(a, b))
                return (s*(w*(.93+.055*h)+.022), y+rake*(.25-.19*h), .19+h*(1.34+.89*sheer))

            if i == 2:
                x, y, z = plate(.32, .69)
                boat.rod(STEEL, (x-s*.14, y, z), (x+s*.11, y, z), .29, 8, caps=True)
                boat.rod(RUBBER, (x+s*.08, y, z), (x+s*.13, y, z), .195, 8, caps=True)
            else:
                port = [plate(t, h) for t, h in ((.36,.78), (.61,.78), (.61,.86), (.36,.86))]
                boat.face(RUBBER, boat.ring(port[::s]))
            if variant == 2 or i in (2, 4, 8):
                for t, drop in ((.33, .16), (.47, .36), (.54, .24)):
                    stain = [plate(t, .78), plate(t+.03, drop), plate(t+.09, .78)]
                    boat.face(OXIDE, boat.ring(stain[::s]))

        # Forecastle guard rail follows the curved sheer, on short stanchions.
        last = None
        for y, w, rise, _ in _STATIONS[1:6]:
            x, z = s*w*.97, 1.93+rise
            head = (x, y, z+.63)
            boat.rod(WHITE, (x, y, z-.04), head, .039)
            if last:
                boat.rod(WHITE, last, head, .042)
            last = head

        # A tyre hangs from each lashing. Its open centre is visible from shore.
        for y, beam, z in ((-5.5, 3.0, .87), (.45, 3.2, 1.02), (6.4, 3.06, .93)):
            x = s*(beam+.025)
            boat.buoy(x, y, z, tyre=True)
            for d in (-1, 1):
                boat.stay((x, y+d*.18, z+.31), (s*beam*.95, y+d*.31, 1.97))


def _bridge(boat, center, variant):
    # The raked wheelhouse has chamfered corners and a continuous window belt.
    boat.box(WHITE, 0, center+.52, 2.18, 4.02, 5.54, 2.)
    boat.box(PAINT, 0, center+.52, 1.52, 4.08, 5.60, .34)
    boat.box(WHITE, 0, center+.45, 3.16, 4.68, 6.04, .19)
    last = None
    for w, d, z, material in (
        (1.92, 1.84, 3.23, WHITE), (1.92, 1.84, 4.02, WHITE),
        (2.04, 2.02, 5.00, GLASS), (2.04, 2.02, 5.19, WHITE),
    ):
        corners = ((-w+.38,-d), (w-.38,-d), (w,-d+.38), (w,d-.38),
                   (w-.38,d), (-w+.38,d), (-w,d-.38), (-w,-d+.38))
        ring = boat.ring((x, center+y, z) for x, y in corners)
        if last:
            boat.join(material, last, ring)
        if material == GLASS:
            for a, b in zip(last, ring):
                boat.rod(WHITE, boat.vertices[a], boat.vertices[b], .078)
        last = ring
    boat.box(WHITE, 0, center, 5.24, 4.66, 4.60, .18)
    boat.box(PAINT, 0, center, 5.36, 4.46, 4.44, .10)
    for s in (-1, 1):
        for x in (-.99, -.33, .33, .99):
            boat.rod(WHITE, (x, center+s*1.84, 3.99), (x, center+s*2.02, 5.03), .065)
        for y in (-.84, 0., .84):
            boat.rod(WHITE, (s*1.92, center+y, 3.99), (s*2.04, center+y, 5.03), .065)
        boat.box(PAINT, s*2.03, center+2.21, 2.29, .08, .94, 1.70)
        for offset in (-1.45, -.35, .75, 2.21):
            boat.box(GLASS, s*2.046, center+offset, 2.61, .11, .61, .52)
        boat.buoy(s*2.05, center-.47, 3.61)
        # A narrow ladder rises from the side deck to the bridge wing.
        for y in (-2.15, -1.57):
            boat.rod(STEEL, (s*2.45, center+y, 1.22), (s*2.29, center+y, 3.49), .044)
        for k in range(5):
            x = s*(2.427-.023*k)
            z = 1.55+.32*k
            boat.rod(STEEL, (x, center-2.15, z), (x, center-1.57, z), .047)
        # Exhaust risers behind the wheelhouse.
        boat.rod(STEEL, (s*1.36, center+2.74, 3.2), (s*1.36, center+2.74, 5.61), .17, 6)
        boat.rod(RUBBER, (s*1.36, center+2.74, 5.58), (s*1.36, center+2.93, 5.98), .19, 6, caps=True)
    for x in (-1.3, -.43, .43, 1.3):
        boat.box(GLASS, x, center-2.27, 2.61, .62, .08, .48)
    # Radar scanner, aerials and roof grab rails.
    boat.box(WHITE, 0, center-.86, 5.68, .42, .44, .60)
    boat.box(WHITE, 0, center-.86, 6.02, 2.16, .20, .18)
    for s in (-1, 1):
        boat.rod(STEEL, (s*1.6, center+1.45, 5.36), (s*1.69, center+1.5, 7.56+variant*.32), .038)
        for y in (-1.62, 1.62):
            boat.rod(WHITE, (s*1.84, center+y, 5.35), (s*1.84, center+y, 5.90), .042)
        boat.rod(WHITE, (s*1.84, center-1.62, 5.9), (s*1.84, center+1.62, 5.9), .044)


def _flag(boat, x, y, top, scale, phase):
    # The fly edge droops and curls. One cloth surface, visible from both sides.
    last = None
    for i in range(7):
        t = i/6
        fold = .22*sin(t*tau*1.36+phase)*t
        level = top - scale*(.25*t + .10*t*cos(t*tau+phase))
        edge = boat.ring((x+scale*(1.43*t+fold*.2), y+scale*(.59*t+fold+j*.07*t),
                          level-j*scale*(.97-.1*t)) for j in (0, 1))
        if last:
            boat.face(RED, (last[0], last[1], edge[1], edge[0]), True)
        last = edge


def _net(boat, variant):
    # Loose folds forward of the net drum, cinched with ropes under a float line.
    previous = None
    for i, height in enumerate((.31, .79, .94, .67, 1.06, .74, .92, .73, .36)):
        x = (i-4)*.49
        y = 8.41+.10*sin(i*2.1+variant)
        h = height*(1.-.12*variant)
        ring = boat.ring((x, y+.74*cos(t), 1.25+h*sin(t)) for t in (tau*j/12 for j in range(7)))
        if previous:
            boat.join(NET, previous, ring, True)
        else:
            boat.face(NET, ring[::-1])
        if i in (1, 4, 7):
            for side in (-1, 1):
                boat.rod(STEEL, (x, y+side*.81, 1.24), (x, y+side*.57, 1.28+.8*h), .045)
                boat.rod(STEEL, (x, y+side*.57, 1.28+.8*h), (x, y, 1.3+h), .045)
        boat.rod(RED if i%2 else WHITE, (x-.105, y, 1.28+h), (x+.105, y, 1.28+h), .13, 5, caps=True)
        previous = ring
    boat.face(NET, previous)


def _gear(boat, center, variant):
    mast_y = center-2.93
    top = (11.74, 10.58, 12.26)[variant]
    boat.rod(WHITE, (0, mast_y, 1.21), (0, mast_y, top), .19, 7, tip=.067, caps=True)
    boat.rod(STEEL, (0, mast_y, top-.1), (0, mast_y, top+.86), .042)
    _flag(boat, 0, mast_y, top, 1.32, variant*1.78)
    for z, w in ((7.61, 1.97), (top-1.58, 1.23)):
        boat.rod(STEEL, (-w, mast_y, z), (w, mast_y, z), .071, 5, caps=True)
        for s in (-1, 1):
            boat.rod(STEEL, (0, mast_y, z-.8), (s*w*.78, mast_y, z), .046)
            boat.box(WHITE, s*w, mast_y, z+.17, .26, .26, .34)
    boat.stay((0, mast_y, top-1.43), (0, -11.83, 3.2), .31)
    for s in (-1, 1):
        boat.stay((0, mast_y, top-1.46), (s*3.07, mast_y-.72, 1.91))
        # Hinged cargo booms, topping lifts and suspended falls over the holds.
        boom = (s*1.92, -7.61+variant*.59, (5.78, 6.46, 4.86)[variant]+s*.32)
        boat.rod(STEEL, (s*.09, mast_y, 2.35), boom, .112, 5, tip=.078, caps=True)
        boat.stay((0, mast_y, 7.61), boom)
        boat.stay(boom, (s*1.58, -6.81+variant*.40, 1.76), .21)
        boat.stay((s*1.97, mast_y, 7.61), (s*2.13, 9.97, 6.52), .31)

    # Stern net gantry, bracing, winch and a drum of bundled trawl net.
    _net(boat, variant)
    for s in (-1, 1):
        apex = (s*2.13, 9.97, 6.52)
        boat.rod(OXIDE, (s*2.51, 8.21, 1.25), apex, .137, 5)
        boat.rod(STEEL, (s*2.51, 11.45, 1.25), apex, .125, 5)
        boat.rod(STEEL, (s*2.21, 9.64, 5.63), (s*1.2, 9.97, 6.52), .08)
        boat.rod(STEEL, (s*1.78, 10.27, 1.29), (s*1.78, 10.27, 2.38), .15, 5)
        boat.stay((s*1.44, 9.97, 6.52), (s*1.44, 10.27, 2.37))
        boat.rod(OXIDE, (s*1.52, 10.27, 2.37), (s*1.66, 10.27, 2.37), .90, 9, caps=True)
    boat.rod(OXIDE, (-2.3, 9.97, 6.52), (2.3, 9.97, 6.52), .152, 6, caps=True)
    boat.rod(STEEL, (-1.95, 10.27, 2.37), (1.95, 10.27, 2.37), .158, 6, caps=True)
    boat.rod(NET, (-1.55, 10.27, 2.37), (1.55, 10.27, 2.37), .72, 10)
    for x in (-1.24, -.77, -.31, .18, .69, 1.21):
        boat.rod(STEEL, (x-.047, 10.27, 2.37), (x+.047, 10.27, 2.37), .74, 10)
    pole = 2.13 if variant == 1 else -2.13
    boat.rod(WHITE, (pole, 9.97, 6.46), (pole, 9.97, 8.31), .052)
    _flag(boat, pole, 9.97, 8.28, .93, .68+variant)

    for y in (-6.79, -4.13):
        boat.box(OXIDE, 0, y, 1.47, 3.31, 2.04, .53)
        boat.box(PAINT, 0, y, 1.77, 3.47, 2.16, .14)
        for x in (-1.1, 1.1):
            boat.box(STEEL, x, y, 1.87, .12, 2.1, .09)
    boat.box(STEEL, 0, -9.28, 1.92, 1.63, .72, .77)
    boat.rod(RUBBER, (-1.12, -9.28, 2.29), (1.12, -9.28, 2.29), .29, 8, caps=True)
    for s in (-1, 1):
        boat.rod(OXIDE, (s*.58, -9.28, 2.29), (s*.72, -9.28, 2.29), .44, 8, caps=True)
        boat.stay((s*.94, -9.28, 2.29), (s*.43, -11.56, 3.08))


def prototype(variant: int):
    """Link and return a single mesh at midships on the waterline. Use 0, 1 or 2."""
    if variant not in (0, 1, 2):
        raise ValueError("Expected 0 (blue), 1 (red) or 2 (weathered iron)")
    center = (3.21, 2.66, 3.92)[variant]
    boat = _Boat()
    _hull(boat, variant)
    _bridge(boat, center, variant)
    _gear(boat, center, variant)
    return boat.link(variant)
