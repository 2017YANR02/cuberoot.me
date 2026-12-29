"""X5 4F passage and doorway returns. Local metres, IMG_4206 at 3–11 and 49–67 s."""

import math
import random
from x5_plan import PLAN
EAST_LAMPS = tuple(3.69 + 1.70 * i for i in range(7))
EAST_DEPTH = 1.01


def light_hall(k, plan, studio):
    """Keep the web strip and the seven studio pools directly below the bulbs."""
    side = _Bay(k, *plan['east']['loop'][1:3])
    if studio:
        for u in EAST_LAMPS:
            k.light(side.at(u, 2.68, EAST_DEPTH), side.at(u, .1, EAST_DEPTH+.001), .62, .62, 9.2, 0xfff7ec)
    else:
        u = (EAST_LAMPS[0] + EAST_LAMPS[-1]) / 2
        k.light(side.at(u, 2.68, EAST_DEPTH), side.at(u, .1, EAST_DEPTH+.001),
                EAST_LAMPS[-1]-EAST_LAMPS[0]+1.7, .82, 2.15, 0xfff7ec)


class _Bay:
    """A wall's horizontal axis runs from a to b, with positive depth into the hall."""

    def __init__(self, k, a, b):
        self.k = k
        self.x, self.z = a
        dx, dz = b[0] - a[0], b[1] - a[1]
        self.width = math.hypot(dx, dz)
        self.c, self.s = dx / self.width, dz / self.width
        self.yaw = -math.atan2(dz, dx)

    def at(self, u, y, depth):
        return self.x + self.c * u - self.s * depth, y, self.z + self.s * u + self.c * depth

    def box(self, m, center, size, bevel=0):
        self.k.box(m, self.at(*center), size, bevel=bevel, rot=(0, self.yaw, 0))

    def rod(self, m, a, b, radius, n=8):
        self.k.rod(m, self.at(*a), self.at(*b), radius, n=n)

    def stroke(self, mat, a, b, radius, depth=.003):
        """Print a single flat line with square caps on the wall."""
        u, v = a
        p, q = b
        scale = radius / math.hypot(p - u, q - v)
        dx, dy = (p - u) * scale, (q - v) * scale
        corners = ((u, v, -1, -1), (p, q, 1, -1), (p, q, 1, 1), (u, v, -1, 1))
        points = [self.at(x + along*dx - side*dy, y + along*dy + side*dx, depth)
                  for x, y, along, side in corners]
        self.k.mesh(mat, points, [(0, 1, 2, 3)])

    def block(self, x0, z0, x1, z1, bottom, top):
        x, _, z = self.at((x0 + x1) / 2, 0, (z0 + z1) / 2)
        w, d = (x1 - x0) / 2, (z1 - z0) / 2
        self.k.block(x - w, z - d, x + w, z + d, bottom=bottom, top=top, yaw=self.yaw)

    def panel(self, m, bottom, top, thickness=.096):
        self.box(m, (self.width / 2, (bottom + top) / 2, -thickness / 2),
                 (self.width, top - bottom, thickness))

    def label(self, m, text, u, y, size, depth=.003):
        self.k.label(m, text, self.at(u, y, depth), size, yaw=self.yaw)


def _slab(k, mat, loop, bottom, top):
    # All plan loops are counterclockwise in XZ. The upper face looks toward +Y.
    n = len(loop)
    verts = [(x, y, z) for y in (top, bottom) for x, z in loop]
    faces = [tuple(reversed(range(n))), tuple(range(n, n * 2))]
    faces.extend((i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n))
    k.mesh(mat, verts, faces)


def _carpet(k, mat, loop, seed):
    """Cut the half-drop tiles and yarn stripes to the exact polygon at y=0."""
    rng = random.Random(seed)
    # Work in the long direction of the passage. A row is split at every
    # polygon vertex before being clipped to its metre-wide tile boundaries.
    axis = _Bay(k, *max(zip(loop, loop[1:] + loop[:1]), key=lambda edge: math.dist(*edge)))
    # Rotated endpoints in the shared plan are rounded to a micrometre.
    # Merge coincident cuts before slicing, avoiding sub-pixel slivers.
    local = [(round((x - axis.x)*axis.c + (z - axis.z)*axis.s, 5),
              round((z - axis.z)*axis.c - (x - axis.x)*axis.s, 5)) for x, z in loop]
    edges = list(zip(local, local[1:] + local[:1]))
    h = .0225
    rows = {round(z, 9) for _, z in local}
    rows.update(round(i * h, 9) for i in range(math.floor(min(rows) / h) + 1, math.ceil(max(rows) / h)))
    rows = sorted(rows)
    tiles = {}
    verts, faces, colors = [], [], []

    def clip(points, edge, side):
        out = []
        x0, z0 = points[-1]
        for x1, z1 in points:
            if ((x0 - edge) * side >= 0) != ((x1 - edge) * side >= 0):
                out.append((edge, z0 + (z1 - z0) * (edge - x0) / (x1 - x0)))
            if (x1 - edge) * side >= 0:
                out.append((x1, z1))
            x0, z0 = x1, z1
        return out

    for lo, hi in zip(rows, rows[1:]):
        mid = (lo + hi) / 2
        line = math.floor(mid / h)
        crossings = []
        for (x0, z0), (x1, z1) in edges:
            if (z0 > mid) == (z1 > mid):
                continue
            slope = (x1 - x0) / (z1 - z0)
            crossings.append((x0 + (lo - z0) * slope, x0 + (hi - z0) * slope))
        crossings.sort(key=sum)
        for left, right in zip(crossings[::2], crossings[1::2]):
            shift = ((line // 10) * .557) % 1
            strip = [(left[0], lo), (left[1], hi), (right[1], hi), (right[0], lo)]
            for tile in range(math.floor(min(left) - shift), math.ceil(max(right) - shift)):
                x = tile + shift
                poly = clip(strip, x, 1)
                if not poly:
                    continue
                poly = clip(poly, x + 1, -1)
                if len(poly) < 3:
                    continue
                key = line // 10, tile
                if key not in tiles:
                    tiles[key] = rng.randint(-12, 12), rng.randrange(8) if rng.random() < .16 else -10
                tint, accent = tiles[key]
                grey = 130 + tint + rng.randint(-17, 17)
                color = (184, 162, 105) if accent <= line % 10 < accent + 3 else (grey - 2, grey + 1, grey)
                # Remove repeated vertices at the acute ends of the cut.
                points = [axis.at(u, 0, v) for i, (u, v) in enumerate(poly)
                          if math.dist((u, v), poly[i - 1]) > .000004]
                if len(points) < 3:
                    continue
                start = len(verts)
                for px, py, pz in points:
                    fade = min(1., max(.337, 1 + (px + 3.68) * .231))
                    r, g, b = (int(v * fade) for v in color)
                    colors.append((r << 16) + (g << 8) + b)
                    verts.append((px, py, pz))
                faces.append(tuple(range(start, len(verts))))
    k.mesh(mat, verts, faces, surface=True, colors=colors)


def build(k):
    paint = k.mat('Hall plaster', 0xE8E6DF, rough=.81)
    black = k.mat('406 graphite powder coat', 0x242426, rough=.42, metal=.36)
    nickel = k.mat('Hall satin steel', 0xA4A6A5, rough=.39, metal=.73)
    oak = k.mat('Hall pale oak', 0xB8A99D, rough=.58, texture='wood')
    graphite = k.mat('Hall soffit', 0x414144, rough=.76)
    shadow = k.mat('Hall dark reveal', 0x080D11, rough=.79, metal=.92)
    smoked = k.mat('Hall smoked spandrel', 0x465154, rough=.29, metal=.22)
    clear = k.mat('406 clear glass', 0xC4D8DB, rough=.12, metal=.15, alpha=.08)
    tinted = k.mat('Hall shaded glass', 0x28434C, rough=.15, metal=.22, alpha=.035)
    print_stock = k.mat('Hall printed panels', 0xFFFFFF, rough=.76)
    frost = k.mat('406 etched squares', 0xC3C3BD, rough=.74, alpha=.76)
    red = k.mat('Hall fire enamel', 0xB51C32, rough=.31, metal=.18)
    led = k.mat('Hall diffusers', 0xFFF6E9, rough=.43, emit=1.9)
    green = k.mat('Hall indicator', 0x23DB62, emit=1.3)
    blue = k.mat('406 access display', 0x739EF4, rough=.18, emit=.72)
    box = k.box
    carpet = k.mat('Hall carpet 2', 0xFFFFFF, rough=.965, texture='carpet')
    plan = PLAN
    west, east = (plan[name]['loop'] for name in ('corridor', 'east'))
    lobby = plan['lounge']['loop']
    height = plan['corridor']['ceiling'] - .042
    lobby_height = plan['lounge']['ceiling']
    for seed, loop in enumerate((west, east), 5406):
        _carpet(k, carpet, loop, seed)
        _slab(k, graphite, loop, height, height + .042)

    def sign_arrow(bay, u, y, depth, direction, material, length):
        tip, base = u + direction * length / 2, u - direction * length / 2
        for x, h in ((base, y), (u, y + length * .46), (u, y - length * .46)):
            if material is green:
                bay.rod(material, (tip, y, depth), (x, h, depth), length * .034)
            else:
                bay.stroke(material, (tip, y), (x, h), length * .034, depth)

    def glazing(bay, head, shaded=False, dots=True):
        width = bay.width
        if not shaded:
            bay.box(smoked, (width / 2, head / 2, -.032), (width, head, .016))
        bay.box(tinted if shaded else clear, (width / 2, head / 2, -.006),
                (width - .06, head - .136, .008))
        for u in (.016, width - .016):
            bay.box(black, (u, head / 2, -.012), (.032, head, .075))
        for y in (.035, head - .035):
            bay.box(black, (width / 2, y, -.012), (width - .064, .07, .075))
            bay.box(nickel, (width / 2, y, .026), (width - .066, .003, .002))
        count = math.ceil(width / 1.28)
        for i in range(1, count):
            bay.box(smoked, (width * i / count, head / 2, -.001), (.004, head - .14, .004))
        if dots:
            # Phase shared with the two rows on the glass of 406.
            pitch = .076
            start = (-2.614 - .88 - bay.x) if shaded else .12
            for i in range(math.ceil((.055 - start) / pitch), math.ceil((width - .055 - start) / pitch)):
                x, y = start + i * pitch, 1.39 + .05 * (i % 2)
                dots_face = [bay.at(x + dx, y + dy, .001)
                             for dx, dy in ((-.0215, -.0215), (.0215, -.0215),
                                            (.0215, .0215), (-.0215, .0215))]
                k.mesh(print_stock if shaded else frost, dots_face, [(0, 1, 2, 3)],
                       colors=[0x45494A] * 4 if shaded else None)
        bay.block(0, -.05, width, .027, 0, head)

    # The dark room to the left of 406, through the safety glass (57.8–60.1 s).
    office_left = plan['office']['loop'][-1][0]
    pane_start, pane_end = west[0][0] + .06, office_left - .16
    front, back = west[0][1] + .022, west[0][1] - .85
    pane = _Bay(k, (pane_start, front), (pane_end, front))
    head = plan['office']['ceiling']
    stop = _Bay(k, (west[0][0], front + .024), (pane_start, front + .024))
    stop.panel(black, 0, height, .078)
    glazing(pane, head, shaded=True)
    pane.panel(paint, head, height, .08)
    post = _Bay(k, (pane_end, front + .048), (office_left, front + .048))
    post.panel(paint, .045, height, .124)
    post.panel(black, 0, .045, .124)
    post.block(0, -.124, post.width, 0, 0, height)
    depth, mid, span = front - back, (front + back) / 2, (pane_start + pane_end) / 2
    # The unlit bay still receives cool light through its partition. Give
    # the paint a diffuse response distinct from the metal door rebates.
    dusk = k.mat('Hall blue interior', 0x1D303A, rough=.81, metal=.11, emit=.068)
    dusk_oak = k.mat('Hall quiet worktop', 0x394046, rough=.56, emit=.025)
    box(dusk, (span, head / 2, back), (pane.width, head, .02))
    for x in (pane_start + .01, pane_end - .01):
        box(dusk, (x, head / 2, mid), (.02, head, depth))
    for y in (-.01, head + .01):
        box(dusk, (span, y, mid), (pane.width, .02, depth))
    for x in (pane_start + .72, pane_end - .83):
        box(dusk_oak, (x, .728, back + .325), (1.29, .032, .608), bevel=.003)
        for side in (-1, 1):
            box(shadow, (x + .58 * side, .356, back + .54), (.044, .712, .05))
    for y in (.89, 1.39, 1.89, 2.39):
        box(black, (span, y, back + .03), (2.9, .025, .036))
    for delta in (-1.44, -.48, .48, 1.44):
        box(black, (span + delta, 1.64, back + .03), (.022, 1.48, .032))
    pot, pz = span - .054, back + .526
    k.cyl(graphite, (pot, .168, pz), .147, .336, n=24, top=.188)
    k.cyl(black, (pot, .338, pz), .176, .005, n=24)
    for dx, dy, dz in ((-.08, 1.38, .04), (.02, 1.67, .09), (.14, 1.52, -.03)):
        k.rod(black, (pot + dx * .42, .327, pz), (pot + dx, dy, pz + dz), .018)
        for i in range(6):
            angle = i * 2.4 + 5 * dx
            x, y, z = pot + dx, dy - i * .058, pz + dz
            vx, vz = math.cos(angle) * .135, math.sin(angle) * .135
            k.mesh(print_stock, [(x, y, z), (x + vx + vz * .42, y + .042, z + vz - vx * .42),
                                 (x + vx * 1.72, y - .041, z + vz * 1.72),
                                 (x + vx - vz * .42, y + .052, z + vz + vx * .42)],
                   [(0, 1, 2), (0, 2, 3)], colors=[0x0E1512, 0x14211A, 0x101E14, 0x1E2C23])

    # The shelf faces back towards the open leaf, not along the glass.
    # These two front edges were fitted across 60.85–63.48 s at the jamb.
    door_right = plan['office']['loop'][2][0]
    jamb = _Bay(k, (door_right, front + .048), (west[1][0] + .035, front + .048))
    jamb.panel(paint, .05, height, .105)
    jamb.panel(black, 0, .05, .105)
    jamb.block(0, -.105, jamb.width, 0, 0, height)
    shelf = _Bay(k, west[1], west[2])
    shelf.panel(smoked, 0, 2.39, .045)
    shelf.panel(paint, 2.39, height, .056)
    shelf.block(0, -.05, shelf.width, .158, 0, height)
    for y in (.412, .935, 1.458, 1.981, 2.39):
        shelf.box(paint, (.536, y, .076), (.826, .022, .152), bevel=.002)
        shelf.box(nickel, (.536, y - .018, .018), (.818, .014, .036))
        if y > 2:
            continue
        # Anonymous die-cut display silhouettes. No logos or lettering.
        for i in range(3):
            u, h = .267 + .26 * i, .158 if i == 1 else .129
            shelf.box(paint, (u, y + .020, .076), (.222, .017, .085), bevel=.003)
            outline = [(-.105, .027), (.106, .027), (.107, h * .8), (.074, h),
                       (.008, h * .91), (-.044, h + .018), (-.109, h * .77)]
            k.mesh(print_stock, [shelf.at(u + x, y + v, .082) for x, v in outline],
                   [(0, 1, 2, 3, 4, 5, 6)], colors=[0x292269, 0x514A98, 0x493E8A, 0xDDDEE3,
                                                      0xB2C4D7, 0xF2EDE7, 0xD0CCD5])
            for j, w in enumerate((.132, .184)):
                shelf.box(paint, (u, y + .054 + j * .027, .084), (w, .012, .002))
    fire = _Bay(k, (1.648, 4.890), (1.546, 5.302))
    for x in (.028, fire.width - .028):
        for z in (-.184, -.024):
            fire.box(red, (x, .023, z), (.036, .046, .036))
    f = fire.width / 2
    fire.box(red, (f, .324, -.105), (fire.width, .556, .209), bevel=.006)
    fire.box(black, (f, .325, .001), (.398, .528, .004))
    fire.box(red, (f, .325, .005), (.390, .520, .006), bevel=.002)
    fire.box(red, (f, .619, -.105), (fire.width + .012, .034, .226), bevel=.004)
    for x in (-.002, fire.width + .002):
        fire.box(black, (x, .504, -.102), (.006, .032, .096), bevel=.003)
    for x in (.063, fire.width - .063):
        fire.box(nickel, (x, .119, .01), (.04, .008, .003))
    fire.box(paint, (f, .329, .01), (.054, .111, .003), bevel=.001)
    fire.box(paint, (f, .397, .01), (.014, .026, .003))
    fire.box(paint, (f + .011, .412, .01), (.054, .008, .003))
    fire.rod(paint, (f - .005, .407, .011), (f - .044, .387, .011), .005)
    fire.rod(paint, (f - .044, .387, .011), (f - .051, .344, .011), .005)
    fire.block(-.006, -.218, fire.width + .006, .014, 0, .636)

    def wall(a, b, material, top=height, thickness=.108):
        bay = _Bay(k, a, b)
        bay.panel(material, .041, top, thickness)
        bay.panel(black, 0, .041, thickness)
        bay.block(0, -thickness, bay.width, 0, 0, top)
        return bay

    wall(west[2], west[3], paint)
    wall(west[3], west[4], paint)
    # The directory wraps onto the rounded white return before 407. The
    # curve passes smoothly from the side wall onto the printed face.
    arc_start, arc_end, door_edge = west[4], lobby[8], lobby[9]
    directory = _Bay(k, arc_end, door_edge)
    ctrl = arc_start[0], arc_end[1] - (arc_end[0] - arc_start[0]) * directory.s / directory.c
    curve = []
    for i in range(10):
        t = i / 9
        curve.append(tuple(a*(1-t)**2 + 2*b*t*(1-t) + c*t*t for a, b, c in zip(arc_start, ctrl, arc_end)))
    for y0, y1, m in ((0, .041, black), (.041, lobby_height, paint)):
        vertices = [(x, y, z) for x, z in curve for y in (y0, y1)]
        k.mesh(m, vertices, [(j, j+2, j+3, j+1) for j in range(0, len(vertices)-2, 2)], smooth=True)
    for a, b in zip(curve[::3], curve[3::3]):
        arc = _Bay(k, a, b)
        arc.block(0, -.05, arc.width, .005, 0, lobby_height)
    wall(arc_end, door_edge, paint, lobby_height)

    directory.label(black, 'X5', .070, 2.064, .053)
    directory.label(black, '4F', .178, 2.064, .053)
    sign_arrow(directory, .054, 1.943, .003, -1, black, .077)
    sign_arrow(directory, .054, 1.522, .003, 1, black, .077)
    # The wayfinding panel is printed flush. Draw the five public Chinese
    # characters directly as strokes so Blender's default Latin font suffices.
    glyphs = {
        '办': [[(2, 4), (10, 4), (9, 12), (8, 13), (6, 12)],
              [(6, 1), (6, 5), (5, 9), (3, 12), (1, 13)], [(2, 6), (1, 9)], [(11, 6), (13, 9)]],
        '公': [[(5, 1), (3, 5), (1, 7)], [(9, 1), (11, 5), (13, 7)],
              [(7, 6), (3, 12), (11, 11)], [(9, 9), (12, 13)]],
        '室': [[(6, 1), (7, 2)], [(1, 5), (1, 3), (13, 3), (13, 5)], [(3, 5), (11, 5)],
              [(6, 5), (3, 8), (10, 7)], [(9, 6), (11, 8)], [(7, 8), (7, 13)],
              [(3, 10), (11, 10)], [(1, 13), (13, 13)]],
        '会': [[(1, 6), (5, 3), (7, 1), (9, 3), (13, 6)], [(4, 6), (10, 6)],
              [(2, 8), (12, 8)], [(6, 8), (3, 13), (11, 12)], [(9, 10), (12, 13)]],
        '议': [[(2, 1), (4, 3)], [(1, 5), (3, 5), (3, 12), (5, 10)], [(8, 1), (9, 3)],
              [(6, 4), (7, 7), (9, 10), (13, 13)], [(12, 3), (11, 7), (9, 10), (5, 13)]],
    }

    def line_icon(strokes, x, y, scale=1, radius=.0019):
        for path in strokes:
            for (u, v), (p, q) in zip(path, path[1:]):
                directory.stroke(black, (x + u*scale, y + v*scale), (x + p*scale, y + q*scale), radius)

    for y, title, english, label in ((1.816, '办公室', 'Office', '401-406'),
                                      (1.711, '会议室', 'Meeting Room', 'X5-M402-M406'),
                                      (1.397, '办公室', 'Office', '407-416')):
        for i, char in enumerate(title):
            strokes = [[(u - 7, 7 - v) for u, v in path] for path in glyphs[char]]
            line_icon(strokes, .036 + i * .040, y + .046, .0027, .0013)
        meeting = title == '会议室'
        directory.label(black, english, .184 if meeting else .164, y + .039, .013)
        directory.label(black, label, .137 if meeting else .085, y, .027 if meeting else .033)
    cup = [
        [(-.027, .017), (-.022, -.014), (-.014, -.021), (.014, -.021),
         (.022, -.014), (.027, .017), (-.027, .017)],
        [(.026, .011), (.038, .01), (.039, -.001), (.023, -.009)],
        [(-.031, -.029), (.03, -.029)], [(-.004, .023), (.003, .031), (-.001, .039)],
    ]
    line_icon(cup, .054, 1.322)
    line_icon([
        [(-.033, -.011), (-.033, .015), (.033, .015), (.033, -.011), (.022, -.011)],
        [(-.022, .019), (-.022, .032), (.022, .032), (.022, .019)],
        [(-.022, -.003), (.022, -.003), (.022, -.029), (-.022, -.029), (-.022, -.003)],
        [(-.012, -.014), (.012, -.014)],
    ], .149, 1.639)
    for s in (-1, 1):
        line_icon([[(-.035*s, .008), (-.031*s, -.014), (-.014*s, -.014), (-.012*s, -.032)],
                   [(-.024*s, .015), (-.024*s, .009), (-.019*s, .009), (-.019*s, .015), (-.024*s, .015)]],
                  .054, 1.639)
    directory.stroke(black, (.035, 1.639), (.073, 1.639), .002)
    directory.block(.010, 0, .268, .003, 1.286, 2.098)

    # Share the exact floor and soffit edge, so the angled glass and door
    # stay flush with both surfaces. The closed leaf measures .878 m.
    door = _Bay(k, door_edge, east[0])
    leaf = .878
    frame_h, end_post = 2.604, 1.306
    door.box(black, (end_post / 2, frame_h / 2, -.028), (end_post, frame_h, .056))
    door.box(oak, (leaf / 2, 1.231, .006), (leaf - .018, 2.44, .044), bevel=.003)
    door.box(black, ((leaf + end_post) / 2, frame_h / 2, .006),
             (end_post - leaf, frame_h, .022))
    door.block(0, -.056, end_post, .030, 0, frame_h)
    for y in (.21, 1.23, 2.22):
        k.cyl(black, door.at(.014, y, .035), .009, .081, n=10)
        door.block(.005, .030, .023, .044, y - .041, y + .041)
    spindle, lever = leaf - .066, 1.016
    door.box(black, (spindle, .993, .038), (.043, .157, .018), bevel=.003)
    door.rod(black, (spindle, lever, .04), (spindle, lever, .086), .014)
    door.rod(black, (spindle, lever, .086), (spindle - .121, lever, .086), .012)
    door.box(black, (spindle - .07, 2.466, .037), (.236, .063, .076), bevel=.005)
    door.box(green, (spindle - .124, 2.433, .053), (.045, .005, .028))
    panel = 1.12
    door.box(nickel, (panel, 1.74, .032), (.232, .17, .03), bevel=.005)
    door.box(paint, (panel, 1.74, .050), (.224, .162, .006), bevel=.002)
    door.label(black, '407', panel, 1.74, .062, .055)
    door.box(black, (panel, 1.488, .04), (.152, .284, .046), bevel=.011)
    door.box(blue, (panel, 1.482, .064), (.117, .206, .004), bevel=.001)
    for radius, depth, mat in ((.039, .067, paint), (.027, .068, red)):
        k.mesh(mat, [door.at(panel + x * radius, 1.446 + y * radius, depth)
                     for x, y in ((0, -1), (1, 0), (0, 1), (-1, 0))], [(0, 1, 2, 3)])
    for x in (panel - .029, panel + .029):
        door.rod(smoked, (x, 1.604, .062), (x, 1.604, .067), .008, n=12)
    door.block(panel - .116, .017, panel + .116, .069, 1.346, 1.825)

    # Small tied greenery and straw strands seen close up at 66.7 s.
    knot = spindle - .031
    def slip(points, depth, color):
        k.mesh(print_stock, [door.at(knot + x, y, depth) for x, y in points],
               [tuple(range(len(points)))], colors=[color] * len(points))

    slip([(-.005, 1.024), (.006, 1.024), (.018, .80), (.002, .76)], .10, 0xD7A528)
    for i in range(15):
        angle = math.pi * 2 * i / 15
        u, v = math.cos(angle), math.sin(angle)
        reach = .082 + .036 * math.cos(5 * angle)
        tip = u * reach, .916 + v * reach - .024
        slip([(0, .916), (.048*u + .016*v, .901 + .042*v - .016*u),
              tip, (.044*u - .012*v, .902 + .041*v + .012*u)], .102 + .001*i,
             (0x44552D, 0x38482D, 0x657342)[i % 3])
    for i, x in enumerate((-.056, -.025, .023, .052)):
        slip([(x, .90), (x + .005, .90), (x + .002, .748 + .016*i), (x - .003, .744 + .016*i)],
             .101, 0xAC9256)
    for i, (u, y) in enumerate(((.016, .911), (.033, .946), (.004, .937), (.054, .932))):
        k.ell(red if i == 0 else paint, door.at(knot + u, y, .121), (.018, .017, .014), n=8)
    door.block(spindle - .152, .034, spindle + .096, .138, .742, 1.031)

    # Printed roll-up in front of the glazing. The deep blue design is
    # abstracted without copying the lettering or marks from the recording.
    window_left = door.at(end_post, 0, 0)[::2]
    window_right = door.at(2.455, 0, 0)[::2]
    pane = _Bay(k, window_left, window_right)
    glazing(pane, frame_h, dots=False)
    _Bay(k, door_edge, window_right).panel(paint, frame_h, lobby_height, .105)
    wall(window_right, east[0], paint, lobby_height)
    banner = _Bay(k, (2.67, 8.35), (3.48, 8.63))
    bw = banner.width
    banner.box(black, (bw / 2, .029, -.024), (bw + .014, .058, .048), bevel=.009)
    banner.box(nickel, (bw / 2, .057, -.023), (bw, .02, .038), bevel=.002)
    banner.box(nickel, (bw / 2, 1.955, -.032), (bw, .014, .014), bevel=.002)
    banner.rod(black, (bw / 2, .056, -.040), (bw / 2, 1.955, -.040), .008)
    banner.block(-.007, -.048, bw + .007, 0, 0, .067)
    banner.block(0, -.048, bw, -.025, .045, 1.963)
    corners = [banner.at(x, y, -.032) for x, y in ((0, .066), (bw, .066), (bw, 1.95), (0, 1.95))]
    if not k.printed_face('west-bund', corners):
        lines = [(.07, .07, 0x282866, 0x9575DC), (.30, .77, 0x393095, 0x9870DE),
                 (.52, .93, 0x5038B5, 0xBF91EB), (.66, 1.01, 0x271985, 0x6644BC),
                 (1.46, 1.52, 0x262692, 0x292894), (1.61, 1.88, 0x322996, 0x3C2D9A),
                 (1.64, 1.90, 0x6454BC, 0x8974E2), (2.05, 2.05, 0x242586, 0x2B2386)]
        k.mesh(print_stock, [banner.at(x, row[i] * .951, -.032) for row in lines for i, x in enumerate((0, bw))],
               [(i, i + 1, i + 3, i + 2) for i in range(0, 2 * len(lines) - 2, 2)],
               colors=[color for row in lines for color in row[2:]])
        for y, lengths, size in ((1.37, (.125, .20, .165), .040),
                                 (1.135, (.19, .105, .213, .135), .097),
                                 (.91, (.146, .199, .155), .101)):
            x = bw / 2 - (sum(lengths) + .025 * (len(lengths) - 1)) / 2
            for length in lengths:
                banner.box(paint, (x + length / 2, y * .951, -.030), (length, size, .001))
                x += length + .025

    # Beyond the roll-up, a 1.17 m return hides part of the next door.
    # At 49.12 s both doors are visible. The diamond is on the farther one.
    start, recess, far, corner, counter, _ = east
    wall(start, recess, paint)
    side = _Bay(k, recess, far)
    side.panel(paint, frame_h, height)

    def front(u0, u1):
        return _Bay(k, side.at(u0, 0, 0)[::2], side.at(u1, 0, 0)[::2])

    def office_door(u, sticker=False):
        entry = front(u, u + 1.315)
        entry.panel(black, 0, frame_h, .048)
        entry.box(oak, (.460, 1.23, .012), (.868, 2.442, .036), bevel=.003)
        entry.box(black, (.825, 1.009, .043), (.044, .152, .027), bevel=.004)
        entry.rod(black, (.825, 1.03, .053), (.825, 1.03, .096), .012)
        entry.rod(black, (.825, 1.03, .096), (.704, 1.03, .096), .011)
        entry.box(black, (.765, 2.44, .042), (.206, .058, .085), bevel=.003)
        entry.box(green, (.713, 2.406, .057), (.048, .01, .03))
        entry.box(paint, (1.105, 1.763, .016), (.215, .163, .032), bevel=.004)
        entry.box(black, (1.105, 1.508, .024), (.152, .284, .048), bevel=.008)
        entry.box(blue, (1.105, 1.505, .049), (.119, .196, .004))
        entry.block(0, -.048, entry.width, .030, 0, frame_h)
        entry.block(.691, .030, .848, .108, .933, 1.085)
        entry.block(1.029, 0, 1.181, .052, 1.366, 1.65)
        if sticker:
            # Paper and ink sit on the leaf; keep its public diamond motif.
            for radius, depth, color in ((.231, .031, 0xA01A1A), (.195, .0316, 0xC66B3D),
                                          (.184, .0322, 0x971713), (.094, .0328, 0xD59953)):
                points = [entry.at(.460 + r*radius, 1.785 + h*radius, depth)
                          for r, h in ((0, -1), (1, 0), (0, 1), (-1, 0))]
                k.mesh(print_stock, points, [(0, 1, 2, 3)], colors=[color] * 4)
            entry.block(.229, .030, .691, .033, 1.554, 2.016)

    wall(recess, side.at(1.105, 0, 0)[::2], paint, frame_h)
    office_door(1.105)
    glazing(front(2.420, 2.910), frame_h, dots=False)
    wall(side.at(2.910, 0, 0)[::2], side.at(3.340, 0, 0)[::2], paint, frame_h)
    office_door(3.340, sticker=True)

    # The later frames look almost along the glass. Give the window an
    # actual recessed interior, with only the silhouettes seen at 67.28 s.
    def dark_window(bay, desk=False):
        glazing(bay, frame_h, shaded=True)
        width, mid, half = bay.width, bay.width / 2, frame_h / 2
        bay.box(smoked, (mid, half, -.78), (width, frame_h, .02))
        for u in (.01, width - .01):
            bay.box(graphite, (u, half, -.39), (.02, frame_h, .78))
        for y in (-.010, frame_h + .010):
            bay.box(graphite, (mid, y, -.39), (width, .020, .78))
        if desk:
            bay.box(graphite, (mid, .372, -.44), (2.26, .69, .50))
            bay.box(smoked, (mid, .735, -.44), (2.30, .036, .55))
            bay.box(black, (mid, .905, -.51), (.062, .30, .094))
            bay.box(black, (mid, 1.17, -.50), (.77, .43, .048))
            bay.box(green, (mid + .344, .989, -.474), (.023, .014, .005))
            bay.box(graphite, (mid, 1.714, -.746), (.76, .953, .036))
            bay.box(smoked, (mid, 1.701, -.72), (.710, .874, .021))

    dark_window(front(4.655, 8.56), desk=True)
    wall(side.at(8.56, 0, 0)[::2], side.at(8.715, 0, 0)[::2], paint, frame_h)
    dark_window(front(8.715, side.width))

    outside = _Bay(k, corner, counter)
    # Cover the 5 mm stop on the back of the pantry veneer.
    wall(corner, outside.at(outside.width + .021, 0, .005)[::2], graphite)
    count = math.ceil(outside.width / 1.22)
    pitch = outside.width / count
    for i in range(count):
        outside.box(paint, ((i + .5) * pitch, 1.398, .01), (pitch - .003, 2.702, .02))
    outside.block(0, 0, outside.width, .02, .044, 2.75)

    # The framed end glass and pale containers close the view at 64.52 s.
    end = _Bay(k, far, corner)
    end.panel(paint, frame_h, height)
    glazing(end, frame_h, dots=False)
    for u, w, h, mat in ((.335, .486, .815, paint), (1.242, .397, .761, graphite)):
        end.box(mat, (u, h/2, .297), (w, h, .431), bevel=.012)
        end.box(black, (u, .034, .305), (w + .008, .068, .45))
        end.box(nickel, (u, h + .015, .297), (w + .012, .032, .45), bevel=.003)
        end.block(u - w/2 - .006, .072, u + w/2 + .006, .522, 0, h + .031)

    end = _Bay(k, west[-1], west[0])
    end.panel(shadow, 0, height)
    end.block(0, -.096, end.width, .04, 0, height)
    end.box(tinted, (end.width / 2, head / 2, .01), (end.width - .065, head - .11, .008))
    for u in (.021, end.width / 2, end.width - .021):
        end.box(black, (u, head / 2, .02), (.034, head, .04))
    for y in (.024, head - .024):
        end.box(black, (end.width / 2, y, .02), (end.width - .078, .048, .04))

    west_end, west_corner = west[-1], west[-2]
    turn = _Bay(k, (west_corner[0], west_corner[1] - .096), (west_end[0], west_end[1] - .096))
    turn.panel(shadow, 0, height)
    turn.block(0, -.096, turn.width, .009, 0, height)
    for i in range(4):
        mat = (graphite, black, shadow, shadow)[i]
        turn.box(mat, ((i + .5) * turn.width / 4, height / 2, .004),
                 (turn.width / 4 - .004, height, .008))
    turn.box(nickel, (.39, .394, .019), (.237, .103, .023), bevel=.004)
    turn.box(black, (.39, .394, .032), (.22, .088, .004))
    sign_arrow(turn, .39, .394, .038, -1, green, .103)
    turn.block(.27, 0, .51, .042, .342, .446)

    # Exposed services and suspended diffusers. All are below the soffit,
    # above both door clearances and out of the way of the pantry sign.
    def disk(bay, u, depth, lit):
        def center(y):
            return bay.at(u, y, depth)
        k.cyl(black, center(2.818), .019, .16, n=10)
        k.cyl(graphite, center(2.722), .161, .037, n=28, top=.135)
        k.cyl(nickel, center(2.699), .16, .011, n=28)
        k.cyl(led if lit else smoked, center(2.691), .147, .007, n=28)

    for z in (4.966, 5.038, 6.115):
        end_x = 1.717 if z < 6 else 1.24
        k.rod(black, (-7.44, 2.839, z), (end_x, 2.839, z), .024, n=12)
    for i in range(8):
        x = -6.96 + 1.16 * i
        box(black, (x, 2.877, 5.565), (.036, .042, 1.57))
        box(graphite, (x, 2.805, 5.002), (.035, .028, .17))
    for x in (-3.86, -.58):
        box(black, (x, 2.838, 5.147), (3.21, .12, .065))
        box(led, (x, 2.775, 5.147), (3.17, .008, .027))
    row = _Bay(k, west[0], west[1])
    for i in range(8):
        disk(row, .71 + 1.085 * i, .997, i >= 3)
    for depth in (.77, 1.32):
        side.rod(black, (.05, 2.84, depth), (side.width - .05, 2.84, depth), .021)
    for u in EAST_LAMPS:
        disk(side, u, EAST_DEPTH, True)
