"""X5 lounge columns and planting, estimated from the 6–8, 20–23 and 40–51 s views."""

from math import atan2, cos, dist, hypot, sin, tau
from random import Random


# Floor centres and radii. The first column uses the two silhouette tangents
# from the record-player views. Keep the leaves and walking bounds in sync.
_CENTRE_COLUMN = (-.1, 12.50, .27)
_REAR_COLUMN = (-1.68, 18.39, .32)


def _move(p, a, distance, rise=0, side=0):
    return (p[0] + distance * cos(a) - side * sin(a), p[1] + rise,
            p[2] + distance * sin(a) + side * cos(a))


def _between(p, q, t):
    return tuple(x + (y - x) * t for x, y in zip(p, q))


def _rings(k, material, profile, n, cap=False):
    """Rings run up the outside, then turn over the rim into the planter."""
    verts = [(x + r * cos(tau * i / n), y, z + r * sin(tau * i / n))
             for x, y, z, r in profile for i in range(n)]
    faces = []
    for row in range(len(profile) - 1):
        for i in range(n):
            a, b = row * n + i, row * n + (i + 1) % n
            faces.append((a, a + n, b + n, b))
    k.mesh(material, verts, faces, smooth=True)
    if cap:
        k.mesh(material, [profile[-1][:3], *verts[-n:]],
               [(0, (i+1) % n + 1, i+1) for i in range(n)])


def _footprint(k, x, z, radius, height):
    # Overlapping strips keep the aisle-side corners of the round bases walkable.
    for u, v in ((.96, .36), (.71, .71), (.36, .96)):
        k.block(x - u * radius, z - v * radius, x + u * radius, z + v * radius,
                top=height)


def _sheet(k, material, rows, colors=None):
    n = len(rows[0])
    verts = [p for row in rows for p in row]
    faces = [(i, i+1, i+n+1, i+n) for i in range(len(verts)-n) if i % n != n-1]
    k.mesh(material, verts, faces, smooth=True, colors=colors)


def _stalk(k, material, path, radius, tip):
    """Continuous tapered sections for petioles and arching flower spikes."""
    a = atan2(path[-1][2]-path[0][2], path[-1][0]-path[0][0])
    vertices, faces = [], []
    for j, p in enumerate(path):
        u, v = path[max(0, j-1)], path[min(j+1, len(path)-1)]
        r = radius + (tip-radius)*j/(len(path)-1)
        slope = r/dist(u, v)
        along = (v[1]-u[1])*slope
        down = -hypot(v[0]-u[0], v[2]-u[2])*slope
        vertices.extend((_move(p, a, along, down), _move(p, a, 0, 0, r),
                         _move(p, a, -along, -down), _move(p, a, 0, 0, -r)))
        if j:
            for i in range(4):
                b, c = j*4+i, j*4+(i+1) % 4
                faces.append((b-4, b, c, c-4))
    end = len(vertices)
    faces.append((end-1, end-2, end-3, end-4))
    k.mesh(material, vertices, faces, smooth=True)


def _fig_leaf(k, rows, mat, vein, tint, phase):
    """Share the blade outline with the veins, with no floating overlays."""
    halves = ([], [])
    for i, row in enumerate(rows):
        size = .00135 * (1 - .82*i/(len(rows)-1))
        for half, s in zip(halves, (-1, 1)):
            edge = _between(row[2], row[2+s], min(.7, size / dist(row[2], row[2+s])))
            half.append([edge, row[2+s], row[2+2*s]])
    midrib = [[], []]
    # The two lobes open out of a dark folded base. Tint the edge and
    # light-facing crown on the existing vertices, including either side
    # of every vein. No overlapping decals or transparent leaf cards.
    def blade_patch(patch, start, step):
        colors = []
        for row in range(start, start + len(patch)):
            t = row / (len(rows)-1)
            for w in (0, .54, 1)[::step]:
                value = (.65 + .31 * sin(t*2.12) + .11*w + .06*cos(t*16 + phase + 3*w))
                colors.append(sum(round(((tint >> shift) & 255) * value) << shift
                                  for shift in (16, 8, 0)))
        _sheet(k, mat, patch, colors)

    for j, half in enumerate(halves):
        step = -1 if j == 0 else 1
        patch = []
        for i, row in enumerate(half):
            midrib[j].append(row[0])
            patch.append(row[::step])
            if 0 < i < len(half)-1 and i % 2 == 0:
                blade_patch(patch, i + 1 - len(patch), step)
                end = [_between(p, q, fraction) for p, q, fraction in
                       zip(row, half[i+1], (.049, .032, .009))]
                midrib[j].append(end[0])
                _sheet(k, vein, [patch[-1], end[::step]])
                patch = [end[::step]]
        blade_patch(patch, len(half) - len(patch), step)
    _sheet(k, vein, list(zip(*midrib)))


def build(k):
    rng = Random(40612)
    ivory = k.mat("Lounge eggshell plaster", 0xE6E3DD, rough=.79)
    base = k.mat("Lounge dark reveal", 0x302E2A, rough=.47, metal=.32)
    bronze = k.mat("Planter satin umber", 0x56453E, rough=.37, metal=.34)
    soil = k.mat("Planter peat", 0x2E281D, rough=.96)
    moss = k.mat("Cushion moss", 0x394923, rough=.93)
    bark = k.mat("Ficus bark", 0x55463A, rough=.86)
    stem = k.mat("Plant stems", 0x566333, rough=.61)
    green = (k.mat("Forest wax", 0x244429, rough=.68),
             k.mat("Forest mature", 0x365223, rough=.74),
             k.mat("Forest new growth", 0x516835, rough=.65))
    fig_wax = k.mat("Ficus wax", 0x314A26, rough=.71)
    vein = k.mat("Leaf midrib", 0x617546, rough=.76)
    silver = k.mat("Silver evergreen", 0x304325, rough=.67)
    fern = k.mat("Fern pinnae", 0x41652A, rough=.74)
    blush = k.mat("Orchid blush", 0xF2D4E6, rough=.5)
    rose = k.mat("Orchid pink sepals", 0xE7B2D5, rough=.5)
    wine = k.mat("Orchid labellum", 0x9C3366, rough=.47)
    pollen = k.mat("Orchid pollen", 0xF8D08A, rough=.54)

    for x, z, radius in (_CENTRE_COLUMN, _REAR_COLUMN):
        foot = radius - .013
        _rings(k, base, [(x, 0, z, foot), (x, .06, z, foot)], 64)
        _rings(k, ivory, [(x, h, z, r) for h, r in
                          ((.06, foot), (.06, radius-.003), (.064, radius),
                           (.071, radius), (3.55, radius))], 64, cap=True)
        _footprint(k, x, z, radius, 3.55)

    def planter(x, z, r, h, foot):
        _rings(k, base, [(x, 0, z, foot), (x, .018, z, foot)], 40)
        _rings(k, bronze, [(x, y, z, radius) for y, radius in (
            (.018, foot), (.018, foot+.006), (.024, foot+.011), (h-.006, r),
            (h-.001, r-.001), (h, r-.004), (h, r-.007), (h-.003, r-.01),
            (h-.029, r-.01))], 40)
        k.mesh(soil, [(x, h-.029, z)] + [_move((x, h-.029, z), tau*i/40, r-.01)
                                       for i in range(40)],
               [(0, (i+1) % 40 + 1, i+1) for i in range(40)])
        for i in range(21):
            d = r * .71 * ((i + .5) / 21) ** .5
            p = _move((x, h-.03, z), i * 2.4, d)
            k.ell(moss, p, (r*.23, rng.uniform(.014, .029), r*.21), n=7)
        _footprint(k, x, z, r, h)
        return x, h-.033, z

    # The 300 mm record anchors the three rims and tapered sides in the
    # 44.17–48.26 s views. Each foot sits inside the lower rolled edge.
    fig = planter(-.87, 12.647, .191, .774, .136)
    orchid = planter(-.397, 11.987, .205, 1.047, .147)
    evergreen = planter(-.967, 11.982, .173, .568, .115)
    # Leave the isolated leaf tips flexible. The knee-high rosette itself
    # fills the gap between the grey chair and the tall planter.
    ex, _, ez = evergreen
    k.block(ex-.2, ez-.27, ex+.21, ez+.21, bottom=.54, top=.93)

    # The fiddle-leaf outline widens again above the waist. Each row folds
    # around its midrib, so the highlights roll across the blade as one walks.
    fiddle = (.075, .42, .64, .78, .8, .75, .7, .72, .81, .92, 1, .99, .92, .68, .043)
    lance = (.045, .4, .69, .92, 1, .91, .72, .43, .025)

    occupied = []

    def blade(root, angle, reach, lift, width, arch, mat, branch=None, striped=False, tint=None):
        phase = rng.uniform(0, tau)
        twist = rng.uniform(-.52, .52)
        shape = lance if branch is None else fiddle

        def clear(x, y, z):
            if striped:
                return (-1.455 < x and 11.435 < z < 12.315
                        and (x-orchid[0])**2 + (z-orchid[2])**2 > .212**2)
            left = -1.405 if shape is fiddle and y > .9 else -.975
            cx, cz, cr = _CENTRE_COLUMN
            return (left < x < 1.975 and 11.445 < z < 12.9
                    and (x-cx)**2 + (z-cz)**2 > (cr+.012)**2)

        obstacles = []
        if branch is not None:
            for j, other in enumerate(leaders):
                if j == branch or root[1] > other[-1][1]+.15:
                    continue
                for p, q in zip(other, other[1:]):
                    if q[1] >= root[1] or q == other[-1]:
                        x, _, z = _between(p, q, min(1, (root[1]-p[1]) / (q[1]-p[1])))
                        obstacles.append((x-root[0], z-root[2]))
                        break

        # Reorient leaves near the column and the edge of the aisle. Do not
        # flatten their outlines against an artificial bounding rectangle.
        turns = (0, .48, -.48, .95, -.95, 1.46, -1.46, 2.08, -2.08, 2.72, -2.72)
        if branch is not None:
            # Give the broadest sections of adjacent fig leaves room to open.
            def midpoints(turn):
                return [_move(root, angle+turn, reach*(t+.13), lift*(t+.16)+arch*4*t*(1-t))
                        for t in (.34, .76)]

            def space(turn):
                points = midpoints(turn)
                sep = min((dist(q, p) for q in occupied for p in points), default=1)
                return min(.15, sep) - .008*abs(turn)

            turns = sorted(turns, key=space, reverse=True)
        for turn in turns:
            a = angle + turn
            if any(-.004 < dx*cos(a)+dz*sin(a) < reach*1.14+.04
                   and abs(dz*cos(a)-dx*sin(a)) < width+.019 for dx, dz in obstacles):
                continue
            p = _move(root, a, reach*.13, lift*.16 + .014)
            rows = []
            for i, w in enumerate(shape):
                t = i / (len(shape) - 1)
                center = _move(p, a, t*reach, t*lift + arch*4*t*(1-t),
                               width*.14*sin(phase)*t*t)
                row = []
                fractions = (-1, -.54, 0, .54, 1)
                if striped:
                    # The silver field has an irregular edge on each side.
                    left = .42 + .105*sin(26*t+phase)
                    right = .43 + .092*sin(32*t-phase)
                    fractions = (-1, -left-.10, -left, 0, right, right+.10, 1)
                for f in fractions:
                    side = width * w * f
                    wave = sin(18*t + phase + f) * abs(f)**3
                    y = side * twist * (2*t-1) + abs(side) * (.22 - .28*abs(f) + .12*wave)
                    sweep = reach*.11*sin(tau*.5*t)*abs(f) if shape is fiddle else -.09*abs(side)
                    row.append(_move(center, a, sweep, y, side*(1 + .04*wave)))
                rows.append(row)
            if all(clear(*point) for row in rows for point in row):
                break
        else:
            return
        _stalk(k, stem, (root, _between(p, rows[1][len(rows[1])//2], .12)),
               width*.04, width*.021)
        if shape is fiddle:
            occupied.extend(midpoints(turn))
            _fig_leaf(k, rows, mat, vein, tint, phase)
        elif striped:
            colors = []
            for i in range(len(rows)):
                if i < 2:
                    colors.extend((0x0C200D, 0x0F2412, 0x1F3019, 0x283921,
                                   0x22351A, 0x0C2111, 0x0B1D0C))
                else:
                    colors.extend((0x152D15, 0x1C3417, 0x304423, 0x425337,
                                   0x334625, 0x162A14, 0x1B2E16))
            _sheet(k, mat, rows, colors)
        else:
            _sheet(k, mat, rows)

    # The fork and four exposed stems are aligned to the 44–48 s reverse
    # views. Two short shoots fill the low side facing the flower planter.
    def limb(dx, y, dz):
        return fig[0]+dx, y, fig[2]+dz

    fork = limb(-.007, .844, .006)
    _rings(k, bark, [(*limb(-.015, fig[1], .003), .026),
                     (*limb(-.012, .80, .003), .021), (*fork, .023)], 12, cap=True)
    leaders = (
        (fork, limb(.002, .875, -.033), limb(.013, .914, -.056), limb(.035, 1.145, -.107),
         limb(-.044, 1.395, -.212), limb(-.124, 1.612, -.30)),
        (fork, limb(0, .91, -.026), limb(-.024, 1.237, -.072),
         limb(-.101, 1.457, -.103), limb(-.182, 1.691, -.133)),
        (fork, limb(.020, .91, .008), limb(.064, 1.296, .005),
         limb(.147, 1.566, -.056), limb(.151, 1.794, -.095), limb(.107, 1.99, -.118)),
        (fork, limb(-.017, .875, .029), limb(-.026, .93, .058), limb(-.063, 1.266, .093),
         limb(-.146, 1.487, .105), limb(-.212, 1.725, .078), limb(-.258, 1.925, .048)),
    )
    for branch, path in enumerate(leaders):
        radius = (.009, .0075, .015, .012)[branch]
        _rings(k, bark, [(*p, radius - (radius-.004)*i/(len(path)-1))
                         for i, p in enumerate(path)], 9, cap=True)
        count = 5 if branch < 2 else 7
        crown = path[-3:] if branch < 2 else path[-4:]
        for j, (p, q) in enumerate(zip(crown, crown[1:])):
            for i in range(count):
                root = _between(p, q, (i+1)/count)
                growth = (j + (i+1)/count)/(len(crown)-1)
                lift = rng.uniform(-.068, .068) - .166 + .329*growth
                # The lower leaves facing the aisle reveal the divided trunk.
                if branch in (1, 3):
                    lift += .052*(1-growth)
                # The last leaves open in a fan at nearly the same height.
                if j == len(crown)-2 and i >= count-3:
                    lift = .158 + .03*(count-1-i) + .4*(lift-.18)
                reach = rng.uniform(.175, .262) - abs(lift)*.24
                shade = rng.choice((0, 1, 1, 2)) if j else rng.choice((0, 1))
                blade(root, (i+count*j)*2.4 + branch, reach, lift, rng.uniform(.072, .11),
                      rng.uniform(.023, .043), fig_wax, branch, tint=(0x253C20, 0x375327, 0x4A652C)[shade])

    # Silver-striped foreground rosette and the darker understory of the tall pot.
    for side in (-1, 0, 1):
        crown = _move(evergreen, 0, -.012, 0, .067*side)
        for i in range(14):
            a = i * 2.4 + side
            t = i / 14
            root = _move(crown, a, .049*(1-t), .046 + t*.074)
            _stalk(k, stem, (crown, root), .004, .003)
            blade(root, a, .245-.067*t, -.049 + t*.237, rng.uniform(.043, .061),
                  .085, silver, striped=True)
    for i in range(14):
        # Leave a slot for the fern at the table end of the pot.
        a = -1.45 + .343*i
        root = _move(orchid, a, .032 + .035*(i % 2))
        blade(root, a, .177 - .019*(i % 2), rng.uniform(.041, .104), .068, .049, green[0])
    for j, a in enumerate((-.58, -1.31, .86)):
        end = _move(orchid, a, (.195, .134, .094)[j], .548 + .052*j)
        _stalk(k, stem, (orchid, end), .006, .003)
        for i in range(10):
            blade(_between(orchid, end, .56 + .048*i), a + i*2.4, .212,
                  rng.uniform(-.095, .12), .059, .056, green[i % 2])

    # Fern pinnae spill over the low side of the bronze lip.
    for i in range(9):
        a = 3.41 + i*.118
        base_point = _move(orchid, a, .11)
        rise = .16 + .038*sin(i*2.5)
        fall = .012 + .041*cos(i*3.7)
        run = .194 + .039*cos(i*1.7)
        path = [base_point]
        for j in range(1, 13):
            t = j/12
            tip = _move(base_point, a, run*t, 4*rise*t*(1-t)-fall*t)
            path.append(tip)
            for sign in (-1, 1):
                b = a + sign*1.11
                length = .054 * (1 - .85*t*t)
                rise_tip = length * (.51-1.32*t)
                mid = _move(tip, b, length*.52, .006+rise_tip*.5)
                k.mesh(fern, [tip, _move(mid, b, 0, -.008, -.009), mid,
                              _move(mid, b, 0, -.001, .009), _move(tip, b, length, rise_tip)],
                       [(0, 2, 1), (0, 3, 2), (1, 2, 4), (2, 3, 4)])
        _stalk(k, fern, path, .0021, .0008)

    def flower(center, yaw, scale):
        # Two broad petals overlap three narrower sepals. The curled lip faces
        # out from the spray, with a pale column above its darker centre.
        def petal(angle, length, breadth, depth, material):
            verts, faces = [], []
            for i, w in enumerate((.1, .54, .87, 1, .82, .06)):
                t = i/5
                for side in (-1, 0, 1):
                    u, v = length*t, side*w*breadth
                    forward = depth*t + .005*sin(t*tau/2) + .004*abs(side)*w
                    verts.append(_move(center, yaw, forward*scale,
                                       (u*cos(angle)-v*sin(angle))*scale,
                                       (u*sin(angle)+v*cos(angle))*scale))
                if i:
                    b = 3*i
                    faces.extend(((b-3, b, b+1, b-2), (b-2, b+1, b+2, b-1)))
            k.mesh(material, verts, faces, smooth=True)

        for a in (0, 2.36, -2.36):
            petal(a, .041, .0165, -.004, rose)
        for a in (1.28, -1.28):
            petal(a, .047, .026, .005, blush)
        for a in (2.61, -2.61):
            petal(a, .022, .009, .019, wine)
        k.ell(pollen, _move(center, yaw, .009, .001), (.005, .005, .005), n=7)

    # The cabinet-side arch droops below the other two. The near blossoms
    # span roughly 180 mm across the pot in the 47.58–49.12 s close-ups.
    for yaw, reach, rise, drop, side in (
        (3.27, .145, .88, .697, 1),
        (2.99, .104, .81, .637, 1),
        (2.75, .278, .72, .58, -1),
    ):
        path = [_move(orchid, yaw, .044)]
        for j in range(1, 12):
            t = j/11
            c = _move(orchid, yaw, .044 + reach*t*t, t*(rise-drop*t))
            path.append(c)
            if j >= 6:
                sign = side*(-1)**j
                bud = _move(c, yaw, .014, .011, sign*.023)
                _stalk(k, stem, (c, bud), .0019, .0015)
                if j == 11:
                    k.ell(rose, bud, (.006, .009, .006), n=8)
                else:
                    flower(bud, yaw + sign*.34, .93 - .042*(j-6))
        _stalk(k, stem, path, .0033, .0015)
