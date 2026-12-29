"""X5 shared lounge, far seating group. Walk-through at 14–15, 19–25 and 33–34 s.

Estimated from the upholstery seams, feet and display corners in five views.
The grey run faces -Z. Its +X end turns inward, leaving the rear path clear.
"""

from math import cos, hypot, pi, radians, sin, tan

# Keep the furniture, cable and walk volumes registered together as the
# angled alcove narrows the aisle. The rear pillar moves with the group.
_GROUP_X = -.30


def _frame(x, z, yaw=0):
    c, s = cos(yaw), sin(yaw)

    def point(u, y, v):
        return x + c*u + s*v, y, z - s*u + c*v

    return point


def _at(point, x, z):
    return lambda u, y, v: point(x+u, y, z+v)


def _loft(k, mat, rings, *, paired=False, smooth=True, surface=False, colors=None):
    """Sweep rings wound toward the start. Pair cap edges on concave shells."""
    n = len(rings[0])
    verts = [v for ring in rings for v in ring]
    end = len(verts) - n
    faces = []
    for offset in range(0, end, n):
        for i in range(n):
            a, b = offset + i, offset + (i+1) % n
            faces.append((a, a+n, b+n, b))
    if paired:
        for i in range(n//2 - 1):
            cap = i, i+1, n-2-i, n-1-i
            faces.extend((cap, tuple(end+j for j in reversed(cap))))
    else:
        for ring, offset, sign in ((rings[0], 0, 1), (rings[-1], end, -1)):
            center = len(verts)
            verts.append(tuple(sum(axis)/n for axis in zip(*ring)))
            for i in range(n):
                faces.append((center, offset+i, offset+(i+sign) % n))
    k.mesh(mat, verts, faces, smooth=smooth, surface=surface, colors=colors)


def _rounded(point, y, w, d, r, steps=6):
    ring = []
    for corner, (sx, sz) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for i in range(steps+1):
            a = (corner + i/steps)*pi/2
            ring.append(point(sx*(w/2-r) + r*cos(a), y, sz*(d/2-r) + r*sin(a)))
    return ring


def _wire(k, mat, pts, radius=.004):
    """A continuous sheath, with no visible end caps at bends or cable loops."""
    def unit(v):
        length = hypot(*v)
        return tuple(a / length for a in v)

    rings = []
    normal = (0, 1, 0)
    for i, center in enumerate(pts):
        a, b = pts[max(i-1, 0)], pts[min(i+1, len(pts)-1)]
        axis = unit(tuple(v-u for u, v in zip(a, b)))
        if abs(axis[1]) < 1e-6:
            normal = (0, 1, 0)  # Rest the underside of a flat run on its support.
        dot = sum(u*v for u, v in zip(axis, normal))
        if abs(dot) > .995:
            normal = (1, 0, 0) if abs(axis[0]) < .9 else (0, 0, 1)
            dot = sum(u*v for u, v in zip(axis, normal))
        normal = unit(tuple(n-dot*t for n, t in zip(normal, axis)))
        x, y, z = normal
        u, v, w = axis
        side = (y*w-z*v, z*u-x*w, x*v-y*u)
        rings.append([tuple(c + radius*(n*cos(j*pi/4) + s*sin(j*pi/4))
                            for c, n, s in zip(center, normal, side)) for j in range(8)])
    _loft(k, mat, rings)


def _sectional(k, frame, rubber):
    def fabric(name, dye, rough=.88):
        # The fallback keeps the same colour when it reduces a shell to a cushion.
        return k.mat(name, dye, rough=rough, texture='fabric'), dye

    grey = fabric('Lounge ash weave', 0x656669)
    coal = fabric('Lounge graphite weave', 0x4D4E52)
    red = fabric('Lounge vermilion weave', 0xB43C2A, .84)
    # Section in depth and height. At 15.52 s the exposed red end shows the
    # cushion rolling down into the back, with a narrow crease below the lumbar
    # pad. Keep the two skins separate all the way to the steel rails.
    seat = ((.000, .337), (.007, .313), (.026, .298), (.052, .293), (.484, .293),
            (.500, .296), (.513, .305), (.517, .325), (.516, .354), (.510, .380),
            (.503, .399), (.491, .411), (.462, .419), (.382, .427), (.257, .437),
            (.147, .441), (.081, .439), (.047, .433), (.021, .419), (.006, .394),
            (.000, .365))
    back = ((.508, .429), (.505, .412), (.508, .396), (.515, .369), (.518, .354),
            (.519, .325), (.523, .305), (.534, .295), (.555, .293), (.697, .293),
            (.721, .299), (.730, .318), (.735, .750), (.729, .778), (.708, .795),
            (.644, .800), (.599, .796), (.577, .778), (.564, .748), (.539, .630),
            (.518, .517), (.510, .461))

    # The top edge changes direction *inside* the charcoal unit. The red end
    # continues the diagonal. The two seams are not the corners of a square L.
    turn = radians(53.5)
    bend = tan(turn/2)
    corner_x, rear_z, depth = _GROUP_X + 1.346, 18.846, .735
    front_z = rear_z - depth
    end, seam = _GROUP_X - .664, _GROUP_X + .758
    red_start, red_end = .597, 1.291
    angled = _frame(corner_x, rear_z, turn)

    def section(t, angled_run, pinch):
        if angled_run:
            x, _, z = angled(t, 0, -depth)
            bx, _, bz = angled(t, 0, 0)
            return x, z, bx, bz, pinch
        return t, front_z, t, rear_z, pinch

    def hem(t, start, angled_run=False):
        # Leave a millimetre between adjacent end caps at each colour break.
        profile = ((.0005, .020), (.006, .009), (.018, .002), (.040, 0))
        if start:
            return [section(t+d, angled_run, pinch) for d, pinch in profile]
        return [section(t-d, angled_run, pinch) for d, pinch in reversed(profile)]

    def upholstered(finish, paths):
        mat, dye = finish
        for profile, mid, mid_y, compression in ((seat, .30, .365, 8), (back, .62, .55, 3)):
            rings, colors = [], []
            for x, z, bx, bz, pinch in paths:
                ring = []
                for offset, y in profile:
                    d = (offset + (mid-offset)*pinch*3)/depth
                    h = y + (mid_y-y)*pinch*compression
                    ring.append((x+(bx-x)*d, h, z+(bz-z)*d))
                    # The compressed weave stays dark inside the join even in
                    # the wide 20 s view. Preserve each thread colour's hue.
                    contact = max(0, 1 - hypot((offset-.506)/.091, (y-.410)/.12))
                    light = 1 - .25*contact**2 - 3*pinch
                    colors.append(sum(round(((dye >> s) & 255)*light) << s for s in (16, 8, 0)))
                rings.append(ring)
            if profile is seat:
                # The end hems return slightly inside the back panel.
                for i, step in ((0, .0015), (-1, -.0015)):
                    x, z, bx, bz, _ = paths[i]
                    u, v = step*(bz-z)/depth, step*(x-bx)/depth
                    rings[i] = [(a+u, h, b+v) for a, h, b in rings[i]]
            # Leave the two cap centres last for the diagonal fallback fit.
            _loft(k, mat, rings, colors=colors + [dye, dye])

    upholstered(grey, hem(end, True) + hem(seam, False))
    elbow = hem(seam, True)
    for i in range(9):
        a = turn*i/8
        inner, outer = .103, .173
        elbow.append((corner_x - (depth+inner)*bend + inner*sin(a), front_z - inner*(1-cos(a)),
                      corner_x - outer*bend + outer*sin(a), rear_z - outer*(1-cos(a)), 0))
    elbow.extend(hem(red_start, False, angled_run=True))
    upholstered(coal, elbow)
    upholstered(red, hem(red_start, True, angled_run=True) + hem(red_end, False, angled_run=True))

    def leg(at, dx, dz):
        _loft(k, frame, [_rounded(_at(at, dx, dz), .009, .025, .025, .005, 2),
                         _rounded(at, .282, .039, .039, .006, 2)])
        k.cyl(rubber, at(dx, .006, dz), .015, .012, n=12)

    for offset, flare in ((.131, .047), (.612, -.047)):
        stop = corner_x - offset*bend
        x0, t1 = end+.09, red_end-.092
        k.box(frame, ((x0+stop)/2, .277, rear_z-offset), (stop-x0, .044, .044))
        k.box(frame, angled((offset*bend+t1)/2, .276, -offset),
              (t1-offset*bend, .044, .044), rot=(0, turn, 0))
        leg(_frame(x0+.02, rear_z-offset), -.057, flare)
        leg(_frame(stop, rear_z-offset, turn/2), 0, flare)
        leg(_at(angled, t1-.02, -offset), .058, flare)
    # The loose lead grazes the floor below the seat, inside the leg line.
    lead = ((1.08, .275, 18.26), (1.03, .139, 18.32), (.97, .044, 18.37),
            (.91, .011, 18.39), (.83, .004, 18.40), (.68, .004, 18.394),
            (.51, .004, 18.381), (.33, .004, 18.39), (.23, .017, 18.40),
            (.18, .078, 18.43), (.154, .159, 18.47), (.14, .296, 18.49))
    _wire(k, rubber, [(_GROUP_X+x, y, z) for x, y, z in lead])
    # Sample the outside of the turn as well as the inner seat line. The
    # 22 cm walk radius smooths the steps along the diagonal in both directions.
    k.block(end, front_z, corner_x-.020, rear_z, top=.80)
    for x0, z0, x1, z1 in (
        (1.017, 18.054, 1.442, 18.726), (1.098, 17.892, 1.565, 18.558),
        (1.211, 17.748, 1.712, 18.388), (1.358, 17.563, 1.858, 18.185),
        (1.450, 17.441, 1.706, 17.635), (1.788, 17.659, 1.990, 18.006),
        (1.940, 17.769, 2.093, 17.875),
    ):
        k.block(_GROUP_X+x0, z0, _GROUP_X+x1, z1, top=.80)


def _ottoman(k, leather, trim, rubber):
    moss = k.mat('Pouf olive felt', 0x9D996B, rough=.87, texture='fabric')
    coral = k.mat('Pouf salmon seat', 0xB47159, rough=.84, texture='fabric')
    x, z = _GROUP_X + 1.797, 17.28
    p = _frame(x, z, -.55)
    _loft(k, rubber, [_rounded(p, h, .446, .351, .081) for h in (0, .022)])
    _loft(k, moss, [_rounded(p, *row) for row in (
        (.013, .453, .370, .095), (.019, .478, .395, .099), (.042, .497, .411, .103),
        (.12, .506, .416, .106), (.323, .507, .416, .106), (.372, .502, .412, .105),
        (.393, .483, .397, .099), (.397, .457, .373, .092))])
    _loft(k, coral, [_rounded(p, *row) for row in (
        (.394, .474, .387, .094), (.399, .481, .393, .096), (.407, .466, .379, .087),
        (.413, .416, .34, .078), (.417, .255, .206, .062))])
    # A single stud holds the two curved edges of the folded felt jacket.
    flap = [(.019, .114, -.201), (.043, .075, -.209), (.08, .046, -.211),
            (.133, .024, -.212), (.176, .011, -.212), (.19, .005, -.212)]
    _loft(k, leather, [[p(-w, y, z), p(w, y, z), p(w, y, z+.015), p(-w, y, z+.015)]
                       for y, w, z in flap])
    for sign in (-1, 1):
        _wire(k, moss, [p(sign*w, y, z-.001) for y, w, z in flap], .005)
    k.rod(trim, p(0, .183, -.21), p(0, .183, -.219), .011, n=14)
    k.block(x-.263, z-.123, x+.269, z+.124, top=.417)
    k.block(x-.131, z-.249, x+.064, z+.253, top=.417)


def _table(k, white, trim, rubber):
    # A slightly skewed square top. Its star foot has an independent rotation.
    x, z = _GROUP_X + .555, 17.345
    p = _frame(x, z, -.13)
    _loft(k, white, [_rounded(p, *row) for row in (
        (.647, .815, .827, .055), (.650, .835, .847, .065), (.654, .843, .855, .069),
        (.671, .843, .855, .069), (.675, .837, .849, .066), (.675, .817, .829, .056))],
        surface=True)
    k.cyl(white, p(0, .632, 0), .11, .031, n=28, top=.135)
    k.cyl(white, p(0, .34, 0), .031, .58, n=24)
    k.cyl(white, p(0, .067, 0), .052, .053, n=20, top=.034)
    for i in range(4):
        q = _frame(x, z, i*pi/2 - .56)
        _loft(k, white, [[q(-w, lo, d), q(-w, hi, d), q(w, hi, d), q(w, lo, d)]
                         for d, w, lo, hi in ((.006, .027, .041, .087), (.055, .024, .039, .077),
                                              (.352, .016, .006, .025), (.375, .015, .006, .017))],
              smooth=False)
        k.cyl(rubber, q(0, .003, .354), .013, .006, n=10)
    k.cyl(trim, p(0, .6755, .083), .052, .0016, n=32)
    k.cyl(rubber, p(0, .6766, .083), .045, .001, n=28)
    k.box(white, p(0, .677, .089), (.074, .0015, .041), rot=(0, -.13, 0))
    k.block(x-.364, z-.436, x+.291, z+.444, top=.675)
    k.block(x-.430, z-.346, x+.443, z+.316, top=.675)


def _chair(k, leather, frame, rubber):
    shell = k.mat('Wing chair ivory shell', 0xB5A489, rough=.52)
    # Keep the seat close to the sofa so that the gap behind its wing cannot
    # become an isolated spawn position for the 22 cm walk radius.
    x0, z0 = _GROUP_X - .548, 17.538
    p = _frame(x0, z0, -1.69)
    # Horizontal sections go from the tips of the arms, round the lumbar
    # support, then into the forward-curled wings. Both skins use the same
    # guide so that leather cannot poke through the rear shell at the waist.
    # Height, half-width, front, rear, superellipse power and centre padding.
    sections = (
        (.264, .315, -.225, .243, 5.8, .028), (.279, .337, -.247, .253, 5.8, .052),
        (.302, .348, -.25, .266, 5.8, .070), (.353, .354, -.242, .277, 5.5, .099),
        (.407, .354, -.214, .289, 5.2, .126), (.455, .352, -.179, .300, 5.0, .133),
        (.493, .349, -.126, .308, 4.7, .134), (.522, .346, -.062, .313, 4.4, .130),
        (.543, .343, .027, .316, 4.0, .123), (.571, .336, .086, .318, 3.4, .114),
        (.602, .324, .115, .32, 3.0, .108), (.654, .306, .143, .326, 2.7, .096),
        (.704, .296, .17, .334, 2.5, .081), (.728, .293, .179, .338, 2.4, .074),
        (.742, .292, .181, .34, 2.4, .054), (.746, .292, .181, .34, 2.4, .031),
        (.754, .294, .177, .342, 2.4, .055), (.773, .302, .159, .347, 2.3, .096),
        (.813, .324, .126, .356, 2.25, .12), (.87, .36, .089, .372, 2.15, .137),
        (.948, .409, .043, .393, 2.1, .136), (1.0, .433, .025, .409, 2.05, .126),
        (1.044, .442, .02, .425, 2, .113), (1.08, .435, .028, .438, 2, .096),
        (1.109, .414, .062, .445, 2, .073), (1.129, .384, .111, .446, 2.1, .032),
        (1.137, .35, .145, .436, 2.1, .010),
    )
    directions = [(sin(i*pi/24), cos(i*pi/24)) for i in range(-12, 13)]
    outside, inside = [], []
    for y, width, front, rear, power, pad in sections:
        def arc(w, a, b):
            row = []
            for u, v in directions:
                r = (abs(u)**power + abs(v)**power)**(-1/power)
                row.append(p(w*u*r, y, a+(b-a)*v*r))
            return row

        outside.append(arc(width-.026, front, rear-.029)
                       + arc(width, front+.002, rear)[::-1])
        inside.append(arc(width-.047, front+.014, rear-.029-pad)
                      + arc(width-.018, front+.016, rear-.018)[::-1])
    _loft(k, shell, outside, paired=True)
    _loft(k, leather, inside[1:-1], paired=True)

    base = _at(p, 0, -.082)
    _loft(k, shell, [_rounded(base, *row) for row in (
        (.247, .578, .618, .112), (.249, .618, .653, .104), (.256, .655, .675, .102),
        (.266, .675, .683, .10), (.278, .675, .681, .10), (.29, .646, .666, .093))])
    cushion = _at(p, 0, -.138)
    _loft(k, leather, [_rounded(cushion, *row) for row in (
        (.273, .625, .546, .091), (.282, .646, .565, .094), (.31, .654, .57, .093),
        (.384, .652, .572, .095), (.410, .636, .561, .092), (.422, .603, .531, .088),
        (.427, .492, .443, .08), (.418, .332, .313, .066))])
    for side in (-1, 1):
        for direction in (-1, 1):
            foot_z = -.445 if direction < 0 else .46
            foot = _at(p, side*.315, foot_z)
            k.cyl(rubber, foot(0, .006, 0), .014, .012, n=10)
            _loft(k, frame, [_rounded(foot, .010, .021, .025, .005, 2),
                             _rounded(_at(p, side*.262, direction*.104), .272, .040, .064, .006, 2)])
    k.block(x0-.307, z0-.329, x0+.410, z0+.352, top=.544)
    k.block(x0-.417, z0-.211, x0-.065, z0+.345, bottom=.54, top=1.137)
    k.block(x0-.271, z0-.416, x0+.046, z0+.433, bottom=.87, top=1.137)


def _caster(k, p, frame, rubber, cap, trim, yaw=0, brake=False):
    """Twin rollers, axle and fork up to the underside of a 90 mm rail."""
    k.cyl(trim, p(0, .078, 0), .018, .030, n=12)
    k.box(frame, p(0, .056, 0), (.021, .041, .055), bevel=.004, rot=(0, yaw, 0))
    k.rod(trim, p(-.032, .029, 0), p(.032, .029, 0), .007, n=10)
    for side in (-1, 1):
        k.rod(rubber, p(side*.011, .029, 0), p(side*.03, .029, 0), .029, n=16)
        k.rod(cap, p(side*.028, .029, 0), p(side*.031, .029, 0), .015, n=12)
    if brake:
        k.box(frame, p(0, .055, -.033), (.049, .007, .032), rot=(0, yaw, 0))


def _whiteboard(k, white, frame, rubber, trim):
    """The panel peeks out beside the round column. The reverse shows two T feet."""
    x, z = _GROUP_X - 1.251, 18.748
    w, lo, hi = 1.106, .24, 1.825
    y = (lo + hi) / 2
    # A double-sided blank panel with a narrow folded perimeter.
    k.box(white, (x, y, z), (w, hi-lo, .034), bevel=.009)
    for side in (-1, 1):
        k.box(white, (x, y, z + side*.017), (w-.026, hi-lo-.026, .004), bevel=.0015)
    k.block(x-w/2, z-.019, x+w/2, z+.019, bottom=lo, top=hi)

    # Offset the panel from its uprights to pass behind the column. The caster
    # tracks stay either side of the column and end short of the rear walkway.
    foot_z = 18.632
    for side in (-1, 1):
        post = x + side*.509
        k.box(white, (post, .103, foot_z), (.047, .026, .497), bevel=.005)
        k.box(white, (post, .235, foot_z), (.037, .257, .041), bevel=.004)
        for h in (.269, .344):
            k.box(white, (post, h, (z+foot_z)/2), (.036, .025, z-foot_z), bevel=.003)
        k.block(post-.019, foot_z-.021, post+.019, z, bottom=.106, top=.364)
        for direction in (-1, 1):
            p = _frame(post, foot_z + direction*.207)
            _caster(k, p, frame, rubber, frame, trim)


def _display(k, frame, rubber, trim, white):
    glass = k.mat('Lounge standby LCD', 0x1D1C20, rough=.16, metal=.29, emit=.04)
    case = k.mat('Lounge display ABS', 0x2B2D33, rough=.41)
    yaw = -1.62
    x0, z0, center = _GROUP_X - 1.93, 17.313, 1.529
    p = _frame(x0, z0, yaw)

    def box(mat, x, y, z, w, h, d, r=0):
        k.box(mat, p(x, y, z), (w, h, d), bevel=r, rot=(0, yaw, 0))

    k.group('Lounge mobile screen')
    # Screen, inset glass, lower chin and rear housing.
    box(case, 0, center, 0, 1.264, .729, .044, .009)
    box(rubber, 0, center+.001, -.022, 1.251, .708, .006, .002)
    # The blank panel has a soft falloff from the illuminated pillar on its
    # left in all three near views. Keep a dark centre without another mirror.
    cols = (0, .11, .22, .38, .48, .66, .87, 1)
    rows = (
        (0,   (0x38373A, 0x323135, 0x212025, 0x201C20, 0x141317, 0x141316, 0x151418, 0x1A171B)),
        (.36, (0x3D3C40, 0x35353A, 0x242328, 0x211E22, 0x18171B, 0x151419, 0x18161B, 0x19161B)),
        (.65, (0x403F44, 0x3A393E, 0x29282D, 0x242226, 0x1B191D, 0x18171B, 0x1F1B1F, 0x232024)),
        (1,   (0x45444A, 0x403F45, 0x353439, 0x28272B, 0x1D1C22, 0x1C191D, 0x1E1C20, 0x252226)),
    )
    verts = [p((.5-u)*1.237, center+.002+(v-.5)*.696, depth)
             for depth in (-.027, -.024) for v, _ in rows for u in cols]
    n = len(cols)
    count = len(rows)*n
    front = [(i, i+1, i+n+1, i+n) for i in range(count-n) if i % n != n-1]
    faces = front + [tuple(i+count for i in reversed(face)) for face in front]
    edge = [*range(n), *range(2*n-1, count, n), *range(count-2, count-n-1, -1),
            *range(count-2*n, 0, -n)]
    faces.extend((j, i, i+count, j+count) for i, j in zip(edge, edge[1:]+edge[:1]))
    k.mesh(glass, verts, faces, colors=[color for _, row in rows for color in row]*2)
    box(frame, 0, center-.358, -.023, 1.242, .010, .008)
    box(rubber, .534, center-.366, 0, .061, .011, .023, .003)
    box(case, 0, center-.051, .035, .967, .483, .053, .019)
    rail_x = .196
    for i in range(-14, 15):
        x = i*.026
        if abs(abs(x)-rail_x) > .026:  # Leave both mounting strips solid.
            box(rubber, x, center+.138, .062, .014, .052, .003)
    for side in (-1, 1):
        box(frame, side*rail_x, center-.052, .079, .037, .370, .037, .004)
        box(frame, 0, center-.054+side*.096, .102, .714, .046, .033, .004)
        for sign in (-1, 1):
            k.rod(trim, p(side*rail_x, center-.057+sign*.15, .095),
                  p(side*rail_x, center-.057+sign*.15, .101), .006, n=8)
        x = side*.302
        box(frame, x, .884, .139, .043, 1.529, .044, .006)
        box(case, x, .682, .138, .054, .083, .053, .006)
        box(frame, x, .389, -.228, .028, .540, .028, .003)
        box(frame, x, .639, -.043, .035, .032, .408)
        box(frame, x, .159, .139, .082, .068, .083, .005)
    box(frame, 0, .23, .141, .608, .038, .041)
    box(frame, 0, .108, 0, 1.022, .035, .623, .009)
    box(case, 0, .129, 0, 1.001, .014, .603, .005)
    box(case, 0, .667, -.067, .77, .028, .365, .009)
    # Caster forks, double wheels, brake pedals.
    for x in (-.454, .454):
        for z in (-.253, .253):
            _caster(k, _at(p, x, z), frame, rubber, case, trim, yaw, brake=z < 0)
    # Unmarked peripherals and looped leads on the two shelves.
    box(rubber, -.081, .693, -.083, .304, .024, .151, .009)
    box(case, -.081, .707, -.083, .286, .006, .135, .002)
    k.ell(white, p(.169, .701, -.119), (.034, .026, .049), n=14, rot=(0, yaw, 0))
    box(white, .197, .153, -.098, .258, .034, .058, .006)
    for i in range(3):
        for dx in (-.006, .006):
            box(rubber, .113+.055*i+dx, .170, -.098, .004, .002, .013)
    box(case, .278, .192, -.098, .044, .045, .045, .004)
    _wire(k, rubber, [p(.278, .210, -.098), p(.268, .23, -.069), p(.224, .216, .003),
                      p(.198, .177, .053), p(.173, .151, .091), p(.161, .140, .112),
                      p(.15, .14, .124), p(.126, .148, .131), p(.064, .278, .16),
                      p(-.049, .61, .169), p(-.105, .838, .14), p(-.19, 1.269, .061)])
    for y, x, z, r in ((.1398, .145, .011, .111), (.6848, .118, .052, .098)):
        _wire(k, rubber, [p(x+r*cos(i*pi/12), y+min(8, max(0, i-16))*.00104,
                            z+.55*r*sin(i*pi/12)) for i in range(29)])
    k.group('')
    k.block(x0-.318, z0-.512, x0+.318, z0+.512, top=.682)
    k.block(x0-.162, z0-.63, x0+.044, z0+.63, bottom=.682, top=center+.365)


def build(k):
    frame = k.mat('Lounge satin black steel', 0x2B2929, rough=.39, metal=.64)
    rubber = k.mat('Lounge rubber', 0x17181B, rough=.71)
    white = k.mat('Lounge porcelain white', 0xDFDBD1, rough=.38)
    trim = k.mat('Lounge hardware', 0xB8AF9B, rough=.29, metal=.8)
    leather = k.mat('Wing chair chestnut hide', 0x653323, rough=.57)
    _sectional(k, frame, rubber)
    _ottoman(k, leather, trim, rubber)
    _table(k, white, trim, rubber)
    _chair(k, leather, frame, rubber)
    _whiteboard(k, white, frame, rubber, trim)
    _display(k, frame, rubber, trim, white)
