"""X5 406, looking in from the shared area. Local Y-up metres.

Door swing and fittings follow the entrance footage at 00:02 and 01:00–01:02.
Dimensions are estimates. The notice and access panel use anonymous graphics.
"""

from math import cos, pi, radians, sin
from x5_daylight import JAMB


def _loop(k, mat, center, radii, angle, section, steps, smooth):
    """Sweep a small section along the lower arc of an ellipse in the YZ plane."""
    verts, faces = [], []
    cx, cy, cz = center
    ry, rz = radii
    n = len(section)
    for i in range(steps + 1):
        a = (2*i/steps - 1) * angle
        for dx, dr in section:
            verts.append((cx + dx, cy - (ry + dr)*cos(a), cz + (rz + dr)*sin(a)))
        if i:
            for j in range(n):
                p, q = (i-1)*n + j, (i-1)*n + (j+1) % n
                faces.append((p, p+n, q+n, q))
    for j in range(1, n-1):
        end = steps*n
        faces.extend(((0, j, j+1), (end, end+j+1, end+j)))
    k.mesh(mat, verts, faces, smooth=smooth)


def _side_window(k, white, ivory, steel, grey, coral):
    """Short glazed return behind desk B, between the column and the open door."""
    frame = k.mat('Sill powder coat', 0xd9d6cb, rough=.42, metal=.12)
    blind = k.mat('Sill sunscreen', 0xe5e3dd, rough=.86, texture='fabric')
    pink = k.mat('406 insulated mug rose', 0xa93f66, rough=.57)
    green = k.mat('406 insulated mug mint', 0x228d47, rough=.58)
    orange = k.mat('Sill tangerine', 0xfc6919, rough=.39)
    lime = k.mat('406 folded lime cloth', 0xc3d959, rough=.76)

    # IMG_4293 opens on this bay with the blind raised. Keep the same
    # uprights and open the view through to the east side of the campus.
    z0, z1 = 3.32, JAMB
    mid, span = (z0 + z1) / 2, z1 - z0
    k.box(frame, (2.608, .091, mid), (.146, .060, span))
    k.box(frame, (2.661, 2.7205, mid), (.040, .065, span))
    for z in (z0 + .015, 4.88, z1 - .015):
        k.box(frame, (2.660, 1.405, z), (.040, 2.568, .030))
        k.box(steel, (2.639, 1.405, z), (.003, 2.568, .012))
    for y in (.36, .72, 1.345, 1.825, 2.305):
        k.box(frame, (2.6065, y - .010, mid), (.143, .020, span))
        k.box(steel, (2.540, y - .023, mid), (.010, .006, span))
    # Narrow supports in the corner at the door end. Stop each one at the shelf.
    for lo, hi in ((.121, .34), (.36, .70), (.72, 1.325),
                   (1.345, 1.805), (1.825, 2.285), (2.305, 2.643)):
        for x in (2.552, 2.619):
            k.box(frame, (x, (lo+hi)/2, 4.88), (.018, hi-lo, .024))
    k.box(frame, (2.592, 2.648, 4.88), (.100, .010, .026))
    k.block(2.535, z0, 2.70, z1, top=2.75)

    start, end, hem, axle = 4.16, 5.045, 2.525, 2.698
    center, width = (start + end) / 2, end - start
    cloth_x = 2.528
    axle_x = cloth_x + .041
    k.rod(steel, (axle_x, axle, start), (axle_x, axle, end), .040, n=16)
    k.box(blind, (cloth_x, (hem+axle)/2, center), (.003, axle-hem, width-.012))
    k.box(frame, (cloth_x, hem, center), (.012, .016, width))
    for z in (start, end):
        k.box(frame, (axle_x, axle, z), (.096, .080, .010))
        k.box(frame, (axle_x+.014, 2.745, z), (.120, .016, .016))
    k.rod(frame, (axle_x, axle, end), (axle_x, axle, end+.018), .024, n=12)
    # Keep both runs of the cord in front of the exposed shelf edges.
    arc = [(2.5245 + .007*cos(i*pi/8), .425 - .007*sin(i*pi/8), end+.012)
           for i in range(9)]
    loop = [(axle_x+.020, axle, end+.012), (arc[0][0], 2.58, end+.012), *arc,
            (arc[-1][0], 2.58, end+.012), (axle_x-.022, axle, end+.012)]
    for a, b in zip(loop, loop[1:]):
        k.rod(frame, a, b, .0016, n=5)
    # The cord and the stored items project beyond the lower shelf, too.
    k.block(2.515, 4.11, 2.535, 5.225, bottom=.36, top=2.74)

    # Dried bouquet and a tissue pack on the two shelves by the column.
    stem = k.mat('406 eucalyptus stems', 0x736849, rough=.86)
    petals = [k.mat('406 dried flowers', color, rough=.85) for color in
              (0x8c345f, 0xbd5d7e, 0x81365b, 0xe5b5a5, 0xb18457)]
    k.cyl(ivory, (2.596, 1.908, 4.32), .064, .166, n=24, top=.074)
    for h in (1.837, 1.968, 1.985):
        k.cyl(white, (2.596, h, 4.32), .075, .006, n=24)
    for j in range(23):
        a, reach = j*2.4, .05+.01*(j % 11)
        x = 2.58 + .53*reach*cos(a)
        y = 2.195 - reach*.65 + .025*sin(7*a)
        z = 4.32 + reach*sin(a)
        k.rod(stem, (2.596, 1.943, 4.32), (x, y, z), .0018, n=6)
        for leaf in range(3):
            k.ell(petals[(j + leaf//2) % len(petals)], (x+.01*cos(leaf*2), y-.014*leaf, z+.012*sin(leaf*2)),
                  (.014, .022, .018), n=8, rot=(.7*cos(a), a, .5*sin(a)))
    k.box(ivory, (2.594, 1.387, 3.902), (.125, .084, .189), bevel=.015)
    for j in range(5):
        k.box(white, (2.589+.009*j, 1.441, 3.902), (.003, .045, .121+j*.005),
              rot=(.16*sin(j), .08, .21*j-.6))

    # Pink padded loop and a few stored items
    # on the two lowest shelves. All packaging is unprinted.
    section = [(.046*cos(i*pi/4), .043*sin(i*pi/4)) for i in range(8)]
    _loop(k, pink, (2.594, .865, 4.15), (.102, .130), .58*pi, section, 18, True)
    for dz in (-.126, .126):
        k.ell(pink, (2.594, .890, 4.15+dz), (.046, .042, .043), n=10)
    for i in range(-4, 5):
        a = i * .116*pi
        k.ell(coral, (2.549, .865-.102*cos(a), 4.15+.130*sin(a)), (.003, .010, .009), n=6)
    k.box(orange, (2.595, .406, 4.258), (.144, .092, .288), bevel=.002)
    k.box(white, (2.590, .473, 4.23), (.141, .042, .198), bevel=.003)
    k.box(ivory, (2.598, .391, 4.766), (.142, .062, .144), bevel=.002)
    k.box(orange, (2.598, .425, 4.766), (.142, .006, .144))
    k.cyl(ivory, (2.597, .468, 4.564), .069, .216, top=.077, n=24)
    k.cyl(grey, (2.597, .576, 4.564), .079, .022, n=24)
    k.cyl(white, (2.597, .587, 4.564), .068, .006, n=24)
    k.cyl(ivory, (2.577, .600, 4.542), .040, .020, n=16)
    k.rod(grey, (2.577, .608, 4.542), (2.572, .688, 4.529), .003, n=6)

    # The green bag folds over the ledge at the short pane by the door.
    k.box(frame, (2.608, 1.001, 5.149), (.144, .012, .152))
    k.box(green, (2.590, 1.015, 5.149), (.124, .016, .152), bevel=.004)
    k.box(green, (2.524, .973, 5.146), (.006, .085, .068), bevel=.002, rot=(.34, 0, -.08))
    k.box(lime, (2.590, 1.035, 5.150), (.138, .024, .134), bevel=.007)
    k.box(lime, (2.583, 1.055, 5.163), (.124, .018, .104), bevel=.005, rot=(.065, .095, -.065))
    strap = [(-.0035, -.0115), (.0035, -.0115), (.0035, .0115), (-.0035, .0115)]
    for x, y, r in ((2.531, .795, .054), (2.522, .806, .043)):
        for dz in (-r, r):
            k.box(green, (x, (1.015+y)/2, 5.149+dz), (.007, 1.015-y, .023), bevel=.002)
            if x < 2.53:
                k.box(green, (2.527, 1.014, 5.149+dz), (.015, .007, .022))
        _loop(k, green, (x, y, 5.149), (r, r), pi/2, strap, 10, False)


def _cutout(k, white, ink, blue, violet, x, y, z, on_glass):
    """Anonymous printed boards over the plaque and on the glass by the cartons."""
    # Each profile station gives x and the lower and upper edges. The broad
    # right crest over the plaque is on the left on the smaller, lower board.
    profile = (
        (-.246, .105, .188), (-.230, .034, .231), (-.198, .015, .266),
        (-.171, .022, .273), (-.129, .035, .251), (-.098, .012, .221),
        (-.061, .003, .234), (-.015, .019, .210), (.029, .036, .224),
        (.077, .028, .199), (.117, .046, .222), (.155, .038, .220),
        (.185, .044, .207), (.211, .026, .219), (.238, .044, .182),
        (.246, .122, .157),
    )
    stations = profile if on_glass else [(-u, low, high) for u, low, high in reversed(profile)]
    verts, faces = [], [(0, 3, 2, 1)]
    for u, low, high in stations:
        i = len(verts)
        verts.extend(((x+u, y+low, z), (x+u, y+high, z),
                      (x+u, y+high, z+.005), (x+u, y+low, z+.005)))
        if i:
            for j in range(4):
                a, b = i + j, i + (j+1) % 4
                faces.append((a-4, b-4, b, a))
    faces.append((i, i+1, i+2, i+3))
    k.mesh(white, verts, faces)

    def band(m, u, v, width, height):
        px = x + (u if on_glass else -u)
        k.box(m, (px, y+v, z+.0055), (width, height, .0016))

    band(ink, .053, .078, .305, .04)
    band(blue, -.019, .145, .166, .047)
    band(ink, .143, .145, .122, .047)
    px = x + (-.165 if on_glass else .165)
    k.rod(blue, (px, y+.173, z+.004), (px, y+.173, z+.0065), .057, n=20)
    k.box(white, (px, y+.173, z+.007), (.052, .052, .0015), rot=(0, 0, pi/4))
    band(violet, -.165, .078, .096, .047)


def _drawer(k, material, x, y, z):
    """Open injection-moulded tray. The outer lip rides on the side rails."""
    # Profiles describe the outside, the rolled top edge and then the inside.
    sections = (
        (.141, .189, .000), (.146, .194, .004), (.155, .203, .107),
        (.162, .210, .107), (.163, .211, .119), (.161, .209, .122),
        (.153, .201, .122), (.151, .199, .119), (.141, .189, .006),
    )
    verts, faces = [], []
    for w, d, h in sections:
        for corner, (sx, sz) in enumerate(((-1, 1), (1, 1), (1, -1), (-1, -1))):
            for j in range(4):
                a = pi - (corner + j / 3) * pi / 2
                verts.append((x + sx * (w - .012) + .012 * cos(a),
                              y + h, z + sz * (d - .012) + .012 * sin(a)))
    for row in range(0, len(verts) - 16, 16):
        for i in range(16):
            a, b = row + i, row + (i + 1) % 16
            faces.append((a, b, b + 16, a + 16))
    for start in (0, len(verts) - 16):
        center = len(verts)
        verts.append((x, verts[start][1], z))
        for i in range(16):
            a, b = start + i, start + (i + 1) % 16
            faces.append((center, a, b) if start else (center, b, a))
    k.mesh(material, verts, faces)


def _low_rack(k, white, green, canvas, rubber, steel):
    """Seen behind the roll-up stand as the camera backs out at 2.45–2.97 s."""
    # A low white open frame. The short rails sit on either side of the
    # roll-up foot. The tray and the case clear it by at least 30 mm.
    for x in (-.004, .526):
        for z in (6.270, 6.383):
            k.cyl(white, (x, .235, z), .008, .47, n=8)
        for y in (.057, .369, .414, .462):
            k.rod(white, (x, y, 6.270), (x, y, 6.383), .006, n=8)
        for dz in (-.028, .028):
            k.rod(white, (x, .369, 6.318+dz), (x, .462, 6.336+dz), .005, n=6)
    for z in (6.270, 6.383):
        k.rod(white, (-.004, .462, z), (.526, .462, z), .008, n=8)
        k.box(white, (.261, .332, z), (.530, .086, .008))
    for y in (.057, .295):
        k.box(white, (.261, y, 6.327), (.530, .013, .111))
    k.box(green, (.191, .175, 6.326), (.366, .223, .084), bevel=.007)
    k.block(-.012, 6.262, .534, 6.391, top=.47)

    # Separate soft file case, two zipper tracks and a pair of silver pulls.
    k.box(canvas, (.160, .234, 6.140), (.346, .468, .145), bevel=.034)
    k.box(rubber, (.160, .225, 6.074), (.321, .412, .020), bevel=.008)
    for side in (-1, 1):
        z = 6.140 + side*.023
        points = [(-.013, .030, z), (-.013, .435, z), (-.002, .455, z),
                  (.020, .468, z), (.300, .468, z), (.322, .455, z),
                  (.333, .435, z), (.333, .030, z)]
        for a, b in zip(points, points[1:]):
            k.rod(rubber, a, b, .005, n=7)
        k.rod(steel, (.100, .471, z), (.132, .473, z-side*.010), .004, n=7)
    k.block(-.018, 6.064, .338, 6.213, top=.477)


def _backpack(k, fabric, binding, zipper, piping, metal):
    """Soft bag against the left wall, distinct from the case behind the carts.

    The desk corners and window rails in the 1.55, 1.94 and 2.45 s views put
    the feet at z=5.86 and the handle at z=5.81. Its front points along +X.
    """
    def shell(mat, rings):
        n = 24
        vertices, faces = [], []
        for y, x, z, depth, width in rings:
            for i in range(n):
                a = 2 * pi * i / n
                # Gently square off the canvas sides, leaving a crease by each gusset.
                c, s = cos(a), sin(a)
                scale = (abs(c) ** 3 + abs(s) ** 3) ** (-1 / 3)
                fold = 1 - .044 * (sin(3 * a + y * 10) * s) ** 2
                vertices.append((x + depth * c * scale * fold, y, z - width * s * scale))
        for row in range(0, len(vertices) - n, n):
            for i in range(n):
                a, b = row + i, row + (i + 1) % n
                faces.append((a, b, b + n, a + n))
        for row, (y, x, z, _, _) in ((0, rings[0]), (len(vertices) - n, rings[-1])):
            center = len(vertices)
            vertices.append((x, y, z))
            for i in range(n):
                a, b = row + i, row + (i + 1) % n
                faces.append((center, a, b) if row else (center, b, a))
        k.mesh(mat, vertices, faces, smooth=True)

    body = (
        (.000, -2.495, 5.862, .084, .126),
        (.018, -2.494, 5.862, .108, .151),
        (.059, -2.491, 5.859, .120, .171),
        (.156, -2.496, 5.848, .122, .177),
        (.246, -2.515, 5.842, .116, .171),
        (.345, -2.528, 5.831, .108, .146),
        (.424, -2.542, 5.814, .087, .115),
        (.459, -2.548, 5.808, .066, .079),
        (.474, -2.550, 5.808, .033, .038),
    )
    pocket = (
        (.026, -2.388, 5.864, .015, .097),
        (.041, -2.383, 5.864, .037, .123),
        (.109, -2.382, 5.854, .043, .135),
        (.200, -2.393, 5.845, .042, .126),
        (.269, -2.410, 5.838, .032, .113),
        (.310, -2.422, 5.832, .019, .080),
        (.322, -2.427, 5.830, .011, .054),
    )
    shell(fabric, body)
    shell(fabric, pocket)

    def cord(mat, points, r):
        for a, b in zip(points, points[1:]):
            k.rod(mat, a, b, r, n=7)

    for side in (-1, 1):
        cord(zipper, [(x + depth * .52, y, z + side * width * .964)
                      for y, x, z, depth, width in body[1:]], .004)
        cord(piping, [(x + depth * .61, y, z + side * width * .907)
                      for y, x, z, depth, width in pocket], .0018)
        cord(binding, [(-2.545, .423, 5.81 + side * .077),
                       (-2.645, .367, 5.822 + side * .108),
                       (-2.657, .206, 5.86 + side * .137),
                       (-2.592, .097, 5.86 + side * .142)], .016)
    cord(binding, [(-2.551, .45 + .061 * sin(i * pi / 10), 5.813 + .065 * cos(i * pi / 10))
                   for i in range(11)], .009)
    cord(zipper, [(-2.396, .263, 5.949), (-2.381, .263, 5.923),
                  (-2.376, .263, 5.884), (-2.374, .260, 5.829),
                  (-2.375, .257, 5.778), (-2.386, .251, 5.731)], .004)
    k.rod(metal, (-2.376, .263, 5.886), (-2.363, .236, 5.879), .003, n=8)
    cord(binding, [(-2.539, .047, 5.698), (-2.498, .006, 5.625),
                   (-2.422, .006, 5.624), (-2.416, .043, 5.735)], .006)
    k.block(-2.675, 5.66, -2.335, 6.035, top=.52)


def build(k):
    frame = k.mat('406 graphite powder coat', 0x242426, rough=.42, metal=.36)
    rubber = k.mat('406 gaskets', 0x141518, rough=.76)
    steel = k.mat('406 brushed hardware', 0xb2b3af, rough=.32, metal=.76)
    glass = k.mat('406 clear glass', 0xc4d8db, alpha=.08, metal=.15, rough=.12)
    frost = k.mat('406 etched squares', 0xc3c3bd, rough=.74, alpha=.76)
    white = k.mat('406 warm enamel', 0xeeeae2, rough=.48)
    ivory = k.mat('406 moulded drawers', 0xdedcd5, rough=.62)
    grey = k.mat('406 drawer recess', 0x8b8a86, rough=.79)
    blue = k.mat('Sill azure', 0x2864bc, rough=.33)
    # The packed oak texture already carries the warm brown of the grain.
    oak = k.mat('406 light oak', 0xffead1, rough=.58, texture='wood')
    edge = k.mat('406 end grain', 0xe2caaf, rough=.6, texture='wood')
    screen = k.mat('406 access display', 0x739ef4, rough=.18, emit=.72)
    indicator = k.mat('406 reader indicators', 0xf273d0, rough=.32, emit=1.15)
    coral = k.mat('406 coral accent', 0xe67472, rough=.42, emit=.12)
    violet = k.mat('406 violet banner', 0x472779, rough=.63)
    lilac = k.mat('406 lavender print', 0xbcb0d5, rough=.67)
    ink = k.mat('406 indigo print', 0x49485e, rough=.72)
    canvas = k.mat('406 charcoal canvas', 0x303034, rough=.86, texture='fabric')
    kraft = k.mat('406 cardboard', 0xaa805c, rough=.88)
    red = k.mat('406 oxblood boxes', 0x9e3540, rough=.84)
    green = k.mat('406 sage', 0x557457, rough=.79)
    plaster = k.mat('Hall plaster', 0xe8e6df, rough=.81)

    _side_window(k, white, ivory, steel, grey, coral)

    # Full-height, butt-glazed panels. The black reader post is also the latch jamb.
    wall = 6.60
    left, right = 1.29, 2.29
    height = 2.75
    head = 2.60
    post = .87
    span = post + 2.66
    pane = span / 3
    # The office ceiling stops at z=6.600 and the corridor soffit at y=2.898.
    k.box(plaster, (0, 2.824, 6.633), (5.4, .148, .066))
    k.block(-2.70, wall - .045, post, wall + .045, top=height)
    k.block(post, wall - .08, left, wall + .08, top=height)
    k.block(right, wall - .08, 2.70, wall + .08, top=height)
    k.box(frame, (-2.68, 1.375, wall), (.04, height, .09))
    # Black edge seals close the glazing rebates and the rounded rail ends.
    for x in (-2.659, post - .001):
        k.box(rubber, (x, height/2, wall), (.002, height-.16, .026))
    k.box(rubber, (0, height-.002, wall+.021), (5.396, .005, .016))
    for y in (.035, height - .035):
        k.box(frame, (post - span/2, y, wall), (span, .07, .09), bevel=.002)
        k.box(rubber, (post - span/2, .075 if y < 1 else height - .075, wall),
              (span, .01, .034))
    for i in range(3):
        x = -2.66 + pane * i
        k.box(glass, (x + pane/2, 1.375, wall), (pane-.004, height - .16, .012))
        if i:
            k.box(frost, (x, 1.375, wall), (.004, height - .16, .013))
    dots, faces = [], []
    for i in range(int((span-.068)/.076) + 1):
        x, y = -2.614 + i * .076, 1.39 + (i % 2) * .05
        j = len(dots)
        dots.extend((x + dx, y + dy, wall + .0075)
                    for dx, dy in ((-.0215, -.0215), (.0215, -.0215),
                                   (.0215, .0215), (-.0215, .0215)))
        faces.append((j, j + 1, j + 2, j + 3))
    k.mesh(frost, dots, faces)

    k.box(frame, ((post + left - .004) / 2, 1.375, wall), (left - post - .004, height, .16), bevel=.003)
    k.box(frame, (right+.042, 1.375, wall), (.076, height, .16), bevel=.003)
    pier = 2.70 - right - .08
    k.box(plaster, (2.70-pier/2, 1.375, wall), (pier, height, .14))
    k.box(frame, (2.70-pier/2, .032, wall), (pier, .064, .15))
    k.box(frame, ((left + right) / 2, (height + head) / 2, wall),
          (right - left + .008, height - head, .16))
    for x in (left - .002, right + .002):
        k.box(rubber, (x, head / 2, wall + .049), (.004, head, .018))
    k.box(steel, (left - .0025, 1.03, wall - .015), (.003, .18, .044))
    k.box(rubber, (left - .0005, 1.03, wall - .015), (.001, .042, .019))
    for y in (.958, 1.102):
        k.rod(frame, (left - .002, y, wall - .015), (left, y, wall - .015), .003, n=8)

    # Right-hand hinge. Local -X follows the leaf, +Z is the corridor face.
    # Opening slightly past square keeps the lever and leaf out of the clear path.
    angle = radians(-104)
    pivot_x, pivot_z = right + .035, wall - .09
    width = right - left - .009

    def door_point(u, y, v=0):
        return (pivot_x - u * cos(angle) + v * sin(angle),
                y, pivot_z + u * sin(angle) + v * cos(angle))

    def door_box(material, u, y, v, size, bevel=0):
        k.box(material, door_point(u, y, v), size, bevel=bevel, rot=(0, angle, 0))

    door_box(oak, width / 2, head/2, 0, (width, head - .024, .048), .003)
    door_box(edge, width, head/2, 0, (.003, head - .026, .046))
    for y in (.25, 1.32, 2.34):
        k.cyl(steel, (pivot_x - .025, y, pivot_z + .009), .009, .126, n=12)
        door_box(frame, .032, y, .0245, (.076, .118, .003))
        for dy in (-.031, .031):
            k.cyl(rubber, (pivot_x - .025, y + dy, pivot_z + .009), .0095, .003, n=12)
            k.rod(steel, door_point(.052, y + dy, .026), door_point(.052, y + dy, .027),
                  .004, n=8)
    latch = width - .082
    lever_u, lever_v = latch - .06, .084
    lever_size = (.151, .023, .026)
    door_box(steel, width + .002, 1.03, 0, (.003, .185, .032))
    door_box(frame, width + .006, 1.03, 0, (.009, .032, .013), .002)
    for side in (-1, 1):
        door_box(frame, latch, 1.01, side * .029, (.052, .191, .012), .005)
        k.rod(frame, door_point(latch, 1.03, side * .034),
              door_point(latch, 1.03, side * .082), .014, n=14)
        door_box(frame, lever_u, 1.03, side * lever_v, lever_size, .006)
        k.rod(steel, door_point(latch, .961, side * .035),
              door_point(latch, .961, side * .039), .009, n=12)
    door_box(steel, width - .214, head-.05, .028, (.185, .034, .01), .003)
    # Past 90 degrees the free end sits well behind the hinge line. Bound
    # both levers together, leaving the diagonal approach to desk B open.
    near, far = lever_u - lever_size[0]/2, lever_u + lever_size[0]/2
    reach = lever_v + lever_size[2]/2 + .001
    split_u = near - .025
    split_z = door_point(split_u, 0)[2]
    k.block(door_point(near, 0, reach)[0], door_point(width, 0)[2] - .012,
            door_point(far, 0, -reach)[0], split_z, top=head)
    k.block(right, split_z, door_point(split_u+.008, 0, -.025)[0],
            pivot_z + .015, top=head)

    # The reader and plaque use the same post axis in the 60.78–62.31 s views.
    x = (post + left - .004)/2
    plaque = 1.817
    k.box(steel, (x, plaque, 6.69), (.304, .208, .023), bevel=.007)
    k.box(ivory, (x, plaque+.052, 6.704), (.295, .094, .006), bevel=.002)
    k.box(white, (x, plaque-.05, 6.704), (.295, .098, .006), bevel=.002)
    k.printed_face('company-name', [(x+u, plaque+h, 6.708) for u,h in
                                    ((-.105,-.081),(.105,-.081),(.105,-.024),(-.105,-.024))])
    k.label(frame, '406', (x - .068, plaque+.039, 6.709), .047)
    # Poses estimated from the changing perspective at 60.54 s and 61.18 s.
    k.box(rubber, (x-.004, plaque+.173, 6.693), (.246, .119, .028))
    _cutout(k, white, ink, blue, violet, x-.046, plaque+.065, 6.7068, False)
    _cutout(k, white, ink, blue, violet, -.316, .379, 6.6055, True)
    reader = 1.56
    k.box(rubber, (x, reader, 6.70), (.170, .28, .046), bevel=.012)
    k.box(screen, (x, reader-.005, 6.724), (.139, .210, .004), bevel=.001)
    for dx in (-.034, .034):
        py = reader + .118
        k.rod(ink, (x + dx, py, 6.722), (x + dx, py, 6.726), .008, n=12)
        k.rod(indicator, (x + dx, py, 6.7257), (x + dx, py, 6.7275), .005, n=10)
    k.rod(steel, (x, reader-.122, 6.722), (x, reader-.122, 6.724), .007, n=12)
    k.box(coral, (x, reader-.043, 6.727), (.046, .046, .001), rot=(0, 0, pi / 4))
    k.box(white, (x, reader+.037, 6.727), (.075, .006, .001))

    # The small white card above the switches at 2.62–2.94 s stays unprinted.
    k.box(white, (x+.041, 1.43, wall-.081), (.101, .058, .002))
    # The green case sits under a grey rocker.
    for row in (0, 1):
        y = 1.34 - row * .114
        for side in (-1, 1):
            px = x + side * .054
            housing = green if row and side == -1 else white
            pad = grey if not row and side == -1 else ivory
            k.box(housing, (px, y, 6.506), (.098, .098, .031), bevel=.004)
            k.box(pad, (px, y, 6.486), (.076, .054 if row else .081, .011), bevel=.003)
            if row:
                k.box(housing, (px, y + .012, 6.479), (.048, .006, .003))

    # A short loop, a rounded bundle of leaves and a flared wrap beneath the bow.
    tie = (x + .012, reader - .390, 6.746)
    loop = (x + .006, reader - .205, 6.731)
    for side in (-1, 1):
        k.rod(grey, (x + side * .033, reader - .136, 6.709), loop, .0035)
    k.rod(grey, loop, tie, .0035)
    k.ell(green, (tie[0], tie[1] + .080, 6.744), (.063, .073, .036), n=12)
    for i in range(10):
        a = i * pi / 5
        px = tie[0] + .048 * sin(a)
        py = tie[1] + .080 + .043 * cos(a)
        pz = tie[2] + .013 + .010 * (i % 3)
        k.ell(green, (px, py, pz), (.031, .046, .015), n=8, rot=(.18, .2, -a))
        if i in (1, 3, 8):
            for j in range(4):
                b = j * pi / 2
                k.ell(ivory, (px + .008 * cos(b), py + .008 * sin(b), pz + .016),
                      (.008, .006, .004), n=8)
    for side in (-1, 1):
        last = tie
        for j in range(1, 9):
            a = j * pi / 4
            px = tie[0] + side * (.043 * (1 - cos(a)) + .013 * sin(a))
            point = (px, tie[1] + .024 * sin(a), tie[2] + .021 * (1 - cos(a)))
            k.rod(steel, last, point, .0025, n=6)
            last = point
    k.cyl(green, (tie[0], tie[1] - .02, tie[2]), .008, .053, n=8)
    k.cyl(grey, (tie[0], tie[1] - .082, tie[2]), .052, .11, n=9, top=.012)
    for i in range(-3, 4):
        k.rod(steel, tie, (tie[0] + .024 * i, tie[1] - .146 + .011 * abs(i),
                           tie[2] + .056 - .004 * abs(i)), .003, n=6)
    k.ell(steel, tie, (.02, .012, .018), n=8)
    # The switch bank and the hanging ornament stand proud of opposite
    # faces of the reader post. Neither extends into the clear opening.
    k.block(x-.104, 6.477, x+.104, wall-.08, bottom=1.175, top=1.39)
    k.block(x-.086, wall+.08, x+.107, 6.805, bottom=reader-.54, top=reader+.14)

    # Roll-up stand inside the glass. Keep only the colour blocks, pictograms and
    # column rhythm of the filmed notice. The reverse face stays unprinted.
    # The low top rail leaves the middle window-side light in view.
    bx, bz = .410, 6.486
    sheet, rail_top = .880, 1.960
    roll = sheet + .017
    ink_top = rail_top - .022
    sx, sy = sheet / .915, (ink_top - .09) / 2.11

    def print_y(h):
        return .09 + (h - .09) * sy

    for dx in (-.298, .298):
        k.box(steel, (bx + dx, .01, bz - .09), (.044, .02, .303), bevel=.005)
    k.box(steel, (bx, .057, bz), (roll, .08, .122), bevel=.017)
    k.rod(steel, (bx, .09, bz - .04), (bx, rail_top-.011, bz - .04), .011)
    k.box(steel, (bx, rail_top-.011, bz - .015), (roll-.004, .022, .059), bevel=.005)
    k.box(white, (bx, (ink_top+.09)/2, bz), (sheet, ink_top-.09, .006))
    k.block(bx - roll/2, bz - .063, bx + roll/2, bz + .063, top=rail_top)

    notice = [(bx + side * sheet/2, y, bz+.0036)
              for side, y in ((-1, .09), (1, .09), (1, ink_top), (-1, ink_top))]
    if not k.printed_face('capture-notice', notice):
        def print_bar(material, dx, y, w, h, raised=False):
            k.box(material, (bx + dx*sx, print_y(.09 + (y - .09) * 1.034), bz + (.0055 if raised else .004)),
                  (w*sx, h * sy * 1.034, .001))

        # Shallow curved edges of the printed violet panels.
        for sign, edge_y, curve_y in ((1, 2.199, 1.842), (-1, .098, .406)):
            vertices, quads = [], []
            for i in range(17):
                t = (i - 8) / 8
                px = bx + (.5*sheet-.0005) * t
                ys = sorted((edge_y, curve_y + sign * .038 * t * t))
                vertices.extend((px, print_y(py), bz + .004) for py in ys)
                j = 2 * i
                if i:
                    quads.append((j - 2, j, j + 1, j - 1))
            k.mesh(violet, vertices, quads)
        for y, w in ((2.026, .39), (1.955, .53), (1.883, .365)):
            print_bar(white, 0, y, w, .027 if y > 1.9 else .009, True)
        for i in range(4):
            dx = (i - 1.5) * .207
            k.rod(violet, (bx + dx*sx, print_y(1.788), bz + .003),
                  (bx + dx*sx, print_y(1.788), bz + .006), .034*sy, n=16)
            print_bar(lilac, dx, 1.653, .08, .055)
            print_bar(ink, dx, 1.593, .12, .012)
        for y in (1.491, .834):
            print_bar(lilac, 0, y, .873, .066)
            print_bar(violet, -.359, y, .119, .061, True)
            for dx in (-.211, .202):
                for row in range(2):
                    top = y - .103 - row * .184
                    print_bar(ink, dx - .055, top, .223, .016)
                    for j, w in enumerate((.348, .301, .251)):
                        print_bar(grey, dx - .168 + w / 2, top - .041 - .026 * j, w, .008)
        print_bar(lilac, 0, .966, .864, .085)
        print_bar(white, -.296, .236, .154, .154, True)
        for j, w in enumerate((.204, .285, .36)):
            print_bar(white, w / 2 - .16, .283 - .047 * j, w, .011, True)

    # The carts and cartons follow the revised stand position in the return
    # view at 60.78–61.41 s. The backpack stays against the side wall.
    for cart, cx in enumerate((-1.741, -1.352)):
        cz = 6.282
        for dx in (-.174, .174):
            for dz in (-.209, .209):
                px, pz = cx + dx, cz + dz
                k.cyl(rubber, (px, .026, pz), .026, .024, n=12, rot=(0, 0, pi / 2))
                k.cyl(steel, (px, .026, pz), .011, .029, n=12, rot=(0, 0, pi / 2))
                k.cyl(white, (px, .466, pz), .01, .852, n=10)
                # The white tube turns up past the cover, then curls into the handrail.
                last = (px, .892, pz)
                for i in range(1, 6):
                    a = i * pi / 10
                    point = (px, .892 + .041 * sin(a), pz - dz / .209 * .041 * (1 - cos(a)))
                    k.rod(white, last, point, .01, n=8)
                    last = point
            k.rod(white, (cx + dx, .933, cz - .168), (cx + dx, .933, cz + .168), .01)
        for j in range(5):
            bottom = .104 + j * .153
            offset = -.041 if (cart, j) == (1, 2) else 0
            for dx in (-.161, .161):
                k.box(white, (cx + dx, bottom + .101, cz), (.011, .012, .426))
            _drawer(k, ivory, cx, bottom, cz + offset)
            if (cart, j) in ((0, 1), (0, 2), (1, 2)):
                k.box(red if not cart else lilac, (cx, bottom + .0675, cz + offset),
                      (.263, .123, .357), bevel=.004)
        k.box(white, (cx, .869, cz), (.336, .028, .435), bevel=.006)
        for dz in (-.209, .209):
            k.rod(white, (cx - .174, .087, cz + dz), (cx + .174, .087, cz + dz), .009)
            k.rod(white, (cx - .174, .853, cz + dz), (cx + .174, .853, cz + dz), .009)
    # The white file box has an open lip in both the 2.45 s and 61.15 s views.
    k.box(ivory, (-1.74, .886, 6.277), (.310, .006, .298))
    for side in (-1, 1):
        k.box(ivory, (-1.74 + .153*side, 1.044, 6.277), (.004, .310, .298))
        k.box(ivory, (-1.74, 1.044, 6.277 + .147*side), (.302, .310, .004))
        k.box(white, (-1.74, 1.186, 6.277 + .144*side), (.301, .024, .002))
    k.box(grey, (-1.74, 1.012, 6.277), (.258, .246, .226), bevel=.004)
    last = (-1.817, 1.13, 6.214)
    for i in range(9):
        a = i*pi/8
        point = (-1.767-.05*cos(a), 1.136+.053*sin(a), 6.214)
        k.rod(frame, last, point, .004, n=6)
        last = point
    k.rod(frame, last, (-1.717, 1.13, 6.214), .004, n=6)
    k.box(lilac, (-1.336, .891, 6.324), (.108, .016, .155), bevel=.003, rot=(0, .14, 0))
    k.block(-1.93, 6.03, -1.164, 6.506, top=1.199)

    # Dark travel case at the return and stacked cartons beneath the glazing.
    k.box(canvas, (-2.214, .318, 6.257), (.397, .636, .327), bevel=.054)
    k.box(rubber, (-2.214, .321, 6.257), (.402, .642, .027), bevel=.012)
    for xx in (-2.28, -2.148):
        k.cyl(frame, (xx, .687, 6.257), .011, .119, n=10)
    k.rod(frame, (-2.293, .748, 6.257), (-2.135, .748, 6.257), .016)
    # The pale handle curves down and back toward the case at 59.72–60.78 s.
    k.cyl(canvas, (-2.237, .346, 6.491), .026, .692, n=12, top=.057)
    k.cyl(frame, (-2.237, .637, 6.491), .057, .034, n=12)
    k.cyl(steel, (-2.237, .712, 6.491), .009, .048, n=10)
    last = (-2.237, .733, 6.491)
    for i in range(1, 17):
        a = pi * i / 10
        point = (-2.316 + .079 * cos(a), .733 + .118 * sin(a), 6.491)
        k.rod(ivory, last, point, .014, n=8)
        last = point
    k.ell(ivory, last, (.014, .014, .014), n=8)
    k.block(-2.415, 6.09, -2.013, 6.548, top=.872)
    _backpack(k, canvas, rubber, frame, red, steel)
    _low_rack(k, white, green, canvas, rubber, steel)

    # Double wall plate behind the end of desk A. Only the right half shows
    # two narrow slots in the footage. The back is flush with the x=-2.70 wall.
    k.box(ivory, (-2.696, .35, 5.02), (.008, .094, .192), bevel=.002)
    for pz in (4.972, 5.068):
        k.box(white, (-2.690, .35, pz), (.006, .091, .093), bevel=.002)
    for py in (.347, .367):
        k.box(grey, (-2.687, py, 4.972), (.002, .008, .025))
        k.box(white, (-2.686, py + .006, 4.972), (.004, .005, .031), bevel=.001)
    k.block(-2.70, 4.924, -2.684, 5.116, bottom=.303, top=.397)

    # Cartons continue from the drawers to the roll-up stand. The narrow red
    # carton is open, with a tan folded lip and a pale package visible at 2.69 s.
    k.box(kraft, (-.966, .195, 6.32), (.351, .390, .314), bevel=.003)
    for pz in (6.240, 6.400):
        k.box(green, (-.966, .395, pz), (.353, .010, .158), bevel=.002)
    k.block(-1.143, 6.16, -.789, 6.48, top=.40)
    cx, cz = -.650, 6.278
    k.box(kraft, (cx, .004, cz), (.233, .008, .397))
    for side in (-1, 1):
        k.box(red, (cx + side * .114, .224, cz), (.005, .432, .397))
        k.box(kraft, (cx + side * .111, .224, cz), (.002, .432, .397))
        k.box(red, (cx, .224, cz + side * .196), (.220, .432, .005))
        k.box(kraft, (cx, .224, cz + side * .193), (.220, .432, .002))
    k.box(kraft, (cx, .438, cz + .167), (.219, .005, .063))
    k.box(kraft, (cx - .101, .424, cz - .043), (.005, .053, .221), rot=(0, 0, -.34))
    k.box(ivory, (cx, .142, cz), (.170, .268, .183), bevel=.003)
    k.box(coral, (cx, .285, cz), (.173, .018, .188), bevel=.002)
    k.block(-.767, 6.079, -.533, 6.477, top=.45)
    for i in range(2):
        k.box(red, (-.293, .203*i + .094, 6.278), (.437, .188, .397), bevel=.003)
        k.box(red, (-.293, .203*i + .1955, 6.278), (.443, .015, .404), bevel=.002)
    k.block(-.515, 6.076, -.071, 6.48, top=.406)

    # A cream carry bag on the red stack with paired loop handles. No printed marks.
    for dz in (-.078, .078):
        pz = 6.30 + dz
        k.box(white, (-.293, .51, pz), (.395, .208, .004))
        last = (-.398, .56, pz + .003)
        for i in range(13):
            a = i * pi / 12
            point = (-.293 - .105 * cos(a), .592 + .066 * sin(a), pz + .003)
            k.rod(coral, last, point, .009, n=8)
            last = point
        k.rod(coral, last, (-.188, .56, pz + .003), .009, n=8)
    for dx in (-.195, .195):
        k.box(ivory, (-.293 + dx, .51, 6.30), (.004, .208, .152))
    k.box(ivory, (-.293, .41, 6.30), (.385, .008, .151))
