"""X5 406 workbenches, in local metres. Proportions from the two office clips."""

from math import cos, hypot, pi, radians, sin, tau


_TOP = .745
# The close view shows a 24 mm light band below the top highlights.
_PANEL = .025
_BEVEL = .001
_POST = .038
_RAIL = .056
# Centreline, depth per seat and length per seat. The two banks start at
# the same end. Corners in the 0.30 and 0.80 s frames constrain the narrower
# right bank to x=.745..1.975, ending 20 mm closer to the door.
_BANKS = ((-1.25, .700, 1.21), (1.36, .615, 1.22))
_WINDOW_END = .34
_RISER_STRIP = .27
_CLIP_WIDTH = .030
_PICK_INSET = .030 + _BEVEL
_PUZZLE_CLEARANCE = _PICK_INSET + _CLIP_WIDTH / 2 + .001


def worktops():
    """Local bank extents shared by the desktop colliders and chair shading."""
    for axis, depth, pitch in _BANKS:
        yield axis - depth, axis + depth, _WINDOW_END, _WINDOW_END + 2 * pitch, _TOP - _PANEL, _TOP


def _frame_lines():
    """Centrelines of the four uprights under each individual panel."""
    for left, right, front, back, _, _ in worktops():
        cx, cz = (left + right) / 2, (front + back) / 2
        for xs in ((left + .0305, cx - .0315), (cx + .0315, right - .0305)):
            for zs in ((front + .032, cz - .032), (cz + .032, back - .032)):
                yield xs, zs


def support_beams():
    """The deeper rails face the chairs. The end rails are square."""
    top, half = _TOP - _PANEL, _POST / 2
    for xs, zs in _frame_lines():
        for x in xs:
            yield x - half, x + half, zs[0] + half, zs[1] - half, top - _RAIL, top
        for z in zs:
            yield xs[0] + half, xs[1] - half, z - half, z + half, top - _POST, top


def _skin(k, material, rings):
    """Join horizontal contours, ascending on the outside, descending inside."""
    n = len(rings[0])
    faces = []
    for j in range(len(rings) - 1):
        for i in range(n):
            a, b = n * j + i, n * j + (i + 1) % n
            faces.append((a, a + n, b + n, b))
    k.mesh(material, [p for row in rings for p in row], faces, smooth=True)


def _turn(k, material, x, y, z, section, n=24):
    rim = [(cos(tau * i / n), sin(tau * i / n)) for i in range(n)]
    _skin(k, material, [[(x + r * c, y + h, z + r * s) for c, s in rim] for r, h in section])


def _split_panel(k, material, axis, side, cz, depth, pitch, strip):
    """A continuous bevelled board with a smaller, fully supported pick area."""
    # The placement ray tests only the centre of a 6 cm puzzle. Split the
    # top into a selectable rectangle and four coplanar, unselectable strips.
    # Keep each strip's bounds exact so the compact scene can fit it as a box.
    r = _BEVEL
    xs = sorted(axis + side * x for x in (.001 + r, .001 + strip, depth - _PICK_INSET, depth - r))
    end = (pitch - .002) / 2
    zs = (cz - end + r, cz - end + _PICK_INSET, cz + end - _PICK_INSET, cz + end - r)
    bottom = _TOP - _PANEL
    pieces = {}
    for i, (x0, x1) in enumerate(zip(xs, xs[1:])):
        for j, (z0, z1) in enumerate(zip(zs, zs[1:])):
            points, faces = pieces.setdefault((i, j if i == 1 else 1), ({}, []))

            def face(*verts):
                faces.append(tuple(points.setdefault(p, len(points)) for p in verts))

            corners = ((x0, z0), (x0, z1), (x1, z1), (x1, z0))
            face(*((x, _TOP, z) for x, z in corners))
            face(*((x, bottom, z) for x, z in reversed(corners)))
            # Sweep the chamfer around exposed edges. Where two edges meet,
            # join the bevels with two small triangles and a vertical facet.
            offsets = ((-r, 0) if i == 0 else None, (0, r) if j == 2 else None,
                       (r, 0) if i == 2 else None, (0, -r) if j == 0 else None)
            for n, offset in enumerate(offsets):
                if offset is None:
                    continue
                dx, dz = offset
                x, z = corners[n]
                u, v = corners[(n + 1) % 4]
                a = (x + dx, _TOP - r, z + dz)
                b = (u + dx, _TOP - r, v + dz)
                c = (u + dx, bottom + r, v + dz)
                d = (x + dx, bottom + r, z + dz)
                face((x, _TOP, z), a, b, (u, _TOP, v))
                face(a, d, c, b)
                face(d, (x, bottom, z), (u, bottom, v), c)
                if offsets[n - 1]:
                    px, pz = offsets[n - 1]
                    p = (x + px, _TOP - r, z + pz)
                    q = (x + px, bottom + r, z + pz)
                    face((x, _TOP, z), p, a)
                    face(p, q, d, a)
                    face((x, bottom, z), d, q)
    for cell, (points, faces) in pieces.items():
        k.mesh(material, list(points), faces, surface=cell == (1, 1))


def _steel_tube(k, steel, center, size):
    """Roll the four long edges of a square or rectangular steel tube."""
    axis = max(range(3), key=size.__getitem__)
    u_axis, v_axis = (axis + 1) % 3, (axis + 2) % 3
    # Short shoulders keep the broad panels flat under smooth shading.
    r = .05 * min(size)
    a, b = size[u_axis] / 2 - r, size[v_axis] / 2 - r
    arc = ((r, -r), (r, 0), (.7071 * r, .7071 * r), (0, r), (-r, r))
    rim = []
    for x, y in ((a, b), (-a, b), (-a, -b), (a, -b)):
        rim.extend((x + u, y + v) for u, v in arc)
        arc = [(-v, u) for u, v in arc]
    verts, faces = [], []
    n = len(rim)
    for sign in (-1, 1):
        for u, v in rim:
            p = list(center)
            p[axis] += sign * size[axis] / 2
            p[u_axis] += u
            p[v_axis] += v
            verts.append(tuple(p))
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, j + n, i + n))
    # The posts have rounded corners. Close each horizontal end just
    # behind the joint, without smoothing its normal into the side wall.
    if axis != 1:
        for sign, start in ((-1, 0), (1, n)):
            cap = len(verts)
            origin = list(center)
            origin[axis] += sign * (size[axis] / 2 - .001)
            verts.extend(verts[start:start + n])
            verts.append(tuple(origin))
            for i in range(n):
                face = (cap + n, cap + i, cap + (i + 1) % n)
                faces.append(face if sign > 0 else face[::-1])
    k.mesh(steel, verts, faces, smooth=True)


def _flex(k, material, knots, radius, steps=4):
    """Carry an open tube along a cable, even around vertical bends."""
    def perpendicular(a, b):
        x, y, z = a
        u, v, w = b
        cross = (y * w - z * v, z * u - x * w, x * v - y * u)
        length = hypot(*cross)
        return tuple(c / length for c in cross)

    path = []
    for i in range(len(knots) - 1):
        a, b = knots[i], knots[i + 1]
        before, after = knots[max(i - 1, 0)], knots[min(i + 2, len(knots) - 1)]
        for j in range(steps):
            t = j / steps
            u = t * t * (3 - 2 * t)
            path.append(tuple(x + (y - x) * u + .5 * t * (1 - t)
                              * ((1 - t) * (y - p) - t * (q - x))
                              for p, x, y, q in zip(before, a, b, after)))
    path.append(knots[-1])
    verts, faces = [], []
    across = (1, 0, 0)
    for i, point in enumerate(path):
        a, b = path[max(i - 1, 0)], path[min(i + 1, len(path) - 1)]
        if not i:
            a, b = knots[:2]
        tangent = tuple(q - p for p, q in zip(a, b))
        normal = perpendicular(tangent, across)
        across = perpendicular(normal, tangent)
        x, y, z = point
        center = (x, max(radius, y), z)
        for j in range(8):
            u = radius * cos(tau * j / 8)
            v = radius * sin(tau * j / 8)
            verts.append(tuple(p + u * g + v * h for p, g, h in zip(center, across, normal)))
            if i:
                a, b = 8 * i + j, 8 * i + (j + 1) % 8
                faces.append((a - 8, b - 8, b, a))
    k.mesh(material, verts, faces, smooth=True)


def _grommet(k, material, x, z):
    # The sleeve meets the underside of the brush insert.
    k.box(material, (x, _TOP - _PANEL - .002, z), (.014, .004, .022), bevel=.001)


def _leads(k, axis, cz, step, clip, jacket):
    """The power brick and white plug triangulate to opposite ends of the desk."""
    front, rear = cz - step * 3, cz + step * 3
    for z in (front, rear):
        k.box(clip, (axis, .605, z), (.18, .022, .027), bevel=.003)
        _grommet(k, clip, axis, z)
        k.rod(jacket, (axis, .614, z), (axis, _TOP - _PANEL - .002, z), .003, n=8)
    # A little slack between the under-desk clips. Both ends pass through
    # narrow openings in the slotted tray directly above them.
    _flex(k, jacket, ((axis, .605, front), (axis, .572, front), (axis, .506, front),
                      (-1.27, .375, .731), (-1.28, .290, .907), (-1.27, .334, 1.103),
                      (axis, .506, rear), (axis, .572, rear), (axis, .605, rear)), .003)
    # In the low view the dark power supply shows just beside the arm pad.
    # It stays behind the legs, well within the desk's collision footprint.
    light = k.mat("406 supply indicator", 0x23DB62, emit=1.3)
    shade = k.mat("406 shaded supply", 0x111214, rough=.72)
    porcelain = k.mat("406 shaded adapter", 0x807D78, rough=.67)
    k.box(shade, (-1.025, .021, 1.544), (.130, .042, .174), bevel=.005)
    k.box(shade, (-1.025, .042, 1.544), (.123, .002, .168), bevel=.0008)
    k.box(clip, (-1.065, .024, 1.633), (.026, .018, .019), bevel=.003)
    k.box(clip, (-1.008, .024, 1.452), (.026, .018, .023), bevel=.003)
    k.box(light, (-1.059, .0435, 1.611), (.004, .001, .011))
    # Most of the power strip sits in the shelf shadow. The adapter stands
    # across it, with its long side pointing into the room.
    k.box(shade, (-.968, .009, .285), (.336, .018, .266), bevel=.003)
    k.box(jacket, (-.990, .0275, .343), (.284, .019, .158), bevel=.003)
    k.box(porcelain, (-1.016, .073, .379), (.028, .072, .086), bevel=.004, rot=(0, .134, 0))
    k.box(shade, (-1.018, .111, .361), (.008, .008, .013), bevel=.001, rot=(0, .134, 0))
    k.box(shade, (-1.046, .060, .294), (.062, .046, .053), bevel=.003)
    k.box(shade, (-.921, .058, .346), (.075, .042, .112), bevel=.003)
    # The cable arches over the white adapter, falls onto the carpet,
    # then snakes around the frame into the supply at the other end.
    _flex(k, jacket, ((-1.018, .111, .361), (-1.018, .125, .370), (-1.017, .126, .395),
                      (-1.008, .110, .426), (-1.015, .068, .458), (-1.039, .010, .491),
                      (-1.099, .003, .553), (-1.138, .003, .581),
                      (-1.216, .003, .575), (-1.301, .003, .753), (-1.342, .003, .945),
                      (-1.318, .003, 1.189), (-1.102, .003, 1.255), (-1.116, .003, 1.422),
                      (-1.146, .003, 1.585), (-1.117, .006, 1.675), (-1.064, .020, 1.680),
                      (-1.065, .024, 1.636)), .003)
    _flex(k, jacket, ((-1.008, .024, 1.450), (-1.012, .011, 1.368), (-1.073, .011, 1.259),
                      (-1.127, .072, 1.215), (-1.183, .239, 1.217), (-1.209, .468, rear),
                      (-1.212, .535, rear), (-1.212, .605, rear)), .0025)


def _neighbour_mount(k, trim, steel, label):
    """Back of the unlit panel facing away from the blue mat, and its riser."""
    shell = k.mat("406 display back", 0x24252A, rough=.51)
    # The cabinet is visible between the top of the desk and the bottom of
    # the stand in all three doorway views. It clears the aluminium desk seam.
    cx, cz = -1.374, 2.088
    k.box(shell, (cx, .837, cz), (.205, .012, .548), bevel=.002)
    for end in (-1, 1):
        z = cz + end * .266
        k.box(trim, (cx, .788, z), (.200, .086, .012), bevel=.002)
        k.box(steel, (cx + .100, .792, z), (.002, .070, .008))
    k.box(trim, (cx - .096, .793, cz), (.008, .076, .520))
    k.box(steel, (cx + .057, .782, cz), (.019, .009, .522), bevel=.0015)
    k.box(shell, (cx + .057, .751, cz), (.020, .012, .522), bevel=.002)

    # Width and tilt are constrained by the 4206 pan and the side-on edge at
    # the start of 4207. No display content or extra device group is needed.
    yaw, pitch = radians(80), -.017
    c, s = cos(yaw), sin(yaw)
    cp, sp = cos(pitch), sin(pitch)

    def at(u, v, depth):
        d = sp * v + cp * depth
        return (-1.470 + c * u + s * d, 1.201 + cp * v - sp * depth,
                2.128 - s * u + c * d)

    def panel(mat, u, v, depth, w, h, d, bevel=0):
        k.box(mat, at(u, v, depth), (w, h, d), bevel=bevel, rot=(pitch, yaw, 0))

    panel(shell, 0, 0, -.008, .710, .387, .017, .004)
    panel(trim, 0, -.002, .003, .702, .378, .006, .0022)
    panel(shell, 0, -.005, .009, .694, .368, .009, .004)
    panel(shell, .018, -.069, .021, .442, .231, .018, .008)
    panel(trim, .028, -.145, .030, .313, .056, .003, .001)
    for i in range(19):
        panel(trim, -.154 + i * .019, .053, .014, .011, .0025, .002)
    # Two small inventory patches without text.
    panel(steel, -.296, .159, .014, .066, .024, .002)
    panel(label, -.307, .142, .014, .045, .006, .002)
    panel(trim, .087, .007, .043, .135, .135, .027, .009)
    panel(shell, .087, .007, .058, .123, .123, .007, .003)
    for u in (.037, .137):
        for v in (-.043, .057):
            k.rod(steel, at(u, v, .061), at(u, v, .063), .0032, n=8)

    # Knuckle, sliding post and foot on top of the cabinet.
    panel(trim, .087, .009, .091, .054, .040, .062, .005)
    k.rod(shell, at(.050, .009, .118), at(.124, .009, .118), .021, n=18)
    x, _, z = at(.087, .009, .131)
    k.box(shell, (x, .851, z), (.080, .016, .184), bevel=.005)
    k.box(trim, (x, 1.025, z), (.043, .338, .063), bevel=.005)
    k.box(shell, (x, 1.155, z), (.048, .149, .068), bevel=.004)
    k.box(shell, (x + .021, .958, z), (.003, .163, .017))


def _wastebasket(k, x, z):
    """Tapered cream bin with a thin, uneven bag folded over the rolled lip."""
    shell = k.mat("406 bin vanilla", 0xE7DDB1, rough=.49)
    bag = k.mat("406 bin liner", 0xDCD7E4, rough=.35)
    inside = k.mat("406 bin interior", 0xB8B3BE, rough=.61)
    count = 48

    def ring(radius, y, ripple=0, sag=0):
        points = []
        for i in range(count):
            a = tau * i / count
            r = radius + ripple * (sin(7 * a) + .47 * sin(13 * a + .66) + .3 * cos(18 * a))
            h = y + sag * (cos(4 * a) + .72 * sin(7 * a + .2) + .4 * sin(11 * a))
            points.append((x + r * cos(a), h, z + r * sin(a)))
        return points

    # Three door-side projections constrain the diameter to ~.27 and height to
    # ~.22. The back half of the bin is underneath the table, clear of its legs.
    k.cyl(shell, (x, .003, z), .097, .006, n=count)
    _skin(k, shell, [
        ring(.096, .005), ring(.100, .007), ring(.102, .011), ring(.125, .207),
        ring(.129, .209), ring(.130, .213), ring(.126, .216), ring(.121, .214),
        ring(.119, .208), ring(.096, .014), ring(.093, .006),
    ])
    # Keep the overhang and the interior on opposite sides of the moulding.
    fold = ring(.115, .205, .001, .002)
    _skin(k, bag, [
        ring(.131, .184, .0025, .009), ring(.133, .188, .0028, .009),
        ring(.134, .204, .0018, .003), ring(.134, .214, .0014, .002),
        ring(.130, .220, .001, .0015), ring(.122, .220, .001, .0015),
        ring(.117, .216, .001, .0015), fold,
    ])
    _skin(k, inside, [
        fold, ring(.110, .184, .002, .003), ring(.100, .102, .003, .005),
        ring(.086, .037, .004, .006), ring(.067, .018, .003, .003), ring(.032, .011),
    ])
    k.cyl(inside, (x, .009, z), .043, .005, n=24)
    k.block(x - .134, z - .134, x + .134, z + .134, top=.223)


def _cable_tote(k, blue, pouch, cord, black):
    """Blue bag between the near desk leg and the lower window shelf."""
    # The two close views constrain the folded rim. The crimped ends taper
    # into the bag below it, clear of the post and the chair casters.
    x, z = -.445, .336
    rim = ((.104, .027, .288), (.107, .047, .285), (.087, .069, .278),
           (.032, .075, .273), (-.032, .078, .281), (-.093, .074, .295),
           (-.100, .046, .301), (-.093, .009, .296), (-.102, -.044, .301),
           (-.101, -.075, .310), (-.045, -.087, .309), (.024, -.083, .304),
           (.082, -.061, .300), (.100, -.039, .293), (.096, -.005, .287))
    vertices, faces, colors = [], [], []
    n = len(rim)
    for factor, offset, scale, color in (
            (.93, .000, 0, 0x091953), (.99, .019, 0, 0x0B226A), (.97, .131, 0, 0x13258D),
            (1, -.013, 1, 0x142FA4), (1, 0, 1, 0x1B369F), (.976, 0, 1, 0x293AAF),
            (.958, -.009, 1, 0x0D2074), (.927, .224, 0, 0x071841)):
        start = len(vertices)
        for i, (u, v, h) in enumerate(rim):
            vertices.append((x + u * factor, offset + scale * h, z + v * factor))
            colors.append(color)
            if start:
                a, b = start + i, start + (i + 1) % n
                faces.append((a - n, a, b, b - n))
    base = len(vertices)
    vertices.extend(((x, 0, z), (x, .224, z)))
    colors.extend((0x091953, 0x071841))
    for i in range(n):
        j = (i + 1) % n
        faces.extend(((base, i, j), (base + 1, start + j, start + i)))
    k.mesh(blue, vertices, faces, colors=colors)
    # The handle next to the leg is tucked in more tightly.
    for reach in (-.86, 1):
        _flex(k, cord, [(x + reach * u, h, z + v) for u, h, v in (
            (.091, .274, -.030), (.111, .294, -.030), (.123, .293, -.011),
            (.126, .260, .018), (.125, .225, .038), (.107, .203, .050),
            (.082, .198, .051))], .003)
    k.box(pouch, (x, .244, z), (.158, .040, .092), bevel=.015, rot=(0, -.14, 0))
    for cable, rise, radius, skew, side in (
            (cord, .267, .0026, -.005, 1), (black, .273, .0022, .009, -1)):
        knots = []
        for j in range(23):
            a = tau * (j / 13 + .09) + (pi if side < 0 else 0)
            size = 1 - j * .012
            knots.append((x + .083 * size * cos(a),
                          rise + .00003 * j + .0001 * sin(3 * a),
                          z + .060 * size * sin(a) + skew * cos(a)))
        # The outer end drops behind the pouch. The inner end rests on it.
        knots.insert(0, (x + side * .083, .223, z + side * .031))
        knots.append((x, .262, z - side * .021))
        _flex(k, cable, knots, radius, steps=2)
    xs, zs, heights = zip(*rim)
    k.block(x + min(xs), z + min(zs), x + max(xs), z + max(zs), top=max(heights))


def _shoebox(k, upper, sole, lining, trim, yellow):
    """A pair of striped low-tops on the yellow carton under the right bank."""
    yaw = -.305
    c, s = cos(yaw), sin(yaw)

    def at(u, h, v):
        return 1.106 + c * u + s * v, h, 2.585 - s * u + c * v

    # The skew of the lid and the heel openings fix the angle in frame zero.
    k.box(yellow, at(0, .041, 0), (.310, .082, .255), bevel=.002, rot=(0, yaw, 0))
    k.box(yellow, at(0, .092, 0), (.316, .020, .262), bevel=.0017, rot=(0, yaw, 0))
    count = 32
    rim = [(cos(tau * i / count), sin(tau * i / count)) for i in range(count)]
    for side in (-1, 1):
        offset = .060 * side + .012

        def contour(width, length, center, base, rise=0, twist=0):
            points = []
            for a, b in rim:
                # Rounded heel, a narrower arch and a wider toe box.
                x = width * a * (1 - .14 * b + .23 * b * b)
                z = center + b * length
                y = .102 + base + rise * (.5 + .5 * b)
                points.append(at(offset + x + twist * (1 - b * b), y, z))
            return points

        outsole = contour(.041, .116, .001, 0)
        welt = contour(.047, .123, .001, .019, .005)
        _skin(k, sole, (outsole, contour(.046, .122, .001, .004), welt))
        k.mesh(sole, outsole, [(0, i, i + 1) for i in range(1, count - 1)])
        top = contour(.037, .057, .050, .078, .006)
        profile = [welt, contour(.045, .121, .001, .028, .010, .003),
                   contour(.043, .109, .007, .044, .023, -.005),
                   contour(.039, .085, .026, .059, .020, .002), top]
        verts, faces, colors = [], [], []
        for i in range(count):
            # Narrow irregular dark strips wrap around both toe and quarter.
            color = (0xE4DECF, 0x413B3B, 0xE4DECF, 0x665D5A)[i % 4]
            if 6 <= i < 10:
                color = 0xCFA294
            for j, row in enumerate(profile):
                p = len(verts)
                verts.extend((row[i], row[(i + 1) % count]))
                colors.extend((color, color))
                if j:
                    faces.append((p - 2, p, p + 1, p - 1))
        k.mesh(upper, verts, faces, colors=colors, smooth=True)
        inner = contour(.030, .050, .050, .075, .006)
        _skin(k, sole, (top, contour(.034, .054, .050, .080, .006), inner))
        bed = contour(.027, .045, .050, .027)
        _skin(k, lining, (inner, bed))
        k.mesh(lining, bed, [(0, i + 1, i) for i in range(1, count - 1)])
        k.box(trim, at(offset, .179, .108), (.012, .031, .005),
              bevel=.002, rot=(0, yaw, 0))


def _mug(k, x, z, pink, pale, green, metal, inside):
    """Travel cup at the near end of the right bank, with an open steel rim."""
    def turn(material, profile):
        _turn(k, material, x, _TOP, z, profile, 32)

    k.cyl(green, (x, _TOP + .003, z), .035, .006, n=32)
    turn(green, ((.034, .004), (.037, .007), (.039, .057), (.041, .064), (.041, .069)))
    turn(pink, ((.040, .063), (.045, .067), (.046, .071), (.046, .139),
                (.049, .142), (.050, .147), (.050, .153), (.047, .156), (.042, .156)))
    # Alternating vertical ribs of the woven sleeve, visible at the doorway.
    verts, faces = [], []
    for i in range(0, 32, 2):
        v = len(verts)
        for u, h in ((i, .071), (i, .139), (i + 1, .139), (i + 1, .071)):
            angle = tau * u / 32
            verts.append((x + .04635 * cos(angle), _TOP + h, z + .04635 * sin(angle)))
        faces.append((v, v + 1, v + 2, v + 3))
    k.mesh(pale, verts, faces)
    turn(metal, ((.044, .155), (.045, .158), (.045, .163), (.044, .165),
                 (.042, .165), (.041, .163), (.041, .150), (.039, .147)))
    turn(inside, ((.039, .147), (.035, .075), (.031, .024)))
    k.cyl(inside, (x, _TOP + .022, z), .032, .005, n=24)
    # Smooth handle with the two ends embedded in the grip.
    verts, faces = [], []
    for i in range(21):
        t = pi * i / 20
        for j in range(8):
            a = tau * j / 8
            r = .035 + .007 * cos(a)
            verts.append((x + .044 + r * sin(t), _TOP + .107 + r * cos(t), z + .007 * sin(a)))
            if i:
                u, v = 8 * (i - 1) + j, 8 * (i - 1) + (j + 1) % 8
                faces.append((u, v, v + 8, u + 8))
    k.mesh(pink, verts, faces, smooth=True)


def _pad(k, cloth, edge):
    """Blue mat adjacent to the primary workstation, with original printed diagrams."""
    # The coloured mesh has a separate material from the bottle cap. This keeps
    # the cap colour intact when the authoring kit batches objects by finish.
    x, z = -.831, 2.053
    corners = ((1, 1), (-1, 1), (-1, -1), (1, -1))

    def rim(r, h):
        return [(x + sx * .223 + r * cos((i + j / 5) * pi / 2), _TOP + h,
                 z + sz * .458 + r * sin((i + j / 5) * pi / 2))
                for i, (sx, sz) in enumerate(corners) for j in range(6)]

    lower, upper = rim(.015, 0), rim(.014, .004)
    _skin(k, edge, (lower, rim(.015, .003), upper))
    k.mesh(edge, lower, [(0, i, i + 1) for i in range(1, len(lower) - 1)])
    vertices = [(x - .04, _TOP + .004, z + .05), *upper]
    faces = [(0, (i + 1) % len(upper) + 1, i + 1) for i in range(len(upper))]
    colors = [0x235BCF]
    for color in (0x131F9B, 0x1834AF, 0x133FB9, 0x1725A2):
        colors.extend([color] * 6)

    # The angle and proportions follow the mat seen beside the silver notebook.
    # u points towards the window and v towards the cable tray.
    def print_quad(points, color, lift=.00036):
        p = len(vertices)
        vertices.extend((x - v, _TOP + .004 + lift, z - u) for u, v in points)
        faces.append((p, p + 1, p + 2, p + 3))
        colors.extend([color] * 4)

    def line(u, v, end_u, end_v, width, color):
        d = width / (2 * hypot(end_u - u, end_v - v))
        dx, dy = (end_v - v) * d, (u - end_u) * d
        print_quad(((u + dx, v + dy), (end_u + dx, end_v + dy),
                    (end_u - dx, end_v - dy), (u - dx, v - dy)), color)

    # Closed inset quadrilaterals leave the blue cloth visible between stickers.
    for u, v, size, n in ((-.314, -.050, .083, 3), (-.055, .018, .113, 4),
                          (.192, .021, .071, 2), (.353, -.112, .078, 3)):
        for side in range(3):
            a, b = tau * side / 3 - pi / 2, tau * (side + 1) / 3 - pi / 2
            for i in range(n):
                for j in range(n):
                    color = (0x8EAED9, 0xD3E1F1, 0x526FB6)[side]
                    if side == 0 and i + j == n - 1:
                        color = 0xDF5266
                    elif side == 1 and i == n - 1:
                        color = 0xB0CAEB
                    print_quad([(u + ((i + s) * cos(a) + (j + t) * cos(b)) * size / n,
                                 v + ((i + s) * sin(a) + (j + t) * sin(b)) * size / n)
                                for s, t in ((.06, .06), (.94, .06), (.94, .94), (.06, .94))],
                               color)

    for i in range(4):
        v = .145 + i * .011
        line(-.411 + i * .052, v, .405 - i * .029, v + .039, .002, 0x739BDC)
    for u, v, width, h, color in ((.278, .063, .018, .018, 0xCCEDFD),
                                  (.318, .084, .020, .014, 0xCCEDFD),
                                  (.302, .020, .024, .019, 0xF17983),
                                  (.356, .047, .022, .014, 0xCCEDFD)):
        print_quad(((u - width, v), (u, v - h), (u + width, v), (u, v + h)),
                   color)
    k.mesh(cloth, vertices, faces, colors=colors)


def _papers(k, paper, binding, lead):
    """A thin folder bridging the edge of the mat next to the silver laptop."""
    # Leave a little room above the ink. The sheets bend over the raised cloth
    # before coming to rest on the bare desk to the left.
    section = ((-1.202, .000), (-1.137, .000), (-1.116, .0006), (-1.087, .0038),
               (-1.072, .0046), (-.920, .0046))
    for mat, base, height, inset in ((binding, 0, .0013, 0), (paper, .0013, .0041, .003)):
        verts, faces = [], []
        for i, (x, h) in enumerate(section):
            x += inset if i == 0 else -inset if i == len(section) - 1 else 0
            y = _TOP + h + base
            z = 1.708 + (x + 1.07) * .066
            dz = .109 - inset
            p = len(verts)
            verts.extend(((x, y, z - dz), (x, y + height, z - dz),
                          (x, y + height, z + dz), (x, y, z + dz)))
            if i:
                for j in range(4):
                    a, b = p + j, p + (j + 1) % 4
                    faces.append((a - 4, b - 4, b, a))
        faces.extend(((3, 2, 1, 0), (p, p + 1, p + 2, p + 3)))
        k.mesh(mat, verts, faces)

    # Join the open eight-sided lead from x5_devices at the panel seam. The
    # cable lies on the pad, rises over the file and drops into the brush slot.
    knots = ((-.737, .760, 1.550), (-.737, .760, 1.577), (-.749, .755, 1.623),
             (-.794, .7512, 1.662), (-.847, .7522, 1.675), (-.922, .761, 1.663),
             (-.986, .7571, 1.646), (-1.055, .7571, 1.646), (-1.124, .756, 1.670),
             (-1.186, .753, 1.722), (-1.219, .753, 1.748), (-1.244, .754, 1.754),
             (-1.250, .750, 1.755))
    _flex(k, lead, knots, .0018)

    # Below the brush, the lead turns onto the next tray and runs to the
    # side bracket. The turn stays over a slat, clear of its open slots.
    _grommet(k, binding, -1.250, 1.755)
    _flex(k, lead, ((-1.250, _TOP - _PANEL - .002, 1.755), (-1.250, .606, 1.755),
                    (-1.246, .585, 1.763), (-1.224, .5793, 1.783), (-1.192, .5793, 1.788),
                    (-1.178, .5793, 1.773), (-1.171, .584, 1.737), (-1.160, .592, 1.6955)), .0018)


def _bottle(k, x, y, z, cap, clear, label, band):
    """Small PET bottle. A single transparent wall avoids nested alpha meshes."""
    profile = [(.022, 0), (.030, .003), (.032, .012)]
    for h in (.018, .031, .044, .057, .123, .136, .149):
        profile.extend(((.033, h), (.031, h + .004), (.033, h + .007)))
    profile.extend(((.031, .161), (.027, .169), (.016, .178), (.013, .183), (.013, .195)))
    _turn(k, clear, x, y, z, profile, n=20)
    k.cyl(clear, (x, y + .001, z), .022, .002, n=20)
    _turn(k, label, x, y, z, ((.0333, .066), (.0333, .122)), n=20)
    _turn(k, band, x, y, z, ((.0336, .069), (.0336, .078)), n=20)
    _turn(k, cap, x, y, z, ((.0336, .112), (.0336, .119)), n=20)
    k.cyl(cap, (x, y + .187, z), .0145, .004, n=16)
    k.cyl(cap, (x, y + .197, z), .0155, .014, n=20, top=.015)


def _thermos(k, x, z, cream, pink, base, seal):
    """Pastel flask visible just beyond the silver stand in the doorway view."""
    def band(material, section):
        _turn(k, material, x, _TOP, z, section)

    k.cyl(base, (x, _TOP + .002, z), .046, .004, n=24)
    band(base, ((.045, .002), (.049, .006), (.050, .009), (.050, .028)))
    band(cream, ((.050, .028), (.051, .038), (.052, .041), (.052, .177),
                 (.050, .183), (.050, .206)))
    band(pink, ((.052, .044), (.053, .046), (.053, .064), (.052, .066)))
    band(seal, ((.050, .206), (.052, .206), (.052, .210)))
    band(pink, ((.052, .210), (.055, .213), (.055, .229), (.053, .231)))
    k.cyl(cream, (x, _TOP + .237, z), .053, .012, n=24, top=.047)
    k.cyl(pink, (x, _TOP + .245, z), .038, .004, n=24)
    k.box(cream, (x, _TOP + .25, z - .007), (.038, .008, .022), bevel=.003)


def _tissues(k, x, z, box, paper, shadow):
    k.box(box, (x, _TOP + .035, z), (.158, .070, .104), bevel=.009)
    k.box(paper, (x, _TOP + .066, z), (.153, .009, .100), bevel=.004)
    k.box(shadow, (x, _TOP + .0706, z), (.097, .0014, .016), bevel=.0006)
    verts, faces = [], []
    for j in range(4):
        t = j / 3
        for i in range(11):
            u = (i - 5) / 5
            verts.append((x + u * (.040 + .025 * t),
                          _TOP + .070 + t * (.033 + .012 * cos(5 * u) - .009 * u),
                          z + (.002 + .011 * t) * sin(8 * u + t) - t * t * .019))
            if i and j:
                a = j * 11 + i
                faces.append((a - 12, a - 11, a, a - 1))
    k.mesh(paper, verts, faces, smooth=True)


def _coiled_lead(k, x, z, cable, metal):
    # An elliptical loop rests on the desk beside the stand. Lift the middle
    # of the outer turn slightly where it curls back towards the connectors.
    verts, faces = [], []
    count, sides = 68, 6
    ends = []
    for i in range(count + 1):
        t = i / count
        angle = (1.81 * t - .405) * tau
        rx, rz = .064 - .015 * t, .091 - .014 * t
        a, b = cos(angle), sin(angle)
        h = .0021 + .0035 * sin(t * pi) ** 2
        cx, cz = x + rx * a, z + rz * b
        if i in (0, count):
            ends.append((cx, cz, angle))
        for j in range(sides):
            c = .002 * cos(tau * j / sides)
            verts.append((cx + a * c, _TOP + h + .002 * sin(tau * j / sides), cz + b * c))
            if i:
                u, v = (i - 1) * sides + j, (i - 1) * sides + (j + 1) % sides
                faces.append((u, v, v + sides, u + sides))
    k.mesh(cable, verts, faces, smooth=True)
    for end, (cx, cz, angle) in enumerate(ends):
        direction = 1 if end else -1
        for mat, offset, length, width in ((cable, .009, .019, .011), (metal, .022, .008, .008)):
            k.box(mat, (cx - direction * offset * sin(angle), _TOP + .0035,
                        cz + direction * offset * cos(angle)), (width, .006, length),
                  bevel=.001, rot=(0, -angle, 0))


def _stationery(k, card, foil, gold, ink, metal, pink, mint):
    """Small accents around the red notepad, kept off the puzzle surfaces."""
    k.box(card, (1.025, _TOP + .001, 2.285), (.230, .002, .182), bevel=.0008)
    # Original faceted foil motifs echo the two coloured patches in the shot.
    # Keep each foil piece a single shallow relief without overprinted planes.
    for x, z, r, shades in (
        (.958, 2.309, .039, (0x51343A, 0xF5CB83, 0xB74E31, 0xFFDFB0)),
        (1.073, 2.317, .047, (0x5C528A, 0xACB2E2, 0x6B69B8, 0xDBC9E5)),
    ):
        verts, colors, faces = [], [], []
        for i in range(16):
            p = len(verts)
            for radius, angle, h, shade in ((0, 0, .0031, 1), (.68, i, .0026, 2),
                                            (.68, i + 1, .0026, 2), (1, i, .002, 3),
                                            (1, i + 1, .002, 3)):
                t = angle * tau / 16
                verts.append((x + r * radius * cos(t), _TOP + h, z + r * radius * sin(t)))
                colors.append(shades[(shade + i % 2) % 4])
            faces.extend(((p, p + 2, p + 1), (p + 1, p + 2, p + 4, p + 3)))
        k.mesh(foil, verts, faces, colors=colors)
    for i in range(5):
        k.box(gold, (.968 + .020 * i, _TOP + .0023, 2.236 - .005 * i),
              (.010, .0006, .010), rot=(0, pi / 4, 0))

    # The diagonal pen, bright tabs and straightedge sit clear of the journal.
    k.rod(ink, (1.080, _TOP + .005, 2.625), (1.157, _TOP + .005, 2.519), .005, n=10)
    k.rod(metal, (1.074, _TOP + .005, 2.633), (1.084, _TOP + .005, 2.620), .0035)
    k.rod(mint, (1.147, _TOP + .0055, 2.533), (1.167, _TOP + .0055, 2.505), .0055)
    k.box(mint, (1.213, _TOP + .002, 2.435), (.117, .004, .047), bevel=.0015,
          rot=(0, .24, 0))
    k.box(pink, (1.198, _TOP + .005, 2.439), (.068, .002, .033), bevel=.0008,
          rot=(0, .24, 0))
    k.box(gold, (1.808, _TOP + .0015, 1.837), (.302, .003, .041), bevel=.001,
          rot=(0, .05, 0))
    for i in range(31):
        offset = (i - 15) * .0096
        length = .014 if i % 5 == 0 else .008
        k.box(ink, (1.808 + offset * cos(.05), _TOP + .00325,
                    1.854 - offset * sin(.05) - length / 2),
              (.0012, .0005, length), rot=(0, .05, 0))


def _adjacent_worktop(k, paper, metal, dark, grey, cable, lead):
    """At the left edge of 4207, follow the plugged lead and the flask
    across the join. Keep the rack behind the stand clear of the desktop."""
    x, z = -1.599, 1.664
    _turn(k, metal, x, _TOP, z, ((.029, 0), (.034, 0), (.036, .004),
          (.039, .116), (.039, .119), (.037, .121), (.035, .119)))
    k.cyl(dark, (x, _TOP + .123, z), .0365, .009, n=32)
    k.cyl(grey, (x, _TOP + .128, z), .033, .002, n=32)
    k.box(cable, (x + .019, _TOP + .129, z), (.012, .003, .019), bevel=.001)
    # Power brick sits alongside the workstation channel. One lead feeds
    # through that channel, the other doubles back over the file cover.
    k.box(paper, (-1.329, .760, 1.607), (.064, .03, .061), bevel=.004)
    k.box(grey, (-1.2968, .760, 1.607), (.001, .004, .017))
    k.box(lead, (-1.289, .760, 1.607), (.015, .007, .012), bevel=.002)
    _flex(k, lead, ((-1.282, .760, 1.607), (-1.243, .757, 1.607), (-1.195, .755, 1.601),
                    (-1.134, .758, 1.585), (-1.092, .762, 1.630), (-1.122, .761, 1.712),
                    (-1.190, .759, 1.745), (-1.225, .763, 1.682), (-1.205, .762, 1.640),
                    (-1.124, .768, 1.633), (-1.025, .766, 1.684), (-.981, .760, 1.728)), .00165)
    k.box(lead, (-.98, .759, 1.737), (.010, .006, .019), bevel=.002)
    # Low-profile adapter with polished rim and a recess for its insert.
    k.box(metal, (-.98, .7585, 1.818), (.067, .007, .143), bevel=.003)
    k.box(dark, (-.98, .7626, 1.818), (.063, .0016, .138), bevel=.0007)
    k.box(grey, (-.98, .765, 1.819), (.054, .0032, .091), bevel=.001)
    k.box(cable, (-.98, .7676, 1.819), (.048, .0021, .086), bevel=.0009)
    _flex(k, cable, ((-1.359, .760, 1.607), (-1.398, .762, 1.603),
                     (-1.425, .751, 1.581), (-1.398, .748, 1.534),
                     (-1.318, .748, 1.512), (-1.244, .754, 1.547),
                     (-1.229, .751, 1.616), (-1.245, .750, 1.673),
                     (-1.249, .744, 1.684)), .0022)
    _grommet(k, grey, -1.249, 1.684)


def _desktop_props(k, paper, metal, dark, grey, cable):
    """Anchor the visible objects to the desk planes seen at the start of clip 1."""
    blue = k.mat("406 printed cloth", 0x1937AF, rough=.88, texture="fabric")
    cyan = k.mat("406 pad light blue", 0x83B2E1, rough=.73)
    navy = k.mat("406 folio navy", 0x3E506F, rough=.65)
    red = k.mat("406 notebook vermilion", 0xB30720, rough=.74, metal=.66)
    pink = k.mat("406 insulated mug rose", 0x933354, rough=.57)
    pale = k.mat("406 insulated mug blush", 0xDA8794, rough=.69)
    green = k.mat("406 insulated mug mint", 0x158B4A, rough=.58)
    gold = k.mat("406 saffron", 0xF0BC12, rough=.8)
    clear = k.mat("406 bottle clear blue", 0xCBDEEA, rough=.27, alpha=.32)
    # Mark loose wiring as such for the compact fallback. Fitting a solid box
    # around the white cable would obscure half the adjacent printed desk mat.
    lead = k.mat("406 cable jacket", 0xEEEAE2, rough=.72)
    _cable_tote(k, blue, dark, lead, cable)
    _shoebox(k, blue, paper, grey, pale, gold)
    _pad(k, blue, navy)
    _papers(k, paper, navy, lead)
    _adjacent_worktop(k, paper, metal, dark, grey, cable, lead)
    _bottle(k, -.962, _TOP + .004, 2.416, cyan, clear, paper, navy)
    _bottle(k, 1.106, _TOP, 1.614, red, clear, paper, green)
    _bottle(k, 1.904, _TOP, 1.654, red, clear, paper, green)
    _mug(k, 1.428, 2.705, pink, pale, green, metal, dark)
    _thermos(k, 1.449, 1.933, paper, pale, cyan, grey)
    _tissues(k, .955, 1.634, green, paper, grey)
    _coiled_lead(k, 1.262, 2.085, lead, metal)
    _stationery(k, red, blue, gold, dark, metal, pink, green)

    # At 1.30 s a bundle of leads and adaptors fills the gap between the
    # riser and the blue mat. Keep the free worktops on the other side clear.
    _coiled_lead(k, -1.157, 2.224, lead, metal)
    k.box(dark, (-1.153, _TOP+.011, 1.925), (.087, .022, .169), bevel=.007)
    k.box(grey, (-1.153, _TOP+.0225, 1.925), (.065, .001, .109))
    for i in range(4):
        k.box(cable, (-1.153, _TOP+.0234, 1.894+.016*i), (.038, .001, .004))
    k.box(cable, (-1.149, _TOP+.011, 2.017), (.012, .011, .019), bevel=.002)
    _flex(k, cable, ((-1.149, .756, 2.025), (-1.15, .754, 2.06), (-1.18, .749, 2.083),
                     (-1.211, .750, 2.065), (-1.216, .865, 2.024), (-1.281, .91, 2.001),
                     (-1.348, .917, 2.074), (-1.398, 1.022, 2.147),
                     (-1.435, 1.087, 2.155)), .0029)
    # Mixed-height stacks and unprinted stationery from the reverse view.
    # Their footprints are wholly in the already occupied second row.
    for mat, x, z, y, w, h, d, angle in (
        (cyan, 1.7, 2.175, .003, .343, .006, .233, -.083),
        (paper, 1.696, 2.165, .031, .312, .05, .212, .055),
        (pale, 1.687, 2.16, .058, .306, .004, .2, .031),
        (paper, 1.69, 2.161, .064, .296, .008, .198, -.053),
        (navy, 1.691, 2.163, .074, .146, .012, .173, .037),
        (gold, 1.687, 2.169, .084, .087, .008, .077, -.18),
        (paper, 1.633, 2.401, .005, .285, .01, .074, -.043),
        (green, 1.626, 2.398, .013, .21, .006, .068, .073),
    ):
        k.box(mat, (x, _TOP+y, z), (w, h, d), bevel=.0014, rot=(0, angle, 0))
    _bottle(k, 1.461, _TOP, 1.678, cyan, clear, paper, navy)
    _bottle(k, 1.527, _TOP, 1.741, red, clear, paper, green)
    _bottle(k, 1.417, _TOP, 2.198, pale, clear, paper, green)
    _coiled_lead(k, 1.71, 1.692, cable, metal)
    _tissues(k, 1.881, 2.39, pale, paper, grey)

    # The red notebook is a little askew. Its page block sits inside both covers.
    def book(material, dx, dy, dz, w, h, d, bevel):
        angle = -.135
        p = (1.245 + dx * cos(angle) + dz * sin(angle), _TOP + dy,
             2.619 - dx * sin(angle) + dz * cos(angle))
        k.box(material, p, (w, h, d), bevel=bevel, rot=(0, angle, 0))

    for h in (.0014, .0226):
        book(red, 0, h, 0, .159, .0028, .23, .001)
    book(paper, .001, .012, 0, .151, .0184, .224, .001)
    book(red, -.077, .012, 0, .005, .022, .229, .002)
    book(red, .059, .0247, 0, .007, .0014, .229, .0005)
    # Two overlapping sheaves and a dark folder. No documents or screen captures.
    for mat, x, z, y, w, h, d, yaw in (
        (paper, 1.659, 2.635, .009, .286, .018, .209, -.16),
        (grey, 1.689, 2.616, .019, .284, .002, .208, .059),
        (paper, 1.689, 2.616, .023, .281, .006, .206, .059),
        (navy, 1.695, 2.603, .029, .256, .006, .184, -.071),
    ):
        k.box(mat, (x, _TOP + y, z), (w, h, d), bevel=.00085, rot=(0, yaw, 0))

    # A folded silver document rest at the aisle edge.
    k.box(metal, (1.054, _TOP + .003, 1.954), (.264, .006, .245), bevel=.0024)
    k.box(grey, (1.128, _TOP + .042, 1.954), (.005, .106, .178), rot=(0, 0, -.775))
    k.box(metal, (1.054, _TOP + .049, 1.954), (.268, .006, .235),
          bevel=.002, rot=(0, 0, .303))
    for offset in (-.119, .119):
        x = 1.054 + offset * cos(.303) - .005 * sin(.303)
        h = .049 + offset * sin(.303) + .005 * cos(.303)
        k.box(dark, (x, _TOP + h, 1.954), (.014, .004, .214), bevel=.001, rot=(0, 0, .303))


def build(k):
    laminate = k.mat("406 ivory laminate", 0xF7EDD1, rough=.59)
    paper = k.mat("406 paper stock", 0xEEEAE2, rough=.72)
    steel = k.mat("406 warm grey powder coat", 0x585551, rough=.54, metal=.22)
    edge = k.mat("406 desk extrusion", 0xA9A7A0, rough=.35, metal=.57)
    plug = k.mat("406 desk inserts", 0x37383B, rough=.68)
    cable = k.mat("406 cable jacket", 0x24252A, rough=.51)
    bolt = k.mat("406 leveller screws", 0xB8B9BA, rough=.32, metal=.85)
    underside = _TOP - _PANEL

    for x1, x2, z1, z2, bottom, top in support_beams():
        center = ((x1 + x2) / 2, (top + bottom) / 2, (z1 + z2) / 2)
        _steel_tube(k, steel, center, (x2 - x1, top - bottom, z2 - z1))
    for xs, zs in _frame_lines():
        for sign, z in zip((-1, 1), zs):
            for x in xs:
                _steel_tube(k, steel, (x, (.024 + underside) / 2, z),
                            (_POST, underside - .024, _POST))
                k.box(plug, (x, .021, z), (_POST, .006, _POST))
                k.cyl(bolt, (x, .014, z), .007, .008, n=8)
                k.cyl(plug, (x, .005, z), .018, .010, top=.016, n=12)
                # Recessed socket on the outer end face of the leg.
                y = underside - _POST + .009
                k.cyl(plug, (x, y, z + sign * .0195), .0049,
                      .0015, n=10, rot=(pi / 2, 0, 0))
                k.cyl(bolt, (x, y, z + sign * .0205), .0033,
                      .0015, n=6, rot=(pi / 2, 0, 0))

    def basket(axis, cz, pitch, wired):
        # Short clips for the divider edge sit almost flush with the desks in
        # the footage. Leave the view across the paired stations unobstructed.
        span = pitch - .235
        floor = .575
        lip, flange = floor + .002, underside - .004
        k.box(edge, (axis, _TOP + .002, cz), (.024, .004, span), bevel=.001)
        k.box(plug, (axis, _TOP + .005, cz), (.008, .002, span - .010))
        for end in (-1, 1):
            z = cz + end * (span / 2 - .028)
            k.box(steel, (axis, _TOP + .008, z), (_CLIP_WIDTH, .008, .056), bevel=.002)
            k.box(plug, (axis, _TOP + .013, z), (.008, .002, .047))
            # Suspended bracket with flanges under each panel.
            for side in (-1, 1):
                k.box(steel, (axis + side * .0935, (lip + flange) / 2, z),
                      (.004, flange - lip, .028))
                k.box(steel, (axis + side * .106, underside - .002, z), (.030, .004, .028))

        # Folded lips and an open slotted base let light through the tray.
        for side in (-1, 1):
            k.box(steel, (axis + side * .090, .603, cz), (.003, .053, span))
            k.box(steel, (axis + side * .085, .630, cz), (.013, .003, span))
            k.box(steel, (axis + side * .075, floor, cz), (.033, .004, span))
        step = span / 10
        for index in range(10):
            k.box(steel, (axis, floor, cz + (index - 4.5) * step), (.117, .004, step - .016))
        if wired:
            _leads(k, axis, cz, step, plug, cable)

    for x1, x2, z1, z2, _, top in worktops():
        k.block(x1, z1, x2, z2, top=top)
    for bank, (axis, depth, pitch) in enumerate(_BANKS):
        for row in range(2):
            cz = _WINDOW_END + (row + .5) * pitch
            main_pair = bank == 0 and row == 0
            basket(axis, cz, pitch, wired=main_pair)
            for side in (-1, 1):
                cx = axis + side * (depth / 2 + .0005)
                # Only bare work surfaces are available for puzzle placement.
                occupied = (bank == 0 and side == 1) or (bank == 1 and row == 1)
                # A placement ray tests the puzzle centre. Leave half a 6 cm
                # puzzle clear of the clips on both banks. The neighbouring
                # monitor needs a deeper cover under its entire riser.
                strip = 0 if occupied else _PUZZLE_CLEARANCE
                if bank == 0 and row == 1 and side == -1:
                    strip = _RISER_STRIP
                if strip:
                    _split_panel(k, laminate, axis, side, cz, depth, pitch, strip)
                else:
                    k.box(laminate, (cx, _TOP - _PANEL / 2, cz),
                          (depth - .001, _PANEL, pitch - .002), bevel=_BEVEL)

    _neighbour_mount(k, plug, steel, edge)
    _wastebasket(k, -.928, 2.759)
    _desktop_props(k, paper, edge, plug, steel, cable)
