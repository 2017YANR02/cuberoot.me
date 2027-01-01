"""406 task chairs, estimated from the entry and desk close-ups in local metres."""

from math import copysign, cos, hypot, pi, radians, sin, sqrt, tau

from x5_desks import support_beams, worktops


# Height, half-width, rear depth, wrap and crown, shared with the draped throw.
_BACK = ((.641, .112, .235, .020, -.008),
         (.647, .134, .234, .022, -.007),
         (.658, .150, .232, .023, -.006),
         (.705, .181, .231, .026, 0),
         (.785, .207, .234, .036, .009),
         (.870, .222, .247, .043, .014),
         (.917, .219, .255, .044, .016),
         (.932, .214, .257, .044, .016),
         (.943, .204, .259, .044, .016),
         (.952, .189, .260, .043, .015),
         (.956, .172, .260, .041, .014))


def _round_rect(n, exponent):
    def power(v):
        return copysign(abs(v) ** exponent, v)

    return [(power(cos(i * tau / n)), power(sin(i * tau / n))) for i in range(n)]


def _strips(count, n, *, closed=False, bands=False):
    """Connect contours whose positive normal points along the sweep."""
    faces = []
    for j in range(count if closed else count - 1):
        a, b = j * n, ((j + 1) % count) * n
        for i in range(n):
            nxt = (i + 1) % n
            faces.append((a + i, a + nxt, b + nxt, b + i))
    if not closed:
        end = (count - 1) * n
        faces.extend((0, i + 1, i) for i in range(1, n - 1))
        if bands:
            # Run triangles across the pad, avoiding a long fan through
            # the shadow transition at the desk edge.
            tip = n // 4
            for i in range(1, n // 2 + 1):
                a, b, c, d = (end + j % n for j in (tip - i, tip - i + 1, tip + i - 1, tip + i))
                if b != c:
                    faces.append((a, b, c))
                if a != d:
                    faces.append((a, c, d))
        else:
            faces.extend((end, end + i, end + i + 1) for i in range(1, n - 1))
    return faces


def _tangent(path, i, closed=False):
    lo = path[i - 1] if closed or i else path[0]
    hi = path[(i + 1) % len(path)] if closed or i + 1 < len(path) else path[i]
    x, y = hi[0] - lo[0], hi[1] - lo[1]
    length = hypot(x, y)
    return x / length, y / length


def _throw(k, at):
    """Soft green ribbed cover over the window-side chair, seen from the door."""
    material = k.mat("Chair sage throw", 0xB6C586, rough=.95, texture="fabric")
    # The fabric spans the tight corner radii at the waist and crown.
    rows = (_BACK[0], *_BACK[2:-3], _BACK[-1])
    shoulder = _BACK[-1][0] - .013
    # At the door end a few folds curl around the exposed side of the back.
    overhang = 3
    columns = 37 + overhang
    verts = []
    for i in range(columns):
        coord = 2 * (i - overhang) / (columns - overhang - 1) - 1
        flap = max(0, 1 - i / overhang)
        curl = .60 * sin(flap * pi / 2) ** 2
        f = max(-1, coord)
        u = .239 * coord

        # Slightly wandering folds are deeper at the freely hanging ends.
        def pleat(y):
            return .5 + .37 * sin(29 * f + 1.7 * sin(9 * y) + f * y) + .13 * cos(43 * f - 8 * y)

        hem = .562 + .020 * sin(5 * f + .6) + .008 * sin(17 * f)
        path = [(hem, .190 - .029 * f * f - .019 * pleat(hem)),
                (.601, .198 - .031 * f * f - .012 * pleat(.601))]
        for y, rx, v, curve, crown in rows:
            side = min(1, (u / rx) ** 2)
            # The rounded rim extends past the mesh at the shoulders and waist.
            slack = (.015 * max(0, 1 - abs(y - shoulder) / .066) * side +
                     .005 * max(0, 1 - abs(y - .657) / .044) * side)
            path.append((y - crown * side, v - curve * side - .019 - .013 * pleat(y) - slack))
        # Wrap the top rail. The inner ply rests on the rounded plastic rim.
        rail_y, front = path[-1]
        radius = .018 + .008 * pleat(_BACK[-1][0])
        for j in range(1, 7):
            a = j * pi / 6
            path.append((rail_y + radius * sin(a), front + (radius + slack * .5) * (1 - cos(a))))
        for y in (.910, .805, .710, .608, .511 + .021 * sin(7 * f + .9)):
            path.append((y, .276 - .036 * f * f + .005 * pleat(y)))
        # Close the return underneath, keeping the narrow hems solid in profile.
        inner = []
        for j, (y, v) in enumerate(path):
            dy, dv = _tangent(path, j)
            inner.append((y - .004 * dv, v + .004 * dy))
        # Roll the 4 mm hems to keep the smoothed normals on the correct side
        # of each ripple. Append the far lip before inserting the near lip.
        for j, extra in ((len(path) - 1, .0015), (0, -.0015)):
            dy, dv = _tangent(path, j)
            y, v = path[j]
            end = len(path) if j else 0
            for ply, inset in ((path, .001), (inner, .003)):
                ply.insert(end, (y + extra * dy - inset * dv, v + extra * dv + inset * dy))
        for y, v in path + inner[::-1]:
            edge = u + f ** 6 * (.004 * sin(13 * y + 10 * f) - .007 * f * max(0, (y - .858) / .115))
            v += curl * (.246 - v)
            y += .014 * (1 - f * f) * max(0, (y - .88) / .1)
            verts.append(at(edge, y - .020 * flap, v))
    n = 2 * len(path)
    # Both sides of each fold need the same diagonal. Independently tessellated
    # quads can push the inner nap through the outer face at the rippled hem.
    faces = []
    for i in range(columns - 1):
        for j in range(n):
            a, b = i * n + j, i * n + (j + 1) % n
            if j < n // 2:
                faces.extend(((a, b, b + n), (a, b + n, a + n)))
            else:
                faces.extend(((a, b, a + n), (b, b + n, a + n)))
    offset = (columns - 1) * n
    for j in range(len(path) - 1):
        face = (j, n - 1 - j, n - 2 - j, j + 1)
        faces.extend((face, tuple(offset + i for i in reversed(face))))
    k.mesh(material, verts, faces, smooth=True)
    return max(p[0] for p in verts), max(p[1] for p in verts)


def _pad_shadow():
    """Cosine-weighted sky visibility over the armrests, in room-local metres."""
    # The armrests pass just below the longitudinal rails. Share the exact
    # desk geometry so the shadow tracks the apron when its profile changes.
    # The ledge at 865 mm is the only shelf within the sample radius.
    boxes = [(-2.6985, 2.6985, .0525, .2425, .829, .865)]
    boxes.extend(worktops())
    boxes.extend(support_beams())

    # Sample a disk with a golden-angle spiral and lift it to the hemisphere.
    radius, count = .58, 128
    rays = []
    angle = pi * (3 - sqrt(5))
    for i in range(count):
        rr = (i + .5) / count
        a = (i + .5) * angle
        u, v = sqrt(rr) * cos(a), sqrt(rr) * sin(a)
        rays.append((u, v, rr, 1 / u, 1 / v, 1 / sqrt(1 - rr)))

    def shade(point):
        x, y, z = point
        near = [(a - x, b - x, c - z, d - z, e - y, f - y) for a, b, c, d, e, f in boxes
                if a - radius < x < b + radius and c - radius < z < d + radius]
        # Circular east column beside the chair with the green throw.
        dx, dz = 2.494 - x, .552 - z
        by_column = hypot(dx, dz) < radius + .328
        visible = 0
        for u, v, rr, ix, iz, iy in rays:
            if by_column:
                t = max(0, min(radius, (dx * u + dz * v) / rr))
                if (dx - t * u) ** 2 + (dz - t * v) ** 2 < .328 ** 2:
                    continue
            # A ray hits a tube or slab when all three intervals overlap.
            for a, b, c, d, e, f in near:
                x0, x1 = (a * ix, b * ix) if ix > 0 else (b * ix, a * ix)
                z0, z1 = (c * iz, d * iz) if iz > 0 else (d * iz, c * iz)
                if max(x0, z0, e * iy) <= min(x1, z1, f * iy, radius):
                    break
            else:
                visible += 1
        # The desk-facing end is nearly black in the close-up. Keep the
        # reflected strip on the open end separate from the diffuse falloff.
        value = round(5 + 36 * (visible / count) ** 2)
        return value * 0x010101 + 2

    return shade


def chair_builder(k, shade_pad=None):
    """Shared X5 mesh chair. Only 406 uses its worktop-specific armrest shading."""
    frame = k.mat("Chair underframe", 0x191A1C, rough=.64)
    rim_finish = k.mat("Chair graphite nylon", 0x2C2D2F, rough=.56)
    rib = k.mat("Chair moulded spine", 0x252629, rough=.55)
    weave = k.mat("Chair tension mesh", 0x28292C, rough=.8, alpha=.92, texture="mesh")
    lumbar = k.mat("Chair lumbar mesh", 0x262729, rough=.77, alpha=.94, texture="mesh")
    cloth = k.mat("Chair seat fabric", 0x151516, rough=.94, texture="fabric")
    pads = k.mat("Chair arm pads", 0x252527, rough=.48)
    rubber = k.mat("Chair caster tread", 0x151619, rough=.86)
    steel = k.mat("Chair piston", 0x94989C, rough=.28, metal=.87)

    def chair(x, z, degrees, phase, *, aisle=False, covered=False, recline=0, back_drop=0):
        # Local +Z is the rear of the seat. The caster base swivels independently.
        yaw = radians(degrees)
        c, s = cos(yaw), sin(yaw)

        def at(u, height, v):
            return x + c * u + s * v, height, z - s * u + c * v

        def loft(material, layers, n=16, exponent=.52, shade=None, dyes=None):
            # Shift each section independently to form the waterfall seat and arms.
            profile = _round_rect(n, exponent)
            verts = [at(cx + a * rx, y, cz - b * rz)
                     for cx, y, cz, rx, rz in layers for a, b in profile]
            colours = None
            if shade:
                # Only sample the top rim. The skirt shares the pad's shadow.
                colours = [shade(p) for p in verts[-n:]] * len(layers)
            elif dyes:
                colours = [colour for colour in dyes for _ in profile]
            faces = _strips(len(layers), n, bands=shade is not None)
            k.mesh(material, verts, faces, smooth=True, colors=colours)

        def beam(material, path, turn=0):
            # Variable-width sections follow a bend from the mechanism to the back.
            ct, st = cos(turn), sin(turn)
            verts = []
            profile = _round_rect(8, .47)
            for i, (y, v, width, depth) in enumerate(path):
                dy, dv = _tangent(path, i)
                for a, b in profile:
                    u, d = a * width, v - dy * b * depth
                    verts.append(at(ct * u + st * d, y + dv * b * depth, ct * d - st * u))
            k.mesh(material, verts, _strips(len(path), len(profile)), smooth=True)

        # Five tapered spokes, paired tyres and offset swivel forks.
        # Keep the exposed aisle wheels round even in a low close-up. Each
        # side count is divisible by four for contact with the floor.
        tread_steps = 12 if aisle else 8
        # Roll the exposed ends down over the swivel neck. Keep the same
        # caster centres and swept radius for both the room and its proxy.
        spoke = ((.120, .018, .031, .022), (.115, .093, .026, .019),
                 (.088, .258, .017, .012), (.080, .288, .015, .011))
        if aisle:
            spoke += ((.076, .295, .011, .007),)
        for i, toe in enumerate((18, -30, 7, -12, 26)):
            angle = radians(phase + 36 + 72 * i)
            beam(rib, spoke, angle)
            u, v = .283 * sin(angle), .283 * cos(angle)
            wheel = angle + radians(toe)
            wx, wz = u + .014 * sin(wheel), v + .014 * cos(wheel)
            axle = (pi / 2, yaw + wheel + pi / 2, 0)
            k.cyl(frame, at(u, .065, v), .011, .038, n=8, top=.015)
            k.rod(rib, at(u, .054, v), at(wx, .026, wz), .010, n=6)
            k.cyl(rib, at(wx, .026, wz), .011, .043, n=8, rot=axle)
            for offset in (-.012, .012):
                center = at(wx + offset * cos(wheel), .026, wz - offset * sin(wheel))
                k.cyl(rubber, center, .026, .015, n=tread_steps, rot=axle)

        # Cylinder casing, sliding stem, tilt housing and height paddle.
        k.cyl(frame, at(0, .118, 0), .054, .069, n=12, top=.044)
        k.cyl(frame, at(0, .184, 0), .033, .088, n=10, top=.031)
        k.cyl(rib, at(0, .236, 0), .029, .048, n=10, top=.026)
        k.cyl(frame, at(0, .260, 0), .027, .009, n=8)
        k.cyl(rubber, at(0, .265, 0), .020, .005, n=8)
        k.cyl(steel, at(0, .292, 0), .015, .058, n=12)
        k.cyl(frame, at(0, .310, 0), .029, .020, n=10, top=.036)
        k.box(frame, at(0, .347, .016), (.166, .068, .218), rot=(0, yaw, 0))
        k.rod(frame, at(.064, .343, .028), at(.214, .316, -.025), .006, n=8)
        k.box(rib, at(.220, .317, -.039), (.045, .015, .069), rot=(0, yaw + .28, 0))

        # Separate structural pan and soft, slightly dished front edge.
        loft(frame, ((0, .366, -.005, .154, .149), (0, .380, -.008, .211, .198),
                     (0, .405, -.009, .223, .211)), n=20)
        # The fabric rolls into a dark return below the desk. Shorten the
        # nose by 10 mm without shifting the seam at the base of the back.
        loft(cloth, ((0, .391, -.012, .215, .205), (0, .406, -.009, .236, .220),
                     (0, .439, -.010, .241, .224), (0, .459, -.005, .232, .207),
                     (0, .469, .003, .193, .180), (0, .465, .018, .126, .102)),
             n=28 if recline else 24, exponent=.60,
             dyes=(0x0A0A0B, 0x080809, 0x070708, 0x0E0E0F, 0x151516, 0x151516))

        for side in (-1, 1):
            arm = .271 * side
            loft(frame, ((side * .200, .376, .044, .044, .045),
                         (side * .250, .390, .044, .037, .045),
                         (arm, .442, .039, .018, .038),
                         (arm, .565, .033, .015, .032)), n=8)
            loft(rib, ((arm, .559, .033, .013, .029),
                       (arm, .609, .012, .013, .029),
                       (arm, .618, -.005, .028, .089)), n=8)
            loft(pads, ((arm, .611, -.020, .030, .114),
                        (arm, .619, -.020, .039, .127),
                        (arm, .636, -.020, .039, .128),
                        (arm, .640, -.020, .035, .123)),
                 n=24 if recline else 20, exponent=.52, shade=shade_pad)

        # The narrow bridge and lower lumbar hoop are visible from the doorway.
        beam(rib, ((.352, .079, .048, .021), (.350, .187, .044, .020),
                   (.375, .232, .039, .018), (.437, .255, .033, .018),
                   (.530, .257, .029, .015), (.610, .250, .039, .014),
                   (.637, .246, .070, .011)))

        # The upper back pivots at the end of the lumbar bridge.
        ca, sa = cos(radians(recline)), sin(radians(recline))

        def tilted(u, y, v):
            dy, dv = y - .637, v - .235
            return at(u, .637 + ca * dy - sa * dv, .235 + sa * dy + ca * dv)

        def back(material, rows, width, *, upper=False):
            place = tilted if upper and recline else at
            # Kit supplies two-sided materials. One layer avoids a second alpha
            # pass over the same weave when a bright desk is visible behind it.
            # Eight spans limit the crown's front-to-back error to 0.7 mm.
            n = 9 if upper else 7
            points = []
            for y, rx, v, curve, crown in rows:
                if upper and back_drop:
                    # The workstation's shorter upper hoop shares the same
                    # lumbar pivot, seat height and armrests as its neighbours.
                    y -= back_drop * (y - rows[0][0]) / (rows[-1][0] - rows[0][0])
                for i in range(n):
                    u = 2 * i / (n - 1) - 1
                    points.append((rx * u, y - crown * u * u, v - curve * u * u))
            end = len(points) - n
            faces = [(i, i + 1, i + n + 1, i + n)
                     for i in range(end) if i % n != n - 1]
            k.mesh(material, [place(*p) for p in points], faces, smooth=True)

            rim = (points[:n] + points[2 * n - 1:end:n] +
                   points[end:][::-1] + points[end - n:0:-n])
            # A narrow recessed join separates the satin front lip from
            # the round rear moulding at 0.0–0.8 s. Keep the proxy's 10/8
            # section samples and tint the groove directly on the contour.
            profile = ((.89, -.03), (1, .06), (.79, .79), (0, 1),
                       (-.76, .76), (-1, 0), (-.76, -.76), (0, -1),
                       (.87, -.78), (1, -.12)) if upper else _round_rect(8, .76)
            dye = (0x080809, 0x38393B, 0x313234, 0x252628, 0x1B1C1E,
                   0x17181B, 0x1B1C1E, 0x242527, 0x313234, 0x343537) if upper else (0x242528,) * 8
            verts = []
            for i, (u, y, v) in enumerate(rim):
                du, dy = _tangent(rim, i, closed=True)
                for a, b in profile:
                    verts.append(place(u + dy * width * a, y - du * width * a, v + .013 * b))
            # Here the section's normal points opposite the direction around the rim.
            faces = _strips(len(rim), len(profile), closed=True)
            k.mesh(rim_finish, verts, [f[::-1] for f in faces], smooth=True, colors=dye * len(rim))
            return max(p[0] for p in verts), max(p[1] for p in verts)

        back(lumbar, ((.466, .111, .235, .027, -.006),
                      (.471, .136, .235, .029, -.006),
                      (.483, .155, .234, .032, -.005),
                      (.522, .184, .229, .036, 0),
                      (.574, .179, .226, .036, 0),
                      (.594, .168, .229, .032, .002),
                      (.607, .149, .231, .026, .004),
                      (.616, .103, .235, .019, .005)), .014)
        right, height = back(weave, _BACK, .012, upper=True)
        if covered:
            right, height = _throw(k, at)
        right = max(right, x + .275)
        if recline:
            # The reclined shoulder curves away from the approach. Match its
            # door-side contour so the camera can stand beside the armrest.
            start = z - .322
            for end, reach in ((.115, right - x), (.155, .300), (.210, .285),
                               (.225, .275), (.322, .135)):
                k.block(x - .275, start, x + reach, z + end, top=height)
                start = z + end
        else:
            k.block(x - .275, z - .322, right, z + .322, top=height)

    return chair


def build(k):
    chair = chair_builder(k, _pad_shadow())
    # Follow x = .085 from the door, turn left at z = 1.67 for the workstation,
    # or cross at z = 1.61 and follow x = .245 between the backs to the window.
    chair(-.445, 1.050, 93.5, 0, aisle=True, recline=8, back_drop=.022)
    chair(-.632, 2.288, 87, -5, aisle=True)
    chair(-1.892, .963, -86, 6)
    chair(-1.872, 2.106, -95, -9)
    chair(.915, 1.123, -91, 1, aisle=True)
    chair(.739, 2.198, -102, 12, aisle=True)
    chair(1.807, 1.080, 90, -1, covered=True)
    chair(1.789, 2.212, 90, 0)
