"""X5 fourth-floor gallery wall. Local metres, looking at the wall along -X.

The front elevation, door hardware and record grid follow IMG_4206 at 21–22 s
and 34–40 s. The paired doors can rotate about their actual floor springs.
"""

from math import ceil, cos, pi, sin
from random import Random
from x5_plan import PLAN, transform


def _wall_panel(k, finish, x, z0, z1, y0, y1, depth, veneer=False):
    """Fine vertical veneer or mottled mineral finish with a closed return."""
    # The light entrance veneer has very little contrast across its grain.
    # Keep the grain and mottling on the mesh so they hold under grazing light.
    du, dv, base = (.019, .26, 0xBC977D) if veneer else (.095, .095, 0xE1DBD1)
    cols, rows = ceil((z1 - z0) / du), ceil((y1 - y0) / dv)
    stride = cols + 1
    rng = Random(round(1000 * z0) + 37 * round(1000 * y0))
    grain = [rng.randint(-5, 5) for _ in range(stride)] if veneer else None
    verts, colors, faces = [], [], []
    for row in range(rows + 1):
        for col in range(cols + 1):
            u = (col + (rng.uniform(-.2, .2) if 0 < col < cols else 0)) / cols
            v = (row + (rng.uniform(-.2, .2) if 0 < row < rows else 0)) / rows
            verts.append((x, y0 + (y1 - y0) * v, z1 - (z1 - z0) * u))
            value = grain[col] + rng.randint(-2, 2) if veneer else rng.randint(-5, 5)
            colors.append(base + 0x010101 * value)
            if col and row:
                i = len(verts) - 1
                faces.append((i - stride - 1, i - stride, i, i - 1))
    # The perimeter vertices are shared by the front and edge faces. Even
    # viewed obliquely through a narrow panel joint there is no open back.
    border = [*range(cols), *(i * stride + cols for i in range(rows)),
              *(rows * stride + i for i in range(cols, 0, -1)),
              *(i * stride for i in range(rows, 0, -1))]
    middle = len(verts)
    verts.append((x - depth, (y0 + y1) / 2, (z0 + z1) / 2))
    colors.append(base)
    for i in border:
        verts.append((x - depth, *verts[i][1:]))
        colors.append(colors[i])
    for i, front in enumerate(border):
        j = (i + 1) % len(border)
        a, b = middle + 1 + i, middle + 1 + j
        faces.append((front, a, b, border[j]))
        faces.append((middle, b, a))
    k.mesh(finish, verts, faces, colors=colors)


def _painting(k, x, z, frame, paint):
    """The red wash slopes to the right, then levels off above pale ochre."""
    w, h, base = .996, 1.50, .626
    k.box(frame, (x - .024, base + h / 2, z), (.048, h + .012, w + .012), bevel=.004)
    k.block(x - .048, z - w / 2 - .006, x + .001, z + w / 2 + .006,
            bottom=base - .006, top=base + h + .006)
    # Broad pigment stops from the frontal and oblique views. The room
    # lighting and ACES lift the blue in the pale ground. Keep some
    # ochre in the lower half and a stronger red shoulder above the wash.
    rows = (
        (.000, (0xE4CDAA, 0xE6CBA3, 0xE6C99E, 0xE3C69C, 0xE1C599, 0xE0C497, 0xDEC295)),
        (.300, (0xE3C79A, 0xE2C594, 0xE2C291, 0xE2C28E, 0xE3C28E, 0xE4C493, 0xE4C393)),
        (.380, (0xE7CA95, 0xE6C48E, 0xE4BF88, 0xE6BD84, 0xEABC84, 0xE9BE84, 0xE9BE82)),
        (.430, (0xEAC78E, 0xE7C385, 0xE7BB7C, 0xEAB46F, 0xEDB16B, 0xEFAB66, 0xEFAB62)),
        (.480, (0xEBC284, 0xEABC7D, 0xEAAB60, 0xED943D, 0xF08C2F, 0xEF822A, 0xEF8A2E)),
        (.530, (0xEEBC7F, 0xECB173, 0xEB9C4A, 0xED7417, 0xEE6008, 0xEB5308, 0xEB5D08)),
        (.580, (0xEFB675, 0xEDAA6B, 0xEA913E, 0xE85308, 0xE23708, 0xDE2A08, 0xDF3208)),
        (.630, (0xF0B06F, 0xEC9B4D, 0xEA7B1D, 0xE44308, 0xDC2D08, 0xD12508, 0xC62308)),
        (.680, (0xEFA464, 0xEB8A34, 0xE6640E, 0xE14108, 0xD12A08, 0xBB230D, 0x8D2C1A)),
        (.730, (0xEA9857, 0xE67321, 0xE0500E, 0xD63508, 0xC52E10, 0x922B1B, 0x763026)),
        (.780, (0xE17E37, 0xDA5A18, 0xD3461B, 0xC33415, 0x9F321E, 0x7D3127, 0x73342D)),
        (.840, (0xD3662A, 0xCD4C1F, 0xBD3F2B, 0x973123, 0x7B3328, 0x6F3630, 0x753630)),
        (.910, (0xC65126, 0xB54534, 0x8B3B31, 0x6F342C, 0x69312B, 0x6B322D, 0x6F3533)),
        (1.000, (0xB03E27, 0x8F382E, 0x71302C, 0x632B2A, 0x5C2B27, 0x5D2D28, 0x603230)),
    )
    # Smooth the change in slope at each colour stop. A piecewise linear
    # ramp otherwise leaves visible diagonal facets across the orange wash.
    def curve(stops):
        expanded = []
        for j in range(len(stops) - 1):
            a, b = stops[max(0, j - 1)], stops[j]
            c, d = stops[j + 1], stops[min(len(stops) - 1, j + 2)]
            for t in (0., 1 / 3, 2 / 3):
                # Catmull-Rom, clamped to the neighbouring pigment range.
                sample = []
                for w0, w1, w2, w3 in zip(a, b, c, d):
                    delta = w2 - w1
                    m0, m1 = (w2 - w0) / 2, (w3 - w1) / 2
                    y = w1 + t * (m0 + t * (3 * delta - 2 * m0 - m1 + t * (m0 + m1 - 2 * delta)))
                    sample.append(max(min(w1, w2), min(max(w1, w2), round(y))))
                expanded.append(sample)
        return expanded + [stops[-1]]

    swatches = [curve([((value >> 16) & 255, (value >> 8) & 255, value & 255)
                       for value in row]) for _, row in rows]
    columns = [curve(col) for col in zip(*swatches)]
    heights = [y + (y1 - y) * j / 3 for (y, _), (y1, _) in zip(rows, rows[1:]) for j in range(3)]
    heights.append(1.)
    verts, colors, faces = [], [], []
    for row, v in enumerate(heights):
        for col, stops in enumerate(columns):
            r, g, b = stops[row]
            u = col / (len(columns) - 1)
            verts.append((x + .001, base + h * v, z + w * (.5 - u)))
            colors.append(r << 16 | g << 8 | b)
            if col and row:
                j = len(verts) - 1
                faces.append((j - len(columns) - 1, j - len(columns), j, j - 1))
    k.mesh(paint, verts, faces, colors=colors)


def _records(k, x, z, walnut, steel, dark, print_stock):
    """Jackets sit on the ledge, lean on the wall and are retained by its lip."""
    # Preserve the layout and broad colours, with original graphic motifs in
    # place of identifiable faces, lettering or copied covers.
    sleeves = (
        (0x301E21, 0x492E27, 0xE0AE74, 'guitar'), (0x191C15, 0x4D3434, 0xB26942, 'band'),
        (0xB98E96, 0x6C4246, 0x292131, 'band'), (0x8A5B34, 0x2A2023, 0xE0C9A1, 'keys'),
        (0x6E3023, 0x382523, 0xDE8952, 'disc'), (0xC38E35, 0x1F362D, 0xD7A187, 'singer'),
        (0x282033, 0x352631, 0xE3B26B, 'singer'), (0x562339, 0xA06071, 0xF2C4A3, 'disc'),
        (0xB79E81, 0x624F3D, 0xDAC79D, 'guitar'), (0xE9A232, 0xC9751B, 0x27171A, 'skyline'),
        (0x572336, 0xA43B41, 0xE5856F, 'disc'), (0x29222C, 0x3A3A44, 0xD4D1BE, 'keys'),
        (0x8D5969, 0x34282F, 0xF0C1A1, 'singer'), (0xE58351, 0xA93528, 0x502419, 'keys'),
        (0x55496A, 0x37353D, 0xDCB3AA, 'guitar'), (0xAD5331, 0x222A26, 0x252018, 'band'),
    )
    angle, size, thickness = .25, .303, .009
    c, s = cos(angle), sin(angle)
    reach = thickness * c + size * s
    rise = thickness * s + size * c
    # The upper and lower jacket corners span 1.48 m in the frontal pass.
    # Keep their pitch independent of the sleeve size and ledge overhang.
    width, pitch = 1.50, .392
    first_seat, top_edge = .647, 2.172
    row_step = (top_edge - first_seat - rise) / 3
    k.block(x, z - width / 2, x + reach + .013, z + width / 2,
            bottom=first_seat - .048, top=top_edge)
    for row in range(4):
        seat = first_seat + (3 - row) * row_step
        k.box(walnut, (x + .046, seat - .010, z), (.092, .020, width), bevel=.003)
        k.box(walnut, (x + reach + .007, seat + .011, z), (.012, .022, width - .006), bevel=.002)
        for side in (-1, 1):
            k.box(steel, (x + .027, seat - .034, z + side * .61), (.054, .028, .017))
        for col in range(4):
            a, b, ink, motif = sleeves[4 * row + col]
            cx, cy, cz = x + reach / 2, seat + rise / 2, z + (1.5 - col) * pitch
            k.box(dark, (cx, cy, cz), (thickness, size, size), rot=(0, 0, angle))

            def patch(rgb, layer, points, mirror_art=True):
                # All printed layers rotate with the jacket. u points right.
                colors = [rgb] * len(points) if isinstance(rgb, int) else rgb
                if mirror_art and 4 * row + col in (1, 4, 6, 8, 11, 13):
                    points = [(-u, v) for u, v in reversed(points)]
                    colors = colors[::-1]
                depth = thickness / 2 + .00075 * layer
                verts = [(cx + c * depth - s * v, cy + s * depth + c * v, cz - u)
                         for u, v in points]
                faces = [(0, j, j + 1) for j in range(1, len(verts) - 1)]
                k.mesh(print_stock, verts, faces, colors=colors)

            def rect(rgb, layer, u, v, w, h, mirror_art=True):
                patch(rgb, layer, [(u, v), (u + w, v), (u + w, v + h), (u, v + h)], mirror_art)

            def disc(rgb, layer, u, v, r):
                patch(rgb, layer, [(u + r * cos(i * pi / 10), v + r * sin(i * pi / 10))
                                   for i in range(20)])

            rect((b, b, a, a), 1, -.150, -.150, .30, .30)
            if motif == 'disc':
                u = (-.023, .024, .030)[col % 3]
                for layer, radius, rgb in ((2, .115, ink), (3, .104, b), (4, .082, ink),
                                           (5, .079, a), (6, .029, ink), (7, .006, b)):
                    disc(rgb, layer, u, -.018, radius)
            elif motif == 'keys':
                for j in range(6):
                    u = -.147 + .0415 * j
                    v = .027 * sin(row + j)
                    patch((ink, ink, 0xE9BD8A, 0xE9BD8A), 2,
                          [(u, -.118), (u + .039, -.118), (u + .083, .061 + v), (u + .044, .061 + v)])
                    if j in (0, 1, 3, 4):
                        patch(b, 3, [(u + .062, -.018), (u + .077, -.018),
                                     (u + .099, .090), (u + .084, .090)])
            elif motif == 'skyline':
                disc(0xFEC76B, 2, .072, -.026, .048)
                for j in range(10):
                    u = -.14 + j * .028
                    rect(ink, 3, u, -.146, .027, .126 + .054 * sin(4 * j + row))
                rect(0x482A1B, 3, -.133, .071, .128, .017)
            elif motif == 'guitar':
                disc(ink, 2, -.072, -.059, .060)
                disc(ink, 3, -.018, -.026, .042)
                patch((b, b, ink, ink), 4, [(-.017, -.044), (.135, .052), (.124, .075), (-.025, -.024)])
                disc(b, 5, -.055, -.049, .018)
                patch(0xF4C19D, 6, [(-.086, -.067), (.131, .063), (.129, .066), (-.088, -.064)])
                for j in range(3):
                    disc(ink, 6, .102 + .011 * j, .061 + .006 * j, .004)
            else:
                # Abstract profiles. Shoulders and collars remain legible at
                # the scale of a jacket without copying any recognisable face.
                centers = (-.088, .003, .088) if motif == 'band' else (.038 * (col - 1),)
                for j, u in enumerate(centers):
                    scale = (.43, .54, .42)[j] if motif == 'band' else (1.04, .82, 1)[col]
                    v = -.020 + .042 * (j % 2) if motif == 'band' else .022

                    def shape(rgb, layer, points):
                        patch(rgb, layer, [(u + px * scale, v + py * scale) for px, py in points])

                    shape((b, ink, ink, b), 2, [(-.10, -.14), (.094, -.14), (.059, -.079), (-.050, -.066)])
                    shape(ink, 3, [(-.051, -.104), (.038, -.113), (.017, -.020), (-.033, -.020)])
                    disc(0x231D24, 4, u - .014 * scale, v + .011 * scale, .058 * scale)
                    shape((b, ink, ink, ink, b), 5,
                          [(-.024, -.026), (.028, -.056), (.051, -.014), (.039, .038), (-.008, .021)])
                    shape(ink, 6, [(.033, -.022), (.062, -.009), (.034, .022)])
                    shape(a, 6, [(-.027, -.082), (.044, -.123), (.017, -.077)])
            # Narrow print bars and the red tab under a folded sleeve corner.
            rect(0xECD9BC, 2, -.133, .123, .073 + .017 * col, .007, False)
            rect(0xD1B594, 2, -.133, .111, .038 + .012 * row, .004, False)
            rect(0xB32C30, 2, .102, .123, .044, .021, False)
            patch(0xE0D6D2, 3, [(.123, .148), (.148, .122), (.148, .148)], False)


def _glass_leaf(k, glass, edge, tail, z):
    """One 12 mm pane with polished edges and a translucent safety stripe."""
    # The outer contour carries the blue-green tint of the glass seen edge
    # on. Keep a narrow bevel on each corner and a flat clear central face.
    profile = ((edge, -.004), (edge + .002, -.006), (edge + .005, -.006),
               (tail - .005, -.006), (tail - .002, -.006), (tail, -.004),
               (tail, .004), (tail - .002, .006), (tail - .005, .006),
               (edge + .005, .006), (edge + .002, .006), (edge, .004))
    # Both faces share the same coverage. At 21.48, 22.55 and 39.36 s the
    # stripe occupies y=1.22..1.30. The two etched faces combine to 42%.
    clear, etched, cut = (0xB0CFCB, .068), (0xDADFDC, .24), (0x759990, .56)
    bands = ((.017, cut), (.021, clear), (1.218, clear), (1.220, etched),
             (1.300, etched), (1.302, clear), (2.299, clear), (2.303, cut))
    verts, faces, colors = [], [], []
    width = len(profile)
    for row, (y, finish) in enumerate(bands):
        for i, (x, dz) in enumerate(profile):
            verts.append((x, y, z + dz))
            colors.append(finish if i in (2, 3, 8, 9) else cut)
            if row:
                j = row * width + (i + 1) % width
                p = row * width + i
                faces.append((p - width, p, j, j - width))
    for base, top in ((0, False), (len(verts) - width, True)):
        middle = len(verts)
        verts.append(((edge + tail) / 2, bands[-1 if top else 0][0], z))
        colors.append(cut)
        for i in range(width):
            tri = (middle, base + i, base + (i + 1) % width)
            faces.append(tri[::-1] if top else tri)
    k.mesh(glass, verts, faces, colors=colors)


def _glass_doors(k, x, a, b, steel, dark, glass, transfer):
    """Both leaves turn 90 degrees into the foyer, keeping the lounge clear."""
    # At rest in the film both leaves are closed. In play, open the pair
    # inwards about the floor pivots at (-5.66, 13.712) and (-5.66, 15.648).
    axis_x = x - .060
    half = (b - a) / 2
    pivot_inset = .092
    edge_x = axis_x - (half - pivot_inset) + .004
    tail_x = axis_x + pivot_inset - .026
    grip_x = edge_x + .102
    for side, jamb in ((-1, a), (1, b)):
        axis_z = jamb - side * pivot_inset
        k.box(steel, (x - .070, 1.165, jamb - .011 * side), (.14, 2.31, .022))
        k.box(dark, (x - .070, 1.165, jamb - .024 * side), (.019, 2.31, .004))
        # A floor spring sits flush in the threshold. Its pin and the overhead
        # pivot stay on the same vertical axis as the two patch fittings.
        k.box(steel, (axis_x, .011, axis_z), (.104, .004, .142), bevel=.001)
        k.cyl(steel, (axis_x, .018, axis_z), .016, .018, n=12)
        k.cyl(steel, (axis_x, 2.31, axis_z), .014, .027, n=12)
        k.hinged('Gallery leaf ' + ('south' if side > 0 else 'north'),
                 (axis_x, 0, axis_z), side * pi / 2)
        for y in (.049, 2.278):
            k.box(steel, (axis_x - .037, y, axis_z), (.166, .059, .042), bevel=.004)
        _glass_leaf(k, glass, edge_x, tail_x, axis_z)
        # White and red transfers flank the handles in the frontal view.
        # Keep just their colour blocks, with no lettering or logos.
        for sign in (-1, 1):
            verts, faces, colors = [], [], []
            for height, tint in ((.039, 0xF3EDE3), (.021, 0xBA6460)):
                cx = edge_x + .174
                dz = .0061 if height > .03 else .0066
                i = len(verts)
                verts.extend((cx + u, 1.385 + v, axis_z + sign * dz)
                             for u, v in [(-height, -height), (height, -height),
                                          (height, height), (-height, height)])
                colors.extend([tint] * 4)
                face = (i, i + 1, i + 2, i + 3)
                faces.append(face if sign > 0 else face[::-1])
            k.mesh(transfer, verts, faces, colors=colors)
        # Paired brushed pulls on opposite faces of the same pane.
        for offset in (-.063, .063):
            k.cyl(steel, (grip_x, 1.18, axis_z + offset), .015, 1.20, n=16)
        for y in (.685, 1.657):
            k.rod(steel, (grip_x, y, axis_z - .063), (grip_x, y, axis_z + .063), .011, n=12)
            k.rod(steel, (grip_x, y, axis_z - .012), (grip_x, y, axis_z + .012), .019, n=14)
        inner_z = axis_z - side * .021
        k.block(edge_x, min(jamb, inner_z), tail_x, max(jamb, inner_z), top=2.32)
        k.block(grip_x - .015, axis_z - .078, grip_x + .015, axis_z + .078,
                bottom=.58, top=1.78)
        k.group('')


def build(k):
    x = -5.60
    # The pod veneer ends at 12.225. Leave a 5 mm joint before the oak return.
    start, end = 12.230, 22.45  # rear takes over at the edge of this panel
    wall_top = 2.70  # level with the adjoining veneer and soffit
    near_z, far_z = 13.62, 15.74  # increasing Z, towards the record display
    center = (near_z + far_z) / 2
    opening = far_z - near_z
    oak_end = 13.205
    oak_leaf = (start + .110, oak_end - .148)
    recess_start = oak_end + .005
    controls_z = (recess_start + near_z) / 2
    # Measured in the unrotated wall plane using the 2.32 m entry as scale.
    # Both access cupboards project about 32 cm (21–22 and 36–38 s).
    painting_z, closet_z, door_z, records_z = 16.80, 18.39, 19.788, 21.321
    oak_step, closet_step = .32, .32
    closet_start, closet_end = closet_z - .48, closet_z + .48
    door_start, door_end, door_head = door_z - .482, door_z + .482, 2.182
    dark = k.mat('Gallery graphite', 0x211E1D, rough=.41)
    beam = k.mat('Gallery gunmetal', 0x49494A, rough=.52, metal=.24)
    steel = k.mat('Gallery brushed nickel', 0xABA99F, rough=.29, metal=.79)
    oak = k.mat('Gallery warm oak', 0xFFFFFF, rough=.57)
    walnut = k.mat('Gallery record ledges', 0x9A735C, rough=.47, texture='wood')
    finish = k.mat('Gallery limestone panels', 0xFFFFFF, rough=.72)
    tile = k.mat('Gallery foyer terrazzo', 0xE4DBCB, rough=.29, emit=.06, texture='stone')
    white = k.mat('Gallery foyer porcelain', 0xF2F0E9, rough=.42, emit=.20)
    plaque = k.mat('Gallery door plaque', 0xEEE9DE, rough=.49)
    lamp = k.mat('Gallery warm diffuser', 0xFFF4DF, emit=15)
    green = k.mat('Gallery exit LED', 0x00C533, emit=4.45)
    glass = k.mat('Gallery clear glass', 0xB0CFCB, rough=.12, metal=.15, alpha=.08)
    frost = k.mat('Gallery glass etching', 0xE7EAE3, rough=.53, alpha=.42)
    display = k.mat('Gallery foyer indicator', 0x8ACAF9, rough=.31, emit=2.15)
    glazing = k.mat('Gallery dark glazing', 0x848A8B, rough=.19, metal=.14, emit=.06)
    shade = k.mat('Gallery recessed glass', 0x38454B, rough=.26, metal=.18)
    paint = k.mat('Gallery matte canvas', 0xFFFFFF, rough=.76)
    print_stock = k.mat('Gallery glossy jacket', 0xFFFFFF, rough=.30)
    transfer = k.mat('Gallery safety transfer', 0xFFFFFF, rough=.52)

    def span(m, a, b, y0, y1, depth, face=0):
        k.box(m, (x + face - depth / 2, (y0 + y1) / 2, (a + b) / 2),
              (depth, y1 - y0, b - a))

    def panel(a, b, y0=.036, y1=wall_top, step=0):
        _wall_panel(k, finish, x + step, a, b, y0, y1, step + .022)

    def exit_sign(face, y, z, direction=1, side_wall=False):
        """Screen right is -Z from the lounge. Inside, the side sign points to -X."""
        yaw = 0 if side_wall else pi / 2

        def point(u, v, d):
            return (face + u * cos(yaw) + d * sin(yaw), y + v,
                    z - u * sin(yaw) + d * cos(yaw))

        def stroke(material, a, b, radius, depth):
            k.rod(material, point(*a, depth), point(*b, depth), radius, n=8)

        k.box(steel if direction else dark, point(0, 0, .012),
              (.274, .134, .024), bevel=.006, rot=(0, yaw, 0))
        half_width, projection = .137, .041
        if side_wall:
            k.block(face - half_width, z, face + half_width, z + projection,
                    bottom=y - .067, top=y + .067)
        elif y < 1.8:
            k.block(face, z - half_width, face + projection, z + half_width,
                    bottom=y - .067, top=y + .067)
        center_u = -.047 * direction
        facing = direction or 1
        k.box(green, point(center_u, 0, .025), (.113, .104, .003), rot=(0, yaw, 0))
        head = center_u + .019 * facing
        k.rod(beam, point(head, .032, .026), point(head, .032, .031), .010, n=12)
        for a, b in (((.010, .021), (-.010, -.008)), ((-.010, -.008), (-.031, -.041)),
                     ((-.010, -.008), (.021, -.035)), ((.012, .014), (.036, .002)),
                     ((.003, .016), (-.027, .011)), ((-.027, .011), (-.039, -.004))):
            stroke(beam, (center_u + facing * a[0], a[1]), (center_u + facing * b[0], b[1]),
                   .006, .029)
        if direction:
            for u, v in ((.036, 0), (.079, .029), (.079, -.029)):
                stroke(green, (u * direction, v), (.116 * direction, 0), .009, .026)

    # Panel joints reveal the recessed backing. The two service panels stand
    # forward of the wall, matching the returns visible beside the painting.
    span(beam, start, end, wall_top, 3.55, .14)
    span(dark, start, near_z, 0, wall_top, .118, -.022)
    span(dark, far_z, end, 0, wall_top, .118, -.022)
    span(beam, near_z, far_z, 2.36, wall_top, .14)
    _wall_panel(k, oak, x + oak_step, start, oak_end, 0, wall_top, oak_step + .022, veneer=True)
    _wall_panel(k, oak, x, recess_start, near_z, 0, wall_top, .022, veneer=True)
    panel_width = (closet_start - far_z - .010) / 3
    for i in range(3):
        edge = far_z + i * (panel_width + .005)
        panel(edge, edge + panel_width)
    panel(closet_start, closet_end, step=closet_step)
    panel(closet_end, door_start - .005)
    panel(door_start, door_end, y0=door_head)
    panel(door_start, door_end, .009, door_head - .006)
    panel(door_end + .005, records_z - .0025)
    panel(records_z + .0025, end)
    for a, b, step in ((far_z, closet_start, 0), (closet_start, closet_end, closet_step),
                       (closet_end, door_start - .005, 0), (door_end + .005, end, 0)):
        span(dark, a, b, 0, .036, step + .025, step + .003)
    for a, b, seal, step, head in ((*oak_leaf, walnut, oak_step, 2.12),
                                   (closet_start + .10, closet_end - .11, beam, closet_step, 2.13)):
        for edge in (a, b):
            span(seal, edge - .003, edge + .003, .036, head - .006, .002, step + .002)
        span(seal, a, b, head - .006, head, .002, step + .002)
    # Raised labels with anonymous print strokes, never transcribed text.
    for z, step, y, count in ((sum(oak_leaf) / 2, oak_step, 1.745, 6),
                             (closet_z, closet_step, 1.75, 6),
                             (door_z, 0, 1.71, 4)):
        k.box(plaque, (x + step + .005, y, z), (.010, .078, .221), bevel=.003)
        for i in range(count):
            mark_z = z + (i - (count - 1) / 2) * .027
            k.box(steel, (x + step + .011, y + .006, mark_z), (.002, .019, .004))
            k.box(steel, (x + step + .011, y + .009 - .006 * (i % 2), mark_z - .007),
                  (.002, .005, .010))
        k.box(steel, (x + step + .011, y - .016, z), (.002, .003, .119))
    # White door hardware and the card reader beside the entrance.
    lock_z, closer_z = door_start + .118, door_end - .226
    for y in (.21, 1.19, 1.97):
        k.cyl(steel, (x + .007, y, door_end - .010), .009, .098, n=10)
    for y in (1.031, 1.146):
        k.rod(steel, (x, y, lock_z), (x + .022, y, lock_z), .026, n=18)
    k.rod(steel, (x + .022, 1.031, lock_z), (x + .065, 1.031, lock_z), .014)
    k.rod(steel, (x + .065, 1.031, lock_z), (x + .065, 1.031, lock_z + .114), .012)
    knee = (x + .11, door_head + .013, closer_z - .012)
    k.box(steel, (x + .022, door_head - .083, closer_z), (.044, .049, .162), bevel=.005)
    k.rod(steel, (x + .029, door_head - .064, closer_z + .046), knee, .007)
    k.rod(steel, knee, (x, door_head + .023, closer_z - .180), .006)
    k.box(steel, (x + .008, door_head + .020, closer_z - .180), (.016, .022, .061), bevel=.002)
    k.block(x, lock_z - .026, x + .077, lock_z + .126, bottom=1.005, top=1.172)
    k.block(x, closer_z - .211, x + .117, closer_z + .081,
            bottom=door_head - .108, top=door_head + .031)
    k.box(dark, (x + .002, 1.916, closer_z + .044), (.004, .029, .098))
    k.box(steel, (x + .005, 1.916, closer_z + .050), (.002, .008, .053))
    k.box(white, (x + .013, 1.346, controls_z), (.026, .115, .084), bevel=.006)
    k.box(dark, (x + .028, 1.352, controls_z), (.008, .082, .068), bevel=.003)
    k.box(green, (x + .033, 1.379, controls_z), (.003, .004, .029))
    k.box(white, (x + .006, 1.339, controls_z + .092), (.012, .083, .070), bevel=.004)
    k.box(steel, (x + .014, 1.339, controls_z + .092), (.006, .051, .042), bevel=.002)
    k.rod(white, (x, 1.422, controls_z - .081), (x + .006, 1.422, controls_z - .081), .043, n=20)
    k.block(x, controls_z - .124, x + .035, controls_z + .127, bottom=1.285, top=1.465)

    # Rest pose and swing limits are exported together with each leaf.
    span(steel, near_z, far_z, 0, .009, .143, .003)
    span(steel, near_z, far_z, 2.32, 2.36, .14)
    _glass_doors(k, x, near_z, far_z, steel, dark, glass, transfer)
    # The two exit arrows converge on the doorway in both approaches (21.82 s
    # and 37.45 s). The green arrow on the oak return aligns with the reader.
    exit_sign(x, .530, controls_z, -1)
    exit_sign(x, .517, painting_z - .289)
    exit_sign(x, .525, records_z + .318)
    exit_sign(x, 2.546, center, 0)
    exit_sign(x - .392, .517, near_z, -1, side_wall=True)
    # Multi-view fit from the two approaches (5–8 s and 36–39 s). The
    # double-sided blade is suspended between pendants, offset from the jamb.
    blade_x, blade_y, blade_z = x + .838, 2.719, center - .133
    k.box(dark, (blade_x, blade_y, blade_z), (.354, .146, .030), bevel=.004)
    k.box(steel, (blade_x, blade_y - .073, blade_z), (.350, .003, .027))
    # Bracket joins the west edge of the existing x=-4.32 ceiling track.
    support, track = -4.920, -4.3405
    k.box(beam, ((support + track) / 2, 3.307, blade_z), (track - support, .024, .032))
    k.rod(beam, (support + .009, 3.316, blade_z), (support + .009, 3.545, blade_z), .005, n=8)
    for side in (-1, 1):
        pin = blade_x + side * .132
        k.rod(steel, (pin, blade_y + .072, blade_z), (pin, 3.298, blade_z), .0035, n=8)
        for glyph, offset in (('4', -.088), ('F', .088)):
            k.label(green, glyph, (blade_x + side * offset, blade_y, blade_z + .016 * side),
                    .109, yaw=0 if side > 0 else pi)

    # The 2.32 m opening spans about 300 px in the 1080p frame at 21.82 s.
    # The far reveal measures about 110 px. At a 7.24 m camera setback
    # this puts it about 12 m beyond the threshold, not at the service door.
    foyer = PLAN['foyer']['loop']
    run = sum((p-q)**2 for p, q in zip(foyer[0], foyer[3])) ** .5
    back, sill, head = x - round(run, 4), x - .14, PLAN['foyer']['ceiling']
    for point, (u, v) in zip(foyer, ((x, near_z), (x, far_z), (back, far_z), (back, near_z))):
        if max(abs(p-q) for p, q in zip(point, transform('gallery', u, 0, v)[::2])) > .00001:
            raise ValueError('X5 gallery floor does not match the walkable footprint')
    depth = sill - back
    mid_x = (back + sill) / 2
    frame_x, portal_height = back + .535, 2.236
    rail_end = frame_x + .056
    side_left, side_right, side_top = -7.80, -6.34, 2.136
    side_mid = (side_left + side_right) / 2
    side_width = side_right - side_left
    # The parquet stops at the wall face. Continue the solid sill under
    # both panel runs so the recessed joints and door undercut have a floor.
    for a, b in ((start, near_z), (near_z, far_z), (far_z, end)):
        span(beam, a, b, -.09, 0, .14)
    k.box(beam, (mid_x, -.046, center), (depth, .088, opening))
    rows, cols = round(depth / .546), 4
    dx, dz = depth / rows, opening / cols
    for i in range(rows):
        for j in range(cols):
            k.box(tile, (back + (i + .5) * dx, -.001, near_z + (j + .5) * dz),
                  (dx - .0018, .002, dz - .0018))
    k.box(white, (mid_x, head + .036, center), (depth, .072, opening))
    # Only jumps reach these upper obstacles. Level walking passes below.
    k.block(sill, near_z, x, far_z, bottom=2.32, top=3.55)
    k.block(back, near_z, sill, far_z, bottom=head, top=head + .072)

    # Perimeter upstands and two recessed downlight rows. A continuous
    # substrate covers the tile joints. The builder owns the actual lights.
    for side, edge in ((-1, near_z), (1, far_z)):
        outer = edge + side * .084
        k.block(back, min(edge, outer), sill, max(edge, outer), top=head)
        # The service leaves sit 36 mm behind the tile edge. Their sill
        # also closes the cut ends of the grout courses against both walls.
        k.box(beam, (mid_x, -.045, edge + side * .042), (depth, .09, .084))
        sections = ((back, side_left), (side_right, sill)) if side < 0 else ((back, sill),)
        for a, b in sections:
            k.box(white, ((a + b) / 2, head / 2, edge + side * .042), (b - a, head, .084))
            k.box(beam, ((a + b) / 2, .024, edge - side * .006), (b - a, .048, .012))
        k.box(beam, ((sill + rail_end) / 2, head - .005, edge - side * .163),
              (sill - rail_end, .010, .086))
        lane = center + .05 + side * .50
        for index in range(10):
            distance = .55 + index * 1.17
            p = (x - distance, head - .014, lane)
            k.cyl(steel, p, .055, .028, n=16)
            k.cyl(lamp, (p[0], p[1] - .015, lane), .046, .005, n=16)

    # A recessed double door on the right has a narrow pane in each leaf.
    # At 39.5 s both panes, the closer and a separate exit marker are visible.
    k.box(white, (side_mid, (head + side_top) / 2, near_z - .042),
          (side_width, head - side_top, .084))
    k.box(beam, (side_mid, side_top / 2, near_z - .076), (side_width, side_top, .016))
    for jamb in (side_left + .015, side_right - .015):
        k.box(steel, (jamb, side_top / 2, near_z - .034), (.030, side_top, .068))
    k.box(steel, (side_mid, side_top - .018, near_z - .034), (side_width - .06, .036, .068))
    leaf_width = (side_width - .07) / 2
    for side in (-1, 1):
        leaf = side_mid + side * (leaf_width + .004) / 2
        k.box(white, (leaf, 1.05, near_z - .052), (leaf_width, 2.092, .032), bevel=.003)
        k.box(steel, (leaf, 1.548, near_z - .032), (.161, .584, .008))
        k.box(shade, (leaf, 1.548, near_z - .026), (.136, .553, .004))
        lock = side_mid + side * .076
        k.rod(steel, (lock, 1.018, near_z - .036), (lock, 1.018, near_z + .030), .017, n=12)
        k.rod(steel, (lock, 1.018, near_z + .030), (lock + side * .104, 1.018, near_z + .030),
              .013, n=12)
    k.box(steel, (side_mid + .292, 2.066, near_z - .014), (.287, .042, .044), bevel=.004)
    k.block(side_mid - .193, near_z, side_mid + .193, near_z + .047, bottom=1.001, top=1.035)
    exit_sign(side_mid, 2.363, near_z, 0, side_wall=True)

    # Cool inset on the right and thin panel reveals across the hall.
    k.box(white, (-9.29, 1.341, near_z + .018), (1.146, 1.514, .036))
    k.box(shade, (-9.29, 1.414, near_z + .039), (.974, 1.182, .006))
    k.box(glazing, (-9.29, 1.435, near_z + .043), (.931, 1.091, .002))
    k.box(beam, (-9.29, .753, near_z + .039), (.782, .064, .006))
    k.box(green, (-9.29, .556, near_z + .006), (.089, .015, .012))
    # Only the glass and trim project into the aisle. Keep the wall between
    # them flush so a player can still walk close to the open door leaves.
    k.block(-9.863, near_z, -8.717, near_z + .044, bottom=.584, top=2.098)
    for post in (-9.96, -9.01, -8.02):
        k.box(steel, (post, 1.15, far_z - .010), (.036, 2.204, .020))
        k.block(post - .018, far_z - .020, post + .018, far_z, bottom=.048, top=2.252)
    k.box(steel, (-8.99, 2.267, far_z - .010), (1.976, .030, .020))
    for bay, width in ((-9.485, .906), (-8.515, .946)):
        k.box(plaque, (bay, 1.152, far_z - .003), (width, 2.184, .006))
        k.block(bay - width / 2, far_z - .006, bay + width / 2, far_z,
                bottom=.060, top=2.244)

    # Full-height porcelain panels lead the eye on from the artwork to
    # the distant glass. Recessed seams stay distinct in the raking light.
    for side, edge in ((1, far_z), (-1, near_z)):
        for i in range(6):
            k.box(steel, (-10.29 - i * 1.12, 1.30, edge - .0015 * side),
                  (.0055, 2.49, .003))
    # A second portal sits well in front of the dark glass. Preserve the
    # exposed floor beneath it and a real parallax gap to the cool indicator.
    k.box(white, (frame_x, (head + portal_height) / 2, center),
          (.112, head - portal_height, opening))
    for side in (-1, 1):
        post_z = center + side * (opening / 2 - .063)
        k.box(steel, (frame_x, portal_height / 2, post_z), (.112, portal_height, .102))
        k.block(frame_x - .056, post_z - .051, frame_x + .056, post_z + .051, top=portal_height)
    k.block(frame_x - .056, near_z, frame_x + .056, far_z, bottom=portal_height, top=head)
    k.box(beam, (back - .04, -.045, center), (.08, .09, opening))
    k.box(beam, (back - .04, head / 2, center), (.08, head, opening))
    k.box(shade, (back + .009, 1.175, center), (.018, 2.35, opening - .024))
    for side in (-1, 1):
        panel_z = center + side * .446
        k.box(glazing, (back + .0225, 1.053, panel_z), (.009, 2.050, .878))
        k.box(frost, (back + .028, 1.25, panel_z), (.002, .057, .878))
    # A single dark return in front of both panes, beneath the safety film.
    # Leave the stainless centre seam, head and kick plates fully opaque.
    k.mirror((back + .0275, 1.053, center), 1.774, 2.046, pi/2, polish=.135, color=0x405252)
    k.box(steel, (back + .033, 1.053, center), (.010, 2.050, .014))
    for side in (-1, 1):
        z = center + side * .446
        k.box(steel, (back + .035, .049, z), (.013, .052, .876), bevel=.003)
        k.box(steel, (back + .035, 2.064, z), (.013, .028, .876))
        k.box(dark, (back + .033, 1.048, center + side * .897), (.018, 2.060, .021))
    # Offset illuminated strip and upper blue panel seen through the next frame.
    indicator_z = center - .697
    k.box(beam, (back + .087, 1.052, indicator_z), (.116, 2.104, .287))
    k.box(display, (back + .147, 1.842, indicator_z), (.004, .174, .253))
    for i in range(4):
        y = 1.048 + i * .109
        k.box(steel, (back + .151, y, indicator_z + .059), (.015, .068, .068), bevel=.006)
        k.rod(display if i == 2 else dark, (back + .158, y, indicator_z + .059),
              (back + .162, y, indicator_z + .059), .017, n=12)
    for y, height in ((.591, .946), (1.51, .187)):
        k.box(display, (back + .147, y, indicator_z - .048), (.004, height, .092))
    k.block(back - .08, near_z, back + .030, far_z, top=head)
    k.block(back + .030, indicator_z - .144, back + .149, indicator_z + .144, top=2.104)

    _painting(k, x + .048, painting_z, dark, paint)
    _records(k, x, records_z, walnut, steel, dark, print_stock)
    # Keep the glazed opening clear all the way through to the landing.
    k.block(x - .14, start, x, near_z, top=3.55)
    k.block(x - .14, far_z, x, end, top=3.55)
    k.block(x, start, x + oak_step, oak_end, top=wall_top)
    k.block(x, closet_start, x + closet_step, closet_end, top=wall_top)
