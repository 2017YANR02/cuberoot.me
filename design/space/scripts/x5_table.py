"""X5 shared table, calibrated against the local walk-through at 6.65–7.68
and 46.75–49.12 s. The camera fit assumes a 750 mm top. Dimensions are estimates.
"""

from math import cos, hypot, pi, sin


class _Layout:
    """Place the entire furniture group, including its player obstacles, in one frame."""

    def __init__(self, kit, x, z, yaw):
        self.kit = kit
        self.x, self.z, self.yaw = x, z, yaw
        self.c, self.s = cos(yaw), sin(yaw)

    def at(self, p):
        x, y, z = p
        return self.x + self.c * x + self.s * z, y, self.z - self.s * x + self.c * z

    def mesh(self, m, verts, faces, smooth=False, surface=False):
        self.kit.mesh(m, [self.at(p) for p in verts], faces, smooth=smooth, surface=surface)

    def box(self, m, center, size, bevel=0, *, yaw=0, tilt=0, surface=False):
        self.kit.box(m, self.at(center), size, bevel=bevel,
                     rot=(tilt, self.yaw + yaw, 0), surface=surface)

    def rod(self, m, a, b, radius, n=10):
        self.kit.rod(m, self.at(a), self.at(b), radius, n=n)

    def cyl(self, m, center, radius, height, n=20, top=None):
        self.kit.cyl(m, self.at(center), radius, height, n=n, top=top, rot=(0, self.yaw, 0))

    def ell(self, m, center, radii, n=16):
        self.kit.ell(m, self.at(center), radii, n=n, rot=(0, self.yaw, 0))

    def footprint(self, outline, top, yaw=0, strips=4):
        # The shells are symmetric left to right, but reclined at the back.
        # Fit overlapping rectangles in each piece's own frame. Their corners
        # sample the rim by normal angle, including both ends of the long table.
        c, s = cos(yaw), sin(yaw)
        rim = [(c * x - s * z, s * x + c * z) for x, _, z in outline]
        cx = (min(p[0] for p in rim) + max(p[0] for p in rim)) / 2
        for i in range(strips):
            angle = (i + .5) * pi / (2 * strips)
            u, v = cos(angle), sin(angle)
            front, lo = max(rim, key=lambda p: round(p[0] * u - p[1] * v, 10))
            back, hi = max(rim, key=lambda p: round(p[0] * u + p[1] * v, 10))
            # A 4 mm allowance along the normal balances the gaps between
            # corners for the 220 mm walking radius.
            rx = (front + back) / 2 - cx + .004 * u
            rz = (hi - lo) / 2 + .004 * v
            cz = (hi + lo) / 2
            x, _, z = self.at((c * cx + s * cz, 0, c * cz - s * cx))
            self.kit.block(x - rx, z - rz, x + rx, z + rz, top=top, yaw=self.yaw + yaw)


def _loft(k, material, rings, caps=False):
    """Sweep rings whose winding follows their direction of travel."""
    n = len(rings[0])
    vertices = [point for row in rings for point in row]
    faces = []
    for i in range(0, len(vertices) - n, n):
        for j in range(n):
            a, b = i + j, i + (j + 1) % n
            faces.append((a, b, b + n, a + n))
    if caps:
        for row, offset in ((rings[0], 0), (rings[-1], len(vertices) - n)):
            center = len(vertices)
            vertices.append(tuple(sum(v[axis] for v in row) / n for axis in range(3)))
            for j in range(n):
                a, b = offset + j, offset + (j + 1) % n
                faces.append((center, b, a) if offset == 0 else (center, a, b))
    k.mesh(material, vertices, faces, smooth=True)


def _tube(k, material, path, radius, sides=8):
    """Transport a circular cross section through elbows with no exposed end caps."""
    def unit(v):
        length = hypot(*v)
        return tuple(t / length for t in v)

    directions = [unit(tuple(y - x for x, y in zip(a, b))) for a, b in zip(path, path[1:])]
    guide = (1, 0, 0)
    rings = []
    for i, center in enumerate(path):
        before, after = directions[max(0, i - 1)], directions[min(len(directions) - 1, i)]
        tangent = unit(tuple(a + b for a, b in zip(before, after)))
        dot = sum(a * b for a, b in zip(tangent, guide))
        guide = unit(tuple(a - dot * b for a, b in zip(guide, tangent)))
        tx, ty, tz = tangent
        u, v, w = guide
        normal = (ty * w - tz * v, tz * u - tx * w, tx * v - ty * u)
        row = []
        for j in range(sides):
            a = 2 * pi * j / sides
            row.append(tuple(c + radius * (x * cos(a) + y * sin(a))
                             for c, x, y in zip(center, guide, normal)))
        rings.append(row)
    _loft(k, material, rings)


def _chair(k, x, z, yaw, cloth, white, foot):
    """A single curved shell wraps from the seat pan through the arms to the back."""
    c, s = cos(yaw), sin(yaw)

    def world(u, y, v):
        return (x + c * u + s * v, y, z - s * u + c * v)

    def rise(f, start, end):
        t = max(0, min(1, (start - f) / (start - end)))
        return t * t * (3 - 2 * t)

    # Radial sections pass over the rounded rim and return to the inside of the bowl.
    # Each row controls radius, seat height, fraction of arm rise and recline.
    sections = (
        (.43, .396, 0, 0), (.62, .396, 0, 0), (.74, .402, 0, 0),
        (.86, .417, .03, .02), (.955, .438, .19, .13),
        (.998, .451, .51, .43), (1, .46, .87, .87),
        (.994, .466, .98, .98), (.975, .47, 1, 1),
        (.951, .471, 1, 1), (.929, .468, .99, .99),
        (.909, .462, .94, .94), (.883, .455, .56, .58),
        (.84, .451, .21, .19), (.776, .449, .048, .033),
        (.676, .447, .006, 0), (.50, .444, 0, 0), (.27, .442, 0, 0),
    )
    rings = [[] for _ in sections]
    for j in range(44):
        angle = 2 * pi * j / 44
        a, b = sin(angle), cos(angle)
        norm = (abs(a) ** 3.25 + abs(b) ** 3.25) ** (1 / 3.25)
        rear = rise(b, .14, -.90)
        height = .138 * rise(b, .84, .24) - .0145 * rise(b, .22, -.08)
        height += .222 * rise(b, -.085, -.82)
        for ring, (r, y, lift, rake) in zip(rings, sections):
            u = .269 * r * a / norm
            v = .267 * r * b / norm - .060 * rake * rear
            ring.append(world(u, y + lift * height, v))
    _loft(k, cloth, rings, caps=True)

    # White bent-tube runners under the pan, with a small dark glide at each foot.
    for end in (-1, 1):
        legs = []
        for side in (-1, 1):
            def leg(u, y, v):
                return world(side * u, y, end * v)

            k.rod(foot, leg(.228, 0, .24), leg(.228, .009, .24), .011, n=10)
            path = [leg(.228, .008, .24), leg(.183, .36, .164)]
            for i in range(1, 6):
                a = pi * i / 10
                path.append(leg(.152 + .031 * cos(a), .36 + .031 * sin(a),
                                .164 - .004 * sin(a)))
            legs.append(path)
            k.box(foot, leg(.101, .394, .16), (.051, .014, .036), yaw=yaw)
        _tube(k, white, legs[0] + legs[1][::-1], .009, sides=10)
    k.footprint(rings[7], .817, yaw)


def _bench(k, x, z, yaw, cloth, iron, foot):
    c, s = cos(yaw), sin(yaw)

    def point(u, y, v):
        return (x + c * u + s * v, y, z - s * u + c * v)

    def loop(inset, height):
        # Sewn cushion with square lower corners and a softer shoulder.
        radius = .049 - inset
        row = []
        for i, (sx, sz) in enumerate(((1, 1), (1, -1), (-1, -1), (-1, 1))):
            for j in range(7):
                a = (i + j / 6) * pi / 2
                row.append(point(.691 * sx + radius * sin(a), height,
                                 .265 * sz + radius * cos(a)))
        return row

    # Sew the welt into the profile. A thin strip overlaid here broke into
    # intermittent pixels when viewed from the office doorway.
    _loft(k, cloth, [loop(r, y) for r, y in (
        (.022, .225), (.009, .229), (.002, .237), (0, .25), (0, .384),
        (.001, .391), (.0006, .397), (.003, .413), (.012, .429),
        (.025, .440), (.041, .444),
    )], caps=True)
    k.box(iron, (x, .218, z), (1.42, .02, .558), yaw=yaw)
    for side in (-1, 1):
        for end in (-1, 1):
            lx, _, lz = point(side * .706, 0, end * .276)
            k.cyl(iron, (lx, .114, lz), .014, .216, n=12)
            k.cyl(foot, (lx, .004, lz), .0142, .008, n=12)
    k.footprint(loop(0, .384), .444, yaw, strips=2)


def _table(k, x, z, oak, edge, iron, rubber, silver):
    # Leave the centreline clear of puzzle placements. The jug dial extends 98 mm
    # sideways and a rotated 60 mm cube needs another 43 mm to its corner.
    half, radius, display, hatch = 1., .584, .142, .058
    for sign in (-1, 1):
        k.box(oak, (x, .734, z + sign * (radius + display) / 2),
              (2 * half, .032, radius - display), surface=True)
        k.box(oak, (x + sign * .83, .734, z), (.34, .032, 2 * display))
        for side in (-1, 1):
            k.box(oak, (x + sign * .45, .734, z + side * (display + hatch) / 2),
                  (.42, .032, display - hatch))
    k.box(oak, (x, .734, z), (.48, .032, 2 * display))

    # Both semicircles share their edge vertices with the rolled veneer profile.
    def arc(sign, r, y):
        return [(x + sign * (half + r * sin(pi * i / 32)), y,
                 z + sign * r * cos(pi * i / 32)) for i in range(33)]

    for sign in (-1, 1):
        for y in (.718, .75):
            verts = arc(sign, radius, y) + [(x + sign * half, y, z)]
            faces = [(33, i, i + 1) if y == .75 else (33, i + 1, i) for i in range(32)]
            k.mesh(oak, verts, faces, surface=y == .75)
    _loft(k, edge, [arc(1, r, y) + arc(-1, r, y) for r, y in (
        (.584, .718), (.587, .719), (.5895, .722), (.59, .725),
        (.59, .745), (.589, .748), (.587, .7495), (.584, .75),
    )])
    k.footprint(arc(1, .59, .745) + arc(-1, .59, .745), .75, strips=8)
    for sign in (-1, 1):
        # Paired steel lift lids with a real recess down both sides.
        cx = x + sign * .45
        k.box(iron, (cx, .694, z), (.432, .066, .132), bevel=.007)
        # The gasket sits inside the trim, so the two finishes don't share a face.
        k.box(rubber, (cx, .7335, z), (.412, .015, .111))
        k.box(silver, (cx, .7455, z), (.405, .009, .081), bevel=.002)
        for side in (-1, 1):
            k.box(silver, (cx, .744, z + side * .0565), (.42, .012, .003))
            k.box(silver, (cx + side * .207, .744, z), (.006, .012, .11))
            k.rod(iron, (cx + side * .194, .744, z + .048),
                  (cx + side * .207, .744, z + .048), .004, n=8)

        # Narrow powder-coated frame and splayed supports.
        k.box(iron, (x, .682, z + sign * .434), (2.318, .072, .038), bevel=.003)
        k.box(iron, (x + sign * 1.178, .682, z), (.04, .072, .906), bevel=.003)
        for side in (-1, 1):
            a = (x + sign * 1.28, .009, z + side * .49)
            b = (x + sign * 1.178, .703, z + side * .414)
            k.rod(iron, a, b, .023, n=14)
            k.cyl(rubber, (a[0], .006, a[2]), .023, .012, n=14)
            k.cyl(iron, (b[0], .708, b[2]), .035, .019, n=14)

    # Power drops below the desktop, then loops back to a covered floor outlet.
    k.box(silver, (x - .702, .004, z + .038), (.152, .008, .126), bevel=.003)
    k.box(rubber, (x - .678, .014, z + .038), (.066, .02, .042), bevel=.006)
    cable = [(-.456, .664, .032), (-.434, .55, .058), (-.385, .34, .079),
             (-.351, .182, .092), (-.321, .073, .102), (-.281, .019, .102),
             (-.213, .004, .071), (-.159, .004, .015), (-.176, .004, -.063),
             (-.262, .004, -.106), (-.395, .004, -.098), (-.538, .004, -.03),
             (-.617, .018, .035), (-.671, .018, .038)]
    _tube(k, rubber, [(x + a, y, z + b) for a, y, b in cable], .004)
    second = [(-.419, .664, .035), (-.393, .518, .061), (-.353, .320, .093),
              (-.323, .197, .109), (-.320, .106, .118), (-.34, .054, .119),
              (-.397, .011, .117), (-.487, .004, .122), (-.594, .007, .101),
              (-.657, .016, .067), (-.698, .018, .048)]
    _tube(k, rubber, [(x + a, y, z + b) for a, y, b in second], .0033)


def _lantern(k, x, z, brass, ruby, bulb, iron):
    k.box(brass, (x, .752, z), (.135, .004, .135), bevel=.001)
    k.box(brass, (x, .759, z), (.107, .01, .107), bevel=.003)
    k.cyl(brass, (x, .786, z), .012, .044, n=16)
    k.cyl(brass, (x, .813, z), .012, .012, n=16, top=.016)
    # The bright core measures 8–11 pixels across in the 7.34 s frame.
    k.ell(bulb, (x, .834, z), (.019, .0175, .019), n=20)
    # Single glazed shell. With two translucent walls per panel the bulb
    # was almost entirely filtered out in the GLB.
    panes = [(x + sx * .051, y, z + sz * .051) for y in (.764, .928)
             for sx, sz in ((1, 1), (1, -1), (-1, -1), (-1, 1))]
    k.mesh(ruby, panes, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6),
                         (3, 0, 4, 7), (4, 5, 6, 7)])
    for i in (-1, 1):
        k.box(brass, (x, .929, z + .051 * i), (.108, .003, .004))
        k.box(brass, (x + .051 * i, .929, z), (.004, .003, .098))
        for j in (-1, 1):
            k.box(iron, (x + .051 * i, .846, z + .051 * j), (.005, .166, .005))


def _jug(k, x, z, white, chrome, glass, polished, water, iron, card):
    # At 9.35 s the tap is seen side-on, but the base control only comes
    # into view on the return pass. The reservoir turns relative to its base.
    tap, dial, lid = .56, 1.28, 1.05

    def point(u, y, angle=tap):
        return x + u * cos(angle), y, z + u * sin(angle)

    def handle(u, y, v=0):
        return x + u * cos(lid) + v * sin(lid), y, z - u * sin(lid) + v * cos(lid)

    def ring(y, r):
        return [(x + r * sin(pi * i / 18), y, z + r * cos(pi * i / 18)) for i in range(36)]

    k.cyl(chrome, (x, .754, z), .083, .008, n=36)
    _loft(k, white, [ring(y, r) for y, r in (
        (.757, .081), (.758, .089), (.762, .093), (.767, .094),
        (.864, .092), (.873, .091), (.879, .087), (.881, .081),
    )], caps=True)
    k.rod(chrome, point(.088, .813, dial), point(.095, .813, dial), .025, n=24)
    k.rod(iron, point(.094, .813, dial), point(.096, .813, dial), .022, n=24)
    k.cyl(chrome, (x, .883, z), .086, .008, n=36)
    _loft(k, glass, [ring(.887, .081), ring(.910, .081), ring(1.026, .079)])
    _loft(k, polished, [ring(.887, .080), ring(.889, .083), ring(.894, .083), ring(.896, .080)])
    _loft(k, polished, [ring(1.019, .078), ring(1.022, .081), ring(1.026, .081)])
    k.cyl(water, (x, .912, z), .078, .05, n=36, top=.077)
    k.cyl(white, (x, 1.040, z), .086, .028, n=36)
    k.cyl(chrome, (x, 1.057, z), .083, .006, n=36)
    k.cyl(white, (x, 1.067, z), .077, .014, n=36, top=.07)
    k.cyl(white, (x, 1.081, z), .025, .014, n=24, top=.02)
    k.rod(chrome, point(.077, .92), point(.087, .92), .018, n=16)
    k.rod(chrome, point(.086, .92), point(.12, .92), .008, n=12)
    k.cyl(chrome, point(.119, .919), .012, .039, n=16)
    k.cyl(white, point(.119, .943), .009, .012, n=12)
    k.box(white, point(.113, .952), (.036, .008, .02), bevel=.003, yaw=-tap)
    k.cyl(iron, point(.119, .899), .0075, .002, n=12)
    for side in (-1, 1):
        k.rod(chrome, handle(side * .08, 1.046), handle(side * .097, 1.046), .014, n=16)
    # Fold-over handle, continuous arched band with a flattened section.
    rings = []
    for i in range(21):
        a = pi * i / 20
        rings.append([handle(r * cos(a), 1.046 + (r + .009) * sin(a), depth)
                      for r, depth in ((.082, .011), (.095, .011), (.095, -.011), (.082, -.011))])
    _loft(k, white, rings)

    # Small unlettered card beside the reservoir, visible at both ends of the pass.
    k.box(card, (x + .15, .809, z + .03), (.066, .04, .002), yaw=1.02)
    k.box(polished, (x + .15, .778, z + .03), (.027, .034, .004), yaw=1.02)
    k.box(white, (x + .15, .756, z + .03), (.052, .012, .033), bevel=.002, yaw=1.02)


def _leaflets(k, x, z, glass, polished, blue, red, paper):
    # Butt joints keep the clear sides from doubling the tint along the base.
    k.box(glass, (x, .754, z), (.166, .008, .158))
    k.box(glass, (x - .081, .8145, z), (.004, .113, .158))
    for side in (-1, 1):
        k.box(glass, (x + .0005, .79, z + side * .077), (.159, .064, .004))
        k.box(polished, (x - .081, .815, z + side * .077), (.005, .112, .005))
        k.box(polished, (x, .755, z + side * .078), (.166, .008, .003))
    # Folded covers and exposed page edges. No text from the originals.
    a = .337
    for i, (height, width, ink) in enumerate((
        (.205, .106, red), (.303, .120, blue), (.338, .127, blue), (.38, .125, blue),
    )):
        bx = x - .038 + i * .02

        def layer(m, u, v, w, dims):
            # Run the local X axis along the spine so the tilt precedes room yaw.
            k.box(m, (bx + u * cos(a) + v * sin(a), .76 + v * cos(a) - u * sin(a), z + w),
                  dims[::-1], yaw=-pi / 2, tilt=-a)

        layer(glass, .01, .067, 0, (.003, .134, .145))
        layer(polished, .01, .134, 0, (.004, .003, .146))
        layer(paper, 0, height / 2, 0, (.01, height, width))
        for face in (-1, 1):
            layer(ink, face * .0056, height / 2, 0, (.0012, height, width))
            layer(paper, face * .0066, height - .023, .006, (.0008, .006, .07))
            layer(paper, face * .0066, height - .038, -.01, (.0008, .011, .047))
        layer(ink, 0, height / 2, -width / 2 - .0005, (.0124, height, .001))


def build(k):
    # Light oak and its narrow sealed edging are separate finishes. The
    # pronounced floor-board texture would wrap incorrectly on the rolled edge.
    oak = k.mat('Table light oak', 0xDBCEB4, rough=.365, texture='wood')
    edge = k.mat('Table veneer', 0xB69F7D, rough=.48)
    iron = k.mat('Table graphite', 0x262526, rough=.39, metal=.54)
    foot = k.mat('Table glides', 0x19191B, rough=.78)
    silver = k.mat('Table satin metal', 0xABA9A6, rough=.34, metal=.72)
    white = k.mat('Table enamel', 0xEEE2CB, rough=.38, metal=.15)
    green = k.mat('Chair apple green', 0xAAAC6A, rough=.89, texture='fabric')
    grey = k.mat('Chair mushroom', 0x89816F, rough=.88, texture='fabric')
    cloth = k.mat('Bench pebble', 0xA2A29E, rough=.95, texture='fabric')
    brass = k.mat('Table lantern trim', 0xD9A36A, rough=.32, metal=.59)
    ruby = k.mat('Table lantern ruby', 0xDD0C2C, rough=.28, emit=.59, alpha=.78)
    bulb = k.mat('Table lantern bulb', 0xFFD291, rough=.35, emit=8.6)
    glass = k.mat('Table clear', 0xDCEAF1, rough=.12, metal=.15, alpha=.1)
    polished = k.mat('Table polished edge', 0xF8F0DC, rough=.16, metal=.26, alpha=.34)
    water = k.mat('Table water', 0xB4CED0, rough=.11, alpha=.18)
    blue = k.mat('Table indigo', 0x465575, rough=.61)
    red = k.mat('Table carmine', 0xAD3546, rough=.61)
    paper = k.mat('Table ivory stock', 0xF0E7D5, rough=.71)
    card = k.mat('Table buff stock', 0xC5A176, rough=.74)

    # The reverse angle registers the desk against the LP, pillar and book rail.
    layout = _Layout(k, .075, 10.535, -.09)
    _table(layout, 0, 0, oak, edge, iron, foot, silver)
    _bench(layout, -.282, -.959, .033, cloth, iron, foot)
    _bench(layout, .468, .927, .009, cloth, iron, foot)
    _chair(layout, -1.376, -.088, 1.342, green, white, foot)
    _chair(layout, 1.404, .060, -1.55, grey, white, foot)
    _chair(layout, .891, -.666, -.098, green, white, foot)
    _chair(layout, -.764, .619, 3.00, grey, white, foot)
    _lantern(layout, -.228, 0, brass, ruby, bulb, iron)
    _jug(layout, .723, 0, white, silver, glass, polished, water, iron, card)
    _leaflets(layout, -.832, 0, glass, polished, blue, red, paper)
