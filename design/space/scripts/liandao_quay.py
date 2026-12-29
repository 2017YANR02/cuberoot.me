"""Xiliandao working quay, in metres from the bend in the breakwater.

Local +X points into the harbour, +Y is chainage (d), Z=0 is the waterline.
The supplied view establishes the open head, dense raft and smaller groups
up the quay. Individual berths, vehicles, services and structure are estimates.
"""
from math import cos, radians, sin
from random import Random
from typing import NamedTuple

import bpy
import liandao_fleet as fleet


_WALL, _LEVEL = 27., 4.30
_START, _END = 90., 705.
# The western apron of liandao_village crosses the pier at d=674..685.
# Keep fittings on the seaward side of that transition, above the tidal wall.
_LAND = 674.
_LADDERS = range(111, 670, 66)
STONE, WET, JOINT, CAP, SLAB, PALE, DARK, ZINC, WHITE, BLUE, AMBER, GLASS, ROPE, RED, GREEN = range(15)
_PALETTE = (
    ('Caisson', '807c76', .89, .00), ('Tidal stain', '494841', .77, .02),
    ('Expansion joint', '605e59', .91, .00), ('Coping', 'bebbb1', .84, .00),
    ('Apron', 'aaa8a1', .87, .00), ('New panel', 'b1afa8', .86, .00),
    ('Fender', '292a2b', .79, .02), ('Pole', '8d9395', .47, .63),
    ('White paint', 'e5e5db', .43, .08), ('Marine blue', '2e638f', .56, .13),
    ('Safety yellow', 'daa042', .6, .13), ('Windscreen', '263847', .25, .35),
    ('Hawser', '756046', .86, .00), ('Tail light', 'ac3324', .43, .04),
    ('Fish crates', '3e786e', .66, .02),
)


def _panel(batch, color, x0, x1, d0, d1, z):
    batch.face(color, batch.ring(((x0, d0, z), (x1, d0, z), (x1, d1, z), (x0, d1, z))))


def _apron(batch, rng):
    # The lower caisson is inset. Return the coping around the clipped head
    # and turn the final strip into the island landing above the 4.24 m apron.
    last = None
    for inset, z, material in (
        (.36, -2.4, WET), (.36, .85, WET), (.20, 1.04, WET), (.20, 3.48, STONE),
        (.18, 3.53, JOINT), (0, 3.64, CAP), (0, 4.24, CAP), (.06, _LEVEL, CAP),
    ):
        outer, start = _WALL-inset, _START+inset
        ring = batch.ring(((3.1, start, z), (outer-2.16, start, z),
                           (outer, start+2.16, z), (outer, _END, z), (3.1, _END, z)))
        if last:
            batch.join(material, last, ring)
        last = ring
    # Slightly recessed drainage channel beside the road avoids a coplanar
    # overlap with the existing 7 m wide carriageway at x=3.1..3.5.
    batch.face(CAP, batch.ring(((3.53, _START+.06, _LEVEL), batch.vertices[last[1]],
                                batch.vertices[last[2]], (3.53, _START+2.22, _LEVEL))))
    _panel(batch, JOINT, 3.1, 3.53, _START+.06, _END, _LEVEL-.035)
    batch.face(STONE, batch.ring(((3.53, _START+.06, _LEVEL), (3.53, _END, _LEVEL),
                                  (3.53, _END, _LEVEL-.035), (3.53, _START+.06, _LEVEL-.035))))
    _panel(batch, CAP, 25.86, 26.94, _START+2.22, _END, _LEVEL)
    for i in range(51):
        length = (_END-_START-2.22)/51
        start = _START+2.22+i*length
        end = start+length
        for x0, x1 in ((3.53, 10.88), (10.88, 18.61), (18.61, 25.86)):
            _panel(batch, rng.choice((SLAB, SLAB, PALE)), x0, x1, start, end, _LEVEL)
            _panel(batch, STONE, x0, x1, start, start+.039, _LEVEL+.005)
        if end < _LAND:
            batch.box(JOINT, 26.803, end, 2.26, .018, .084, 2.4)
            batch.box(JOINT, 26.994, end, 3.94, .026, .066, .60)
        if 119 < start < _LAND:
            _panel(batch, WHITE, 9.02, 9.13, start+.4, start+4.84, _LEVEL+.012)
            _panel(batch, AMBER, 24.77, 24.9, start+.16, end-.16, _LEVEL+.012)
    for x in (10.88, 18.61, 25.86):
        _panel(batch, STONE, x-.023, x+.023, _START+2.22, _END, _LEVEL+.008)
    for x in (6.6, 12.6, 18.6, 24.0):
        batch.box(JOINT, x, _START+.193, 2.26, .098, .032, 2.42)
    # Vertical rubber rubbing strips with steel clamps, and access ladders.
    for d in range(98, 670, 11):
        batch.box(DARK, 27.02, d, 1.84, .55, .69, 3.20)
        batch.box(DARK, 27.30, d, 1.84, .12, .48, 3.10)
        for z in (.69, 2.94):
            batch.box(ZINC, 26.97, d, z, .37, .93, .18)
    for d in _LADDERS:
        for side in (-.34, .34):
            batch.rod(ZINC, (27.24, d+side, .04), (27.24, d+side, 4.89), .052)
            batch.rod(AMBER, (27.24, d+side, 4.89), (26.65, d+side, 4.89), .052)
            batch.rod(AMBER, (26.65, d+side, 4.89), (26.65, d+side, 4.29), .052)
        for k in range(12):
            h = .32+.34*k
            batch.rod(ZINC, (27.24, d-.34, h), (27.24, d+.34, h), .04)
    for d in range(126, 671, 62):
        batch.box(STONE, 5.16, d, 4.59, .87, .87, .59)
        batch.rod(ZINC, (5.16, d, 4.8), (5.16, d, 15.43), .168, 7, tip=.078)
        batch.rod(ZINC, (3.38, d, 15.38), (6.94, d, 15.38), .087, 5)
        for s in (-1, 1):
            x = 5.16+1.54*s
            batch.rod(ZINC, (5.16, d, 14.61), (x, d, 15.38), .049)
            batch.box(DARK, x, d, 15.39, .93, .47, .19)
            batch.box(WHITE, x, d, 15.27, .77, .38, .07)
        batch.box(ZINC, 5.58, d, 4.91, .52, .6, 1.22)


class _Berth(NamedTuple):
    paint: int
    scale: float
    x: float
    d: float
    yaw: float

    def point(self, a, b, h):
        c, s = self.scale*cos(self.yaw), self.scale*sin(self.yaw)
        return self.x+c*a-s*b, self.d+s*a+c*b, h*self.scale


def _berths():
    """Stern-to groups. Space each pair along the previous boat's beam axis."""
    rng = Random(43847)
    for start, angle, colors, outer in (
        (128., 72., (0, 2, 0, 0, 1, 2, 0, 2, 0, 0, 1, 2), (2, 3, 4, 5)),
        (291., 81., (2, 0, 1, 0, 2, 0, 0), (3, 4)),
        (523., 61., (0, 2, 1, 0), ()),
    ):
        inner = []
        edge = _WALL+1.31
        for offshore, indices in ((False, range(len(colors))), (True, outer)):
            previous = None
            for i in indices:
                anchor = inner[i] if offshore else None
                size = rng.uniform(.85, 1.04) if offshore else rng.uniform(.91, 1.12)
                yaw = radians(angle+rng.uniform(-2.1, 2.1))
                reach = size*(12*sin(yaw)+3.45*cos(yaw))
                x = edge+reach+rng.uniform(.01, .65)
                d = start if not anchor else anchor.d-(x-anchor.x)*cos(anchor.yaw)/sin(anchor.yaw)
                if previous:
                    gap = 3.50*(size+previous.scale)+12*size*abs(sin(yaw-previous.yaw))
                    gap += rng.uniform(.17, .66)
                    d = max(d, previous.d+(gap-(x-previous.x)*cos(previous.yaw))/sin(previous.yaw))
                paint = (0 if i%3 else 2) if offshore else colors[i]
                vessel = _Berth(paint, size, x, d, yaw)
                if not offshore:
                    inner.append(vessel)
                yield vessel, anchor
                previous = vessel
            edge = max(ship.point(3.45, -12, 0)[0] for ship in inner)+.85


def _line(batch, a, b, sag):
    last = a
    for t in (.33, .67, 1.):
        x, d, h = (p+t*(q-p) for p, q in zip(a, b))
        point = (x, d, h-4*sag*t*(1.-t))
        batch.rod(ROPE, last, point, .047, 4)
        last = point


def _moorings(batch, berths):
    # Lead both stern lines to the nearest posts. In the second rank the
    # stern is tied to the bow of the corresponding boat in the first rank.
    posts = []
    for boat, anchor in berths:
        for s in (-1, 1):
            stern = boat.point(s*2.43, 11.93, 2.09)
            if anchor:
                _line(batch, stern, anchor.point(s*.73, -11.35, 2.94), .36)
                continue
            desired = stern[1]+1.54*s
            # Separate neighbouring boats' posts at a ladder so neither
            # the casting nor the crossed stern lines obstruct its handrails.
            for ladder in _LADDERS:
                if abs(desired-ladder) < 1.6:
                    desired = ladder+(1.6 if stern[1] >= ladder else -1.6)
            post = next((p for p in posts if abs(desired-p) < 1.68), None)
            if post is None:
                post = desired
                posts.append(post)
            _line(batch, (26.78, post, 4.91), stern, .12)
    for d in range(101, 669, 17):
        if all(abs(d-p) > 6.2 for p in posts) and all(abs(d-l) >= 1.6 for l in _LADDERS):
            posts.append(d)
    for d in posts:
        batch.box(DARK, 26.58, d, 4.36, .74, .94, .15)
        batch.rod(AMBER, (26.65, d, 4.41), (26.65, d, 4.98), .255, 7, tip=.185)
        batch.rod(DARK, (26.65, d, 4.94), (26.65, d, 5.09), .32, 7, caps=True)
        batch.box(AMBER, 26.48, d, 5.01, .53, .41, .16)


def _vehicle(batch, x, d, heading, paint, kind):
    """Small parked cars, cab-over fish trucks and insulated delivery vans."""
    first = len(batch.vertices)
    truck, van = kind == 'truck', kind == 'van'
    w, length, radius = (1.1, 6.63, .46) if truck else (.93, 4.83, .35)
    end = length*.5
    belt = 1.39 if truck else 1.01
    roof = 2.48 if truck else (2.12 if van else 1.49)
    body_end = -end+2.04 if truck else end
    batch.box(DARK, 0, 0, radius+.08, 1.67*w, length-.2, .29)
    batch.box(paint, 0, (body_end-end)*.5, (radius+belt)/2, 2*w, body_end+end, belt-radius)
    front = -end+(.14 if truck else .96)
    back = body_end-(.14 if truck or van else .93)
    bottom = batch.ring(((-w, front, belt), (w, front, belt), (w, back, belt), (-w, back, belt)))
    upper_front = front+(.27 if truck else .74)
    upper_back = back-(.14 if van or truck else .54)
    top = batch.ring(((-w*.86, upper_front, roof), (w*.86, upper_front, roof),
                      (w*.86, upper_back, roof), (-w*.86, upper_back, roof)))
    batch.join(GLASS, bottom, top)
    batch.face(paint, top)
    for a, b in zip(bottom, top):
        batch.rod(paint, batch.vertices[a], batch.vertices[b], .065)
    batch.box(paint, 0, (upper_front+upper_back)/2, roof+.025, w*1.77, upper_back-upper_front+.06, .072)
    if truck:
        batch.box(WHITE, 0, 1.12, 2.00, 2.28, length-2.24, 2.39)
        batch.box(ZINC, 0, 1.12, .91, 2.37, length-2.18, .22)
        batch.box(ZINC, 0, 1.12, 3.22, 2.35, length-2.18, .07)
        batch.box(WHITE, 0, -1.27, 2.9, 1.47, .48, .54)
        for side in (-1, 1):
            batch.box(ZINC, .29*side, end+.03, 2.03, .058, .08, 2.08)
            batch.box(paint, 1.15*side, 1.12, 1.41, .046, 4.25, .125)
    else:
        for side in (-1, 1):
            batch.rod(paint, (side*w, 0, belt), (side*w*.86, 0, roof), .068)
            if van:
                batch.box(paint, side*.875, 1.29, 1.5, .105, 1.97, 1.05)
    for s in (-1, 1):
        for axle in (-end+1.02, end-(1.47 if truck else 1.03)):
            batch.rod(DARK, (s*w*.70, axle, radius), (s*w*1.055, axle, radius), radius, 8, caps=True)
            batch.rod(ZINC, (s*w*1.05, axle, radius), (s*w*1.07, axle, radius), radius*.53, 6, caps=True)
        batch.box(WHITE, s*w*.77, -end-.027, belt-.17, .33, .08, .17)
        batch.box(RED, s*w*.78, end+.026, .78, .27, .08, .19)
    batch.box(DARK, 0, -end-.035, belt-.25, w*.93, .09, .22)
    batch.box(BLUE, 0, -end-.094, belt-.27, .41, .033, .118)
    angle = radians(heading)
    c, s = cos(angle), sin(angle)
    for i in range(first, len(batch.vertices)):
        a, b, z = batch.vertices[i]
        batch.vertices[i] = (x+c*a-s*b, d+s*a+c*b, _LEVEL+z)


def _yard(batch, rng):
    for vehicle in (
        (10.5, 123, 8, WHITE, 'car'), (17.4, 131, 101, BLUE, 'truck'),
        (11.5, 147, 176, DARK, 'car'), (17.1, 160, 2, WHITE, 'van'),
        (13.2, 178, -7, WHITE, 'truck'), (17.3, 181, 184, BLUE, 'truck'),
        (22.1, 208, -6, DARK, 'car'), (11.8, 219, 14, WHITE, 'van'),
        (12., 301, 174, BLUE, 'van'), (18., 322, -73, WHITE, 'truck'),
        (16.2, 353, 17, ZINC, 'car'), (11., 429, 178, WHITE, 'car'),
        (13.2, 522, -7, BLUE, 'truck'), (16.6, 532, -11, WHITE, 'van'),
        (18., 644, 184, DARK, 'car'),
    ):
        _vehicle(batch, *vehicle)
    # Small lots leave a clear lane between the loading area and the poles.
    for d in (137, 161, 178, 189, 213, 308, 339, 357, 535, 549):
        for i in range(rng.randint(2, 4)):
            x = 21.36+i*.91
            batch.box(ROPE, x, d, 4.39, .85, 1.23, .18)
            tint = rng.choice((BLUE, WHITE, GREEN, AMBER))
            for j in range(rng.randint(2, 4)):
                z = 4.67+j*.385
                batch.box(tint, x, d, z, .78, 1.12, .37)
                batch.box(WHITE if tint == GREEN else tint, x, d, z+.161, .83, 1.18, .062)


def _link_dock(batch, collection, bearing):
    count = sum(len(face)-2 for face in batch.faces)
    if count >= 35000:
        raise ValueError(f'Liandao quay exceeds the geometry budget with {count} triangles')
    mesh = bpy.data.meshes.new('Liandao | Fishing quay')
    mesh.from_pydata(batch.vertices, [], batch.faces)
    for label, color, roughness, metal in _PALETTE:
        mesh.materials.append(fleet._material('Quay '+label, color, roughness, metal))
    mesh.polygons.foreach_set('material_index', batch.slots)
    mesh.polygons.foreach_set('use_smooth', batch.smooth)
    mesh.update()
    obj = bpy.data.objects.new(mesh.name, mesh)
    obj.location = (0., 250., 0.)
    obj.rotation_euler.z = -bearing
    obj['space_export'] = True
    collection.objects.link(obj)
    collection['quay_triangles'] = count


def build(bearing):
    """Add one static quay mesh and linked boats to the active scene."""
    collection = bpy.data.collections.new('Liandao | Fishing harbour')
    bpy.context.scene.collection.children.link(collection)
    rng = Random(7754)
    # Reuse the fleet's geometry buffer and Principled material conversion.
    batch = fleet._Boat()
    berths = list(_berths())
    _apron(batch, rng)
    _yard(batch, rng)
    _moorings(batch, berths)
    _link_dock(batch, collection, bearing)
    prototypes = {}
    c, s = cos(bearing), sin(bearing)
    for i, (boat, _) in enumerate(berths, 1):
        if boat.paint not in prototypes:
            obj = fleet.prototype(boat.paint)
            for owner in tuple(obj.users_collection):
                owner.objects.unlink(obj)
            prototypes[boat.paint] = obj
        else:
            obj = prototypes[boat.paint].copy()
        collection.objects.link(obj)
        obj.name = f'Liandao | Berth {i:02d}'
        obj.location = (c*boat.x+s*boat.d, 250.-s*boat.x+c*boat.d, 0.)
        obj.rotation_euler.z = boat.yaw-bearing
        obj.scale = (boat.scale,)*3
    collection['boats'] = len(berths)
    return collection

