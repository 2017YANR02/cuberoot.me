"""X5 406 shared lounge ceiling, in local Y-up metres.

The entry at 5–7 s, pantry at 10.45 s and return at 39–41 s show the rafts,
staggered pendant rows and exposed services. Spacing and drops are estimates.
"""

from math import atan2, cos, hypot, pi, radians, sin, tan

if __package__:
    from .x5_plan import PLAN, scale, transform, yaw
    from .x5_plants import _CENTRE_COLUMN, _REAR_COLUMN
else:
    from x5_plan import PLAN, scale, transform, yaw
    from x5_plants import _CENTRE_COLUMN, _REAR_COLUMN


# The rafts follow the inner pendants. Their cross joints remain almost
# perpendicular to the gallery, as seen at 7.34, 7.66 and 9.55 seconds.
_SKEW = tan(radians(-4.3))
_TOP = 3.541
_PIN = 3.545
# The line across the front column is visible on both passes (6.65–7.68
# and 39.22–40.06). Set all face-mounted hardware from that same height.
_FELT = 2.750


def _offset(z):
    return _SKEW * (z - _CENTRE_COLUMN[1])


def _point(part, x, z):
    px, _, pz = transform(part, x, 0, z)
    return px, pz


def _deck(k, material, outline, height):
    """Cover the lounge above the independent 3.54 m cabinet closures."""
    # Match the floor's paired loops for the lightweight geometry reader.
    n = len(outline)
    verts = [(x, y, z) for y in (height - 0.002, _TOP) for x, z in outline]
    faces = [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, j + n, i + n))
    k.mesh(material, verts, faces)


def _edge(k, material, path, outside, inside, low, high, *, start_cut=None, end_cut=None):
    """Mitred fascia with optional XZ directions for the two end cuts."""
    normals = []
    for (x, z), (u, v) in zip(path, path[1:]):
        length = hypot(u - x, v - z)
        normals.append(((z - v) / length, (u - x) / length))
    verts, faces = [], []
    for i, (x, z) in enumerate(path):
        a, b = normals[max(0, i - 1)]
        c, d = normals[min(i, len(normals) - 1)]
        cut = start_cut if i == 0 else end_cut if i == len(normals) else None
        # Project the section onto the adjacent face when the next piece
        # has a different depth. Positive offsets stay left of the path.
        u, v = cut if cut is not None else (a + c, b + d)
        scale = 1 / (a * u + b * v)
        for depth, y in ((outside, low), (outside, high), (inside, high), (inside, low)):
            verts.append((x + u * scale * depth, y, z + v * scale * depth))
        if i:
            start = 4 * (i - 1)
            for j in range(4):
                u, v = start + j, start + (j + 1) % 4
                faces.append((u, v, v + 4, u + 4))
    last = len(verts) - 4
    faces.extend(((0, 3, 2, 1), tuple(range(last, last + 4))))
    k.mesh(material, verts, faces)


def _raft(k, felt, backing, suspension, left, right, near, far):
    """Flat felt island with rounded plan corners and a narrow eased edge."""
    z, depth = (near + far) / 2, far - near
    radius = 0.145
    corners = (
        (right - radius, far - radius),
        (left + radius, far - radius),
        (left + radius, near + radius),
        (right - radius, near + radius),
    )

    def skin(material, levels):
        # Wind the XZ perimeter toward -Y. Keep the broad bottom face flat.
        vertices = []
        for y, r in levels:
            for corner, (cx, cz) in enumerate(corners):
                for step in range(5):
                    angle = (corner + step / 4) * pi / 2
                    vertices.append((cx + r * cos(angle), y, cz + r * sin(angle)))
        count = len(vertices) // len(levels)
        bottom = len(vertices)
        last = bottom - count
        mid = (left + right) / 2
        vertices.extend(((mid, levels[0][0], z), (mid, levels[-1][0], z)))
        faces = []
        for i in range(count):
            j = (i + 1) % count
            faces.append((bottom, i, j))
            faces.append((bottom + 1, last + j, last + i))
            for base in range(0, last, count):
                faces.append((base + i, base + count + i, base + count + j, base + j))
        k.mesh(material, [(x + _offset(z), y, z) for x, y, z in vertices], faces)

    # At the entrance the far edge of a thick, single-colour panel hides
    # the reveal. An 8 mm face exposes the shadow line in the far bays.
    skin(felt, ((_FELT, radius - 0.005), (_FELT + 0.004, radius), (_FELT + 0.008, radius)))
    skin(backing, ((_FELT + 0.007, radius - 0.012), (_FELT + 0.040, radius - 0.012)))

    inset = min(0.30, (right - left) * 0.28)
    # The gallery duct crosses the last bays. Place the straps clear of
    # its adjacent pipe. End the supported hangers at the duct underside.
    axis = yaw('gallery')
    pipe_x, pipe_z = _point('gallery', -3.10, 0)

    def lateral(px, pz):
        return (px - pipe_x) * cos(axis) - (pz - pipe_z) * sin(axis)

    pins = (z - depth * 0.32, z + depth * 0.32)
    for x in (left + inset, right - inset):
        if any(abs(lateral(x + _offset(pz), pz)) < 0.07 for pz in pins):
            x += 0.17
        k.box(suspension, (x + _offset(z), _FELT + 0.049, z),
              (0.029, 0.020, (depth - 0.26) * hypot(1, _SKEW)), rot=(0, atan2(_SKEW, 1), 0))
        for pz in pins:
            px = x + _offset(pz)
            top = 3.390 if lateral(px, pz) < -0.21 else _PIN
            k.rod(suspension, (px, _FELT + 0.054, pz), (px, top, pz), 0.004, n=6)


def _diffuser(k, case, shadow, enamel, hanger, x, z):
    """Square air outlet with a dark throat behind the folded louvers."""
    k.box(case, (x, 3.426, z), (0.32, 0.24, 0.32))
    k.box(shadow, (x, 3.302, z), (0.36, 0.02, 0.36))
    for side in (-1, 1):
        k.box(hanger, (x, 3.316, z + side * 0.145), (0.354, 0.013, 0.025))
        for dx in (-0.172, 0.172):
            pin = z + side * 0.145
            k.rod(hanger, (x + dx, 3.312, pin), (x + dx, _PIN, pin), 0.005, n=6)
    for r in (0.196, 0.153, 0.110, 0.067):
        profile = ((r, 3.296), (r, 3.269), (r - 0.010, 3.269), (r - 0.031, 3.296))
        verts = [(x + a * radius, height, z + b * radius)
                 for radius, height in profile
                 for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
        faces = []
        for base in range(0, 16, 4):
            next_base = (base + 4) % 16
            for i in range(4):
                j = (i + 1) % 4
                faces.append((base + i, base + j, next_base + j, next_base + i))
        k.mesh(enamel, verts, faces)
    k.box(enamel, (x, 3.276, z), (0.068, 0.036, 0.068))


def _track(k, fittings, start, end, spacing, stations):
    """Place clamps on the actual rail axis, including the angled pantry run."""
    rail, steel, shade, rim, opal = fittings
    x, z = start
    dx, dz = end[0] - x, end[1] - z
    length = hypot(dx, dz)
    rotation = (0, atan2(dx, dz), 0)
    # Crossbars sit between the side channels. Offset their faces at the joints.
    longitudinal = abs(dz) > abs(dx)
    center_y, height = (3.307, 0.038) if longitudinal else (3.309, 0.035)
    k.box(rail, (x + dx / 2, center_y, z + dz / 2), (0.041, height, length), rot=rotation)
    if spacing is not None:
        # Start transverse hangers beyond the duct and its adjacent pipe.
        first = 0.21 if longitudinal else 1.48
        span = length - first - 0.21
        count = max(1, round(span / spacing))
        for i in range(count + 1):
            t = (first + i * span / count) / length
            px, pz = x + dx * t, z + dz * t
            k.rod(steel, (px, 3.320, pz), (px, _PIN, pz), 0.005, n=6)
    for (px, pz), bottom in stations:
        k.box(rail, (px, 3.276, pz), (0.062, 0.033, 0.091), rot=rotation)
        k.rod(steel, (px, bottom + 0.140, pz), (px, 3.265, pz), 0.004, n=6)
        k.cyl(rail, (px, bottom + 0.140, pz), 0.022, 0.014, n=10)
        k.cyl(shade, (px, bottom + 0.077, pz), 0.058, 0.118, top=0.057, n=18)
        k.cyl(rim, (px, bottom + 0.011, pz), 0.0595, 0.018, n=18)
        k.cyl(opal, (px, bottom + 0.002, pz), 0.053, 0.004, n=18)


def _entry_lights(k, fittings, pale, diffuser):
    """The two dark shades stand in front of the brighter track at 52 s."""
    rail, steel = fittings[:2]
    x, z = _point('gallery', -4.32, 7.99)
    # Matched on both return passes. Keep these distinct from the eight
    # discs in the corridor, which sit behind them at z=5.697.
    _track(k, fittings, (x + 0.020, z), (0.46, z), 2.05,
           [((-1.65, z), 2.64), ((0.17, z), 2.64)])
    for x, pz in ((-2.19, 7.18), (-0.36, 7.14)):
        k.rod(steel, (x, 2.878, pz), (x, _PIN, pz), 0.008, n=8)
        k.cyl(rail, (x, 2.871, pz), 0.067, 0.041, n=16)
        k.cyl(rail, (x, 2.797, pz), 0.183, 0.124, top=0.094, n=24)
        k.cyl(rail, (x, 2.725, pz), 0.186, 0.021, n=24)
        k.cyl(diffuser, (x, 2.713, pz), 0.167, 0.008, n=24)
    # A short pale housing is suspended between the two small pendants.
    k.rod(steel, (-0.91, 2.758, z), (-0.91, 3.303, z), 0.012, n=8)
    k.box(pale, (-0.91, 2.726, z), (0.203, 0.082, 0.167), bevel=0.009)
    k.box(steel, (-0.91, 2.685, z), (0.170, 0.009, 0.138))


def _dome(k, pale, rail, hanger, glass, x, y, z, drop, *, top=_PIN):
    """A hanging housing. The smoked lens starts just below the rim."""
    k.rod(hanger, (x, y + 0.069, z), (x, top, z), 0.010, n=8)
    k.cyl(hanger, (x, y + 0.067, z), 0.021, 0.022, n=12)
    k.cyl(pale, (x, y + 0.031, z), 0.064, 0.058, n=20, top=0.058)
    k.cyl(rail, (x, y, z), 0.065, 0.012, n=20)
    k.ell(glass, (x, y - 0.006, z), (0.056, drop, 0.056), n=16)


def _hardware(k):
    rail = k.mat('Lounge black track', 0x171A1E, rough=0.45, metal=0.42)
    steel = k.mat('Lounge hanger wire', 0x65666A, rough=0.42, metal=0.63)
    return rail, steel


def exit_sign(k, x, y, z, *, wall=False):
    """Use one illuminated face for the pantry blades and the rear lintel."""
    rail, steel = _hardware(k)
    green = k.mat('Gallery exit LED', 0x00C533, emit=.72)
    # At 16 s the front can still be seen from the recess side. The
    # suspended blades follow the joinery. Rear coordinates are local to
    # that wall, facing -Z with the lit arrow pointing along +X.
    angle = -pi / 2 if wall else yaw('pantry')
    c, s = cos(angle), sin(angle)
    rotation = (0, angle, 0)

    def point(depth, height, along):
        if wall:
            return x + along, y + height, z + depth
        return x + c * depth + s * along, y + height, z - s * depth + c * along

    k.box(rail, (x, y, z), (0.031, 0.164, 0.372), bevel=0.004, rot=rotation)
    for side in (-1, 1):
        k.box(steel, point(0, 0, side * 0.184), (0.032, 0.158, 0.006), rot=rotation)
        if not wall:
            px, py, pz = point(0, 0.080, side * 0.145)
            k.rod(steel, (px, py, pz), (px, _PIN, pz), 0.0035, n=6)
    k.box(green, point(-0.016, 0, 0), (0.004, 0.130, 0.121), rot=rotation)

    def stroke(material, a, b, r=0.006):
        k.rod(material, point(-0.022, a[1], a[0]), point(-0.022, b[1], b[0]), r, n=6)

    k.ell(rail, point(-0.020, 0.039, 0.012), (0.005, 0.011, 0.011), n=8, rot=rotation)
    stroke(rail, (0.006, 0.022), (-0.009, -0.009), 0.011)
    for a, b in (
        ((0.006, 0.021), (0.029, 0.001)), ((0.005, 0.020), (-0.029, 0.015)),
        ((-0.008, -0.009), (-0.037, -0.044)), ((-0.008, -0.009), (0.016, -0.021)),
        ((0.016, -0.021), (0.022, -0.052)),
    ):
        stroke(rail, a, b)
    for side, material in ((-1, steel), (1, green)):
        tip = (side * 0.154, 0)
        stroke(material, (side * 0.080, 0), tip, 0.009)
        for h in (-0.024, 0.024):
            stroke(material, (side * 0.129, h), tip, 0.009)


def _services(k, duct, steel, rail, fascia):
    """The air supply and its brackets follow the gallery wall."""
    def west(x, y, z):
        return transform('gallery', x, y, z)

    def box(material, point, size):
        k.box(material, west(*point), size, rot=(0, yaw('gallery'), 0))

    near, far = 7.23, 21.95
    mid, length = (near + far) / 2, far - near
    box(duct, (-4.08, 3.455, mid), (1.54, 0.139, length))
    for x in (-4.82, -3.34):
        box(steel, (x, 3.385, mid), (0.022, 0.021, length - 0.01))
    # Offset the inner run at the rear pillar, keeping the pipe and the
    # nearest hanger out of the column's 60 mm clearance envelope.
    k.rod(fascia, west(-5.065, 3.425, near), west(-5.065, 3.425, far), 0.052, n=12)
    path = [(-3.10, near), (-3.10, 17.48), (-2.42, 17.92),
            (-2.42, 18.82), (-3.10, 19.28), (-3.10, far)]
    for (x, z), (u, v) in zip(path, path[1:]):
        k.rod(fascia, west(x, 3.425, z), west(u, 3.425, v), 0.052, n=12)
    for x, z in path[1:-1]:
        k.ell(fascia, west(x, 3.425, z), (0.052, 0.052, 0.052), n=10)
    for i in range(12):
        z = 7.61 + 1.27 * i
        for offset in (-0.039, 0.039):
            box(rail, (-4.08, 3.362, z + offset), (1.76, 0.026, 0.016))
        # The 4F sign uses the same transformed rail centre as these pins.
        pin = z + 0.039
        k.rod(steel, west(-4.32, 3.320, pin), west(-4.32, 3.356, pin), 0.005, n=6)
        for x in (-4.91, -3.25):
            box(steel, (x, 3.449, z), (0.017, 0.192, 0.108))
        hanger = {8: (-2.42, 18.10), 9: (-2.42, 18.63)}.get(i, (-3.10, z))
        for x, pz in ((-5.065, z), hanger):
            k.rod(steel, west(x, 3.425, pz - 0.011), west(x, 3.425, pz + 0.011), 0.058, n=12)
            box(steel, (x, 3.504, pz), (0.017, 0.082, 0.018))

    def east(z):
        return transform('pantry_rail', 4.205, 3.425, z)

    k.rod(fascia, east(8.46), east(13.58), 0.052, n=12)
    for i in range(5):
        z = 8.52 + 1.25 * i
        k.rod(steel, east(z - 0.011), east(z + 0.011), 0.058, n=12)
        k.box(steel, transform('pantry_rail', 4.205, 3.504, z), (0.017, 0.082, 0.018))


def build(k):
    # The web lights reach vertical surfaces even above the pendants.
    # Keep the fascia darker than the service duct at both approaches.
    deck = k.mat('Lounge exposed soffit', 0x544C49, rough=0.89, emit=0.21)
    fascia = k.mat('Lounge charcoal valance', 0x393736, rough=0.71, emit=0.075)
    rail, steel = _hardware(k)
    duct = k.mat('Lounge grey duct', 0x98928B, rough=0.63, metal=0.22, emit=0.07)

    # Through the entrance the phone side reads slightly darker than the
    # warm return from the oak joinery. Keep the same weave across both.
    def panel_finish(name, fill):
        return k.mat(name, 0xE8CBB5, rough=0.94, emit=fill, texture='fabric')

    felt = panel_finish('Lounge warm acoustic felt', 0.15)
    shaded = panel_finish('Lounge acoustic felt in shade', 0.13)
    lit = panel_finish('Lounge acoustic felt near joinery', 0.174)
    shell = k.mat('Lounge pendant ivory', 0xB8B5B4, rough=0.49, metal=0.12)
    shade = k.mat('Lounge shaded enamel', 0x74716B, rough=0.49, metal=0.12)
    trim = k.mat('Lounge amber diffuser lip', 0xFFDA99, rough=0.47, emit=1.35)
    lens = k.mat('Lounge opal diffuser', 0xFFF4DF, rough=0.31, emit=26.0)

    plan = PLAN
    lounge = plan['lounge']
    loop = lounge['loop']
    _deck(k, deck, loop, lounge['ceiling'])

    # The low hall ends at the irregular opening. The 407 wall between
    # the two approaches already extends to the structural ceiling.
    corridor, east_hall = plan['corridor'], plan['east']
    west_seam = [p for p in loop if p in corridor['loop']]
    east_seam = [p for p in loop if p in east_hall['loop']]
    # The gallery is 412 mm deep. Carry the narrower 150 mm return
    # around the corner above the stepped opening, sharing its cut below.
    gallery = [_point('gallery', -5.60, 22.36), loop[0]]
    joint_cut = gallery[0][1] - gallery[1][1], gallery[1][0] - gallery[0][0]
    hall_cut = west_seam[1][0] - west_seam[0][0], west_seam[1][1] - west_seam[0][1]
    _edge(k, fascia, [loop[0], *west_seam], 0, 0.150, corridor['ceiling'], _TOP,
          start_cut=joint_cut)
    _edge(k, fascia, east_seam[:-1], 0, 0.150, east_hall['ceiling'], _TOP)
    # The tall closure starts 3 mm behind the leading face of the jamb.
    reveal = 0.0025
    _edge(k, fascia, east_seam[-2:], 0, reveal, east_hall['ceiling'], _TOP)

    # Return the valance across the step between coolers and timber nooks.
    jamb = _point('pantry', 4.435, 8.402 + reveal)
    tail = _point('nooks', 5.875, 21.65)
    # Carry the band around the outside of the casing at both returns.
    joint, end = 13.699 + 0.085, 21.65 + 0.085
    wood = [jamb, _point('pantry', 4.435, joint),
            _point('nooks', 4.435, joint), _point('nooks', 4.435, end),
            _point('nooks', 5.875, end)]
    f = scale('pantry')
    _edge(k, fascia, wood, -0.085*f, 0.015*f, 2.939*f, 3.356)
    _edge(k, deck, wood, -0.085*f, -0.069*f, 3.356, _TOP)
    _edge(k, rail, wood, 0.0115*f, 0.0345*f, 3.3275, 3.3585)
    for part, stations in [('pantry', (8.95, 10.89, 12.83)), ('nooks', (14.5, 16.5, 18.5, 20.5))]:
        for z in stations:
            k.box(fascia, transform(part, 4.472, 3.448/f, z),
                  (0.040*f, 0.194, 0.058*f), rot=(0, yaw(part), 0))

    # Stop before the rounded reveal so the diagonal air grille stays open.
    passage = plan['rear']['loop'][1]
    start = min(range(len(loop)), key=lambda i: hypot(loop[i][0] - tail[0], loop[i][1] - tail[1]))
    _edge(k, fascia, loop[start:loop.index(passage)], 0, 0.15, 3.035, _TOP)
    # The gallery and the oak veneer above the pods share one horizontal
    # joint. Step down to that line only on the western wall and return.
    _edge(k, fascia, gallery, 0, 0.412, 2.70, _TOP)
    _edge(k, fascia, loop[:2], 0, 0.150, 2.70, corridor['ceiling'],
          start_cut=joint_cut, end_cut=hall_cut)

    _services(k, duct, steel, rail, fascia)
    _diffuser(k, duct, rail, shell, steel, 2.90, 14.43)

    # At 7.3 s the joint meets the front of the column. Express the two
    # column centres in the panel frame before shearing each longitudinal
    # edge. The vertical hangers then stay aligned with the rails.
    column_x, column_z, radius = _CENTRE_COLUMN
    clearance = (radius + 0.06) * hypot(1, _SKEW)
    front = column_z - clearance
    left_edge, right_edge = column_x - clearance, column_x + clearance
    rear_x, rear_z, radius = _REAR_COLUMN
    rear_x -= _offset(rear_z)
    rear_clearance = (radius + 0.06) * hypot(1, _SKEW)
    west, east = -2.23, 2.23
    # The last seam crosses behind the second pillar. Four views from
    # 19.55 to 24.50 s put the rear edge near z=20.32, before the lights.
    rear_joint = rear_z + rear_clearance + 0.01
    rear_west, rear_east = -2.39, 2.34
    # The pods side shows one extra transverse joint on the approach.
    for face, left, right, near, far in (
        (felt, west, -0.155, 9.08, 10.24), (felt, -0.045, east, 9.08, 10.24),
        (shaded, west, -0.155, 10.35, 11.20),
        (shaded, west, -0.155, 11.31, front), (felt, -0.045, east, 10.35, front),
        (felt, west, left_edge, front + 0.13, 14.42),
        (lit, right_edge, east, front + 0.13, 14.42),
        (shaded, west, -0.155, 14.56, 16.30), (felt, -0.045, east, 14.56, 16.30),
        (shaded, rear_west, rear_x - rear_clearance, 16.44, rear_joint - 0.14),
        (felt, rear_x + rear_clearance, rear_east, 16.44, rear_joint - 0.14),
        (felt, rear_west, -0.095, rear_joint, 20.32),
        (lit, 0.015, rear_east, rear_joint, 20.32),
    ):
        _raft(k, face, deck, steel, left, right, near, far)

    # The return at 40 s shows a pale unit between rafts and a smoked dome
    # suspended in the cross joint. Their rods pass through the exposed gaps.
    x = column_x + _offset(13.45)
    k.rod(steel, (x, _FELT + 0.056, 13.45), (x, _PIN, 13.45), 0.014, n=8)
    k.box(shell, (x, _FELT + 0.040, 13.45), (0.215, 0.047, 0.240), bevel=0.013)
    smoked = k.mat('Lounge smoked dome', 0x232226, rough=0.13, metal=0.33)
    _dome(k, shell, rail, steel, smoked, 0.23, _FELT - 0.011, 14.49, 0.055)
    # A separate shallow pair hangs between the 407 return and the first
    # outer pendant. Both stems are visible at 40.06 and 50.44 seconds.
    for x, z in ((3.97, 8.96), (3.905, 9.17)):
        _dome(k, shell, rail, steel, smoked, x, 2.83, z, 0.035)

    fittings = (rail, steel, shade, trim, lens)
    # Triangulated at both ends of the gallery and from the landing door.
    # The new hall boundary leaves room for the first measured pendant.
    near = _point('gallery', -4.32, 7.45)
    far = _point('gallery', -4.32, 21.86)
    lamps = ((7.99, 2.54), (9.60, 2.53), (11.25, 2.54), (12.88, 2.53),
             (14.53, 2.53), (16.22, 2.51), (17.85, 2.55), (19.49, 2.60), (20.82, 2.525))
    _track(k, fittings, near, far, None,
           [(_point('gallery', -4.32, z), h) for z, h in lamps])

    # The outer rail shares the joinery's yaw. The inner row
    # follows the felt seams, to the left of the camera at 7.66 seconds.
    outer = [_point('pantry_rail', 3.89, z) for z in (8.46, 8.58, 10.15, 11.95, 13.70, 13.86)]
    _track(k, fittings, outer[0], outer[-1], 1.75,
           list(zip(outer[1:-1], (2.925, 2.89, 2.875, 2.865))))

    def inner(z):
        return 2.72 + _offset(z), z

    lights = ((9.12, 2.765), (10.77, 2.775), (12.53, 2.795), (14.13, 2.81),
              (16.01, 2.825), (17.90, 2.84), (19.64, 2.85))
    _track(k, fittings, inner(8.93), inner(20.12), 2.05,
           [(inner(z), h) for z, h in lights])

    _entry_lights(k, fittings, shell, duct)
    # The fourth lamp in the back row is the last gallery fixture.
    # The dome just beside the brighter central pair is visible at 16–25 s.
    start = _point('gallery', -4.32, lamps[-1][0])
    angle = yaw('rear')

    def across(distance):
        return start[0] + distance * cos(angle), start[1] - distance * sin(angle)

    _track(k, fittings, start, across(4.45), 2.05,
           [(across(1.14), 2.655), (across(2.595), 2.92), (across(4.04), 2.895)])
    x, z = across(2.385)
    _dome(k, shell, rail, steel, smoked, x, 2.75, z, 0.035, top=3.303)

    # Feed the gallery from the duct, and the other two rails from above.
    for (x, z), y in ((near, 3.394), (inner(9.0), _PIN), (_point('pantry_rail', 3.89, 8.51), _PIN)):
        path = ((x, y, z + 0.07), (x + 0.078, 3.372, z + 0.06),
                (x + 0.069, 3.347, z + 0.03), (x, 3.318, z))
        for a, b in zip(path, path[1:]):
            k.rod(rail, a, b, 0.008, n=8)

    exit_sign(k, 3.00, 2.83, 11.26)
    exit_sign(k, 1.99, 2.78, 18.72)
