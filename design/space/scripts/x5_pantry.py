"""X5 406 pantry, facing -X. Dimensions estimated from the 9–12 s and 67 s views."""

from math import cos, pi, sin
from x5_plan import scale as plan_scale


# The ledges and their contents use the same reference heights. This also
# keeps the display pieces seated when the layout is adjusted from another view.
UPPER_TOP = 2.432
LONG_TOP = 2.041
SHORT_TOP = 1.588
SHORT_START = 10.554
LEDGE_END = 11.065
LID_TOP = .646


def _rim(x, y, z, width, length, radius, steps=5):
    """Rounded rectangle, +Y normal. Start on the aisle side."""
    vertices = []
    for i, (sx, sz) in enumerate(((-1, -1), (-1, 1), (1, 1), (1, -1))):
        for j in range(steps + 1):
            theta = (3 - i - j / steps) * pi / 2
            vertices.append((
                x + sx * (width / 2 - radius) + radius * cos(theta),
                y,
                z + sz * (length / 2 - radius) + radius * sin(theta),
            ))
    return vertices


def _skin(k, material, rings, *, closed=False, reverse=False, smooth=False):
    """Bridge corresponding profile loops, e.g. the sink's rolled lip and bowl."""
    n = len(rings[0])
    faces = []
    for layer in range(len(rings) if closed else len(rings) - 1):
        offset = layer * n
        next_offset = (layer + 1) % len(rings) * n
        for i in range(n):
            j = (i + 1) % n
            faces.append((offset + i, offset + j, next_offset + j, next_offset + i))
    k.mesh(material, [point for ring in rings for point in ring],
           [face[::-1] for face in faces] if reverse else faces, smooth=smooth)


def _flutes(k):
    # Single continuous profiled skin. Each flute has two sloping shoulders,
    # so the backsplash catches the light differently as the viewer walks by.
    z0, z1 = 8.565, 13.645
    # Perspective-corrected spacing along the uninterrupted course under
    # the top shelf gives about 181 repeats in the 10–12 s views.
    count = 181
    pitch = (z1 - z0) / count
    profile = [(5.259, z0)]
    for i in range(count):
        for offset, x in ((.18, 5.25), (.75, 5.25), (.95, 5.259), (1, 5.259)):
            profile.append((x, z0 + (i + offset) * pitch))
    n = len(profile)
    faces = [(i, i + 1, i + 1 + n, i + n) for i in range(n-1)]
    # The glaze varies across the height of the flutes. Keep the full run in
    # one draw call and shade the recessed grooves with the same vertex layer.
    glaze = k.mat('Pantry ribbed glaze', 0xFFFFFF, rough=.48)
    # The full-width top shelf casts a warm shadow. Lower ledges only shade
    # the wall behind them. Fade the ends over several ribs to avoid a seam.
    bands = [
        (0, 1.177, 0x426033, 0x54773D, None),
        (1.177, 1.474, 0x94B275, 0x9AB475, (SHORT_START, .84, .56)),
        (1.474, 1.574, 0xCBDCA3, 0xCBDCA3, (SHORT_START, .68, .54)),
        (1.574, 1.818, 0x9FB67D, 0x9EB07D, (z0, .89, .69)),
        (1.818, LONG_TOP, 0xD9E3B8, 0xC1CEA2, (z0, .655, .565)),
        (LONG_TOP, UPPER_TOP, 0x93957B, 0x636052, None),
    ]
    # The deep microwave rack shades the wall behind both coffee machines.
    # Shared boundary values keep the falloff continuous between glaze colours.
    rack_light = (.26, .26, .34, .68, .91, 1., 1.)
    for row, (low, high, base, cap, shading) in enumerate(bands):
        colors = []
        for level, shade in enumerate((base, cap), 1):
            for x, z in profile:
                scale = .925 if x > 5.255 else 1.
                rack = min(1., max(0., (9.54-z)/.22))
                scale *= 1 - rack * (1 - rack_light[row+level-1])
                scale *= 1 - .14 * max(0., 1 - (z-z0)/.22)
                if shading:
                    edge = min(z - shading[0], LEDGE_END - z)
                    coverage = max(0., min(1., .5 + edge / .18))
                    scale *= 1 - coverage * (1 - shading[level])
                # The cool spill from the vending lightbox reaches the top row.
                spill = min(1., max(0., (z-10.45)/1.85)) if low == LONG_TOP else 0.
                colors.append(sum(round(((shade >> i) & 255) * scale * (1 + amount*spill)) << i
                                  for i, amount in ((0, .33), (8, .19), (16, .11))))
        k.mesh(glaze, [(x, y, z) for y in (low, high) for x, z in profile], faces, colors=colors)


def _mug_sign(k, white, metal, ink):
    # Four views place the plaque at the aisle edge of the oak return.
    x, y, z = 4.47, 2.48, 8.274
    side = .238
    for h in (y-.074, y+.074):
        k.box(metal, (x, h, 8.398), (.028, .023, .032), bevel=.003)
    k.box(white, (x, y, z), (.025, side, side), bevel=.011)
    k.block(x-.015, z-side/2, x+.015, z+side/2, bottom=y-side/2, top=y+side/2)
    cup = [(-.055, .041), (.049, .041), (.049, -.018)]
    cup += [(-.003+.052*cos(pi*i/12), -.018-.041*sin(pi*i/12))
            for i in range(1, 13)]
    cup.append(cup[0])
    handle = [(.049+.037*sin(pi*i/10), .013+.026*cos(pi*i/10)) for i in range(11)]
    steam = [(-.017+.01*sin(i*pi/4), .042+.006*i) for i in range(9)]
    for face in (-1, 1):
        for path in (cup, handle, steam, ((-.076, -.074), (.071, -.074))):
            points = [(x+face*.0127, y+.80*h, z-face*.80*u) for u, h in path]
            for a, b in zip(points, points[1:]):
                k.rod(ink, a, b, .0022, 6)


def _tap(k, metal, dark, z):
    # Tangent-aligned sections avoid ball joints at the top of the swan neck.
    x = 5.143
    k.cyl(metal, (x, .893, z), .037, .014, 28)
    k.cyl(metal, (x, .958, z), .028, .123, 28, top=.026)
    k.cyl(dark, (x, 1.018, z), .025, .004, 24)
    k.cyl(metal, (x, 1.026, z), .023, .012, 24)
    k.rod(metal, (x, .977, z), (x, .977, z+.046), .023, 16)
    k.rod(metal, (x, .977, z+.042), (x-.02, 1.052, z+.042), .009, 14)
    k.cyl(metal, (x, 1.098, z), .014, .14, 20)
    bend_radius = .126
    rings = []
    for i in range(21):
        a = i * pi / 20
        r = .014
        rings.append([
            (x - bend_radius + (bend_radius + r*cos(t)) * cos(a),
             1.168 + (bend_radius + r*cos(t)) * sin(a), z + r*sin(t))
            for t in (j * pi / 10 for j in range(20))
        ])
    _skin(k, metal, rings, reverse=True, smooth=True)
    x -= bend_radius * 2
    k.cyl(metal, (x, 1.139, z), .019, .058, 20, top=.014)
    k.cyl(dark, (x, 1.110, z), .018, .004, 20)
    k.cyl(metal, (x, 1.103, z), .019, .01, 20)
    k.cyl(dark, (x, 1.097, z), .014, .003, 16)


def _sink(k, stone, metal, dark, deep_green, sage):
    x, z = 4.86, 9.956
    # A true hole in a single slab. The outer and inner profiles share topology.
    edge = (4.8775, 9.484, .743, 1.828)

    def outer(y, inset=0):
        u, v, w, d = edge
        return _rim(u, y, v, w-2*inset, d-2*inset, .01-inset)

    def bowl(y, w, d, r):
        return _rim(x, y, z, w, d, r)

    _skin(k, stone, [
        outer(.833, .003), outer(.836), outer(.881), outer(.886, .005),
        bowl(.886, .411, .695, .042), bowl(.882, .403, .687, .038),
        bowl(.833, .403, .687, .038),
    ], closed=True)
    k.box(stone, (5.219, .922, 9.484), (.058, .074, 1.825), bevel=.004)
    _skin(k, metal, [
        bowl(.875, .411, .695, .042), bowl(.881, .404, .687, .038),
        bowl(.878, .397, .68, .036), bowl(.868, .388, .671, .034),
        bowl(.736, .362, .64, .042), bowl(.716, .35, .626, .047),
        bowl(.705, .329, .6, .049), bowl(.701, .30, .566, .056),
        bowl(.695, .106, .106, .052),
    ], smooth=True)
    k.cyl(metal, (x, .691, z), .055, .01, 28)
    k.cyl(dark, (x, .696, z), .043, .002, 28)
    k.cyl(metal, (x, .698, z), .032, .003, 28)
    for j in range(10):
        a = pi*j/5
        k.cyl(dark, (x+.024*cos(a), .700, z+.024*sin(a)), .0035, .002, 8)
    k.cyl(metal, (x, .703, z), .008, .006, 14)
    # A small sponge basket sits inside the left edge, clear of the drain.
    for u in (-.044, .044):
        k.rod(metal, (x+u, .831, 9.62), (x+u, .831, 9.718), .0025, 8)
        k.rod(metal, (x+u, .83, 9.718), (x+u, .845, 9.718), .0025, 8)
    k.rod(metal, (x-.045, .844, 9.718), (x+.045, .844, 9.718), .0025, 8)
    k.box(deep_green, (x, .849, 9.677), (.104, .033, .064), bevel=.008)
    k.box(sage, (x, .866, 9.677), (.101, .007, .061), bevel=.003)
    _tap(k, metal, dark, z)


def _stack(k, paper, band, inside):
    """Rolled edges of nested paper cups, with just the uppermost interior open."""
    x, z = 4.843, 9.565

    def ring(y, radius):
        return [(x+radius*cos(i*pi/9), y, z-radius*sin(i*pi/9)) for i in range(18)]

    profile = [ring(.886, .024), ring(.937, .036)]
    edges = []
    for i in range(5):
        y = .94 + .014*i
        edges.append([ring(y-.003, .036), ring(y-.001, .038), ring(y+.002, .037),
                      ring(y+.0025, .035)])
        if i < 4:
            profile.extend((ring(y+.002, .034), ring(y+.011, .036)))
    _skin(k, paper, profile)
    for edge in edges:
        _skin(k, band, edge, smooth=True)
    _skin(k, inside, [edges[-1][-1], ring(.95, .023)], smooth=True)
    k.cyl(inside, (x, .949, z), .024, .002, 18)


def _caddy(k, body, metal, wood, honey):
    x, z = 4.845, 9.48
    # Open cup with a folded metal edge. The adjacent stack clears the sink rim.
    _skin(k, body, [
        _rim(x, .886, z, .108, .076, .009, 3),
        _rim(x, .998, z, .116, .084, .011, 3),
        _rim(x, .998, z, .108, .076, .008, 3),
        _rim(x, .895, z, .102, .070, .007, 3),
    ])
    k.box(body, (x, .891, z), (.105, .009, .071))
    _skin(k, metal, [
        _rim(x, .994, z, .118, .086, .012, 3),
        _rim(x, 1.002, z, .120, .088, .013, 3),
        _rim(x, 1.002, z, .106, .074, .007, 3),
        _rim(x, .994, z, .106, .074, .007, 3),
    ], closed=True)
    # Blunt spoon ends fan out in the narrow holder seen beside the black unit.
    for i, (u, v, tilt) in enumerate(((-.021, -.011, .31), (.020, .006, -.244),
                                      (.003, -.008, .093))):
        h = 1.077 + i*.009
        tip = (x+u, h, z+v-(h-.896)*sin(tilt))
        finish = wood if i == 1 else honey
        k.rod(finish, (x+u, .895, z+v), tip, .006, 8)
        k.ell(finish, tip, (.005, .032, .017), n=10, rot=(-tilt, 0, 0))


def _sorting_marks(k, x, z, ink, body, kind):
    """Two printed faces per bin and a small pictorial sorting guide."""
    def on_bin(u, v, inset=.0012):
        return (x-.203-inset, v, z+u)

    # Build each arrow as a ribbon and a separate dart, with no overlapping ink.
    for side, scale in (('lid', .060), ('front', .047)):
        for j in range(3):
            a = 2*pi*j/3
            vertices = []
            for u, v in ((-.71, -.51), (.32, -.51), (.32, -.29), (-.31, -.29),
                         (.32, -.72), (.74, -.4), (.32, -.08)):
                s, t = scale*(u*cos(a)-v*sin(a)), scale*(u*sin(a)+v*cos(a))
                vertices.append((x+t, LID_TOP+.0012, z+s) if side == 'lid'
                                else on_bin(s, LID_TOP-.102+t))
            k.mesh(ink, vertices, [(0, 1, 2, 3), (4, 5, 6)])

    for i in range(8):
        u, v = .048*((i % 4)-1.5), LID_TOP-.207-.052*(i//4)
        k.mesh(ink, [on_bin(u+a, v+b) for a, b in
                     ((-.018, -.019), (.018, -.019), (.018, .019), (-.018, .019))],
               [(0, 1, 2, 3)])
        icon = (i+kind) % 4
        if icon == 0:
            pieces = [((-.007, -.013), (.007, -.013), (.007, .005), (-.007, .005)),
                      ((-.007, .005), (.007, .005), (.003, .009), (-.003, .009)),
                      ((-.003, .009), (.003, .009), (.003, .014), (-.003, .014))]
        elif icon == 1:
            pieces = [((-.007, -.013), (.007, -.013), (.011, .008), (-.011, .008)),
                      ((-.011, .010), (.011, .010), (.011, .013), (-.011, .013))]
        elif icon == 2:
            pieces = [((-.01, -.009), (.006, -.013), (.011, .009), (-.005, .013))]
        else:
            pieces = [((-.012, -.001), (.012, -.001), (.009, .009), (-.009, .009)),
                      ((-.009, -.007), (.009, -.007), (.012, -.003), (-.012, -.003))]
        for piece in pieces:
            k.mesh(body, [on_bin(u+a, v+b, .0021) for a, b in piece], [(0, 1, 2, 3)])
    k.box(ink, (x-.204, LID_TOP-.307, z), (.003, .006, .145))


def _sort_bin(k, z, body, ink, metal, dark, kind):
    # Tapered shells, hinge, a recessed kick and full-width pedal.
    x = 4.876
    k.box(dark, (x, .022, z), (.351, .044, .236), bevel=.012)
    k.box(body, (x, .048, z), (.363, .048, .242), bevel=.014)
    _skin(k, body, [
        _rim(x, .068, z, .35, .228, .022, 3), _rim(x, .255, z, .406, .255, .018, 3),
        _rim(x, LID_TOP-.031, z, .406, .255, .018, 3),
    ])
    k.box(dark, (x, LID_TOP-.028, z), (.395, .01, .248), bevel=.004)
    k.box(body, (x, LID_TOP-.014, z), (.435, .028, .282), bevel=.012)
    k.box(body, (x+.204, LID_TOP-.035, z), (.038, .045, .191), bevel=.008)
    k.box(metal, (x-.193, .04, z), (.073, .024, .164), bevel=.009,
          rot=(0, 0, .12))
    k.box(ink, (x-.201, .054, z), (.042, .006, .143), bevel=.002,
          rot=(0, 0, .12))
    _sorting_marks(k, x, z, ink, body, kind)


def _microwave(k, white, rubber, satin, steel, smoke):
    # The rack spans the two coffee units. The oven occupies only the left
    # portion of it, with a separate upright card to the right of the controls.
    left, right, bottom, top = 8.733, 9.189, 1.389, 1.654
    door = 8.91
    mid = (bottom+top)/2
    for x in (4.76, 5.025):
        for z in (left+.04, right-.04):
            k.cyl(rubber, (x, 1.382, z), .017, .014, 12)
    # Upper and lower return flanges, vented case, liner and shallow turntable.
    for y in (bottom+.014, top-.014):
        k.box(white, (4.898, y, (left+right)/2), (.35, .028, right-left), bevel=.006)
    k.box(rubber, (4.898, mid, left+.014), (.348, .213, .028), bevel=.004)
    k.box(white, (4.898, mid, 9.1235), (.348, .214, .131), bevel=.004)
    k.box(smoke, (5.057, mid, door), (.024, .214, .307))
    k.box(satin, (4.885, 1.421, door), (.317, .01, .301))
    k.cyl(rubber, (4.883, 1.43, door), .08, .009, 24)
    k.cyl(steel, (4.883, 1.437, door), .125, .008, 32)
    for j in range(12):
        k.box(smoke, (4.952, top, 8.768+j*.013), (.116, .002, .006))

    # Open-centre door gasket and continuous enamel surround.
    for m, x, width, height, lip in ((rubber, 4.718, .353, .259, .039),
                                     (white, 4.704, .348, .255, .036)):
        for y in (mid-height/2+lip/2, mid+height/2-lip/2):
            k.box(m, (x, y, door), (.017, lip, width), bevel=.003)
        for z in (door-width/2+lip/2, door+width/2-lip/2):
            k.box(m, (x, mid, z), (.017, height-2*lip+.004, lip), bevel=.002)
    # The fine shielding screen diffuses reflections and mutes the liner behind it.
    glass = k.mat('Pantry smoked screen', 0x7A8587, rough=.43, metal=.14, alpha=.92)
    k.mesh(glass, [(4.707, mid+v, door+u) for u, v in
                   ((-.141, -.093), (.141, -.093), (.141, .093), (-.141, .093))],
           [(0, 1, 2, 3)])
    for h, angle in ((1.46, -.89), (1.582, .05)):
        # Two black hinge tabs at the edge of the mesh door, opposite the latch.
        k.box(rubber, (4.705, h, 8.783), (.006, .012, .024), bevel=.002)
        k.box(rubber, (4.695, h, 9.068), (.004, .027, .007), bevel=.001)
        k.cyl(satin, (4.72, h, 9.136), .041, .01, 24, rot=(0, 0, pi/2))
        k.cyl(white, (4.705, h, 9.136), .035, .022, 24, rot=(0, 0, pi/2))
        k.box(white, (4.691, h, 9.136), (.014, .015, .059), bevel=.005, rot=(angle, 0, 0))
        for j in range(10):
            a = (j-4.5)*.503
            k.box(smoke, (4.722, h+.047*cos(a), 9.136+.047*sin(a)),
                  (.004, .007, .002), rot=(a, 0, 0))


def _side_notice(k, paper, grey):
    # The card on the inside of the oak end panel is visible from the 407
    # approach as well as the sink. Represent the layout without any text.
    x, y, z = 4.678, 1.593, 8.57
    k.box(paper, (x, y, z+.002), (.204, .244, .004), bevel=.001)
    for h, width, height in ((.089, .113, .012), (.051, .153, .030),
                             (.010, .139, .005), (-.010, .153, .005),
                             (-.030, .125, .005), (-.073, .091, .011)):
        k.mesh(grey, [(x+u*width, y+h+v*height, z+.0046) for u, v in
                      ((-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5))],
               [(0, 1, 2, 3)])


def _brewer(k, satin, steel, rubber, black, smoke, white):
    # The two rack uprights in the 9, 10 and 11 s views fix the centre and
    # face width independently of the depth of the countertop.
    z = 8.868
    k.box(rubber, (4.839, .908, z), (.458, .044, .27), bevel=.012)
    k.box(rubber, (4.929, 1.055, z), (.303, .284, .263), bevel=.018)
    k.box(satin, (4.781, 1.008, z), (.027, .152, .254), bevel=.012)
    k.box(satin, (4.752, 1.141, z), (.214, .120, .265), bevel=.012)
    k.box(black, (4.647, 1.141, z), (.016, .114, .136), bevel=.007)
    k.box(smoke, (4.638, 1.171, z), (.006, .026, .104), bevel=.002)
    for i in range(5):
        u = z + (i-2)*.024
        k.cyl(steel, (4.638, 1.111, u), .006, .004, 12, rot=(0, 0, pi/2))
        k.box(smoke, (4.638, 1.137, u), (.003, .015, .016))
        k.box(white, (4.636, 1.144, u), (.001, .003, .007))

    # Twin outlets are fed by a common chrome block under the head.
    k.box(steel, (4.704, 1.07, z), (.095, .043, .103), bevel=.009)
    k.box(rubber, (4.685, 1.038, z), (.044, .039, .049), bevel=.007)
    for u in (-.011, .011):
        k.cyl(black, (4.688, 1.018, z+u), .009, .026, 12)
        k.cyl(steel, (4.688, 1.007, z+u), .010, .011, 12)

    # Drain slots are let into the polished plate, with a round removable
    # insert visible between the rows in the front-on shot.
    k.box(steel, (4.695, .931, z), (.146, .012, .254), bevel=.004)
    for j in range(-6, 7):
        if abs(j) < 2:
            for s in (-1, 1):
                k.box(black, (4.691+s*.041, .937, z+.018*j), (.024, .002, .007))
        else:
            k.box(black, (4.691, .937, z+.018*j), (.107, .002, .007))
    k.cyl(smoke, (4.691, .937, z), .027, .003, 20)
    k.cyl(steel, (4.691, .939, z), .022, .002, 20)
    for i in range(8):
        k.cyl(black, (4.691+.015*cos(pi*i/4), .940, z+.015*sin(pi*i/4)), .0025, .0015, 6)
    k.box(black, (4.927, 1.199, z), (.185, .015, .219), bevel=.007)


def _black_unit(k, rubber, black, smoke, steel, note):
    z = 9.257
    k.box(rubber, (4.897, 1.068, z), (.417, .364, .266), bevel=.013)
    k.box(black, (4.694, 1.082, z), (.028, .318, .265), bevel=.011)
    k.box(rubber, (4.678, 1.061, z), (.008, .117, .204), bevel=.004)
    k.box(smoke, (4.674, 1.061, z), (.006, .093, .178), bevel=.002)
    k.box(rubber, (4.665, .927, z), (.036, .037, .264), bevel=.005)
    k.box(smoke, (4.679, .976, z), (.004, .011, .046))
    for j in range(5):
        k.cyl(steel, (4.679, 1.209, z+(j-2)*.024), .003, .003, 8, rot=(0, 0, pi/2))
    for j in range(6):
        k.box(smoke, (4.805, 1.086+j*.014, z+.133), (.172, .006, .002))
    # Pale yellow slip leaning back from the top lip, with no legible copy.
    k.box(note, (4.781, 1.279, z-.037), (.002, .066, .091), rot=(0, 0, -.22))


def build(k):
    # The packed oak albedo already carries the warm hue of the cabinet fronts.
    oak = k.mat('Commons oak', 0xFFFFFF, rough=.63, texture='wood')
    walnut = k.mat('Pantry recessed grain', 0x856F69, rough=.77, texture='wood')
    stone = k.mat('Warm quartz', 0xF4F0E5, rough=.35, texture='stone')
    white = k.mat('Pantry porcelain', 0xEDEDE8, rough=.33)
    steel = k.mat('Pantry chrome', 0xC6CCC9, rough=.23, metal=.83)
    satin = k.mat('Pantry champagne', 0xC7B9A4, rough=.4, metal=.5)
    rubber = k.mat('Pantry graphite', 0x23272C, rough=.52)
    black = k.mat('Espresso control glass', 0x101318, rough=.16, metal=.24)
    smoke = k.mat('Smoked oven door', 0x454D51, rough=.28, metal=.45)
    green = k.mat('Pantry olive', 0x396527, rough=.49)
    sage = k.mat('Pantry sage', 0x9FB97C, rough=.48)
    mint = k.mat('Pantry mint', 0xD3E3AF, rough=.47)
    cream = k.mat('Pantry vanilla', 0xE7EAD4, rough=.48)
    navy = k.mat('Pantry blue', 0x354B6A, rough=.51)
    gold = k.mat('Pantry honey', 0xC08E41, rough=.41, metal=.18)
    coral = k.mat('Pantry coral', 0xCA6966, rough=.49)
    sand = k.mat('Pantry clay', 0xB4A289, rough=.51)
    note = k.mat('Pantry butter paper', 0xEFE39A, rough=.79)

    # Both ends and the continuous soffit wrap the adjacent cooler bay.
    for a, b in ((8.402, 8.57), (13.64, 13.699)):
        k.box(oak, (4.865, 1.410, (a+b)/2), (.86, 2.82, b-a), bevel=.005)
        k.block(4.435, a, 5.295, b, top=2.82)
    # The recessed jamb and the adjacent return leave a narrow shadow line.
    # Back it continuously through the soffit so grazing views cannot see out.
    closure = 3.54 / plan_scale('pantry')
    k.box(walnut, (5.16, closure/2, 13.7), (.08, closure, .028))
    _mug_sign(k, white, steel, smoke)
    k.box(oak, (4.865, 2.88, 11.0505), (.86, .12, 5.297), bevel=.005)
    k.box(walnut, (4.91, (2.94+closure)/2, 11.05), (.77, closure-2.94, 5.29))
    k.box(walnut, (5.27, (2.82+UPPER_TOP)/2, 11.105), (.05, 2.82-UPPER_TOP, 5.08))
    _flutes(k)
    for y, a, b, d in ((UPPER_TOP, 8.57, 13.64, .31), (LONG_TOP, 8.57, LEDGE_END, .312),
                       (SHORT_TOP, SHORT_START, LEDGE_END, .312)):
        k.box(oak, (5.26-d/2, y-.027, (a+b)/2), (d, .054, b-a), bevel=.004)
        # A running jump can clear the sorting bins beneath the two low ledges.
        k.block(5.26-d, a, 5.26, b, bottom=y-.054, top=y)
    k.block(5.244, 8.57, 5.295, 13.64, top=2.82)

    # Recessed toe kick, four fronts, a drawer column with finger reveals.
    k.box(satin, (4.926, .044, 9.484), (.643, .088, 1.807), bevel=.003)
    k.box(rubber, (4.605, .46, 9.48), (.04, .748, 1.81))
    k.box(oak, (4.916, .46, 10.382), (.658, .746, .023), bevel=.003)
    k.box(rubber, (4.571, .8245, 9.48), (.031, .017, 1.801))
    for index in range(4):
        z = 8.579 + (index+.5)*.45
        spans = ((.089, .314), (.334, .557), (.577, .816)) if index == 1 else ((.089, .816),)
        for (_, low), (high, _) in zip(spans, spans[1:]):
            k.box(rubber, (4.571, (low+high)/2, z), (.031, high-low, .443))
        for low, high in spans:
            k.box(oak, (4.565, (low+high)/2, z), (.048, high-low, .444), bevel=.004)
    _sink(k, stone, steel, rubber, green, sage)
    k.block(4.506, 8.57, 5.25, 10.398, top=.886)

    # Wall-mounted soap pump and towel cassette above the sink.
    k.box(white, (5.193, 1.374, 9.61), (.121, .222, .112), bevel=.02)
    levels = [(1.284, -.014, .011), (1.336, -.004, .012), (1.412, -.014, .018),
              (1.45, -.008, .025), (1.474, .003, .028)]
    k.mesh(black, [(5.131, y, 9.61+dz+w*s) for y, dz, w in levels for s in (-1, 1)],
           [(i, i+1, i+3, i+2) for i in range(0, 8, 2)])
    k.box(steel, (5.164, 1.258, 9.61), (.053, .015, .056), bevel=.005)
    k.box(white, (5.185, 1.395, 10.275), (.143, .245, .303), bevel=.024)
    k.box(smoke, (5.112, 1.392, 10.275), (.005, .074, .014), bevel=.002)
    k.box(rubber, (5.168, 1.273, 10.275), (.037, .008, .226))
    k.box(cream, (5.163, 1.255, 10.27), (.004, .035, .188), rot=(0, 0, -.13))

    # Tubular shelf wrapping both coffee units, with an open back for cables.
    for x in (4.655, 5.089):
        for z in (8.626, 9.411):
            k.cyl(rubber, (x, .891, z), .019, .01, 12)
            k.cyl(white, (x, 1.166, z), .0125, .54, 14)
            k.cyl(steel, (x, 1.437, z), .013, .005, 12)
        k.rod(white, (x, 1.36, 8.626), (x, 1.36, 9.411), .011, 12)
    k.box(white, (4.87, 1.361, 9.0185), (.478, .028, .796), bevel=.006)
    for z in (8.626, 9.411):
        k.rod(white, (4.655, 1.424, z), (5.089, 1.424, z), .012, 12)
    k.rod(white, (5.089, .954, 8.626), (5.089, .954, 9.411), .009, 10)
    for z in (8.98, 9.26):
        k.box(walnut, (5.232, 1.198, z), (.045, .085, .088), bevel=.008)
        k.cyl(black, (5.197, 1.198, z), .024, .04, 12, rot=(0, 0, pi/2))
        lead = [(5.18, 1.198, z), (5.13, 1.194, z), (5.105, 1.16, z),
                (5.105, 1.022, z+.025), (5.064, .995, z+.021), (4.927, .995, z-.052)]
        for a, b in zip(lead, lead[1:]):
            k.rod(rubber, a, b, .005, 8)

    # A light-coloured loop is visible between the machines from both aisles.
    loop = [(5.087, 1.087+.051*cos(i*pi/12), 9.139-.078*sin(i*pi/12))
            for i in range(13)]
    for a, b in zip(loop, loop[1:]):
        k.rod(satin, a, b, .004, 8)

    _brewer(k, satin, steel, rubber, black, smoke, white)
    _black_unit(k, rubber, black, smoke, steel, note)

    _microwave(k, white, rubber, satin, steel, smoke)
    _side_notice(k, white, sand)
    # A small two-column pictorial card on the microwave shelf.
    k.box(oak, (4.806, 1.479, 9.307), (.027, .208, .165), bevel=.004)
    k.box(cream, (4.792, 1.479, 9.307), (.004, .187, .149))
    for j in range(6):
        y, z = 1.418+(j//2)*.055, 9.274+(j%2)*.066
        k.mesh((walnut, sand, smoke)[j%3], [(4.789, y+v, z+u) for u,v in
               ((-.018, -.011), (.018, -.011), (.024, .012), (-.024, .012))],
               [(0, 1, 2, 3)])
        k.box(satin, (4.789, y-.018, z), (.002, .003, .047))
    k.box(walnut, (4.789, 1.558, 9.307), (.002, .005, .096))
    _caddy(k, rubber, satin, oak, gold)
    _stack(k, cream, satin, sand)

    # The upper ledge carries a cluster of tiny ceramic ornaments at one end.
    for j, (mat, r) in enumerate(((navy, .031), (white, .042), (navy, .032), (white, .047))):
        z = 8.825 + j*.094
        k.cyl(mat, (5.073, LONG_TOP+.017, z), r*.77, .034, 12, top=r*.66)
        k.ell(mat, (5.073, LONG_TOP+.031+r, z), (r, r, r), n=12)
        for s in (-1, 1):
            k.ell(white if mat == navy else black, (5.073-.91*r, LONG_TOP+.037+r, z+s*r*.32),
                  (.005, .005, .004), n=8)
            k.cyl(coral if j == 3 else mat, (5.075, LONG_TOP+.028+r*1.85, z+s*r*.57),
                  r*.29, r*.67, 8, top=.003)
    k.cyl(gold, (5.074, LONG_TOP+.056, 9.208), .038, .112, 14, top=.055)
    k.cyl(oak, (5.074, LONG_TOP+.118, 9.208), .058, .013, 14)
    h = SHORT_TOP
    k.box(walnut, (5.181, h+.128, 10.67), (.022, .256, .148), bevel=.003, rot=(0, 0, -.13))
    k.box(cream, (5.165, h+.128, 10.67), (.012, .231, .129), rot=(0, 0, -.13))
    k.box(sage, (5.172, h+.123, 10.915), (.088, .246, .215), bevel=.012)
    k.box(green, (5.128, h+.134, 10.924), (.004, .117, .115), bevel=.002)
    k.cyl(steel, (5.025, h+.06, 10.69), .05, .12, 18)
    k.cyl(black, (5.025, h+.13, 10.69), .051, .021, 18)
    k.cyl(cream, (5.023, h+.068, 10.816), .043, .136, 18, top=.034)
    k.cyl(gold, (5.023, h+.135, 10.816), .035, .014, 18)
    k.cyl(green, (5.036, h+.059, 10.938), .041, .118, 16, top=.055)
    k.cyl(mint, (5.036, h+.119, 10.938), .056, .006, 16)

    # White, tan, blue sorting bins, then a small stainless open wastebasket.
    for i, (body, ink) in enumerate(((white, smoke), (sand, cream), (navy, white))):
        _sort_bin(k, 10.554+i*.295, body, ink, steel, rubber, i)
    k.block(4.646, 10.413, 5.098, 11.285, top=LID_TOP)
    k.box(rubber, (4.608, .016, 11.43), (.237, .032, .193), bevel=.014)
    _skin(k, satin, [
        _rim(4.608, .024, 11.43, .232, .185, .023),
        _rim(4.608, .341, 11.43, .235, .188, .024),
        _rim(4.608, .345, 11.43, .212, .166, .019),
        _rim(4.608, .291, 11.43, .208, .163, .017),
    ])
    k.box(black, (4.608, .283, 11.43), (.213, .019, .165), bevel=.008)
    k.block(4.488, 11.33, 4.727, 11.53, top=.345)
