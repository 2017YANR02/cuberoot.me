"""X5 lounge listening corner, estimated from six views at 44.17–47.58 s."""

from math import atan2, cos, hypot, pi, radians, sin, sqrt, tau


def build(k):
    # The LP is the scale reference. Each fitting has its own yaw relative to
    # the room. Locally +X goes away from the aisle and +Z is to the right.
    cabinet = (-1.31, 12.605, radians(-7.5))
    rack = (-1.286, 13.013, radians(-28))

    def point(x, y, z, pose=cabinet):
        cx, cz, yaw = pose
        return cx + x * cos(yaw) + z * sin(yaw), y, cz - x * sin(yaw) + z * cos(yaw)

    def box(material, center, size, bevel=0, *, tilt=0, yaw=0, pose=cabinet):
        k.box(material, point(*center, pose), size, bevel=bevel, rot=(tilt, pose[2] + yaw, 0))

    def rod(material, a, b, radius, n=10, pose=cabinet):
        k.rod(material, point(*a, pose), point(*b, pose), radius, n=n)

    def footprint(pose, x0, x1, z0, z1, top, bottom=0):
        # The walk controller rotates each rectangle about its own centre.
        cx, _, cz = point((x0 + x1) / 2, 0, (z0 + z1) / 2, pose)
        hx, hz = (x1 - x0) / 2, (z1 - z0) / 2
        k.block(cx - hx, cz - hz, cx + hx, cz + hz, bottom=bottom, top=top, yaw=pose[2])

    # The company oak map already supplies the amber grain and darkens the tint.
    walnut = k.mat('Vinyl walnut', 0x8C7169, rough=.48, texture='wood')
    veneer = k.mat('Vinyl cherry plinth', 0xE3BCA8, rough=.41, texture='wood')
    leg = k.mat('Vinyl ebonized wood', 0x3B3539, rough=.49, texture='wood')
    black = k.mat('Vinyl satin hardware', 0x222325, rough=.39, metal=.46)
    rubber = k.mat('Vinyl rubber', 0x171517, rough=.78)
    silver = k.mat('Vinyl polished alloy', 0xD2D1C8, rough=.21, metal=.85)
    # A clear sheet contributes little diffuse light. Keep the highlights on
    # its polished edges and the smooth bands between the LP's cut tracks.
    shell = k.mat('Vinyl acrylic', 0x747B7A, rough=.095, alpha=.095)
    edge = k.mat('Vinyl polished acrylic edge', 0xD1D6CD, rough=.11, metal=.1, alpha=.47)
    wax = k.mat('Vinyl lead out', 0x090A0D, rough=.49)
    grooves = k.mat('Vinyl cut tracks', 0x07080B, rough=.80)
    gold = k.mat('Vinyl saffron label', 0x8A5507, rough=.87)
    red = k.mat('Vinyl red enamel', 0xBA3938, rough=.31)
    saddle = k.mat('Vinyl saddle leather', 0xAE502A, rough=.59)
    welt = k.mat('Vinyl leather binding', 0xD07B48, rough=.55)
    cream = k.mat('Vinyl ivory stock', 0xE7DBBF, rough=.77)
    kraft = k.mat('Vinyl buff stock', 0xB99A73, rough=.79)
    paper = k.mat('Vinyl paper jacket', 0xE5E3DF, rough=.72)
    grey = k.mat('Vinyl grey jacket', 0xA5A1A5, rough=.62)
    ink = k.mat('Vinyl printed jacket', 0x493A42, rough=.67)

    # Four cubbies with a recessed back, slender dividers and splayed peg legs.
    for sx in (-1, 1):
        for sz in (-1, 1):
            foot = point(.175 * sx, .006, .215 * sz)
            neck = point(.145 * sx, .399, .185 * sz)
            dx, dy, dz = (b - a for a, b in zip(foot, neck))
            k.cyl(leg, tuple((a + b) / 2 for a, b in zip(foot, neck)),
                  .014, hypot(dx, dy, dz), n=16, top=.020,
                  rot=(atan2(dz, hypot(dx, dy)), 0, atan2(-dx, dy)))
            k.cyl(rubber, (foot[0], .0035, foot[2]), .0142, .007, n=16)
            k.cyl(black, (neck[0], .393, neck[2]), .024, .008, n=16)
    for y in (.405, .781):
        box(walnut, (0, y, 0), (.352, .018, .444), .002)
    for side in (-1, 1):
        box(walnut, (0, .593, .213 * side), (.352, .358, .018), .0015)
    box(walnut, (.168, .593, 0), (.010, .358, .408))
    for z in (-.105, 0, .105):
        box(walnut, (-.005, .593, z), (.336, .358, .012), .001)

    # Each sleeve pivots around its lower edge. Spine colors and creases remain
    # readable at aisle height without copying the artwork or printed titles.
    def jacket(base, lean, width, height, thickness, cover, band, floor=.414, pose=cabinet):
        x, z = base
        c, s = cos(lean), sin(lean)
        floor += abs(s) * thickness / 2

        def part(material, u, v, w, size, bevel=0):
            box(material, (x + u, floor + c * v - s * w, z + s * v + c * w),
                size, bevel, tilt=lean, pose=pose)

        part(cover, 0, height / 2, 0, (width, height, thickness), .0008 if pose == cabinet else 0)
        part(band, -width / 2, height * .78, 0, (.0012, height * .16, thickness * .91))
        part(band, -width / 2, height * .09, 0, (.0012, .009, thickness * .91))
        part(band, .005, height, 0, (width - .018, .0008, thickness * .39))

    sleeves = (
        (-.025, -.134, -.208, ink, red),
        (-.014, -.123, -.211, ink, cream),
        (-.048, -.091,  .219, kraft, cream),
        (-.027, -.063,  .164, cream, kraft),
        (-.027,  .015,  .126, cream, gold),
        (-.034,  .031,  .106, paper, kraft),
        (-.028,  .045,  .092, grey, cream),
        (-.021,  .064,  .064, kraft, ink),
        (-.030,  .077,  .055, cream, paper),
        (-.014,  .178,  .067, ink, grey),
    )
    # A few spines extend past the splayed feet. Bound just those sleeves.
    cabinet_half = .190
    jacket_width, jacket_thickness = .316, .009
    overhang = []
    for i, (x, z, lean, color, band) in enumerate(sleeves):
        height = .315 + i % 4 * .002
        jacket((x, z), lean, jacket_width, height, jacket_thickness, color, band)
        edge_x = x - jacket_width / 2 - .0006
        if edge_x < -cabinet_half:
            end_z = z + height * sin(lean)
            overhang.append((edge_x, min(z, end_z) - jacket_thickness / 2,
                             max(z, end_z) + jacket_thickness / 2, height))

    # The ivory inner sleeve bows out of the last compartment over a folded edge.
    box(paper, (-.012, .417, .143), (.31, .006, .052), .001)
    sheet, folds = [], []
    for row in range(13):
        t = row / 12
        for col in range(5):
            u = col / 4
            flare = (1 - u)**2
            x = -.17 + .31 * u + (.04*t*t - .013*sin(pi*t)) * flare
            y = .42 + .26 * t - .029 * t**4 * flare
            z = .155 + .030 * t - .029 * sin(pi*t) * flare
            sheet.append(point(x, y, z))
            if row and col:
                j = len(sheet) - 1
                folds.append((j-6, j-1, j, j-5))
    k.mesh(cream, sheet, folds, smooth=True)

    # Shock mounts, cherry veneer deck, inset black mechanism and rear hinges.
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.cyl(rubber, point(.136 * sx, .794, .171 * sz), .018, .008, n=16)
    box(veneer, (0, .826, 0), (.344, .056, .426), .004)
    box(black, (.020, .856, -.009), (.260, .006, .347), .002)
    box(red, (-.1724, .848, .171), (.0016, .008, .063), .0006)
    for z in (-.147, .147):
        box(black, (.168, .856, z), (.016, .018, .033), .002)
        rod(silver, (.171, .867, z - .019), (.171, .867, z + .019), .004)

    # Continuous lathed LP profile. The cut and polished bands share edges.
    def platter(material, y, radius, h, n=80):
        k.cyl(material, point(-.006, y, -.038), radius, h, n=n, rot=(0, cabinet[2], 0))

    platter(black, .8625, .144, .007)
    platter(silver, .867, .1475, .002)
    platter(rubber, .869, .148, .002)
    profile = (
        (.1480, .8700, wax), (.1500, .8700, wax), (.1500, .8716, wax), (.1492, .8722, wax),
        (.1460, .8722, wax), (.1452, .8720, wax), (.1290, .8720, grooves),
        (.1271, .8720, wax), (.1065, .8720, grooves), (.1048, .8720, wax),
        (.0880, .8720, grooves), (.0862, .8720, wax), (.0620, .8720, grooves),
        (.0540, .8720, wax), (.0533, .8722, grooves), (.0520, .8722, wax),
    )
    steps = 80
    circle = [(cos(tau * j / steps), sin(tau * j / steps)) for j in range(steps)]
    for material in (wax, grooves):
        vertices, faces = [], []
        for (r0, y0, _), (r1, y1, m) in zip(profile, profile[1:]):
            if m != material:
                continue
            # A shallow radial relief rolls highlights around the record while
            # leaving the narrow separation bands flat under the acrylic.
            rings = [(r0, y0)]
            if material == grooves and r0 - r1 > .010:
                rings.extend(((r0 + (r1-r0)*.30, y0+.00014),
                              (r0 + (r1-r0)*.74, y1-.00012)))
            rings.append((r1, y1))
            for row, (r, y) in enumerate(rings):
                offset = len(vertices)
                vertices.extend(point(-.006 + r * u, y, -.038 + r * v) for u, v in circle)
                if row:
                    for j in range(steps):
                        a, b = offset + j, offset + (j + 1) % steps
                        faces.append((a - steps, a, b, b - steps))
        k.mesh(material, vertices, faces, smooth=True)
    platter(gold, .8715, .052, .002)
    platter(kraft, .8728, .0085, .0006, 32)
    platter(silver, .877, .0036, .009, 20)
    for x, length in ((.013, .032), (.016, .023), (-.032, .018)):
        box(kraft, (x, .8728, -.038), (.0014, .0006, length))

    # Parked arm, gimbal, counterweight, cue lever, headshell and stylus guard.
    for m, y, r, h in ((rubber, .861, .030, .004), (black, .868, .024, .010),
                       (silver, .8745, .021, .003), (black, .881, .016, .010)):
        k.cyl(m, point(.084, y, .130), r, h, n=24)
    rod(black, (.084, .886, .130), (.150, .886, .130), .005)
    rod(black, (.117, .886, .130), (.143, .886, .130), .015, 24)
    rod(silver, (.127, .886, .130), (.130, .886, .130), .0155, 24)
    rod(silver, (.083, .886, .109), (.083, .886, .151), .006)
    rod(silver, (.084, .886, .130), (-.097, .886, .130), .004, 14)
    rod(black, (.067, .869, .143), (.034, .881, .155), .002)
    rod(rubber, (.034, .881, .155), (.021, .881, .155), .003)
    box(black, (-.049, .8705, .130), (.011, .023, .012), .001)
    for side in (-1, 1):
        box(black, (-.049, .885, .130 + side * .006), (.012, .011, .003), .001)
    box(black, (-.107, .884, .128), (.036, .010, .016), .002, yaw=-.14)
    box(red, (-.115, .875, .127), (.016, .009, .012), .001)
    rod(silver, (-.098, .884, .133), (-.104, .888, .156), .0018)
    for x in (-.050, -.007):
        k.cyl(black, point(x, .8555, .187), .014, .003, n=24)
        k.cyl(silver, point(x, .861, .187), .011, .008, n=24, top=.010)
        box(black, (x - .006, .8654, .187), (.006, .0008, .0014))

    # One open-bottom acrylic cover with a sloping front and polished edges.
    outline = [(-.170, .854), (-.170, .865), (-.168, .869), (-.130, .904),
               (-.126, .907), (-.122, .908), (.165, .908), (.168, .907),
               (.170, .904), (.170, .854)]

    def span(y):
        return .210 - (y - .854) / 6

    verts = [point(x, y, sign * span(y)) for x, y in outline for sign in (-1, 1)]
    faces = [(j, j + 1, j + 3, j + 2) for j in range(0, len(verts) - 2, 2)]
    for side, sign in enumerate((-1, 1)):
        center = len(verts)
        verts.append(point(.008, .880, sign * span(.880)))
        for j, (x, y) in enumerate(outline):
            after = (j + 1) % len(outline)
            a, b = j * 2 + side, after * 2 + side
            faces.append((center, b, a) if side else (center, a, b))
            u, v = outline[after]
            rod(edge, (x, y, sign * span(y)), (u, v, sign * span(v)), .0014, 8)
    for x, y in (outline[0], outline[2], outline[4], outline[7]):
        rod(edge, (x, y, -span(y)), (x, y, span(y)), .0013, 8)
    k.mesh(shell, verts, faces)
    footprint(cabinet, -cabinet_half, cabinet_half, -.230, .230, .910)
    if overhang:
        xs, starts, ends, heights = zip(*overhang)
        footprint(cabinet, min(xs), -cabinet_half, min(starts), max(ends),
                  .415 + max(heights), bottom=.414)

    # Freestanding orange leather sling at the right of the cabinet. The wire
    # frame wraps underneath and both top rails bend up into carrying handles.
    def wire(path):
        for start, end in zip(path, path[1:]):
            rod(black, start, end, .003, 8, rack)

    # Keep the splayed rail clear of the adjacent sofa's rolled lower edge.
    half_foot = .191
    for side in (-1, 1):
        x = side * .180
        foot = side * half_foot
        wire([(x, .355, -.066), (foot, .015, -.098), (foot, .007, -.095),
              (foot, .003, -.087), (foot, .003, .087), (foot, .007, .095),
              (foot, .015, .098), (x, .355, .066)])
        z = side * .066
        wire([(-.180, .355, z), (-.062, .355, z), (-.055, .375, z),
              (-.050, .378, z), (.050, .378, z), (.055, .375, z),
              (.062, .355, z), (.180, .355, z)])
        for sign in (-1, 1):
            rod(saddle, (sign * .062, .355, z), (sign * .178, .355, z), .007, 12, rack)
        rod(welt, (-.177, .343, z), (.177, .343, z), .0015, 8, rack)

    # Double-layer U section, rolled ends and exposed tan cut edges.
    radius, bend_y = .043, .087
    arc = [-pi / 2 + pi * i / 16 for i in range(17)]
    verts, faces, hems = [], [], []
    for row, angle in enumerate([-pi / 2, *arc, pi / 2]):
        for r in (radius, radius + .004):
            if row in (0, len(arc) + 1):
                y, z = .355, (r + .021) * sin(angle)
            else:
                y, z = bend_y - r * cos(angle), r * sin(angle)
            verts.extend(point(end, y, z, rack) for end in (-.177, .177))
    for i in range(0, len(verts) - 4, 4):
        faces.extend([(i, i + 4, i + 5, i + 1), (i + 2, i + 3, i + 7, i + 6)])
        hems.extend([(i, i + 2, i + 6, i + 4), (i + 1, i + 5, i + 7, i + 3)])
    last = len(verts) - 4
    hems.extend([(0, 1, 3, 2), (last, last + 2, last + 3, last + 1)])
    k.mesh(saddle, verts, faces)
    k.mesh(welt, verts, hems)
    for i, cover in enumerate((paper, grey, paper, grey, grey, paper, grey, paper)):
        offset = (i - 3.5) * .008
        floor = bend_y - sqrt(radius ** 2 - (abs(offset) + .0035) ** 2)
        jacket(((i % 3 - 1) * .005, offset), offset * 3.3, .313, .303 + i % 3 * .004,
               .007, cover, grey if cover == paper else ink, floor, rack)
    reach = half_foot + .003
    footprint(rack, -reach, reach, -.101, .101, .381)
