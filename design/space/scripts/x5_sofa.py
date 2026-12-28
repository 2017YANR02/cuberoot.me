"""X5 lounge facing the red sectional, estimated from the 6–10, 21–22 and 40–46 s views.

The seat, column and LP establish the approximate scale. The rug and loose stools
are slightly skewed relative to the two sofa modules in both directions of travel.
"""

from math import cos, pi, sin


_IVORY = 0xEFEADF
_STRAW = 0xC9A350


def _frame(x, z, yaw):
    c, s = cos(yaw), sin(yaw)

    def point(u, y, v):
        return x + c*u + s*v, y, z - s*u + c*v

    return point


def _arc(x, z, radius, quarter, count, direction=1):
    for i in range(count + 1):
        angle = (quarter + direction * i / count) * pi / 2
        yield x + radius * cos(angle), z + radius * sin(angle)


def _outline(left, right, rear, front, r, steps=8, wing=None, rear_r=None):
    """Counterclockwise in XZ. The left sofa seat continues behind the end of the backrest."""
    yield from _arc(right - r, front - r, r, 0, steps)
    yield from _arc(left + r, front - r, r, 1, steps)
    if rear_r is None:
        rear_r = r
    if wing:
        end, edge, inside = wing
        yield from _arc(left + r, edge + r, r, 2, steps)
        yield from _arc(end - r, edge + r, r, 3, steps)
        yield from _arc(end + inside, rear - inside, inside, 2, steps, -1)
    else:
        yield from _arc(left + rear_r, rear + rear_r, rear_r, 2, steps)
    yield from _arc(right - rear_r, rear + rear_r, rear_r, 3, steps)


def _loft(k, mat, rings, *, center=None, loop=False, caps=True, top=None, dye=None, shade=None):
    """Build a soft shell from stacked rings. Closed profiles form welts and rolled lips."""
    n = len(rings[0])
    verts = [p for ring in rings for p in ring]
    faces = []
    for j in range(len(rings) if loop else len(rings) - 1):
        a, b = j * n, (j + 1) % len(rings) * n
        for i in range(n):
            nxt = (i + 1) % n
            faces.append((a + i, b + i, b + nxt, a + nxt))
    if shade is None:
        shade = {}
    if not loop and caps:
        for end, offset in ((0, 0), (-1, len(verts) - n)):
            if end and top:
                shade.update(top(verts, faces, rings[end], offset, center))
                continue
            hub = len(verts)
            middle = tuple(sum(c) / n for c in zip(*rings[end]))
            if center:
                middle = (center[0], middle[1], center[1])
            verts.append(middle)
            for i in range(n):
                a, b = offset + i, offset + (i + 1) % n
                faces.append((hub, b, a) if end else (hub, a, b))
    # Supply the dye across the batch. The textured shader takes the base
    # colour from its vertex attribute even on the chair sharing this cloth.
    colors = None if dye is None else [dye - 0x010101 * shade.get(i, 0) for i in range(len(verts))]
    k.mesh(mat, verts, faces, smooth=True, colors=colors)


def _seat_fold(verts, faces, rim, offset, center):
    """A shallow crease across the larger cushion at 42.95–45.83 s."""
    # The two straight edges crossed by the fold delimit the inset patch.
    # Keep all four joins in the cushion mesh so the cloth shades continuously.
    axis, y = .046, rim[0][1]
    n = len(rim)
    front, back = [i for i, p in enumerate(rim) if (p[0] < axis) != (rim[(i+1) % n][0] < axis)]
    rear_z, front_z = rim[back][2], rim[front][2]
    # The 44.44 s close-up resolves two valleys pinching a narrow, raised rib.
    # Fade the folds before the welt and open them slightly towards the front.
    profile = ((-.096, 0), (-.068, -.0005), (-.043, -.0003), (-.030, .001),
               (-.022, .0005), (-.016, -.0026), (-.011, -.0028), (-.005, .0009),
               (.001, .0023), (.008, .0014), (.015, -.0035), (.021, -.0029),
               (.028, .0009), (.039, .0011), (.057, -.0004), (.074, 0), (.096, 0))
    trough = min(rise for _, rise in profile)
    rows, shade = [], {}
    for j, scale in enumerate((0, .32, .75, .98, 1, .89, .57, .23, 0)):
        t = j/8
        z = rear_z + .014 + (front_z - rear_z - .033)*t
        x = axis + .006*sin(1.6*pi*t)
        rows.append(list(range(len(verts), len(verts) + len(profile))))
        for u, rise in profile:
            shade[len(verts)] = round(scale * rise / trough * (17 if rise < 0 else 6))
            verts.append((x + u*(.86 + .28*t), y + scale*rise, z))
    for a, b in zip(rows, rows[1:]):
        faces.extend((i, j, j+1, i+1) for i, j in zip(a[:-1], b[:-1]))

    def join(start, stop, edge, x, z):
        hub = len(verts)
        verts.append((x, y, z))
        border = [offset + i % n for i in range(start, stop+1)] + list(edge)
        faces.extend((hub, b, a) for a, b in zip(border, border[1:] + border[:1]))

    join(front, front+1, rows[-1], axis, front_z - .009)
    join(front+1, back, (row[0] for row in rows), *center)
    join(back, back+1, reversed(rows[0]), axis, rear_z + .007)
    join(back+1, front+n, (row[-1] for row in reversed(rows)), (axis + rim[0][0])/2, center[1])
    return shade


def _flat(k, mat, ring, *, top):
    # Keep the plane independent of the turned edge. Averaging the lip's
    # normals into a fan produces a dark false depression on a level top.
    n = len(ring)
    center = tuple(sum(c)/n for c in zip(*ring))
    step = -1 if top else 1
    k.mesh(mat, [*ring, center], [(n, i, (i+step) % n) for i in range(n)], surface=top)


def _seat_edges(rings, back, seam, split):
    """The 22.75 s reverse angle shows short gathers below the two front welts."""
    shade = {}
    for row, ring in enumerate(rings):
        for i, (x, y, z) in enumerate(ring):
            # Compress the boxing only where the wrap turns the front corner.
            # The first two arcs use the eight steps of _outline. Keep their
            # tangent vertices fixed so no ripple runs across the flat front.
            tone = 0
            if i < 18 and .04 < y < .376:
                corner, j = divmod(i, 9)
                angle = (corner + j/8)*pi/2
                weight = sin(j*pi/8)**2
                seam_pull = max(0, 1 - abs(j-4)*.86)
                gather = max(0, 1 - abs(y-.309)/.055)
                if gather:
                    y += (.0013 if corner else -.0016)*(j-4)*weight*gather
                pinch = gather * max(0, cos((y-.321)*2*pi/.026)) * weight
                pull = .0012*seam_pull + .0021*pinch
                ring[i] = (x - pull*cos(angle), y, z - pull*sin(angle))
                tone = 10*seam_pull + 8*pinch
            # Keep the return beside the turntable unshadowed. Only the
            # cloth pressed up against another cushion loses ambient light.
            against_back = max(0, 1 - max(0, back-x, z-seam)/.09)
            against_end = max(0, 1 - abs(x-split)/.072)
            contact = max(against_back, against_end)
            shade[row*len(ring)+i] = round(tone + 24*contact**2 +
                                           5*max(0, 1 - abs(y-.372)/.016))
    return shade


def _pad(k, mat, x, z, w, d, r, profile, *, wing=None, loop=False, yaw=0, dye=None, joins=None):
    point = _frame(x, z, yaw)
    rings = []
    for y, inset in profile:
        hx, hz = w / 2 - inset, d / 2 - inset
        extension = (wing[0] - x - inset, wing[1] - z + inset, .006 + inset) if wing else None
        outline = _outline(-hx, hx, -hz, hz, max(.008, r - inset), wing=extension)
        rings.append([point(u, y, v) for u, v in outline])
    # A fan centre in the return keeps the cap inside the concave footprint.
    middle = ((x - w/2 + wing[0])/2, z) if wing else None
    shade = _seat_edges(rings, *joins) if joins else None
    _loft(k, mat, rings, center=middle, loop=loop, top=_seat_fold if wing else None,
          dye=dye, shade=shade)


def _round(k, mat, x, z, profile, steps=48):
    circle = [(cos(i * 2 * pi / steps), sin(i * 2 * pi / steps)) for i in range(steps)]
    _loft(k, mat, [[(x + r * u, y, z + r * v) for u, v in circle] for y, r in profile])


def _rounded_block(k, x, z, hx, hz, radius, top, yaw=0, *, strips=3, bottom=0):
    """Follow a rounded footprint with overlapping strips on the furniture axes."""
    # Sample the corner at equal angles and preserve its full width and depth.
    step = pi / (2 * strips)
    reach = radius / cos(step / 2)
    for i in range(strips):
        u = hx - radius + reach * cos((i + .5) * step)
        v = hz - radius + reach * sin((i + .5) * step)
        k.block(x - u, z - v, x + u, z + v, bottom=bottom, top=top, yaw=yaw)


def _back_welt(k, mat, panels):
    """Follow the front face across the crown and down both rounded corners."""
    # The 22.4 s and 45.8 s views show a narrow vertical seam on each return.
    # Trace the same ring vertices as the cloth, rolling into the crown.
    def edge(left):
        result = []
        last = len(panels[0]) // 2 - 1
        for height, step in ((.371, 3), (.391, 3), (.416, 3), (.637, 3), (.739, 3),
                             (.754, 4), (.766, 5), (.775, 6), (.780, 7), (.782, 8)):
            index = last - step if left else step
            high = next(i for i, panel in enumerate(panels) if panel[index][1] >= height)
            a, b = panels[high-1][index], panels[high][index]
            t = (height - a[1]) / (b[1] - a[1])
            result.append(tuple(u + (v - u)*t for u, v in zip(a, b)))
        return result

    path = edge(True) + edge(False)[::-1]
    rings = []
    for i, (x, y, z) in enumerate(path):
        a, b = path[max(0, i-1)], path[min(i+1, len(path)-1)]
        dx, dy, dz = (v - u for u, v in zip(a, b))
        xy = (dx*dx + dy*dy)**.5
        length = (xy*xy + dz*dz)**.5
        c, s, tilt = dx/xy, dy/xy, dz/length
        radius = .00145 + .00085 * abs(c)
        rim = []
        for j in range(8):
            u, v = radius*cos(j*pi/4), radius*sin(j*pi/4)
            rim.append((x + s*u - c*tilt*v, y - c*u - s*tilt*v, z + xy/length*v))
        rings.append(rim)
    _loft(k, mat, rings)


def _sofa(k, cream, welt, ochre, gold_trim, foot):
    # Left section is longer, with a low return beside the record player.
    rear, seam, front = 12.905, 13.146, 13.79
    center = (front + seam)/2
    split = (.797 + .802)/2
    seat = [(.026, .03), (.026, .016), (.031, .007), (.04, .002), (.052, 0),
            (.252, -.002), (.282, -.0016), (.295, -.0014), (.308, -.0012),
            (.321, -.001), (.334, -.0008), (.347, -.0005), (.364, 0),
            (.376, .003), (.382, .007), (.387, .011), (.394, .024), (.399, .045),
            (.402, .084), (.403, .105)]
    for left, right, back in ((-1.02, .797, -.41), (.802, 1.78, .802)):
        x, width = (left + right) / 2, right - left
        wing = (back - .004, rear + .002) if left < back else None
        k.box(foot, (x, .014, (rear + front)/2), (width - .089, .028, .779))
        _pad(k, cream, x, center, width, front - seam, .046, seat,
             wing=wing, dye=_IVORY, joins=(back, seam, split))
        _pad(k, welt, x, center, width, front - seam, .046,
             [(.375, .004), (.376, .001), (.378, .0005), (.380, .002), (.381, .007)],
             wing=wing, loop=True)

        # Back panels run to the floor. The padded front rolls away above seat height.
        # Leave room for the seat's 2 mm bulge below the piping.
        def back_ring(y, inset, lean):
            points = _outline(back + inset, right - inset, rear + inset,
                              seam - .003 - lean - inset, max(.007, .047 - inset),
                              rear_r=max(.006, .021 - inset))
            rim = [(u, y, v) for u, v in points]
            # A slight crown in the central part of the padded face. Split
            # both long edges equally so _back_welt still follows the corners.
            crown = .007*max(0, 1 - ((y-.585)/.178)**2)
            for i in (26, 8):
                (a, _, v), (b, _, _) = rim[i:i+2]
                rim[i+1:i+1] = [(a + (b-a)*t, y, v + (crown*sin(pi*t) if i == 8 else 0))
                                for t in (.12, .32, .52, .71, .88)]
            return rim

        panels = [back_ring(*row) for row in (
            (.026, .028, 0), (.026, .015, 0), (.032, .004, 0), (.048, 0, 0),
            (.391, 0, 0), (.416, 0, .002), (.480, 0, .012), (.563, 0, .027),
            (.637, 0, .042), (.739, .001, .063),
            (.765, .005, .067), (.778, .012, .069), (.788, .019, .070),
            (.796, .029, .070), (.801, .044, .070), (.803, .065, .070))]
        # Tuck the lower edge into the seat, with a gradual change in the
        # nap above it. The top and side panels keep the same straw fabric.
        shade = {j*len(ring)+i: round(20 * max(0, 1 - abs(y-.391)/.095)**2
                                            * max(0, 1 - (seam-v)/.075))
                 for j, ring in enumerate(panels) for i, (_, y, v) in enumerate(ring)}
        _loft(k, ochre, panels, dye=_STRAW, shade=shade)
        _back_welt(k, gold_trim, panels)
    _rounded_block(k, .38, (rear + front)/2, 1.40, (front - rear)/2, .046, .405, strips=2)
    k.block(-.41, rear, 1.78, seam, bottom=.405, top=.803)


def _chair_and_stools(k, cream, welt, yellow, grey, foot):
    # The single chair faces the long axis of the table. The bolster is oval in section.
    x, z, yaw = -1.217, 14.545, -.10
    point = _frame(x, z, yaw)
    k.cyl(foot, (x, .028, z), .272, .032, n=32)
    _pad(k, cream, x, z, .668, .685, .212, [
        (.042, .079), (.042, .041), (.052, .021), (.076, .006), (.103, .002),
        (.235, -.002), (.348, .002), (.374, .009), (.396, .026), (.408, .05),
        (.416, .083), (.42, .125), (.42, .156)], yaw=yaw, dye=_IVORY)

    def bolster(end, scale):
        return [point(-.222 + .094 * scale * cos(i * pi / 16),
                      .537 - .136 * scale * sin(i * pi / 16), end) for i in range(32)]

    cap = [(.19, 1), (.212, .991), (.219, .973), (.226, .936),
           (.232, .848), (.234, .731), (.234, .66)]
    _loft(k, cream, [bolster(-end, scale) for end, scale in reversed(cap)] +
          [bolster(0, 1.015)] + [bolster(end, scale) for end, scale in cap], dye=_IVORY)
    for side in (-1, 1):
        _loft(k, welt, [bolster(side * .218 + delta, scale) for delta, scale in
                         ((-.003, .962), (-.002, .983), (0, .992), (.002, .983), (.003, .962))],
              loop=True)
    # Follow the rounded shoulder. A single bounding box pinches the diagonal
    # approach between this chair and the yellow stool to the player's width.
    _rounded_block(k, x, z, .334, .3425, .212, .42, yaw)
    cx, _, cz = point(-.222, 0, 0)
    k.block(cx - .095, cz - .234, cx + .095, cz + .234, bottom=.42, top=.675, yaw=yaw)

    x, z, yaw = -.34, 15.418, -.146
    point = _frame(x, z, yaw)
    k.box(foot, (x, .024, z), (.424, .024, .424), bevel=.006, rot=(0, yaw, 0))
    _pad(k, yellow, x, z, .448, .448, .032, [
        (.035, .02), (.035, .012), (.04, .005), (.048, .001), (.064, 0), (.367, 0),
        (.393, .002), (.406, .007), (.413, .017), (.417, .039), (.417, .064)], yaw=yaw)
    k.box(foot, point(.178, .123, .229), (.019, .031, .015), bevel=.003, rot=(0, yaw, 0))
    _rounded_block(k, x, z, .224, .224, .032, .417, yaw, strips=2)

    x, z = .803, 15.328
    k.cyl(foot, (x, .023, z), .173, .022, n=32)
    _round(k, grey, x, z, [(.033, .164), (.033, .184), (.039, .194), (.054, .2),
                            (.308, .201), (.362, .199), (.376, .197), (.382, .192),
                            (.39, .185), (.396, .174), (.401, .143), (.401, .119)])
    k.box(foot, (x - .203, .131, z), (.007, .034, .015), bevel=.002)
    _rounded_block(k, x, z, .201, .201, .201, .401)


def _maple_drum(k, foot):
    # Unlike the dark plank texture in the room, the drum has a pale satin
    # finish. Shallow variations across the flat cut follow the 22.4 s view.
    maple = k.mat('Lounge natural maple', 0xCDA678, rough=.44)
    x, z, n = .858, 14.562, 40
    k.cyl(foot, (x, .02, z), .263, .016, n=40)
    rings = [[(x + r*cos(pi*i/n), y, z + r*sin(pi*i/n)) for i in range(2*n)]
             for y, r in ((.026, .279), (.026, .297), (.029, .3), (.444, .3),
                          (.447, .298), (.448, .295))]
    _loft(k, maple, rings, caps=False)
    _flat(k, maple, rings[0], top=False)

    # Chords meet the rim at the same vertices. The light veneer has no plank joints.
    cols = 7
    verts, faces, colors = [], [], []
    for i in range(n+1):
        a = pi*i/n
        u, radius = .295*cos(a), .295*sin(a)
        start = len(verts)
        for j in range(1 if i in (0, n) else cols):
            v = radius*(2*j/(cols-1) - 1)
            verts.append((x + u, .448, z + v))
            grain = u + .011*sin(8*v + 13*u) + v*v*.22
            tint = round(4*sin(102*grain) + 3*sin(41*grain + 1.8) + 2*sin(141*grain))
            colors.append(0xCFA877 + tint*0x010101)
        if not i:
            continue
        for j in range(cols-1):
            b = start - cols + j
            if i == 1:
                faces.append((0, start + j, start + j + 1))
            elif i == n:
                faces.append((b, start, b + 1))
            else:
                faces.append((b, start + j, start + j + 1, b + 1))
    k.mesh(maple, verts, faces, surface=True, colors=colors)
    _rounded_block(k, x, z, .3, .3, .3, .448, strips=4)


def _tables(k, foot, ash, paper, red):
    x, z, yaw = -.209, 14.577, .047
    point = _frame(x, z, yaw)
    _round(k, ash, x, z, [(.012, .169), (.012, .202), (.018, .209), (.027, .21),
                          (.404, .21), (.414, .215), (.42, .222), (.42, .18)])

    # A level stadium top with a continuous rolled rim.
    half = .209
    rim = []
    for y, r in ((.418, .281), (.418, .295), (.422, .3), (.44, .301), (.451, .3),
                 (.454, .298), (.454, .295), (.45, .293), (.441, .292),
                 (.438, .289), (.438, .282)):
        rim.append([point(side * (half + r*cos(i*pi/28)), y, side*r*sin(i*pi/28))
                    for side in (1, -1) for i in range(-14, 15)])
    _loft(k, ash, rim, caps=False)
    _flat(k, ash, rim[0], top=False)
    _flat(k, ash, rim[-1], top=True)
    _rounded_block(k, x, z, half + .301, .301, .301, .454, yaw, strips=4)

    # Small folded tabletop card, with no identifying print.
    for side in (-1, 1):
        tilt = (-side * .48, pi / 2 + yaw, 0)
        k.box(paper, point(side * .013, .463, 0), (.086, .056, .0018), rot=tilt)
        k.box(red if side > 0 else ash, point(side * .0122, .468, 0), (.035, .014, .001), rot=tilt)

    _maple_drum(k, foot)
    # Bent-sheet C table and a shallow pedestal dish.
    x, z, yaw = 1.472, 14.516, -.123
    point = _frame(x, z, yaw)
    for y in (.018, .498):
        k.box(foot, (x, y, z), (.348, .012, .356), bevel=.003, rot=(0, yaw, 0))
    k.box(foot, point(.168, .258, 0), (.012, .472, .355), bevel=.003, rot=(0, yaw, 0))
    _round(k, foot, x, z, [(.504, .033), (.504, .044), (.508, .045), (.513, .03),
                           (.56, .029), (.567, .043), (.594, .103), (.601, .109),
                           (.614, .11), (.616, .108), (.614, .105), (.605, .103),
                           (.599, .099), (.594, .087), (.592, .06), (.592, .04)])
    k.block(x - .174, z - .178, x + .174, z + .178, top=.504, yaw=yaw)
    _rounded_block(k, x, z, .11, .11, .11, .616, strips=2, bottom=.504)


def _rug(k, linen, blush, clay, peach, ink):
    # Allow the loose carpet to turn independently of the sofa. The bound rear
    # corner clears the angled magazine sling beside the turntable.
    x, z, yaw = -.117, 14.657, -.116
    point = _frame(x, z, yaw)
    # A single bound edge carries the same contact shading as the pile.
    rings = []
    for y, inset in ((0, .003), (.001, .001), (.003, 0), (.006, 0), (.008, .002),
                     (.008, .008), (.011, .011), (.012, .013), (.012, .017)):
        outline = _outline(-1.812 + inset, 1.812 - inset,
                           -1.153 + inset, 1.037 - inset, .006, steps=2)
        rings.append([point(u, y, v) for u, v in outline])
    _loft(k, linen, rings)

    def swatch(mat, y, outline, skew=0):
        vertices = [point(u + v*skew, y, v) for u, v in outline]
        k.mesh(mat, vertices, [(0, i + 1, i) for i in range(1, len(vertices) - 1)])

    swatch(blush, .013, _outline(-1.449, 1.344, -.87, .165, .381))
    # A shorter rose tab appears beside the dark lobes under the maple drum.
    c, s = cos(.118), sin(.118)
    tab = _outline(-.224, .224, -.177, .177, .078)
    swatch(clay, .014, ((.795 + c*u - s*v, -.472 + s*u + c*v) for u, v in tab))
    swatch(clay, .014, _outline(.878, 1.117, -.252, .81, .112))
    for u in (-1.04, -.9):
        swatch(peach, .0135, _outline(u, u + .064, .314, .86, .031), skew=.084)
    for u, v in ((.025, -.580), (.471, -.632)):
        # Two dark, asymmetric lobes are visible between the sofa and the table.
        swatch(ink, .014, [
            *_arc(u - .102, v + .533, .164, 0, 10),
            *_arc(u - .245, v + .688, .009, 1, 3),
            *_arc(u - .006, v + .248, .248, 2, 12),
            *_arc(u + .054, v + .008, .008, 3, 3),
        ], skew=.043)

    # These are the carpet's line motifs. Both loops stay flat against the
    # pile and pass below the stool in the reverse-angle walk-through.
    path = [
        ((-.883, -.063), (-.676, -.019), (-.392, .208), (-.451, .331)),
        ((-.451, .331), (-.487, .405), (-.558, .237), (-.289, .211)),
        ((-.289, .211), (-.113, .194), (.163, .301), (.043, .596)),
        ((.043, .596), (-.04, .801), (-.22, .908), (-.387, .859)),
        ((-.387, .859), (-.487, .83), (-.678, .76), (-.546, .72)),
        ((-.546, .72), (-.394, .674), (-.118, .711), (.206, .51)),
        ((.206, .51), (.362, .413), (.324, .142), (.679, .081)),
        ((.679, .081), (1.21, -.010), (.977, -.728), (1.316, -1.101)),
    ]
    points = []
    for j, (a, b, c, d) in enumerate(path):
        for i in range(1 if j else 0, 21):
            t = i / 20
            s = 1 - t
            u, v = (s**3 * p + 3 * s*s*t * q + 3 * s*t*t * r + t**3 * h
                    for p, q, r, h in zip(a, b, c, d))
            du, dv = (s*s * (q - p) + 2*s*t * (r - q) + t*t * (h - r)
                      for p, q, r, h in zip(a, b, c, d))
            w = .009 / (du*du + dv*dv)**.5
            points.extend(point(u + side * dv * w, .0145 + .0002 * (j + t), v - side * du * w)
                          for side in (-1, 1))
    k.mesh(ink, points, [(i, i + 2, i + 3, i + 1) for i in range(0, len(points) - 2, 2)])


def _book_console(k, foot, paper, red, ash):
    # The shared-table side is a continuous dark panel. The 22 s reverse view
    # shows a separate end and a thin counter below the mustard upholstery.
    walnut = k.mat('Lounge espresso veneer', 0x372B28, rough=.48, texture='wood')
    brass = k.mat('Lounge brass bookend', 0xBD935F, rough=.31, metal=.79)
    blue = k.mat('Lounge blue covers', 0x285272, rough=.52)
    frost = k.mat('Lounge mist covers', 0xA0B9CC, rough=.55)
    # Keep the corner clear of the round column at (-.10, 12.50), radius .27.
    left, right, top = .19, 1.49, .736
    x, width = (left + right)/2, right - left
    k.box(ash, (x, .02, 12.7085), (width - .095, .04, .267))
    k.box(walnut, (x, .374, 12.7085), (width - .006, .672, .331), bevel=.003)
    k.box(ash, (x, .713, 12.7085), (width - .016, .006, .327))
    k.box(walnut, (x, top - .01, 12.7085), (width, .02, .337), bevel=.002)
    k.block(left, 12.54, right, 12.877, top=top)

    # The first blue spine sits just beyond the column in the 7.34 s view.
    # Set the brass hoop back enough to catch the inclined book at its crown.
    support, z0, radius = .251, 12.755, .057
    k.box(red, (.394, top + .005, 12.69), (.364, .01, .284), bevel=.002)
    k.box(walnut, (.394, top + .011, 12.69), (.356, .004, .28))
    arch = [(support, top + .012, z0 - radius)]
    for i in range(17):
        t = pi * i / 16
        arch.append((support, top + .135 + radius*sin(t), z0 - radius*cos(t)))
    arch.append((support, top + .012, z0 + radius))
    for a, b in zip(arch, arch[1:]):
        k.rod(brass, a, b, .003, n=8)
    for z in (z0 - radius, z0 + radius):
        k.cyl(brass, (support, top + .018, z), .006, .012, n=10)

    # The exposed cover faces +X and the spines face the shared table (-Z).
    # Use only blank colour fields on the books and the loose, fanned leaflets.
    books = ((blue, .033, .247, .166), (frost, .023, .242, .16),
             (red, .037, .246, .17), (paper, .033, .223, .149),
             (paper, .038, .236, .157), (red, .015, .224, .162),
             (paper, .038, .23, .162), (paper, .039, .235, .156))
    lean = .24
    c, s = cos(lean), sin(lean)
    left = support + .0421
    for i, (cover, w, h, d) in enumerate(books):
        x = left + w/(2*c)
        y = top + .013 + s*w/2
        z = 12.637 + .004 * (i % 3 - 1)

        def part(material, u, v, a, size):
            k.box(material, (x + c*u - s*v, y + s*u + c*v, z + a), size, rot=(0, 0, lean))

        part(paper, 0, h/2, .001, (w - .003, h - .005, d - .006))
        for side in (-1, 1):
            part(cover, side*(w/2 - .0009), h/2, 0, (.0018, h, d))
        part(cover, 0, h/2, -d/2 + .0015, (w - .003, h, .003))
        if i == len(books) - 1:
            for shade, v, a, width, height in (
                    (frost, .173, 0, .134, .025), (red, .126, -.018, .028, .03),
                    (blue, .098, .022, .032, .018), (red, .042, .037, .045, .024)):
                part(shade, w/2 + .0005, v, a, (.001, height, width))
        left += w/c + .0002

    def booklet(x, z, base, w, d, angle, cover, stripe, curl):
        point = _frame(x, z, angle)
        # Separate paper edge and cover. Only the last third springs up.
        k.box(paper, (x, base + .00275, z), (w - .002, .0055, d - .002), rot=(0, angle, 0))
        outline = [(-.5, 0), (.15, 0), (.315, curl*.14), (.43, curl*.46), (.5, curl)]
        vertices = [point(u*w, base + .0055 + rise, side*d/2)
                    for u, rise in outline for side in (-1, 1)]
        k.mesh(cover, vertices, [(i, i+1, i+3, i+2) for i in range(0, 8, 2)], smooth=True)
        k.box(stripe, point(-w*.27, base + .00575, d*.26), (w*.34, .0005, d*.17),
              rot=(0, angle, 0))

    for i, (x, z, angle, cover, stripe) in enumerate((
            (.686, 12.729, .086, red, paper), (.755, 12.699, -.11, red, frost),
            (.81, 12.721, .037, paper, red))):
        booklet(x, z, top + .006*i, .185, .258, angle, cover, stripe, .003 if i == 2 else 0)
    for i, (x, z, angle, cover, stripe) in enumerate((
            (1.03, 12.712, .04, blue, frost), (1.143, 12.72, -.092, frost, red),
            (1.253, 12.704, .16, blue, paper), (1.342, 12.708, -.121, frost, blue))):
        booklet(x, z, top + .006*i, .211, .278, angle, cover, stripe, .011 if i == 3 else 0)


def build(k):
    cream = k.mat('Lounge ivory boucle', _IVORY, rough=.85, texture='fabric')
    welt = k.mat('Lounge ivory piping', 0xC1B8A9, rough=.82)
    ochre = k.mat('Lounge straw back', _STRAW, rough=.81, texture='fabric')
    gold_trim = k.mat('Lounge ochre piping', 0x956D34, rough=.82)
    yellow = k.mat('Lounge citron wool', 0xBE9D19, rough=.88, texture='fabric')
    grey = k.mat('Lounge slate wool', 0x777A7E, rough=.88, texture='fabric')
    foot = k.mat('Lounge graphite enamel', 0x232322, rough=.36, metal=.36)
    ash = k.mat('Lounge black ash', 0x3B4A5A, rough=.29, texture='wood')
    paper = k.mat('Lounge card stock', 0xF2EDE3, rough=.76)
    linen = k.mat('Lounge linen pile', 0xE0D8D0, rough=.93, texture='carpet')
    blush = k.mat('Lounge rose ground', 0xCCBAB4, rough=.93, texture='carpet')
    clay = k.mat('Lounge dusty rose', 0xA3837F, rough=.93, texture='carpet')
    peach = k.mat('Lounge terracotta', 0xCB997F, rough=.93, texture='carpet')
    ink = k.mat('Lounge woven charcoal', 0x3B3436, rough=.93, texture='carpet')
    red = k.mat('Lounge berry covers', 0xA33D47, rough=.54)
    _rug(k, linen, blush, clay, peach, ink)
    _sofa(k, cream, welt, ochre, gold_trim, foot)
    _chair_and_stools(k, cream, welt, yellow, grey, foot)
    _tables(k, foot, ash, paper, red)
    _book_console(k, foot, paper, red, ash)
