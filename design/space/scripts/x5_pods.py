"""X5 406 telephone booths, measured by relative projection in the entrance video.

The wide booth measures about 1.40 by 1.57 relative to a 2.32 high shell
in five incoming views at 4.69–6.28 s. The side view at 39 s puts the smaller
cabins' depth at 46% of their height. Absolute scale is estimated.
"""

from math import atan, ceil, cos, pi, sin, sqrt
from random import Random


def _round_rect(a, b, radius, steps=6):
    """Counterclockwise perimeter, half extents a and b."""
    points = []
    for i, (u, v) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for j in range(steps + 1):
            t = (i + j / steps) * pi / 2
            points.append((u * (a - radius) + radius * cos(t),
                           v * (b - radius) + radius * sin(t)))
    return points


def _sweep(k, material, rings, *, closed=False, caps=False, smooth=False):
    """Join matching sections in order, with optional end caps or a closed return."""
    count = len(rings[0])
    points = [p for ring in rings for p in ring]
    faces = []
    for i in range(len(rings) if closed else len(rings) - 1):
        a, b = i * count, ((i + 1) % len(rings)) * count
        for j in range(count):
            n = (j + 1) % count
            faces.append((a + j, a + n, b + n, b + j))
    if caps:
        last = len(points) - count
        if smooth:
            # Keep the cap normals off the rounded shoulder.
            first, last = len(points), len(points) + count
            points.extend(rings[0])
            points.extend(rings[-1])
        else:
            first = 0
        for j in range(1, count - 1):
            faces.extend(((first, first + j + 1, first + j), (last, last + j, last + j + 1)))
    k.mesh(material, points, faces, smooth=smooth)


def _swivel_shell(k, local, seat, enamel, pad):
    """One continuous bent seat under the loose pad on the tall stools."""
    sections = []
    for y, z, width, tilt in (
        (-.017, .183, .125, 0), (-.016, .176, .153, 0), (-.018, .154, .177, 0),
        (-.021, .122, .184, 0), (-.029, -.07, .183, 0), (-.027, -.122, .178, .18),
        (-.019, -.152, .176, .47), (.002, -.174, .174, .99), (.04, -.185, .17, 1.44),
        (.16, -.207, .161, 1.57), (.196, -.212, .151, 1.57), (.219, -.215, .129, 1.57),
        (.229, -.217, .098, 1.57),
    ):
        ring = []
        rim = _round_rect(width, .006, .005, steps=3)
        # The broad faces need interior samples so their centre meets the pedestal.
        span = width - .005
        across = [span * i / 3 for i in (2, 1, 0, -1, -2)]
        profile = (rim[:4] + [(x, .006) for x in across] + rim[4:12]
                   + [(x, -.006) for x in reversed(across)] + rim[12:])
        for x, v in profile:
            curve = (x / .184)**2
            ring.append(local(x, seat + y + (.017 * curve - v) * cos(tilt),
                              z + (.042 * curve - v) * sin(tilt)))
        sections.append(ring)
    _sweep(k, enamel, sections, smooth=True)
    # Pair the two sides of the curved end sections across their thickness.
    n = len(sections[0])
    strips = [(i, i + 1, n - 2 - i, n - 1 - i) for i in range(n // 2 - 1)]
    k.mesh(enamel, sections[0], [f[::-1] for f in strips])
    k.mesh(enamel, sections[-1], strips)
    cushion = []
    for y, inset, scale in ((.021, .02, 1), (.018, .007, 1), (.012, 0, 1),
                            (-.006, 0, 1), (-.025, .012, 1), (-.025, .012, .65)):
        outline = _round_rect(.164 - inset, .152 - inset, .079 - inset)
        ring = []
        for u, v in outline:
            x, z = u * scale, v * scale
            # The pad wraps the raised sides and lip of the seat shell.
            lift = .0145 * (x / .184)**2 + .004 * (z / .16)**2 if y < -.01 else 0
            ring.append(local(x, seat + y + lift, z + .012))
        cushion.append(ring)
    _sweep(k, pad, cushion)
    n = len(cushion[0])
    for points, y, flip in ((cushion[0], .023, True), (cushion[-1], -.025, False)):
        triangles = [(n, i, (i + 1) % n) for i in range(n)]
        k.mesh(pad, [*points, local(0, seat + y, .012)],
               [f[::-1] for f in triangles] if flip else triangles)


def _backrest(k, local, seat, pad):
    """Tapered upholstered half-ring on the two low stools."""
    rings = []
    for i in range(19):
        t = (i - 9) / 9
        theta = t * 1.34
        h = .158 * (1 - .83 * t**4)
        ring = []
        for j in range(12):
            phi = j * pi / 6
            y = (1 + sin(phi)) * h / 2
            r = .177 + .12 * y + .034 * cos(phi) * (1 - .58 * t**4)
            ring.append(local(r * sin(theta), seat - .018 + y, -r * cos(theta)))
        rings.append(ring)
    _sweep(k, pad, rings, caps=True, smooth=True)


def _corridor_return(k, dark, alloy):
    """Oak return and continuous veneer above the booths at 4–6 and 59 s."""
    oak = k.mat('Gallery warm oak', 0xFFFFFF, rough=.57)
    green = k.mat('Gallery exit LED', 0x00C533, emit=4.45)
    # The corridor return is not collinear with the wall behind the booths.
    # Local endpoints of the first edge of the lounge in the shared plan.
    # The kit applies the same placement to the whole group as to the gallery.
    tip_x, tip_z = -5.511199, 6.469282
    wall, corner, end = -5.60, 8.40, 12.225  # 5 mm joint with the gallery return
    slope = (wall - tip_x) / (corner - tip_z)
    yaw = atan(slope)
    c, s = cos(yaw), sin(yaw)
    height = 2.70  # The charcoal valance continues above this rail.
    rng = Random(5406)

    def backing(z):
        return wall + min(0, z - corner) * slope

    def veneer(inner, outer, a, b):
        verts, faces, colors = [], [], []
        count = ceil((b - a) / .019)
        for i in range(count + 1):
            z = a + (b - a) * i / count
            x = backing(z)
            x0, x1 = x + inner, x + outer
            points = ((x1, 0, z), (x1, height, z), (x0, height, z), (x0, 0, z))
            verts.extend(points)
            grain = rng.randint(-5, 5)
            colors.extend(0xBC977D + 0x010101 * (grain + rng.randint(-2, 2)) for _ in points)
            if i:
                for j in range(4):
                    p, q = 4 * i + j, 4 * i + (j + 1) % 4
                    faces.append((p - 4, q - 4, q, p))
        n = len(verts)
        faces.extend(((3, 2, 1, 0), (n - 4, n - 3, n - 2, n - 1)))
        k.mesh(oak, verts, faces, colors=colors)

        # The underlying wall stops at the back of the veneer. Project the
        # thickness onto the face normal and trim both square-cut ends to fit.
        angle = atan((backing(b) - backing(a)) / (b - a))
        mid = (a + b) / 2
        x = backing(mid) + (inner + outer) / 2
        rx = (outer - inner) * cos(angle) / 2
        rz = ((b - a) / cos(angle) - (outer - inner) * abs(sin(angle))) / 2
        k.block(x - rx, mid - rz, x + rx, mid + rz, top=height, yaw=angle)

    # Leave a 1 mm joint at the change in direction.
    veneer(.001, .020, corner, end)
    veneer(.001, .020, tip_z + .001, corner - .001)
    veneer(.019, .062, 7.3084, 7.6181)

    # From the aisle the arrow points to screen left (+Z). The opposite
    # corridor-facing light around the corner belongs to x5_corridor.
    # In the 59.24 s view the plate is against the angled return. Use its
    # local tangent and normal for the housing and all of the raised marks.
    y, z = .57, 7.7979
    symbol = -.024

    def mark(depth, dy=0, dz=0):
        return (backing(z) + c * depth + s * dz, y + dy, z - s * depth + c * dz)

    plate_w, plate_h, stroke = .334, .140, .009
    k.box(alloy, mark(.030), (.022, plate_h, plate_w), bevel=.004, rot=(0, yaw, 0))
    k.box(dark, mark(.042), (.003, .129, .323), rot=(0, yaw, 0))
    k.box(green, mark(.044, 0, symbol), (.002, .107, .136), rot=(0, yaw, 0))
    for yy, zz in ((0, .038), (.032, .096), (-.032, .096)):
        k.rod(green, mark(.046, yy, zz), mark(.046, 0, .139), stroke, n=8)
    # The plate projects furthest at the raised arrow, not along the wall.
    rear, front = .019, .046 + stroke
    cx, _, cz = mark((rear + front) / 2)
    half = (front - rear) / 2
    k.block(cx - half, cz - plate_w / 2, cx + half, cz + plate_w / 2,
            bottom=y - plate_h / 2, top=y + plate_h / 2, yaw=yaw)
    k.rod(dark, mark(.044, .032, symbol + .019), mark(.049, .032, symbol + .019), .010, n=10)
    for u, v, a, b in ((.010, .021, -.010, -.008), (-.010, -.008, -.031, -.041),
                       (-.010, -.008, .021, -.035), (.012, .014, .036, .002),
                       (.003, .016, -.027, .011), (-.027, .011, -.039, -.004)):
        k.rod(dark, mark(.047, v, symbol + u), mark(.047, b, symbol + a), .006, n=8)


def build(k):
    ivory = k.mat('Pod ivory enamel', 0xF1EDE2, rough=.39, metal=.12)
    shaded = k.mat('Pod shaded enamel', 0xC5BDAF, rough=.45, metal=.13)
    seal = k.mat('Pod grey seal', 0xABB5B0, rough=.44)
    alloy = k.mat('Pod satin fittings', 0xC1BCB4, rough=.31, metal=.59)
    chrome = k.mat('Pod stool chrome', 0xDEDCD6, rough=.15, metal=.88)
    dark = k.mat('Pod recess', 0x191A1C, rough=.43, metal=.23)
    floor = k.mat('Pod graphite carpet', 0x49433F, rough=.95, texture='carpet')
    grey = k.mat('Pod grey liner', 0x605C55, rough=.92, texture='fabric')
    lit = k.mat('Pod silver liner', 0xB4B7C2, rough=.97, emit=.22, texture='fabric')
    shade = k.mat('Pod silver liner below desk', 0x9696A3, rough=.97, emit=.07, texture='fabric')
    frost = k.mat('Pod opal finish', 0xE4E6E9, rough=.54, emit=.32)
    # At 53–55 s the two panes darken the rear wall more than the furniture,
    # while the outside lever and safety marks remain bright. The reflective
    # coating uses the room's existing environment for view-dependent glints.
    smoked = k.mat('Pod smoky glass', 0x393937, rough=.092, metal=.50, alpha=.688)
    clear = k.mat('Pod clear glass', 0xACCCC5, rough=.078, metal=.30, alpha=.11)
    glass_edge = k.mat('Pod polished edge', 0x63958B, rough=.17, metal=.31)
    wood = k.mat('Pod ply edge', 0xB38053, rough=.55, texture='wood')
    blue = k.mat('Pod periwinkle upholstery', 0x9FAAC5, rough=.78, texture='fabric')
    taupe = k.mat('Pod taupe pad', 0x756959, rough=.79, texture='fabric')
    led = k.mat('Pod diffuser', 0xECF6FF, rough=.32, emit=3.15)
    status = k.mat('Pod cyan indicator', 0x369AFF, rough=.28, emit=1.25)
    red = k.mat('Pod safety ink', 0xAE5543, rough=.57)
    frit = k.mat('Pod ceramic frit', 0xA2A49B, rough=.54)
    printed = k.mat('Pod safety pictograms', 0xFFFFFF, rough=.54)
    box, cyl, rod = k.box, k.cyl, k.rod

    def stool(x, z, base, wide, turn):
        metal, pad = (chrome, blue) if wide else (seal, taupe)
        seat = base + (.424 if wide else .712)

        def local(dx, y, dz):
            return (x + dx * cos(turn) + dz * sin(turn), y,
                    z + dz * cos(turn) - dx * sin(turn))

        def lathe(material, levels):
            rings = [[(x + radius * cos(i*pi/16), y, z - radius * sin(i*pi/16))
                      for i in range(32)] for y, radius in levels]
            _sweep(k, material, rings, caps=True, smooth=True)

        # Revolved bell foot, sleeve and under-seat mount. No stacked coplanar caps.
        lathe(metal, [(base, .19), (base + .004, .195), (base + .01, .194),
                      (base + .016, .189), (base + .034, .11), (base + .051, .057),
                      (base + .066, .04), (base + .084, .032), (base + .219, .032),
                      (base + .224, .03)])
        cyl(metal, (x, (base + .21 + seat - .04) / 2, z), .023, seat - base - .25)
        cyl(metal, (x, seat - .044, z), .038, .034, top=.123)
        if wide:
            rod(dark, local(.045, seat - .04, 0), local(.158, seat - .10, .028), .006)
            box(dark, local(.171, seat - .1, .028), (.053, .017, .028),
                bevel=.007, rot=(0, turn, -.12))
            lathe(metal, [(seat - .036, .108), (seat - .025, .16), (seat - .02, .174)])
            lathe(pad, [(seat - .026, .167), (seat - .021, .182), (seat - .011, .189),
                        (seat + .01, .19), (seat + .016, .185), (seat + .017, .181),
                        (seat + .021, .181), (seat + .027, .176), (seat + .03, .165)])
            _backrest(k, local, seat, pad)
        else:
            # One continuous oval footrest, offset towards the writing shelf.
            rings = []
            for i in range(32):
                t = i * pi / 16
                ring = []
                for j in range(8):
                    phi = j * pi / 4
                    r = .0075 * cos(phi)
                    ring.append(local((.137 + r) * sin(t), base + .274 + .0075 * sin(phi),
                                      .098 - (.098 + r) * cos(t)))
                rings.append(ring)
            _sweep(k, metal, rings, closed=True, smooth=True)
            _swivel_shell(k, local, seat, metal, taupe)

    def worktop(mid, wall, y, length, depth, wide):
        # A deep ply edge is exposed on the two high shelves. Only the projecting
        # corners are rounded, the opposite long edge meets the liner all the way.
        thickness = .023 if wide else .046
        bottom = y - thickness

        def outline(level, inset):
            a, b, r = length / 2 - inset, depth / 2 - inset, (.086 if wide else .042) - inset
            points = _round_rect(a, b, r)
            corners = [(a, b), (-a, b), *points[len(points)//2:]]
            return [(mid + x, level, wall - depth / 2 + z) for x, z in corners]

        corners = outline(y - .005, 0)
        laminate = frost if wide else seal
        _sweep(k, laminate, [outline(y, .002), outline(y - .002, 0), corners])
        _sweep(k, wood, [corners, outline(bottom + .003, 0), outline(bottom, .003)])
        for material, ring, flip in ((laminate, outline(y, .002), True), (wood, outline(bottom, .003), False)):
            k.mesh(material, ring, [(0, i+1, i) if flip else (0, i, i+1) for i in range(1, len(ring)-1)])

        for x in (mid - length * .309, mid + length * .309):
            # The cantilever has a flat wall strap, a shelf strap and a curved web.
            reach = .234 if wide else .176
            height = .344 if wide else .219
            box(ivory, (x, bottom - height / 2, wall - .009), (.044, height, .019), bevel=.005)
            box(ivory, (x, bottom - .009, wall - reach * .64), (.044, .02, reach * 1.28), bevel=.005)
            sections = []
            for j in range(11):
                t = j * pi / 20
                yc = bottom - .013 - reach * (1 - sin(t))
                zc = wall - .015 - reach * (1 - cos(t))
                sections.append([(x + dx, yc - r * sin(t), zc - r * cos(t))
                                 for dx, r in _round_rect(.013, .008, .004, steps=2)])
            _sweep(k, ivory, sections, caps=True, smooth=True)
            rod(alloy, (x, bottom - height + .02, wall - .017),
                (x, bottom - height + .02, wall - .021), .006)
        for dx in ((-.115, .115) if wide else (length * .3,)):
            cyl(alloy, (mid + dx, y + .002, wall - .1), .035, .004)
            if not wide or dx < 0:
                cyl(dark, (mid + dx, y + .005, wall - .1), .022, .003)
        if wide:
            box(ivory, (mid, y - .098, wall - .009), (.172, .082, .02), bevel=.006)
            box(ivory, (mid, y + .097, wall - .006), (.174, .081, .014), bevel=.005)
            for dx in (-.041, .041):
                for offset in (-.011, .011):
                    box(dark, (mid + dx + offset, y - .094, wall - .02), (.004, .014, .003))
            box(red, (mid - length / 2 + .115, y + .002, wall - .066), (.075, .004, .045))

    def decals(pane, z, wide):
        """Screen-printed symbols, as seen on the two doors at 53.94 and 57.85 s."""
        y = 1.50 if wide else 1.45
        ink = 0x80857D if wide else 0xB5B4AB
        label = 0xB6A58B if wide else 0xC6B69B
        warning = 0xA44939
        points, faces, colors = [], [], []

        def band(tint, *rows):
            # Rows are height, left and right, in millimetres from the icon
            # centre. The warning stroke overprints the base layer.
            x = pane + (.0018 if tint == warning else .0009)
            for i, (v, left, right) in enumerate(rows):
                n = len(points)
                points.extend((x, y + v * .001, mid - u * .001) for u in (left, right))
                colors.extend((tint, tint))
                if i:
                    faces.append((n - 2, n - 1, n + 1, n))

        def rect(tint, u, v, w, h):
            band(tint, (v, u, u + w), (v + h, u, u + w))

        for i in range(3):
            mid = z + .137 * (1 - i)
            rect(ink, -44, 48, 88, 4)
            for u in (-44, 41):
                rect(ink, u, -29, 3, 77)
            rect(label, -44, -52, 88, 23)
            # Abstract print marks only. The lettering is not reproduced.
            for u in (-28, -13, 2, 17):
                rect(warning, u, -44, 3, 8)
                rect(warning, u + 4.5, -43, 5, 7)
            if i == 0:
                # Door, lever and a hand pressing against the door leaf.
                rect(ink, -17, -15, 34, 2)
                rect(ink, -17, 29, 34, 2)
                rect(ink, -17, -13, 2, 42)
                rect(ink, 15, -13, 2, 7)
                rect(ink, 15, 5, 2, 24)
                rect(ink, 9, 7, 2.5, 10)
                band(ink, (-6, 15, 30), (-2, 11, 30), (2, 10, 28), (5, 15, 24))
            else:
                if i == 1:
                    # Spoon and two chopsticks.
                    band(ink, (-17, -13, -9), (-15, -14, -8), (7, -13, -9),
                         (11, -18, -4), (20, -20, -2), (27, -17, -5), (30, -13, -9))
                    for u in (6, 15):
                        band(ink, (-17, u, u + 2), (31, u - .5, u + 2.5))
                else:
                    # Shoe with the three fine wavy lines above its heel.
                    band(ink, (-17, -25, 23), (-11, -25, 23), (-7, -23, 23),
                         (-3, -9, 23), (1, 0, 23), (9, 8, 22))
                    for u in (6, 13, 20):
                        band(ink, (14, u, u + 2), (20, u + 1, u + 3),
                             (26, u - 1, u + 1), (33, u + 1, u + 3))
                band(warning, (-21, 26, 30), (36, -30, -26))
        k.mesh(printed, points, faces, colors=colors)

    def door_hardware(pane, y, left, right, wide):
        # The retention patch broadens from the glass edge to the handle boss.
        handle = left - .074
        patch = [(pane + .002, y, handle), (pane + .002, y - .111, left),
                 (pane + .002, y + .111, left)]
        for j in range(13):
            t = pi * j / 12
            patch.append((pane + .002, y + .083 * cos(t), handle - .082 * sin(t)))
        k.mesh(frit if wide else seal, patch,
               [(0, j+1, j) for j in range(1, len(patch)-1)] + [(0, 1, len(patch)-1)])
        for hinge in (.39, 1.936):
            box(ivory, (pane + .019, hinge, right), (.026, .092, .091), bevel=.005)
            cyl(alloy, (pane + .035, hinge, right), .011, .093, n=12)
        reach, offset = .081, .056
        lever_size = (.021, .018, .14)
        for side in (-1, 1):
            box(alloy, (pane + side * .0115, y, handle), (.023, .079, .111), bevel=.009)
            rod(chrome, (pane + side * .023, y, handle), (pane + side * .037, y, handle), .031, n=18)
            rod(alloy, (pane + side * .037, y, handle), (pane + side * .082, y, handle), .013)
            box(alloy, (pane + side * reach, y, handle - offset), lever_size, bevel=.007)
        # Only the pull outside the casing projects into the walking aisle.
        k.block(pane + .016, handle - offset - lever_size[2] / 2,
                pane + reach + lever_size[0] / 2, handle + .0555,
                bottom=y - .0395, top=y + .0395)

    def grille(material, x, y, z, side):
        # Six banks of punched slots on the solid casing. Each dark aperture
        # is a single outward-facing patch so the hidden backs cost no faces.
        vents, faces = [], []
        for row in range(6):
            for col in range(12):
                a, b = x + col * .009, y + row * .052
                start = len(vents)
                vents.extend((a + dx, b + dy * side, z) for dx, dy in (
                    (-.0025, -.017), (.0025, -.017), (.0025, .017), (-.0025, .017)))
                faces.append(tuple(range(start, start + 4)))
        k.mesh(material, vents, faces)

    # The door, wall plate and floor contacts in the outbound and return
    # views put the free-standing row a little away from the wall. Use a
    # single back line and chain the two single booths from the wide one.
    back, wide_z = -5.38, 8.95
    first_z = wide_z + 1.29
    last_z = first_z + 1.08

    def booth(z, width, depth, *, wide=False):
        enamel = ivory if wide else shaded
        half, mid, front = width / 2, back + depth / 2, back + depth
        top, radius = (2.34, .105) if wide else (2.32, .145)
        sill = .046
        low, high, edge = .124, top - (.194 if wide else .109), half - .069
        inner, bead = (.031, .011) if wide else (.068, .019)
        desk_y = .893 if wide else 1.135
        # Include the projecting face of each replaceable side panel.
        skin, skin_offset = .006, .001
        outside = half + skin_offset + skin / 2
        k.block(back, z - outside, front, z + outside, top=top)

        def section(x, inset=0, inside=False):
            a, b, c, r = (low, high, edge, inner) if inside else (sill, top, half, radius)
            return [(x, (a + b) / 2 + dy, z + dz)
                    for dy, dz in _round_rect((b - a) / 2 - inset, c - inset, r - inset, steps=9)]

        # A single hollow, radiused extrusion. The door and back each have one
        # pane, with the double booth's glazed sidelight separated by a stile.
        _sweep(k, enamel, [
            section(back, .008), section(back + .008), section(front - .008),
            section(front, .008), section(front, -.006, True),
            section(front - .006, 0, True), section(back, 0, True)
        ], closed=True)
        pane = front - .016
        # The two smoked panes share one draw call. Emit the rear one first
        # for alpha blending from the aisle. The bevel meets the central pane
        # edge to edge, keeping a single transparent layer across each door.
        for x, mat, inset in ((back + .018, frost if wide else smoked, .009),
                              (pane, clear if wide else smoked, bead)):
            rear = x - (.008 if x == pane else .006)
            lip = section(rear, inset, True)
            _sweep(k, seal, [section(rear, 0, True), section(x + .007, 0, True),
                             section(x + .007, inset - .003, True), section(x + .004, inset, True),
                             lip], closed=True)
            perimeter = section(x, inset + .005, True)
            if x == pane:
                # The polished cut starts on the seal's actual lip. A separate
                # inset leaves a slit most visible straight through the door.
                _sweep(k, glass_edge, [lip, section(x - .001, inset + .001, True), perimeter])
            else:
                _sweep(k, mat, [section(x - .003, inset, True), perimeter])
            k.mesh(mat, perimeter, [(0, j, j + 1) for j in range(1, len(perimeter) - 1)])
        left = z + (.185 if wide else edge - bead)
        door_hardware(pane, 1.137, left, z - edge, wide)
        decals(pane, z - (.226 if wide else 0), wide)
        if wide:
            # The door and fixed sidelight have two aquamarine cut edges
            # separated by a fine gasket, particularly visible on the return.
            box(seal, (pane - .003, (low + high) / 2, left), (.012, high - low - .02, .005))
            for sign in (-1, 1):
                box(glass_edge, (pane - .003, (low + high) / 2, left + sign * .0045),
                    (.008, high - low - .022, .004), bevel=.0008)
            box(seal, (back + .021, (low + high) / 2, z - .09), (.008, high - low, .006))
        carpet_half = edge - (.046 if wide else .108)
        box(floor, (mid, low + .004, z), (depth - .143, .008, 2 * carpet_half))
        # Seat the entire top of each foot against the curved underside.
        # The outer edge meets the radius higher than the middle of the foot.
        inset, foot_width, fillet = .107, .077, .005
        offset = max(0., radius - inset + foot_width / 2)
        rise = radius - sqrt(radius**2 - offset**2)
        foot_height = sill + rise + fillet + .001
        for side in (-1, 1):
            for x in (back + .163, front - .163):
                box(enamel, (x, foot_height / 2, z + side * (half - inset)),
                    (.093, foot_height, foot_width), bevel=fillet)
            # Shallow returns on both edges of the replaceable exterior panel.
            reveal_top, reveal_low = top - .208, .193
            box(seal, (mid, reveal_top, z + side * half), (depth - .106, .005, .002))
            box(enamel, (mid, (reveal_top + reveal_low) / 2, z + side * (half + skin_offset)),
                (depth - .106, reveal_top - reveal_low - .006, skin), bevel=.002)
            bottom, ceiling = low + inner, high - inner
            liner_z = z + side * (edge - .009)
            if wide and side > 0:
                # The worktop screens this part of the wall from the LED strip.
                line = desk_y - .012
                box(shade, (mid, (bottom + line) / 2, liner_z),
                    (depth - .142, line - bottom, .018), bevel=.005)
                bottom = line
            box(lit if wide else grey, (mid, (bottom + ceiling) / 2, liner_z),
                (depth - .142, ceiling - bottom, .018), bevel=.005)
            if wide:
                grille(grey, front - .224, 1.811, z + side * (half + .0055), side)
                grille(dark, front - .235, .283, z + side * (edge - .0195), -side)
                box(led, (mid, high - .007, z + side * (edge - .06)), (depth - .146, .015, .018))
                box(led, (mid + side * (depth / 2 - .082), high - .007, z), (.018, .015, 2 * (edge - .069)))
        for dx in (-.21, .21):
            for j in range(6):
                box(grey, (mid + dx, high - .003, z + .11 + j * .019), (.164, .006, .01))
        cyl(ivory, (mid, high - .011, z - .21), .056, .022)
        cyl(frost, (mid, high - .028, z - .21), .037, .015, top=.043)
        if wide:
            box(dark, (front + .004, 2.218, z), (.013, .089, .917), bevel=.006)
            # Abstract broken scan lines preserve the lit area of the blue
            # matrix panel without copying individual messages.
            verts, faces = [], []
            for row in range(5):
                for col in range(26):
                    y = 2.218 + .010 * (row - 2)
                    p = z + .025 * (col - 12.5)
                    span = .005 + .002 * ((row * 3 + col * 7) % 4)
                    start = len(verts)
                    verts.extend((front + .011, y + dy, p + dz)
                                 for dy, dz in ((-.003, -span), (.003, -span),
                                                (.003, span), (-.003, span)))
                    faces.append(tuple(range(start, start + 4)))
            k.mesh(status, verts, faces)
            worktop(mid, z + edge - .018, desk_y, depth - .196, .416, True)
            # Both low backs face away from the camera on the 57 s return pass.
            stool(mid + .308, z - .14, low + .008, True, 1.12)
            stool(mid - .309, z - .128, low + .008, True, 1.23)
        else:
            worktop(mid - .053, z + edge - .018, desk_y, depth - .299, .317, False)
            stool(mid - .102, z - .118, low + .008, False, .057)

    _corridor_return(k, dark, alloy)
    booth(wide_z, 1.38, 1.547, wide=True)
    booth(first_z, 1.00, 1.065)
    booth(last_z, 1.00, 1.065)

    # The side connector and the floor plate are offset in both directions
    # in the 38.94 / 39.4 s side views and the 53.4 / 53.65 s close-ups.
    jack, side = back + .255, last_z + .50
    box(dark, (jack, .328, side + .008), (.051, .027, .011), bevel=.004)
    box(dark, (jack, .285, side + .010), (.057, .041, .016), bevel=.005)
    rod(alloy, (jack + .013, .285, side + .017), (jack + .013, .285, side + .020), .006)
    sx, sz = back + .330, side + .312
    box(alloy, (sx, .004, sz), (.115, .008, .102), bevel=.002)
    box(ivory, (sx, .009, sz), (.056, .003, .054), bevel=.001)
    box(dark, (sx, .019, sz - .012), (.042, .021, .035), bevel=.006)
    lead = [(jack - .019, .285, side + .015), (jack - .019, .276, side + .052),
            (jack - .016, .195, side + .073), (jack, .137, side + .092),
            (jack + .036, .095, side + .128), (sx - .010, .056, sz - .145),
            (sx - .002, .034, sz - .117), (sx - .004, .011, sz - .088),
            (sx - .012, .013, sz - .060), (sx, .024, sz - .016)]
    for a, b in zip(lead, lead[1:]):
        rod(dark, a, b, .006, n=7)
