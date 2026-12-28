"""X5 lounge recesses, estimated from the 17–19 s and 25–31 s entrance views.

The two bays are almost equal in length. The door seams, mirror, dividers
and seats were fitted together using the 2.82 m soffit for scale. The
front of the two wood jambs stands 1.354 m off the veneer. The step back
from the cooler bank is handled separately by x5_plan.
"""

from math import cos, hypot, pi, sin
from random import Random
from x5_plan import scale as plan_scale


_START, _END = 13.705, 21.65
_DIVIDER = 17.68
_VANITY_END = _DIVIDER - .05
_BOOTHS = (18.11, 19.80)
_BOOTH_WIDTH = 1.66
_CHAIR_Z = _VANITY_END - .558
# Top, endpoints and the depth of the dark strip visible below each shelf.
_SHELVES = ((1.402, 16.540, 17.296, .086), (1.885, 16.754, 17.296, .063))


def _loft(k, material, rings, tabletop=False, cap_xz=None, shade=None):
    """Join sections whose winding faces along the sweep, including the two caps."""
    n = len(rings[0])
    verts = [p for ring in rings for p in ring]
    faces = []
    for start in range(0, len(verts) - n, n):
        for i in range(n):
            a, b = start + i, start + (i + 1) % n
            faces.append((a, b, b + n, a + n))
    for ring, offset, reverse in ((rings[0], 0, True), (rings[-1], len(verts) - n, False)):
        centre = tuple(sum(axis) / n for axis in zip(*ring))
        if cap_xz:
            centre = (cap_xz[0], centre[1], cap_xz[1])
        if tabletop and not reverse:
            # Only the horizontal disk accepts a cube, never the flared pedestal.
            k.mesh(material, [*ring, centre],
                   [(n, i, (i + 1) % n) for i in range(n)], surface=True)
            continue
        hub = len(verts)
        verts.append(centre)
        for i in range(n):
            a, b = offset + i, offset + (i + 1) % n
            faces.append((hub, b, a) if reverse else (hub, a, b))
    if shade:
        k.mesh(material, verts, faces, colors=[shade(*p) for p in verts])
    else:
        k.mesh(material, verts, faces, smooth=True)


def _chair(k, grey, leg, foot_pad):
    # The second chair in the approach view is a reflection in the side mirror.
    x, z, yaw = 5.311, _CHAIR_Z, .033

    def local(u, y, v):
        return x + u * cos(yaw) + v * sin(yaw), y, z + v * cos(yaw) - u * sin(yaw)

    # Level ferrules and raked tapered legs. The rear feet sit behind their sockets.
    circle = [(cos(i * pi / 6), -sin(i * pi / 6)) for i in range(12)]
    for foot, socket, spread in ((-.335, -.298, .237), (.329, .216, .191)):
        for side in (-1, 1):
            k.cyl(foot_pad, local(foot, .003, side * .252), .014, .006, n=12)
            rings = [(foot, .005, .252, .014), (foot, .011, .252, .016),
                     (socket, .169, spread, .022)]
            _loft(k, leg, [[local(u + c * r, y, side * v + s * r) for c, s in circle]
                           for u, y, v, r in rings])

    # Continuous shell, flared outwards and rolled down at the front of each arm.
    path = [(-.346, -.306, 0, -1, .548), (-.342, -.308, 0, -1, .591),
            (-.320, -.310, 0, -1, .626), (-.270, -.312, 0, -1, .647),
            (-.148, -.313, 0, -1, .656)]
    arc = [(cos(i * pi / 20), sin(i * pi / 20)) for i in range(-10, 11)]
    path += [(.268 * c, .313 * s, c, s, .657 + .029 * c) for c, s in arc]
    path += [(u, -v, nx, -nz, h) for u, v, nx, nz, h in reversed(path[:5])]
    shell = []
    for u, v, nx, nz, h in path:
        section = [(.013, .142), (.029, .153), (.032, .186), (.046, h - .090),
                   (.044, h - .036), (.034, h - .013), (.012, h), (-.012, h),
                   (-.036, h - .014), (-.049, h - .045), (-.052, h - .136),
                   (-.042, .219), (-.034, .162), (-.016, .142)]
        shell.append([local(u + r * nx + (y - .14) * .084, y,
                            v + r * nz + (y - .265) * .135 * nz) for r, y in section])
    _loft(k, grey, shell)

    # Follow the arc of the rear wall of the seat. The front lip is gently crowned.
    outline = [(-.347, .204), (-.339, .243), (-.315, .268), (-.273, .277)]
    outline += [(.254 * c, -.277 * s) for c, s in arc]
    outline += [(u, -v) for u, v in reversed(outline[:4])]
    for levels in (((.135, .93), (.146, 1.00), (.188, 1.03), (.235, 1.02), (.248, .97)),
                   ((.235, .94), (.248, .985), (.286, 1), (.366, 1), (.397, .968),
                    (.410, .91), (.419, .77), (.425, .51))):
        _loft(k, grey, [[local(u * scale, y, v * scale) for u, v in outline]
                        for y, scale in levels])

    # At 17.55 and 25.90 the horizontal tuck fades out before the rolled wings.
    section = [(.024, 0), (.047, .012), (.055, .039), (.055, .345),
               (.043, .368), (.017, .378), (-.031, .375), (-.056, .358),
               (-.068, .297), (-.071, .230), (-.060, .191), (-.054, .184),
               (-.066, .174), (-.073, .116), (-.065, .052), (-.048, .012),
               (-.026, 0)]
    rest = []
    for i in range(-12, 13):
        a = max(-.668, min(.668, i * .059))
        tuck = min(1., max(0., (9 - abs(i)) / 3))
        width, height = {11: (.83, .975), 12: (.44, .91)}.get(abs(i), (1., 1.))
        row = []
        for r, t in section:
            if .174 <= t <= .191:
                r = -.072 + (r + .072) * tuck
            t = .189 + (t - .189) * height
            row.append(local(-.326 + (.625 + r * width) * cos(a) + .235 * t,
                             .662 + t - .024 * sin(a) ** 2,
                             (.625 + r * width + .088 * t) * sin(a)))
        rest.append(row)
    _loft(k, grey, rest)
    k.block(4.949, z - .432, 5.754, z + .422, top=1.04)


def _tea_table(k, maple):
    # Turned maple, a narrow waist below the top, and a low rolled lip.
    x, z = 4.554, _VANITY_END - .505
    profile = [(.169, 0), (.188, .004), (.198, .019), (.199, .056),
               (.193, .124), (.174, .194), (.154, .256), (.122, .322),
               (.089, .373), (.081, .392), (.081, .405), (.092, .420),
               (.147, .444), (.207, .486), (.228, .511), (.232, .525),
               (.232, .562), (.229, .570), (.223, .575), (.211, .575),
               (.199, .572), (.186, .572)]
    circle = [(cos(i * pi / 20), -sin(i * pi / 20)) for i in range(40)]
    _loft(k, maple, [[(x + r * c, y, z + r * s) for c, s in circle]
                     for r, y in profile], tabletop=True)
    for dx, dz in ((.215, .134), (.134, .215)):
        k.block(x - dx, z - dz, x + dx, z + dz, top=.575)


def _veneer(k, finish, a, b, bottom, top):
    # The broad leaves in the 18.05 s view have a fine vertical grain. Unlike
    # the oak used on the fascia, they have no visible horizontal plank joints.
    def ramp(t):
        t = min(1., max(0., t))
        return t * t * (3 - 2 * t)

    # Contact darkening on the wall below the two thin shelves is visible
    # both directly and in the mirror. The floor contact map stops at y=0.
    furnished = b == _VANITY_END
    levels = [top - (top - bottom) * j / 5 for j in range(5)]
    if furnished:
        levels.extend((.14, .38, .74, .87, .95, 1.03, 1.08))
        for y, _, _, reach in _SHELVES:
            under = y - .028
            levels.extend((y, under, under - .022, under - reach + .018, under - reach - .012))
        levels.sort(reverse=True)

    def grain(x, y, z):
        u = z + .003 * sin(2.4 * y + 9 * z) + .002 * sin(4 * y + 30 * z)
        tint = 2 * sin(56 * u) + 1.2 * cos(120 * u) + sin(187 * u)
        gain = 1 - .15 * ramp((y - 1.60) / 1.18)
        if furnished:
            for sy, start, end, reach in _SHELVES:
                drop = sy - .028 - y
                mask = ramp((z - start + .055) / .15) * ramp((end - z + .035) / .13)
                gain *= 1 - .405 * mask * ramp((drop + .022) / .022) * ramp((reach + .012 - drop) / .040)
            side = abs(z - _CHAIR_Z)
            contact = ramp((.635 - side) / .31) * ramp((1.086 - .38 * side * side - y) / .16)
            gain *= 1 - (.30 + .085 * ramp(y / .68)) * contact
        r, g, b = (round((channel + tint) * gain) for channel in (172, 135, 109))
        return r << 16 | g << 8 | b

    rings = []
    steps = max(2, round((b - a) / .012))
    for i in range(steps + 1):
        z = a + i * (b - a) / steps
        ring = [(5.789, bottom, z), (5.811, bottom, z), (5.811, top, z)]
        ring.extend((5.789, y, z) for y in levels)
        rings.append(ring)
    _loft(k, finish, rings, shade=grain)


def _cupboard(k, oak, veneer, shadow, dark, white, coral):
    # Two flush leaves separated by a fixed, nearly door-width strip of oak.
    # A recessed substrate shows through the narrow reveals. All leaves are handleless.
    a, b = _START, _VANITY_END
    first, second = (13.78, 14.69), (15.535, 16.38)
    k.box(shadow, (5.807, 1.41, (a + b) / 2), (.012, 2.82, b - a))
    for lo, hi in ((a, first[0]), (first[1], second[0]), (second[1], b)):
        _veneer(k, veneer, lo, hi, .001, 2.819)
    for lo, hi in (first, second):
        _veneer(k, veneer, lo + .0005, hi - .0005, 2.361, 2.819)
        _veneer(k, veneer, lo + .005, hi - .005, .006, 2.354)
    for y in (.26, 2.10):
        k.cyl(shadow, (5.787, y, first[0] + .003), .004, .124, n=8)
    # Retain the lower rule and proportions of the unlettered plaque.
    k.box(white, (5.785, 1.888, sum(second) / 2), (.009, .083, .286), bevel=.003)
    k.box(shadow, (5.780, 1.870, sum(second) / 2), (.0015, .003, .239))
    k.block(5.789, a, 5.81, b, top=2.82)

    # The return continues to the projecting pantry jamb. Leave the controls
    # on the aisle side of the door, as seen when passing the coolers.
    k.box(oak, (4.832, 1.41, a + .009), (1.950, 2.818, .018))
    k.box(oak, (4.146, 2.88, a + .009), (.578, .12, .018))
    k.block(3.857, a, 5.807, a + .018, top=2.819)
    k.box(coral, (4.941, 1.745, a + .047), (.14, .149, .061), bevel=.006)
    k.box(dark, (4.941, 1.745, a + .078), (.079, .078, .005), bevel=.002)
    k.box(coral, (4.941, 1.745, a + .084), (.067, .066, .012), bevel=.003)
    k.block(4.871, a + .018, 5.011, a + .09, bottom=1.67, top=1.82)
    for x in (4.709, 4.843):
        k.box(white, (x, 1.32, a + .045), (.114, .182, .054), bevel=.005)
        k.box(white, (x, 1.321, a + .076), (.089, .137, .009), bevel=.003)
    k.block(4.652, a + .018, 4.9, a + .081, bottom=1.229, top=1.411)


def _mirror(k, dark, glass):
    # The reflector's oblique near plane admits several mm behind the glass
    # at the pantry camera. Keep the opening clear all the way to the jamb.
    end = _VANITY_END
    x, y, width, height = 5.357, 1.392, .860, 1.712
    rim, depth = .008, .026
    for side in (-1, 1):
        k.box(dark, (x + side * (width + rim) / 2, y, end - depth / 2),
              (rim, height + 2 * rim, depth))
        k.box(dark, (x, y + side * (height + rim) / 2, end - depth / 2),
              (width, rim, depth))
    k.mirror((x, y, end - depth), width, height, pi, polish=.93, color=0xe2e3df)
    # The narrow return catches the ceiling and the shelf at 26.10 s.
    # Stop just shy of the other mirror so the grazing edges do not fight.
    k.box(dark, (5.785, y, end - .124), (.017, 1.728, .192), bevel=.003)
    k.box(glass, (5.774, y, end - .120), (.008, 1.711, .184), bevel=.002)
    k.mirror((5.769, y, end - .120), .182, 1.710, -pi / 2, polish=.87, color=0xb5bec0)


def _shelves(k, shelf, ivory, dark, metal, coral, mint, clay, paper):
    for y, a, b, _ in _SHELVES:
        z, length = (a + b) / 2, b - a
        k.box(shelf, (5.723, y - .014, z), (.135, .028, length), bevel=.003)
        k.box(shelf, (5.662, y + .004, z), (.012, .009, length - .008))
        k.block(5.6555, a, 5.789, b, bottom=y - .028, top=y + .009)

    # Diffuser, small ceramic ornament, two face-out books and a polished stem.
    lower, a, b, _ = _SHELVES[0]
    centre = (a + b) / 2
    k.cyl(dark, (5.725, lower + .052, centre - .278), .052, .104, n=16, top=.055)
    k.cyl(dark, (5.725, lower + .109, centre - .278), .053, .012, n=16)
    for lean, height in ((-.041, .237), (-.019, .255), (.003, .231)):
        k.rod(dark, (5.723, lower + .111, centre - .278),
              (5.696, lower + height, centre - .311 + lean), .0026, n=6)
    k.cyl(shelf, (5.726, lower + .009, centre - .131), .042, .018, n=12)
    k.ell(mint, (5.726, lower + .045, centre - .131), (.027, .032, .028), n=10)
    for z, cover in ((centre + .037, paper), (centre + .207, coral)):
        k.box(cover, (5.758, lower + .101, z), (.028, .202, .161), bevel=.004)
        k.box(ivory, (5.759, lower + .102, z), (.021, .196, .164))
        k.box(ivory, (5.742, lower + .049, z + .032), (.004, .055, .062))
        k.box(shelf, (5.739, lower + .036, z + .032), (.003, .012, .058))
    k.cyl(metal, (5.703, lower + .023, centre + .099), .031, .046, n=14, top=.009)
    k.cyl(metal, (5.703, lower + .141, centre + .099), .007, .192, n=12)
    k.cyl(metal, (5.703, lower + .245, centre + .099), .032, .016, n=14, top=.048)
    upper, a, b, _ = _SHELVES[1]
    pot = a + .140
    k.cyl(clay, (5.728, upper + .055, pot), .040, .110, n=18, top=.057)
    k.cyl(clay, (5.728, upper + .115, pot), .061, .028, n=18)
    k.cyl(shelf, (5.728, upper + .129, pot), .050, .002, n=18)
    # Keep the dark insert on the inclined frame, including at its lower edge.
    lean = .105
    h = upper + .088 * cos(lean) + .010 * sin(lean)
    for mat, depth, thick, height, width in ((ivory, 0, .020, .176, .148), (dark, .011, .003, .103, .097)):
        pos = (5.753 - depth * cos(lean), h + depth * sin(lean), b - .185)
        k.box(mat, pos, (thick, height, width), rot=(0, 0, -lean))


def _worktop(k, white, z):
    """The white writing shelf has an asymmetric, radiused return over the seat."""
    outline = [(0, .034), (0, .470), (.003, .483), (.010, .494), (.020, .501),
               (.170, .574), (.190, .577), (.210, .571), (.220, .561), (.227, .543),
               (.247, .390), (.255, .367), (.274, .350), (.296, .344),
               (.652, .344), (.666, .341), (.676, .330), (.680, .315),
               (.680, .020), (.667, .005), (.650, 0), (.030, 0), (.014, .005), (.005, .016)]
    # All corners of the concave top can be seen from this point, unlike its centroid.
    x0, z0 = 5.004, z + .003
    levels = [(.687, .980), (.689, .994), (.693, 1),
              (.711, 1), (.715, .994), (.717, .980)]
    rings = [[(x0 + .15 + (x - .15) * scale, y, z0 + .18 + (v - .18) * scale)
              for x, v in outline] for y, scale in levels]
    _loft(k, white, rings, tabletop=True, cap_xz=(x0 + .15, z0 + .18))
    k.block(x0, z0, x0 + .68, z0 + .344, bottom=.687, top=.717)
    k.block(x0, z0 + .344, x0 + .241, z0 + .536, bottom=.687, top=.717)


def _channels(k, material, start, normal, width):
    """Continuous grey upholstery with nine horizontal channels and inset seams."""
    nx, nz = normal
    sx, sz = start
    rings = []
    # The thin, closed back of this skin sits inside the felt carrier.
    for i in range(9):
        for t, d in ((0, .001), (.023, .005), (.12, .0075),
                     (.52, .009), (.91, .007), (.982, .004)):
            y = .148 + (i + t) * .144
            offsets = [(0, -.016), (0, -.005), (.004, d - .003), (.013, d),
                       (width - .013, d), (width - .004, d - .003),
                       (width, -.005), (width, -.016)]
            rings.append([(sx + u * nz + h * nx, y, sz - u * nx + h * nz)
                          for u, h in offsets])
    _loft(k, material, rings)


def _booth(k, z, felt, edge, base, mint, white, dark):
    width = _BOOTH_WIDTH
    start = z + .078
    end = z + width - .078
    middle = (start + end) / 2
    k.box(edge, (5.738, .794, middle), (.072, 1.322, width - .056), bevel=.019)
    _channels(k, felt, (5.702, start - .012), (-1, 0), end - start + .024)
    for sign, side in ((1, z + .034), (-1, z + width - .034)):
        k.box(edge, (5.371, .794, side), (.788, 1.322, .068), bevel=.016)
        face = side + sign * .034
        _channels(k, felt, (4.984 if sign == 1 else 5.71, face), (0, sign), .726)
        # The double divider shows a bound edge on each panel, separated by a gap.
        k.rod(base, (4.982, .153, face - .007 * sign),
              (4.982, 1.443, face - .007 * sign), .0055, n=8)
        k.rod(base, (4.987, 1.449, face - .007 * sign),
              (5.721, 1.449, face - .007 * sign), .0055, n=8)
        k.block(4.976, side - .043, 5.766, side + .043, bottom=.134, top=1.455)
    k.block(5.693, start, 5.774, end, bottom=.134, top=1.455)

    for x in (5.068, 5.635):
        for v in (start + .041, end - .041):
            k.cyl(dark, (x, .078, v), .014, .156, n=10)
            k.cyl(dark, (x, .007, v), .019, .014, n=10)
    # The steel base reaches inside both side panels and the back. Stopping it
    # at the seat edge would leave the padded enclosure unsupported.
    k.box(dark, (5.381, .141, middle), (.691, .037, end - start + .076))
    k.box(base, (5.357, .212, middle), (.660, .137, end - start), bevel=.012)
    # The cabinet reaches from the continuous plinth to the underside of the top.
    seat_start = start + .347
    seat_width = end - seat_start
    seat = (end + seat_start) / 2
    k.box(base, (5.357, .477, start + .172), (.656, .421, .344), bevel=.008)
    k.box(mint, (5.355, .353, seat), (.666, .149, seat_width + .008), bevel=.037)
    k.box(mint, (5.606, .609, seat), (.151, .396, seat_width + .008),
          bevel=.044, rot=(0, 0, -.129))
    # Keep the rays to the shelf clear. A single tall booth box would mask it.
    k.block(5.022, start, 5.691, end, top=.428)
    k.block(5.029, start, 5.685, start + .344, bottom=.428, top=.687)
    k.block(5.51, seat_start, 5.701, end, bottom=.428, top=.810)
    _worktop(k, white, start)


def _service_plates(k, dark, metal, ivory):
    # The boxes are on the floor grid, independently of the seat centres.
    # At 29.83 s the white inset spans just under half the brass rim.
    for z in (18.638, 20.532):
        k.box(metal, (4.583, .003, z), (.132, .006, .130), bevel=.002)
        k.box(dark, (4.583, .006, z), (.123, .004, .121), bevel=.0015)
        k.box(ivory, (4.583, .009, z), (.059, .003, .096), bevel=.001)


def _woven_return(k, cloth, front, back, a, b):
    # At 29.45–29.83 s the same marled fabric wraps over the top and down
    # the exposed end. Vary dye along the wrap without layering fine geometry.
    rng = Random(40629)
    path = [(front + .137, .089), (front + .082, .103), (front + .034, .14),
            (front + .008, .187), (front, .242)]
    for i in range(1, 208):
        path.append((front, .242 + (1.331 - .242) * (i + rng.uniform(-.22, .22)) / 208))
    path.extend(((front, 1.331), (front + .005, 1.344), (front + .018, 1.351)))
    for i in range(1, 192):
        path.append((front + .018 + (back - front - .027) * (i + rng.uniform(-.22, .22)) / 192, 1.351))
    path.extend(((back - .009, 1.351), (back, 1.343), (back, .098), (back - .009, .089)))

    def direction(p, q):
        x, y = q[0] - p[0], q[1] - p[1]
        d = hypot(x, y)
        return x / d, y / d

    vertices, faces, colors = [], [], []
    cross = (a, a + .006, a + .052, b - .052, b - .006, b)
    n, m = len(path), len(cross)
    for i, (x, y) in enumerate(path):
        px, py = direction(path[i - 1], (x, y))
        qx, qy = direction((x, y), path[(i + 1) % n])
        # The two mitred edges share vertices with the flat sides.
        lip = .005 / (1 + px * qx + py * qy)
        dye = 132 + rng.randint(-39, 39)
        for j, z in enumerate(cross):
            r = lip if j in (0, m - 1) else 0
            vertices.append((x + (py + qy) * r, y - (px + qx) * r, z))
            tone = dye + rng.randint(-17, 17)
            colors.append((tone + 6) << 16 | (tone + 3) << 8 | tone)
        u, v = i * m, ((i + 1) % n) * m
        for j in range(m - 1):
            faces.append((u + j, u + j + 1, v + j + 1, v + j))
    for j in (0, m - 1):
        hub = len(vertices)
        vertices.append(((front + back) / 2, .758, cross[j]))
        colors.append(0x888581)
        for i in range(n):
            u, v = i * m + j, ((i + 1) % n) * m + j
            faces.append((hub, v, u) if j else (hub, u, v))
    k.mesh(cloth, vertices, faces, colors=colors)


def _end_panel(k, cloth, maple, dark, edge):
    # In the approach views the wood jamb hides most of the dark back. Only
    # when rounding the corner at 29.34 s do its rails and braces come into view.
    a, b = _VANITY_END + .232, _VANITY_END + .418
    front, back = 4.490, 5.744
    middle, span = (front + back) / 2, back - front
    _woven_return(k, cloth, front, back, a, b)
    k.box(maple, (middle, .758, a - .003), (span - .030, 1.171, .010), bevel=.003)
    k.box(dark, (middle, .758, a - .010), (span - .047, 1.146, .008))
    for x in (front + .046, back - .046):
        k.box(dark, (x, .758, a - .020), (.043, 1.144, .024))
    for y in (.419, .854, 1.305):
        k.box(dark, (middle, y, a - .021), (span - .122, .045, .018))
    for x in (front + .25, back - .25):
        k.box(edge, (x, .636, a - .023), (.022, .412, .020))
        k.rod(dark, (x, .746, a - .032), (x, .746, a - .036), .006, n=8)
    for x in (front + .167, back - .058):
        k.box(dark, (x, .045, (a + b) / 2), (.060, .090, .116), bevel=.009)
    k.block(front, a - .036, back, b, top=1.351)


def _lining(k, finish):
    # The 29.45 s and 29.83 s views show about 22 grooves above one booth.
    # Recess the face continuously. Narrow open slots revealed the darker wall
    # as intermittent black dashes in oblique views down the aisle.
    start, end = _DIVIDER + .05, _END - .10
    count = round((end - start) * 22 / _BOOTH_WIDTH)
    pitch = (end - start) / count
    profile = [(start, 0)]
    for i in range(1, count):
        z = start + pitch * i
        profile.extend((z + offset, inset) for offset, inset in (
            (-.007, 0), (-.003, .00035), (0, .0015), (.003, .00035), (.007, 0)))
    profile.append((end, 0))

    def groove_color(x, y, z):
        if x > 5.782:
            return 0xb3917e
        return 0xcfae99 if x > 5.7812 else 0xd6b59f

    rings = []
    for z, inset in profile:
        x = 5.781 + inset
        rings.append([(x, .001, z), (5.811, .001, z), (5.811, 2.819, z),
                      (x, 2.819, z)])
    _loft(k, finish, rings, shade=groove_color)


def build(k):
    # The shared wood map already contains the oak colour.
    oak = k.mat('Commons oak', 0xffffff, rough=.63, texture='wood')
    recess = k.mat('Pantry recessed grain', 0x856f69, rough=.77, texture='wood')
    maple = k.mat('Nook turned maple', 0xe4a45f, rough=.56)
    ash = k.mat('Nook ash legs', 0xd0ac8b, rough=.61)
    walnut = k.mat('Nook walnut', 0xe6ad82, rough=.56, texture='wood')
    grey = k.mat('Nook cloud wool', 0xb3b3ad, rough=.89, texture='fabric')
    felt = k.mat('Nook channel felt', 0xb0b2ad, rough=.91, texture='fabric')
    edge = k.mat('Nook felt binding', 0x94968e, rough=.86, texture='fabric')
    mint = k.mat('Nook mint canvas', 0x91bcb4, rough=.81, texture='fabric')
    base = k.mat('Nook flax', 0xd1cec6, rough=.82, texture='fabric')
    white = k.mat('Nook ivory laminate', 0xf3f1e8, rough=.44)
    dark = k.mat('Nook dark bronze', 0x372f2b, rough=.47, metal=.28)
    silver = k.mat('Nook silver', 0xdec8a6, rough=.22, metal=.85)
    mirror = k.mat('Nook corner mirror', 0xb0bec1, rough=.115, metal=.90)
    coral = k.mat('Nook vermilion', 0xc34d49, rough=.71)
    clay = k.mat('Nook planter', 0xc3774f, rough=.84)
    finish = k.mat('Nook timber finish', 0xffffff, rough=.72)
    cloth = k.mat('Nook basket weave', 0xa1998f, rough=.90, texture='mesh')

    # The full-height jambs project 54 cm past the outside of each booth.
    start, end = _START, _END
    mid = (start + end) / 2
    k.box(oak, (5.155, 2.88, mid), (1.44, .12, end - start))
    closure = 3.54 / plan_scale('nooks')
    k.box(recess, (5.20, (2.94+closure)/2, mid), (1.35, closure-2.94, end - start))
    # Close the end visible from the rear passage, flush with the soffit.
    k.box(oak, (5.8425, 1.41, mid), (.065, 2.82, end - start))
    k.block(5.81, start, 5.875, end, top=closure)
    # Only the free divider is eased. The rear jamb has square butt joints
    # on the soffit and back so the rear passage cannot see into the seam.
    for z, radius in ((_DIVIDER, .005), (end - .05, 0)):
        k.box(oak, (5.1225, 1.41, z), (1.375, 2.82, .10), bevel=radius)
        k.block(4.435, z - .05, 5.81, z + .05, top=2.82)
    # The dark downlights form two pairs. The white disc between the seats
    # sits closer to the back wall, visible from the side at 25.24–26.75 s.
    for x, z in ((5.065, 14.65), (5.065, 16.64), (5.10, 18.63), (5.10, 20.62)):
        k.cyl(dark, (x, 2.817, z), .043, .008, n=16)
        k.cyl(recess, (x, 2.812, z), .029, .005, n=16)
    k.cyl(white, (5.25, 2.813, 19.69), .047, .016, n=16)
    _cupboard(k, oak, finish, recess, dark, white, coral)
    _mirror(k, dark, mirror)
    _shelves(k, walnut, white, dark, silver, coral, mint, clay, maple)
    _chair(k, grey, ash, dark)
    _tea_table(k, maple)

    _lining(k, finish)
    _end_panel(k, cloth, maple, dark, edge)
    for z in _BOOTHS:
        _booth(k, z, felt, edge, base, mint, white, dark)
    _service_plates(k, dark, silver, white)
