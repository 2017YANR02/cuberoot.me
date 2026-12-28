"""406 window workstation, measured by proportion from the second office clip.

Dimensions within each device are in millimetres. The displays preserve
the filmed layout and colour balance with original, non-personal artwork.
"""

from math import cos, hypot, pi, sin, sqrt
from random import Random


class _Frame:
    """Device right, up, towards the operator. Convert to room metres at the API."""

    def __init__(self, k, origin, yaw=0, pitch=0):
        self.k, self.origin = k, origin
        self.yaw, self.pitch = yaw, pitch
        self.c, self.s = cos(yaw), sin(yaw)
        self.a, self.b = cos(pitch), sin(pitch)

    def point(self, u, v, d):
        x, y, z = self.origin
        f = d * self.a + v * self.b
        return (x + f * self.c - u * self.s, y + v * self.a - d * self.b,
                z - u * self.c - f * self.s)

    def at(self, *p):
        return tuple(v / 1000 for v in self.point(*p))

    def offset(self, p, pitch=0):
        return _Frame(self.k, self.point(*p), self.yaw, self.pitch + pitch)

    def box(self, m, p, size, bevel=0):
        self.k.box(m, self.at(*p), tuple(t / 1000 for t in size), bevel=bevel / 1000,
                   rot=(self.pitch, pi / 2 + self.yaw, 0))

    def rod(self, m, start, end, r, n=12):
        self.k.rod(m, self.at(*start), self.at(*end), r / 1000, n=n)

    def quad(self, m, xy, depth, colors=None):
        self.k.mesh(m, [self.at(x, y, depth) for x, y in xy], [(0, 1, 2, 3)], colors=colors)

    def patch(self, m, x, y, w, h, d=0, colors=None):
        l, r, b, t = x - w / 2, x + w / 2, y - h / 2, y + h / 2
        self.quad(m, [(l, b), (r, b), (r, t), (l, t)], d, colors)

    def panel(self, m, p, w, h, thick, radius, steps=4, tints=None, keycap=None):
        """Extrude a rounded outline, with a small bevel on the exposed face."""
        x, y, z = p
        edge = min(thick * .28, radius * .4, .95)
        verts, faces, uv = [], [], []
        for d, inset in ((-thick / 2, 0), (thick / 2 - edge, 0), (thick / 2, edge)):
            for i, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
                for j in range(steps + 1):
                    angle = (i + j / steps) * pi / 2
                    u = sx * (w / 2 - radius) + (radius - inset) * cos(angle)
                    v = sy * (h / 2 - radius) + (radius - inset) * sin(angle)
                    verts.append(self.at(x + u, y + v, z + d))
                    if keycap is not None and inset:
                        # Use the actual top ring, with a two-texel margin.
                        col, row = keycap
                        uv.append(((col+.5+.95*u/w)/20, 1-(row+.5+.95*v/h)/6))
        n = 4 * (steps + 1)
        for i in range(n):
            j = (i + 1) % n
            for start in (0, n):
                a, b = i + start, j + start
                faces.append((a, b, b + n, a + n))
            if 0 < i < n - 1:
                faces.extend(((0, j, i), (2 * n, i + 2 * n, j + 2 * n)))
        colors = [c for c in tints for _ in range(n)] if tints else None
        if keycap is None:
            self.k.mesh(m, verts, faces, colors=colors)
            return
        self.k.mesh(m, verts, faces, uv=uv*3)

    def slab(self, m, p, w, h, d, radius, steps=4, tints=None, keycap=None):
        self.offset(p, -pi / 2).panel(m, (0, 0, 0), w, d, h, radius, steps, tints, keycap)

    def bezel(self, m, w, h, front):
        # The exported graphics are double sided. A narrow inner lip hides
        # the layered edges at grazing angles, leaving the active area clear.
        width, height = w + .8, h + .8
        strip, depth = 1.25, front + .85
        z = front - depth/2
        for side in (-1, 1):
            self.box(m, (side*(width+strip)/2, 0, z), (strip, height, depth))
            self.box(m, (0, side*(height+strip)/2, z), (width+2*strip, strip, depth))


def _touch_surface(tablet, coating):
    """Bake overlapping, soft swipes into the front face itself. Keep a
    continuous rounded boundary with the case, without stacked decals."""
    rng = Random(406)
    strokes = []
    for _ in range(125):
        t = rng.uniform(-1.2, .7)
        strokes.append((rng.uniform(-118, 118), rng.uniform(6, 170),
                        cos(t), sin(t), rng.uniform(8, 36), rng.uniform(5, 12), rng.uniform(-10, 12)))
    cols, rows = 68, 48
    verts, faces, colors = [], [], []
    for j in range(rows + 1):
        v = (j/rows - .5) * 159
        margin = max(0, abs(v) - 73.5)
        radius = 110.5 + sqrt(36 - margin*margin)
        for i in range(cols + 1):
            u = (2*i/cols - 1) * radius
            k = len(verts)
            y = v + 88
            verts.append(tablet.at(u, y, 1.315))
            shade = 40 + rng.uniform(-3.5, 3.5)
            for x0, y0, c, s, a, b, value in strokes:
                dx, dy = u - x0, y - y0
                if abs(dx) > a + b or abs(dy) > a + b:
                    continue
                d = ((c*dx + s*dy)/a)**2 + ((c*dy - s*dx)/b)**2
                if d < 1:
                    shade += (1 - d)**1.5 * value
            tone = max(18, min(76, round(shade)))
            colors.append(tone * 0x010101 + 0x0107)
            if i and j:
                faces.append((k-cols-2, k-cols-1, k, k-1))
    tablet.k.mesh(coating, verts, faces, colors=colors)


def build(k):
    prints = k.panel_prints()
    def wired_finish(name, color, rough):
        # Kit shares identical finishes. The fallback uses the cable name to
        # omit long bent leads instead of turning their bounds into solid boxes.
        return k.mat(name, color, rough=rough), k.mat('406 cable jacket', color, rough=rough)

    # Six views from 0 to 2.1 s constrain the hinge positions and screen tilt.
    # Hinges stay independent of the sloping trays.
    silver = k.mat('Device aluminium', 0xA6A39F, metal=.68, rough=.39)
    graphite_tint = 0x5E5558
    graphite = k.mat('Warm graphite alloy', graphite_tint, metal=.59, rough=.37)
    trackpad = k.mat('Etched trackpad', 0x54494C, metal=.47, rough=.48)
    well = k.mat('Brushed keyboard bed', 0xB5B4AE, metal=.49, rough=.47)
    white = k.mat('Porcelain keycaps', 0xA09E96, rough=.61, metal=.09)
    carbon = k.mat('Carbon keycaps', 0x08090C, rough=.61, metal=.75)
    black, dark_lead = wired_finish('Keyboard wells and cable', 0x111217, .7)
    glass_tint = 0x212229
    glass = k.mat('Sleep glass', glass_tint, rough=.21, metal=.8)
    haze = k.mat('Tablet glass wear', 0x28292F, rough=.238, metal=.78)
    steel = k.mat('Satin dark metal', 0x474950, metal=.45, rough=.38)
    timber = k.mat('Monitor shelf oak', 0xCFAD7B, rough=.55, texture='wood')
    dark = k.mat('LCD midnight', 0x242839, metal=.38, rough=.42, emit=.70)
    pane = k.mat('LCD sidebar', 0x2A2633, metal=.43, rough=.42, emit=.76)
    slate = k.mat('LCD muted', 0x696785, rough=.38, emit=.52)
    blue = k.mat('LCD periwinkle', 0x8099E7, rough=.36, emit=.62)
    pale = k.mat('LCD frost', 0xDAD8F1, rough=.36, emit=.7)
    peach = k.mat('LCD sunset', 0xE49269, rough=.36, emit=.58)
    gold = k.mat('Pad sunflower', 0xD6B532, rough=.84, metal=.05)
    violet = k.mat('Pad indigo', 0x493F86, rough=.8, metal=.58)
    ink, pale_lead = wired_finish('Device printed colours', 0xE9D5C0, .72)
    orange = k.mat('Accessory tangerine', 0xED6921, rough=.48)

    def wallpaper(screen):
        screen.bezel(black, 386, 216, 1.45)
        # Reconstruct the colour fields with geometry. No image or text is
        # embedded. Keep the left sunset low and the water mostly cool.
        rows = ((0, 0xDE7C33, 0xAA6042, 0x56495E), (28, 0xBB764D, 0x886F70, 0x455780),
                (66, 0x887387, 0x746E9F, 0x183F79), (108, 0x685D7C, 0x475AA1, 0x0D285D))
        for (y, *low), (t, *high) in zip(rows, rows[1:]):
            for j, (a, b) in enumerate(((-193, -23), (-23, 193))):
                screen.quad(pane, [(a, y), (b, y), (b, t), (a, t)], 0,
                            [low[j], low[j+1], high[j+1], high[j]])

        # A shared mesh avoids coplanar, overlapping streaks. Swells become
        # shorter towards the horizon, breaking into warm and cold reflections.
        water, faces, colors = [], [], []
        for j in range(33):
            t = j / 32
            for i in range(21):
                u = i / 20
                x = (u - .5)*386 + (4*sin(9*i + j) if 0 < i < 20 else 0)
                y = -108*(1-t)**1.35
                if 0 < j < 32:
                    y += (1.1 - t)*sin(i*1.1 - j*1.3)
                water.append(screen.at(x, y, 0))
                mist = 16*sin(t*pi) + 11*sin(i*1.45 + j*2.9) + 9*cos(i*.61 - j*1.77 + i*j*.19)
                foam = 38*max(0, sin(21*t + 4*u + 1.6*cos(14*u + .4*j)))**3
                r = round(92 + mist + foam + 27*t - 39*u)
                g = round(87 + mist + foam + 15*t - 21*u)
                b = round(108 + mist + foam + 10*t - 9*u)
                colors.append((r << 16) | (g << 8) | b)
                if i and j:
                    end = j*21 + i
                    faces.append((end-22, end-21, end, end-1))
        k.mesh(pane, water, faces, colors=colors)

        def ridge(base, profile, low, high, depth=.44):
            def edge(x):
                return base + (.95*sin(.29*x) + .61*cos(.11*x) if -108 < base < 0 else 0)

            for (a, ha), (b, hb) in zip(profile, profile[1:]):
                screen.quad(dark, [(a, edge(a)), (b, edge(b)), (b, hb), (a, ha)], depth,
                            [low, low, high, high])

        ridge(0, [(-193, 3), (-166, 9), (-144, 14), (-131, 19), (-120, 20),
                  (-114, 18), (-102, 15), (-85, 17), (-78, 17), (-57, 13),
                  (-46, 11), (-31, 14), (-17, 19), (-11, 20), (-4, 19), (5, 18),
                  (10, 19), (19, 17), (28, 16), (39, 17), (48, 14), (67, 10),
                  (94, 6), (129, 10), (145, 17), (169, 21), (193, 31)],
              0x3E241C, 0x492F30, .22)
        # Independent silhouettes for the distant shoals and the foreground
        # boulders. The near rocks run out of frame below the water line.
        ridge(-23, [(-78,-20), (-72,-14), (-64,-10), (-57,-6), (-51,-8),
                    (-46,-13), (-43,-15), (-35,-11), (-27,-14), (-20,-20)],
              0x3D3B4F, 0x211D2D)
        ridge(-22, [(-8,-20), (3,-15), (10,-19), (15,-17), (21,-11), (31,-15),
                    (37,-20), (43,-17), (52,-18)], 0x343755, 0x191A2B)
        ridge(-11, [(49,-9), (58,-7), (62,-8), (69,-5), (81,-9)], 0x363449, 0x222134)
        ridge(-43, [(-32,-41), (-21,-34), (-19,-30), (-13,-34), (-7,-32),
                    (0,-28), (4,-24), (15,-25), (21,-31), (27,-40)], 0x48435A, 0x161922)
        ridge(-74, [(-174,-70), (-171,-56), (-166,-51), (-159,-48), (-151,-50),
                    (-140,-41), (-131,-39), (-123,-43), (-109,-55), (-103,-67)],
              0x564954, 0x3E393D)
        ridge(-58, [(73,-55), (79,-51), (81,-44), (87,-44), (94,-36), (106,-37),
                    (108,-42), (119,-47), (130,-49), (136,-56)], 0x43333D, 0x553C38)
        ridge(-108, [(-113,-106), (-95,-89), (-81,-84), (-69,-89), (-61,-96),
                     (-49,-93), (-40,-98), (-35,-105)], 0x423B47, 0x35303D)
        ridge(-108, [(-5,-104), (9,-88), (13,-72), (22,-66), (28,-54), (34,-50),
                     (45,-51), (53,-59), (59,-72), (67,-80), (73,-83), (85,-72),
                     (96,-68), (110,-69), (127,-79), (139,-64), (156,-59), (165,-46),
                     (176,-43), (184,-41), (193,-32)], 0x3D3540, 0x242330, .66)
        for row in range(63):
            length = 7 + (row*17 % 35)*(1 + row/160)
            x = -191 + (382 - length)*((.618*row + .11*sin(1.7*row)) % 1)
            y = -3 - 1.64*row
            screen.quad(dark, [(x,y), (x+length,y+.6), (x+length*.55,y+1.3), (x+length*.14,y+.7)],
                        .22, [0x63637C, 0x9994B0, 0xB8B6D4, 0x907D94])

        # Road, shore-side arch, then cables and towers.
        screen.quad(dark, [(43, 13), (193, 50), (193, 62), (43, 15)], .44,
                    [0x422634, 0x632C23, 0x9A402F, 0x853E2F])
        arch = [(153, 13), (158, 24), (165, 31), (171, 32), (177, 28), (183, 20)]
        for (a, ha), (b, hb) in zip(arch, arch[1:]):
            screen.quad(dark, [(a, ha), (b, hb), (b, 3+b*.25), (a, 3+a*.25)], .66,
                        [0x6C3F35, 0x6C3F35, 0x55251F, 0x55251F])
        for x in (150, 186):
            top = 4 + .25*x
            screen.patch(dark, x, (top + 10)/2, 6, top - 10, .66, [0x64352B, 0x563630, 0x904632, 0x6F3529])
        for x, y, scale in [(72, 21, .42), (139, 40, 1)]:
            for sign in (-1, 1):
                screen.patch(dark, x + sign * 5 * scale, y, 3 * scale, 85 * scale, 1.10,
                             [0x512834, 0x6E2B26, 0xA54430, 0x702F2D])
            for step in range(4):
                screen.patch(dark, x, y + step * 13 * scale, 8 * scale, 2 * scale, 1.32, [0x9A4432]*4)

        for x, y, width, rise, sag, steps in ((43, 16, 29, 22, 12, 5),
                                               (72, 38, 67, 41, 75, 12),
                                               (139, 79, 53, -5, 36, 9)):
            ax, ay = x, y
            for j in range(1, steps+1):
                t = j/steps
                bx, by = x + width*t, y + rise*t - sag*t*(1-t)
                screen.quad(dark, [(ax, ay), (bx, by), (bx, by+1.18), (ax, ay+1.18)],
                            .88, [0x572831]*4)
                if j < steps:
                    deck = 14 + (bx-43)*.31
                    screen.patch(dark, bx, (by+deck)/2, .56, by-deck, .66, [0x712E28]*4)
                ax, ay = bx, by

        # The small centred launcher is visible against the dark foreground
        # rocks. Keep the tiles abstract and keep personal icons off the set.
        screen.patch(dark, 0, -101.5, 385, 12, .91, [0x161725, 0x151621, 0x202130, 0x202434])
        for i in range(-5, 6):
            tint = (0xB1BED2, 0x457CBC, 0xCAB36C, 0x7786B5, 0xB76963)[i % 5]
            screen.patch(pane, i*8.6, -101, 5.4, 5.8, 1.15, [tint]*4)

    def desktop(screen, w, h, large):
        screen.bezel(black, w, h, .64 if large else .85)
        if prints:
            corners = [(0, 0), (1, 0), (1, 1), (0, 1)]
            k.mesh(prints['monitor' if large else 'notebook'],
                   [screen.at((u-.5)*w, (v-.5)*h, 0) for u, v in corners], [(0, 1, 2, 3)], uv=corners)
            return
        # Compact geometry-only path for the offline fallback.
        def rect(m, x, y, width, height, layer=1):
            screen.patch(m, (x + width/2 - .5) * w, (.5 - y - height/2) * h,
                         width * w, height * h, layer * .24)

        rect(dark, 0, 0, 1, 1, 0)
        rect(pane, 0, 0, 1, .042)
        rect(pane, 0, .043, .177, .957)
        for j, m in enumerate((peach, gold, blue)):
            rect(m, .009 + .013*j, .016, .008, .012, 2)
        for j in range(24 if large else 23):
            y = .069 + j * .0365
            rect(blue if j % 6 == 1 else slate, .015, y, .012, .017, 2)
            rect(pale if j % 3 else slate, .039, y, .051 + j * 7 % 9 * .008, .011, 2)
        if large:
            rect(blue, .454, .066, .314, .009)
            rect(pane, .441, .894, .405, .074)
            rect(slate, .46, .913, .143, .008, 2)
            for j in range(33):
                if j in (6, 17, 23, 28):
                    continue
                x = .45 + (j // 2 % 4) * .009
                for t in range(2 + (j * 3) % 5):
                    length = .01 + ((j * 11 + t * 7) % 9) * .007
                    m = blue if j in (0, 7, 24) else (slate if t % 4 == 3 else pale)
                    # Match the lit area of the photographed rows while keeping
                    # short strokes legible in the smaller window reflection.
                    rect(m, x, .1035 + j * .023, length, .008)
                    x += length + .008
        else:
            rect(pane, .22, .124, .61, .646)
            rect(slate, .22, .124, .61, .058, 2)
            rect(pane, .855, .12, .122, .65)
            for j in range(7):
                rect(slate, .873, .155 + j * .082, .08, .048, 2)
            for j in range(23):
                x, y = .252 + j % 6 * .097, .211 + j // 6 * .132
                rect((blue, pale, slate, peach, slate)[j % 5], x, y, .042, .061, 2)
                rect(pale, x - .006, y + .077, .054, .008, 2)
                rect(pane, x + .006, y + .031, .026, .018, 3)
                rect((peach, blue, pale)[j % 3], x + .006, y + .011, .014, .013, 3)
            rect(slate, .087, .914, .826, .078, 2)
            for j in range(21):
                rect((pale, blue, peach, white, pane)[j % 5], .10 + j * .038, .926, .032, .053, 3)

    def keyboard(base, light):
        # Staggered pitches and distinct modifier widths, including a long space bar.
        rows = ([1]*15, [1]*13 + [2], [1.5] + [1]*12 + [1.5],
                [1.75] + [1]*11 + [2.25], [2.25] + [1]*10 + [2.75],
                [1, 1, 1, 1.25, 5.5, 1.25, 1, 1, 1, 1])
        width, first = (366, 45) if light else (292, 25)
        legends = base.offset((0, 2.26, 0), -pi/2)
        dye = [0x596169 if light else 0xC3C2B8]*4
        base.slab(well if light else black, (0, .19, first + 47), width + 1, .5, 115, 5)
        for j, row in enumerate(rows):
            if light:
                # The wider chassis has a separate number block to the right.
                row += [1]*5 if not j else ([2, 1, 1] if j == 5 else [1]*4)
            unit = width / sum(row)
            cursor = -width / 2
            for i, units in enumerate(row):
                pitch = unit * units
                x, d = cursor + pitch / 2, first + 19*j
                h = 13 if not j else 17.1 if light else 16
                gap = 1.46 if light else 2.4
                cap = prints.get('pearl-keys' if light else 'graphite-keys', white if light else carbon)
                base.slab(cap, (x, 1.17, d), pitch-gap, 1.7, h, 2, 1, keycap=(i, j) if prints else None)
                if not prints and units < 3:
                    # Abstract strokes, with a wider mark on the modifier keys.
                    size = 3 + (i+j) % 3 if units == 1 else 6
                    legends.patch(ink, x, -d, size, 1.5, colors=dye)
                    if units == 1 and j and (i+j) % 4:
                        u = ((i+j) % 4 - 2) * (size - 1.4)/2
                        legends.patch(ink, x+u, 1.85-d, 1.4, 2.2, colors=dye)
                cursor += pitch
        if light:
            # Three staggered rows of hexagonal speaker perforations.
            for j in range(3):
                for i in range(16-j%2):
                    u, d = (i - 7.5 + (j%2)*.5)*23.6, 12 + 7*j
                    if j == 0 and abs(u) > 150:
                        continue  # Clear both hinge barrels.
                    verts = [base.at(u + 7.1*cos(a*pi/3), .23, d - 7.1*sin(a*pi/3)) for a in range(6)]
                    k.mesh(ink, verts, [(0, t, t+1) for t in range(1, 5)],
                           colors=[0x898882, 0x888780, 0x797974, 0x71716D, 0x7E7E78, 0x8A8984])

    def laptop(light):
        if light:
            k.group('406 Left silver notebook')
            w, length, thick, tilt = 402, 244, 15, .28
            center = (-962, 749 + thick*cos(tilt) + length*sin(tilt), 1330)
            body, shell = _Frame(k, center, .226), silver
        else:
            k.group('406 Right graphite notebook')
            w, length, thick, tilt = 348, 251, 13, 0
            body, shell = _Frame(k, (-918, 760, 816), -.008), graphite
        base = body.offset((0, 0, 0), tilt)
        # Keep the slightly brighter chamfer. The sandblasted deck and
        # the etched touch surface return the softbox differently at 1.45 s.
        edge = None if light else (0x726C6C, 0x7F7978, graphite_tint)
        plain = None if light else (graphite_tint,)*3
        base.slab(shell, (0, -thick / 2, length / 2), w, thick, length, 10, tints=edge)
        if light:
            # The pearl-coloured chassis projects behind the hinge. The base is
            # pitched up on a folding stand, with visible stops at its front.
            base.slab(silver, (0, -8, -16), w-10, 14, 36, 8)
            base.slab(white, (0, -.4, -16), w-12, 1.4, 32, 8)
            for i in range(37):
                base.box(steel, ((i-18)*9, -7.6, -34), (6.8, 7, 1))
            low = 745-center[1]
            for x in (-88, 88):
                body.slab(silver, (x, low+2, 119), 28, 4, 221, 7)
                base.box(white, (x, -17, 131), (25, 4, 218), 1)
                base.box(white, (x, -12.4, length+.5), (26, 10, 10), 1.8)
                k.rod(silver, body.at(x, low+5, 96), base.at(x, -17, 24), .006, n=10)
                body.rod(steel, (x-15, low+5, 96), (x+15, low+5, 96), 5)
            body.rod(silver, (-88, low+4, 34), (88, low+4, 34), 3.5)
        else:
            for x in (-w/2 + 21, w/2 - 21):
                for d in (20, length - 10):
                    body.rod(steel, (x, -15, d), (x, -12.8, d), 9)
        keyboard(base, light)
        track, depth, u, d = (128, 78, -37, length-46) if light else (157, 92, 0, length-56)
        base.slab(steel, (u, .21, d), track+1.8, .55, depth+2, 5)
        base.slab(silver if light else trackpad, (u, .57, d), track, .37, depth, 4)
        base.box(steel, (0, -1.4, length), (48, 2.3, 1))
        for side in (-1, 1):
            ports = (26, 45, 67) if side > 0 else ((26, 116, 159) if light else (45, 65, 82))
            for d in ports:
                base.box(black, (side*w/2, -6, d), (.5, 3, 10))
            body.rod(steel, (side*(w/2-45), 1, 4), (side*(w/2-16), 1, 4), 5)
        lid = body.offset((0, 1, 4), -.137 if light else -.569)
        height = 241 if light else 224
        lid.panel(shell, (0, height/2, -3.5), w, height, 7, 9, tints=plain)
        lid.panel(black, (0, height/2, .6), w-2, height-2, 1.4, 8)
        if light:
            wallpaper(lid.offset((0, 126, 1.65)))
        else:
            desktop(lid.offset((0, 114, 1.65)), 337, 208, False)
            lid.panel(black, (0, 215.4, 2.1), 34, 8, .7, 3)
        lid.rod(glass, (0, height-5, 1.2), (0, height-5, 2.9), 1.7)
        k.group('')
        return base

    left = laptop(True)
    right = laptop(False)

    # Raised timber shelf and the compact computer tucked underneath.
    rear = _Frame(k, (-1120, 745, 811))
    rear.slab(timber, (0, 59, 0), 586, 16, 189, 20)
    for u in (-250, 250):
        for d in (-57, 57):
            rear.rod(timber, (u, 0, d), (u, 51, d), 16, n=18)
    k.group('406 Desktop computer and display')
    mini = rear.offset((-131, 0, 9))
    mini.rod(black, (0, 0, 0), (0, 4, 0), 52, n=32)
    mini.slab(silver, (0, 27, 0), 127, 46, 127, 20, 6)
    for u in (-30, -11):
        mini.panel(black, (u, 25, 63.6), 9, 3.2, .45, 1.5, 3)
    mini.rod(black, (27, 25, 63), (27, 25, 64), 2.5)
    mini.rod(pale, (44, 25, 63), (44, 25, 64), .9)
    rear.slab(steel, (0, 71, 0), 219, 8, 167, 12)
    rear.box(steel, (0, 223, -78), (57, 300, 23), 4)
    rear.box(carbon, (0, 360, -30), (92, 88, 90), 6)
    display = rear.offset((0, 360, 48), -.006)
    display.panel(carbon, (0, 0, -24), 493, 251, 25, 18)
    display.panel(black, (0, 0, -7), 615, 353, 15, 5)
    desktop(display.offset((0, 2, .88)), 601, 336, True)
    display.rod(pale, (281, -172, .35), (281, -172, 1), .85)
    # Screen light with a mounting clamp, counterweight and diffuser.
    display.box(carbon, (0, 177, -10), (66, 20, 58), 3)
    display.box(steel, (0, 161, -34), (54, 37, 22), 3)
    display.box(carbon, (5, 198, -16), (74, 38, 30), 5)
    display.rod(graphite, (-248, 186, 24), (248, 186, 24), 10, n=20)
    display.box(pale, (0, 176.4, 24), (478, 2, 8))
    k.group('')

    # The two small shelf objects, and a multicolour puzzle by the cable hub.
    for u in (187, 202, 217, 232, 247):
        rear.box(orange, (u, 71, 49), (7, 8, 66), 1)
    rear.slab(orange, (217, 87, 48), 83, 24, 79, 5)
    rear.slab(violet, (217, 102, 48), 92, 6, 86, 3)
    book = rear.offset((217, 105.23, 48), -pi/2)
    book.patch(ink, 0, 0, 89, 83, colors=[0x172252, 0x19346B, 0x394199, 0x3A618E])
    book.patch(ink, 0, -36, 79, 3, .23, [0xCAC9BB]*4)
    for u, v in ((-26, -28), (-18, -17), (-6, -22), (4, -12), (17, -19), (29, -27)):
        book.patch(ink, u, v, 2.5, 2.5, .23, [0xDFE4ED]*4)
    for u in (-260, -249, -238, -227):
        rear.box(orange, (u, 73, 65), (5, 12, 23), 1)
    rear.box(orange, (-244, 95, 65), (43, 32, 35), 4)
    rear.box(white, (-244, 128, 65), (44, 35, 31), 5)
    for side in (-1, 1):
        rear.box(black, (217 + side*16, 91, 87.5), (23, 4, 1), .45)
        rear.rod(steel, (-244 + side*12, 126, 80), (-244 + side*12, 126, 81), 2)
        rear.box(orange, (-244 + side*25, 98, 63), (9, 14, 14), 2)
        rear.box(black, (-244 + side*11, 98, 82.5), (2.6, 7, .8), .35)
    rear.rod(steel, (-244, 126, 80), (-244, 126, 81), 1.7)
    puzzle = _Frame(k, (-1094, 773.5, 485), .10)
    puzzle.box(black, (0, 0, 0), (56.4, 56.4, 56.4), 1.4)
    # Close views reveal seven rows and distinctly wider outer pieces.
    # One legal scrambled state supplies all sides, including the hidden faces.
    stickers = dict(W=0xF2EFDF, Y=0xF3DA24, R=0xBE2132, O=0xEF6D23, G=0x36CD50, B=0x2954BE)
    mixed = ('YWYGWGWOBGRYBOWGGYROYGOOBWBOWBBYBRYGBWWYWBYRBOBOO',
             'GYYYYYGWORBBROGBBBWBGBYYWWYGGGOBYRWWGGGBWOBOGGRGG',
             'WYOOOOBBGRWRWBRYOGYWORYGGRBBGYOBBBOWYWYYGGRWYRWWB',
             'RRWWRROWOGGORGBGYGGGOWWYYWWYBOWGRBORYWGRYYRYYYYYO',
             'YBGWGGOBOWOWBRROGRWBBRBBRRRBBYOOYRRBWYOORRGGOOROR',
             'BGRYWYWBROGYYYBOROGWWRRWOORWRWRRWOGBGGOROWWRBBORY')
    edges = (-28.5, -17, -10.2, -3.4, 3.4, 10.2, 17, 28.5)
    layers = [((a+b)/2, b-a-.5) for a, b in zip(edges, edges[1:])]
    for side in range(6):
        face = (_Frame(k, puzzle.origin, puzzle.yaw + side*pi/2) if side < 4
                else puzzle.offset((0, 0, 0), (-1 if side == 4 else 1)*pi/2))
        for j, (down, height) in enumerate(layers):
            for i, (u, width) in enumerate(layers):
                tone = stickers[mixed[side][j*7+i]]
                face.patch(ink, u, -down, width, height, 28.5, [tone]*4)

    k.group('406 Landscape tablet and folding stand')
    stand = _Frame(k, (-649, 745, 1211), .251)
    tablet_pad = _Frame(k, (-641, 745, 1211), .014)
    tablet_pad.slab(white, (0, 1.5, 0), 260, 3, 162, 11)
    pad = tablet_pad.offset((0, 3, 0), -pi/2)
    # One continuous print over a white bound edge. Keep the blue glint
    # confined to the front of the stand and the raspberry fade at the right.
    stops = (-126, -90, -55, -18, 18, 55, 90, 126)
    verts, faces, colors = [], [], []
    for v, shades in (
        (-77, (0x382D62, 0x302D5D, 0x2F2C5D, 0x2A2E62, 0x292658, 0x402756, 0x6F1A45, 0x911436)),
        (-61, (0x372A63, 0x30285F, 0x2E2B61, 0x243566, 0x26336C, 0x332861, 0x7C1642, 0x9C1134)),
        (-39, (0x36265C, 0x292A5C, 0x28285C, 0x235189, 0x1C4C87, 0x28265E, 0x691744, 0x9C0E30)),
        (-16, (0x34245C, 0x461539, 0x2B2758, 0x253365, 0x192F5C, 0x292351, 0x471851, 0x871234)),
        (16,  (0x27215B, 0x351834, 0x2D214A, 0x212057, 0x152856, 0x1A2F61, 0x282052, 0x481750)),
        (39,  (0x28214B, 0x352554, 0x20264C, 0x153B69, 0x162755, 0x21214F, 0x291E4D, 0x341852)),
        (61,  (0x333366, 0x1C2C4F, 0x1C396F, 0x15264E, 0x122A52, 0x1A2B5B, 0x282155, 0x2A2051)),
        (77,  (0x283260, 0x243463, 0x25396B, 0x152F59, 0x162B55, 0x182552, 0x1C2055, 0x1B2054)),
    ):
        n = len(stops)
        for col, u in enumerate(stops):
            end = len(verts)
            inset = 4 if abs(u) == 126 and abs(v) == 77 else 0
            verts.append(pad.at(u, v - inset if v > 0 else v + inset, .20))
            if col and end >= n:
                faces.append((end-n-1, end-n, end, end-1))
        colors.extend(shades)
    k.mesh(violet, verts, faces, colors=colors)
    for u, v, w, h in ((-65, -10, 7, 24), (-53, -26, 31, 8)):
        pad.patch(ink, u, v, w, h, .4, [0x939594]*4)
    # This short printed line runs parallel to the plate, at pad height.
    stand.offset((0, 3.4, 0), -pi/2).patch(ink, 18, -58.2, 84, 7, colors=[0xA4A5A1]*4)
    stand.slab(silver, (10, 3.9, 4), 134, 1, 101, 9)
    stand.slab(steel, (10, 6.3, 4), 133, 4, 100, 9)
    stand.rod(graphite, (0, 8, 1), (0, 14, 1), 27, n=24)
    stand.rod(steel, (0, 14, 1), (0, 16, 1), 24, n=24)
    stand.rod(silver, (0, 16, 1), (0, 16.7, 1), 16, n=24)
    stand.rod(silver, (-19, 23, -5), (19, 23, -5), 10, n=20)
    stand.offset((0, 22, -6), -.48).box(steel, (0, 42, 0), (32, 84, 10), 3)
    stand.rod(silver, (-21, 96, -44), (21, 96, -44), 10, n=20)
    tablet = stand.offset((0, 68, 42), -.982)
    k.rod(steel, stand.at(0, 96, -44), tablet.at(0, 83, -14), .009, n=16)
    tablet.panel(steel, (0, 83, -12.5), 117, 108, 9, 13)
    tablet.panel(silver, (0, 88, -4), 250, 176, 8, 11, 6)
    tablet.panel(black, (0, 88, .26), 249, 175, .75, 10, 6)
    _touch_surface(tablet, haze)
    tablet.offset((0, 88, 1.315)).bezel(black, 233, 159, .32)
    tablet.rod(glass, (0, 171, .5), (0, 171, 1), 1.8)
    for sign in (-1, 1):
        tablet.box(steel, (sign*42, -2, -6), (24, 5, 21), 1)
        tablet.box(graphite, (sign*42, 1, 2.8), (24, 7, 3.6), 1)
        tablet.box(silver, (sign*42, 18, -12), (24, 41, 8), 1)
        tablet.box(steel, (-96 + sign*8, 176, -4), (12, 1.6, 3))
    tablet.box(black, (125, 88, -4), (.5, 10, 3))
    k.group('')

    # The pad's two-tone arcs converge near the front edge. The corner
    # motifs are original, abstract substitutes for the printed artwork.
    mousepad = _Frame(k, (-780, 745, 493), -.016)
    mousepad.slab(black, (0, 1.5, 0), 284, 3, 289, 10)
    mousepad.slab(gold, (0, 3.2, 0), 278, .8, 283, 8)
    print_face = mousepad.offset((0, 3.82, 0), -pi/2)
    for j in range(6):
        last = None
        for step in range(49):
            angle = step*pi/24
            radius = 24 + j * 22
            pair = [(cos(angle)*r, -109 + (.78 + sin(angle))*r) for r in (radius-10, radius)]
            if last:
                print_face.quad(ink, last + pair[::-1], 0, [0x608B91, 0x49808B, 0x49808B, 0x608B91])
            last = pair
    for i, (scale, shade) in enumerate(((90, 0xE0CCA0), (87, 0x9D4F21), (84, 0xB38A17))):
        print_face.quad(ink, [(-scale, -11), (0, -11-scale), (scale, -11), (0, scale-11)],
                        .17*(i+1), [shade]*4)
    for x, y in ((-73, -11), (73, -11), (0, -84), (0, 62)):
        print_face.quad(ink, [(x-5, y), (x, y-5), (x+5, y), (x, y+5)], .68, [0x4E5262]*4)
    print_face.patch(ink, 0, -11, 133, 128, .84, [0xD6C397]*4)
    print_face.patch(ink, 0, -11, 127, 122, 1.01, [0xBC9904, 0xBD9603, 0xB88D04, 0xBA9103])
    for x, y, size in ((95, -105, 32), (-99, 58, 23), (99, 69, 19)):
        for i, shade in enumerate((0x8F4214, 0xD88C19, 0xD9CEB5, 0x344467)):
            h = size * (1 - i*.24)
            print_face.quad(ink, [(x-h, y), (x, y-h), (x+h, y), (x, y+h)],
                            .25+i*.21, [shade]*4)
    mouse = mousepad.offset((-10, 3.83, -31))
    mouse.slab(black, (-3, 4, 0), 68, 6, 113, 27)
    mouse.slab(carbon, (-18, 5.7, -3), 56, 9, 82, 25)
    verts, faces = [], []
    count = 24
    seam = []
    for h, rx, rz, dx, dz, slope in ((4, 34, 55, 0, 0, 2), (11, 36, 59, -1, 0, 3),
                                    (26, 32, 54, 1, 3, 6), (37, 25, 38, 1, 7, 6),
                                    (43, 15, 22, -2, 12, 3), (45, 6, 10, -3, 13, 1)):
        seam.append((dx, h, dz-rz))
        for j in range(count):
            a = j * 2*pi / count
            verts.append(mouse.at(dx + rx*cos(a)*(1 + .12*sin(a)), h - cos(a)*slope, dz + rz*sin(a)))
    for j in range(count):
        for ring in range(5):
            i = count*ring + j
            t = count*ring + (j+1) % count
            faces.append((i, i+count, t+count, t))
        if 0 < j < count-1:
            faces.append((5*count, 5*count+j+1, 5*count+j))
    graphite_rubber = k.mat('Mouse satin rubber', 0x3B3939, rough=.58, metal=.09)
    k.mesh(graphite_rubber, verts, faces, smooth=True)
    for a, b in zip(seam[1:4], seam[2:5]):
        mouse.rod(black, a, b, .72, 6)
    mouse.rod(black, (-4, 35, -31), (5, 35, -31), 9, 18)
    mouse.rod(silver, (-2, 35, -31), (3, 35, -31), 9.3, 18)
    mouse.rod(carbon, (-29, 12, -17), (-36, 10, 10), 7)
    mouse.rod(silver, (-31, 24, -15), (-33, 21, -3), 3.8)

    hub = _Frame(k, (-1006, 745, 414), -.18)
    hub.slab(steel, (0, 7, 0), 45, 14, 118, 4)
    for d in (-24, -3, 18):
        hub.box(black, (28, 7, d), (16, 7, 14), 1)

    # Folded T-shaped clip between the hub and the back edge of the mat.
    clip = _Frame(k, (-963, 745, 568), -.48)
    clip.slab(graphite, (0, 5, 0), 112, 10, 21, 3)
    clip.box(steel, (0, 5, 10.5), (107, 1.6, .6))
    clip.slab(black, (-10, 2, -19), 13, 4, 18, 2)
    clip.slab(graphite, (12, 4, -36), 32, 8, 53, 3)
    clip.slab(steel, (12, 8.6, -36), 31, 1.2, 51, 2)

    def perpendicular(a, b):
        x, y, z = a
        u, v, w = b
        normal = (y*w-z*v, z*u-x*w, x*v-y*u)
        length = hypot(*normal)
        return tuple(value/length for value in normal)

    def cable(a, *segments, ivory=False, radius=.0018):
        # A continuous sleeve along one or more cubic spans. Carry the last
        # tangent frame around bends to avoid separate caps and open elbows.
        points, faces = [], []
        u = (0, 1, 0)
        for start in range(0, len(segments), 3):
            b, c, d = segments[start:start+3]
            for i in range(1 if start else 0, 15):
                t, r = i/14, 1-i/14
                centre = tuple(r**3*x + 3*r*r*t*y + 3*r*t*t*z + t**3*w
                               for x, y, z, w in zip(a, b, c, d))
                tangent = tuple(r*r*(y-x) + 2*r*t*(z-y) + t*t*(w-z)
                                for x, y, z, w in zip(a, b, c, d))
                v = perpendicular(tangent, (1, 0, 0) if ivory else u)
                u = perpendicular(v, tangent)
                base = len(points)
                for j in range(8):
                    angle = j*pi/4
                    points.append(tuple(p + radius*(x*cos(angle) + y*sin(angle))
                                        for p, x, y in zip(centre, u, v)))
                    if base:
                        m, n = base + j, base + (j+1)%8
                        faces.append((m-8, n-8, n, m))
            a = d
        k.mesh(pale_lead if ivory else dark_lead, points, faces, smooth=True,
               colors=[0xEEEAE2]*len(points) if ivory else None)

    # The short mouse cable crosses above the longer lead lying on the mat.
    cable(mouse.at(0, 12, -56), (-.902, .754, .500), (-.909, .7505, .423), hub.at(0, 7, 58))
    cable(hub.at(0, 7, -58), (-1.171, .748, .389), (-1.204, .747, .483), (-1.209, .747, .596),
          (-1.215, .747, .732), (-1.222, .766, .913), mini.at(28, 25, -63))
    cable(right.at(174, -6, 26), (-.895, .749, .558), (-.928, .752, .487), hub.at(-22, 7, 35))

    # Three plugs visible between the two notebooks. The fine lead doubles
    # back, the thick one skirts the oak foot. The obscured portion of the
    # third runs under the raised tray, clearing both rails of its stand.
    for d, length, thickness in ((45, 12, 6), (65, 24, 8), (82, 24, 7)):
        right.box(black, (-173.5-length/2, -6, d), (length, thickness, 12), 1)
    cable(right.at(-185, -6, 45), (-.8795, .754, 1.019), (-.89, .747, 1.045), (-.906, .7465, 1.031),
          (-.918, .7465, 1.021), (-.925, .746, .993), (-.945, .750, .981),
          (-.975, .756, .965), (-1.032, .77, .973), mini.at(-31, 25, 63), radius=.00125)
    cable(right.at(-197, -6, 65), (-.859, .754, 1.059), (-.923, .7465, 1.109), (-1.01, .7479, 1.1085),
          (-1.071, .748, 1.108), (-1.14, .7476, 1.104), (-1.177, .7535, 1.155),
          (-1.214, .7594, 1.206), (-1.25, .785, 1.228), (-1.25, .750, 1.228), radius=.0025)
    left.box(steel, (-209, -6, 116), (17, 7, 13), 1)
    cable(right.at(-197, -6, 82), (-.844, .754, 1.041), (-.838, .748, 1.071), (-.830, .7473, 1.112),
          (-.825, .747, 1.139), (-.821, .7512, 1.164), (-.824, .7516, 1.202),
          (-.829, .752, 1.261), (-.832, .7498, 1.335), (-.829, .7518, 1.390),
          (-.827, .754, 1.45), (-.87, .763, 1.53), (-.855, .782, 1.538),
          (-.84, .801, 1.546), (-.803, .794, 1.529), left.at(-216, -6, 116))

    cable(hub.at(35, 7, -24), (-1.035, .75, .344), (-.99, .751, .348), hub.at(35, 7, -3))
    cable(hub.at(35, 7, 18), (-.956, .748, .337), (-.869, .753, .384), right.at(174, -6, 45))
    # Flex the signal lead around the back of the solid shelf. Power leads
    # enter the desk seam directly above the two clips of the hanging bundle.
    bend = (-1.220, .804, .956)
    for x in (-96, 90):
        display.box(black, (x, -98, -39), (13, 9, 8), 1)
    cable(display.at(-96, -98, -35), (-1.158, .945, .925), (-1.220, .903, .95), bend,
          (-1.220, .772, .958), (-1.209, .770, .964), mini.at(-22, 25, -63))
    cable(display.at(90, -98, -35), (-1.159, .999, .718), (-1.212, .901, .697), (-1.225, .819, .671),
          (-1.229, .793, .663), (-1.25, .766, .6525), (-1.25, .750, .6525))
    mini.box(black, (4, 25, -67), (9, 9, 10), 1)
    cable(mini.at(4, 25, -63), (-1.199, .770, .938), (-1.213, .747, .965), (-1.218, .747, 1.019),
          (-1.222, .747, 1.063), (-1.229, .747, 1.104), (-1.234, .7575, 1.153),
          (-1.239, .768, 1.202), (-1.25, .797, 1.2375), (-1.25, .750, 1.2375))

    # The pale lead continues over the papers on the adjacent workstation.
    # The desk module shares this open 3.6 mm ring, tangent to the +Z axis.
    left.box(silver, (-204, -6, 159), (9, 5, 11), .8)
    cable(left.at(-206, -6, 159), (-.762, .7811, 1.522), (-.737, .760, 1.533),
          (-.737, .760, 1.550), ivory=True)
