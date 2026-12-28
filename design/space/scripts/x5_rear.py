"""X5 406 公共区的远端隔墙。门扇中心落地投影为原点，门外朝 -Z。

第一段实拍 19.5–20.4 s 定开间顺序，31.4–33.4 s 定门、圆角、贴膜及窗下轮廓。
门高、透过玻璃的柜体与桌脚、暗处第二间门窗的尺寸及退距均为估算。
"""
from math import atan2, ceil, cos, hypot, pi, sin, sqrt
from random import Random
from x5_commons_ceiling import exit_sign


# Measured in the door frame. The floor and ceiling meet the lounge along
# the oblique line from the end of the record wall to the rounded reveal.
GALLERY = (-2.949367, .482788)
RADIUS = .25
TURN_X, TURN_Z = -1.065, .172
AISLE = TURN_X - RADIUS
FRONT = TURN_Z - RADIUS
END = 2.
EAST, JAMB = 4.379528, -2.042989


def _approach(k):
    """Ribbed landing. The curved border follows the floor at 31.45–33.37 s."""
    carpet = k.mat('Rear ribbed carpet', 0xFFFFFF, rough=.96)
    rng = Random(40631)
    yarn = (0x777B7A, 0x808483, 0x898C89, 0x8C8E8B, 0x92938C, 0x999A96, 0xA3A39D)
    height = .006
    gx, gz = GALLERY
    # The four views along the booths place the straight boundary 68 mm
    # beyond the end jamb. Retain the measured tangent at the gallery end.
    start = JAMB + .068
    slope = 2.24/1.98
    sweep = 3.62 - slope*(FRONT-start)

    def edge(z):
        # Straight at the booth, then a smooth turn towards the record wall.
        if z <= FRONT:
            t = (z-start)/(FRONT-start)
            return 1.45 - 3.62*t - sweep*sqrt(t)*(1-t)
        t = min(1, (z-FRONT)/(gz-FRONT))
        tangent = slope*(gz-FRONT)
        return -2.17 - tangent*t + (gx+2.17+tangent)*t*t

    def arc(z):
        return TURN_X - sqrt(max(0, RADIUS**2 - (TURN_Z-z)**2))

    def strip(z0, z1, right, next_right):
        # Stagger the joins, but retain shared vertices at every course
        # boundary. Only exposed floor is woven, including the curved jamb.
        vertices, faces, colors = [], [], []
        a, b = edge(z0), edge(z1)
        shadow = min(1, max(0, (z0-FRONT)/.68))
        while a < right:
            end = a + rng.uniform(.27, .93)
            c, d = (right, next_right) if end > min(right, next_right)-.15 else (end, end)
            tone = rng.choice(yarn) if rng.random() > .07 else 0xBAA372
            tone -= 0x010101*int(25*shadow)
            i = len(vertices)
            vertices.extend(((a, height, z0), (b, height, z1), (d, height, z1), (c, height, z0)))
            faces.append((i, i+1, i+2, i+3))
            colors.extend((tone-0x060606, tone+0x040404, tone, tone-0x0B0B0B))
            a, b = c, d
        k.mesh(carpet, vertices, faces, colors=colors, surface=True)

    border = [(EAST, start), (edge(start), start)]
    for low, high, right in ((start, FRONT, EAST), (FRONT, TURN_Z, None),
                             (TURN_Z, gz, AISLE), (gz, END, AISLE)):
        count = ceil((high-low)/.0225)
        for i in range(count):
            z0, z1 = (low+(high-low)*j/count for j in (i, i+1))
            if right is None:
                strip(z0, z1, arc(z0), arc(z1))
            else:
                strip(z0, z1, right, right)
            if high <= gz:
                border.append((edge(z1), z1))
    # Close the exposed six-millimetre edge where the pile meets the parquet.
    rim = [(x, y, z) for x, z in border for y in (0, height)]
    sides = [(i, i+2, i+3, i+1) for i in range(0, len(rim)-2, 2)]
    k.mesh(carpet, rim, sides, colors=[0x545552, 0x727471]*len(border))


def _cap(k, material, bottom, top, *, surface=False):
    # Counterclockwise as seen from above. Match the actual lounge perimeter
    # so there is neither a coplanar overlap nor daylight at the seam.
    gx, _ = GALLERY
    outline = (GALLERY, (gx, END), (AISLE, END), (AISLE, TURN_Z))
    points = [(x, y, z) for y in (top, bottom) for x, z in outline]
    faces = [(0, 1, 2, 3), (7, 6, 5, 4)]
    faces.extend((i, i+4, (i+1)%4+4, (i+1)%4) for i in range(4))
    k.mesh(material, points, faces, surface=surface)


def build(k):
    gx, gz = GALLERY
    plaster = k.mat('Rear warm plaster', 0xEAE7E1, rough=.79)
    soffit = k.mat('Rear shadow bulkhead', 0x3B3B3B, rough=.81)
    frame = k.mat('Rear graphite aluminium', 0x222329, rough=.35, metal=.43)
    steel = k.mat('Rear brushed fittings', 0x898A89, rough=.34, metal=.65)
    oak = k.mat('Rear beech veneer', 0xD9B290, rough=.61)
    shade = k.mat('Rear unlit recess', 0x14181D, rough=.87)
    taupe = k.mat('Rear shaded veneer', 0x504942, rough=.75, texture='wood')
    cabinet = k.mat('Rear cabinet fronts', 0x97978C, rough=.65)
    display = k.mat('Rear booking panel', 0x72AEF3, rough=.24, emit=.82)
    button = k.mat('Rear booking key', 0xF1705F, rough=.31, emit=.38)
    ready = k.mat('Rear reader LED', 0x26D282, rough=.3, emit=1.1)
    clear = k.mat('Rear smoked glass', 0x66818B, rough=.12, metal=.15, alpha=.105)

    def film(name, color):
        # The occupied room contributes a broad, diffuse field through
        # the opal film. The bay beyond the return is unlit.
        glow = .315 if name == 'opal' else 0
        return k.mat(f'Rear {name} film', color, rough=.48, metal=.04, emit=glow, alpha=.5), color

    frost = film('opal', 0xD9DEDE)
    dusk = film('shadow', 0x66777B)

    def slab(m, left, right, low, high, front, back, bevel=0):
        k.box(m, ((left + right) / 2, (low + high) / 2, (front + back) / 2),
              (right - left, high - low, back - front), bevel=bevel)

    def glazing(left, right, z, layers):
        # One pane with a smooth fade. Both exports retain the vertex alpha
        # across the horizontal bands, without a second coplanar glass layer.
        material, color = layers
        stops = [(.04, .105)]
        if color is not None:
            for i in range(7):
                t = i/6
                alpha = .105 + .775*t*t*(3-2*t)
                stops.extend(((.48+.52*t, alpha), (2.13-.52*t, alpha)))
        stops.append((2.34, .105))
        stops.sort()
        for (low, a), (high, b) in zip(stops, stops[1:]):
            quad = [(left, low, z), (left, high, z), (right, high, z), (right, low, z)]
            colors = [(color, alpha) for alpha in (a, b, b, a)] if color is not None else None
            k.mesh(material, quad, [(0, 1, 2, 3)], colors=colors)

    def window(a, b, front, layers):
        # Set the dark silhouettes behind the glass, inside the wall reveal.
        back = front + .76
        slab(shade, a, b, .0, 2.40, back, back + .035)
        for x in (a, b - .026):
            slab(frame, x, x + .026, .04, 2.34, front, back)
        slab(frame, a, b, 0, .04, front, back)
        slab(frame, a, b, 2.34, 2.40, front, back)
        for y in (.04, 2.331):
            slab(steel, a + .026, b - .026, y, y + .009, front + .013, front + .028)
        glazing(a + .026, b - .026, front + .034, layers)
        if layers[1] is not None:
            # Narrow butt joint, with no heavy mullion across the frosting.
            mid = (a + b) / 2
            slab(steel, mid - .002, mid + .002, .045, 2.335, front + .035, front + .041)
        for y in (2.05, 2.21):
            slab(soffit, a + .026, b - .026, y, y + .046, back - .13, back)

    def portal(x, front, leaf, *, side=False):
        # The side door faces +X, with the reader closest to the record wall.
        def at(p):
            u, y, v = p
            return (gx-v, y, -u) if side else p

        def part(m, left, right, low, high, near, far, bevel=0):
            if side:
                slab(m, gx-far, gx-near, low, high, -right, -left, bevel)
            else:
                slab(m, left, right, low, high, near, far, bevel)

        def fitting(left, right, low, high, depth):
            # Each reader projects beyond the jamb only at hand height.
            if side:
                k.block(gx-front, -right, gx-front+depth, -left, bottom=low, top=high)
            else:
                k.block(left, front-depth, right, front, bottom=low, top=high)

        # From the lounge the reader sits on the left of the closed leaf.
        # Recess the leaf so the lever stays clear of the circulation strip.
        face = front + (.075 if side else .071)
        a, b, c = x-.497, x+.847, x+.654
        part(frame, a, x-.46, 0, 2.34, front, front + .15)
        part(frame, a, b, 2.34, 2.40, front, front + .15)
        part(frame, x+.46, b, 0, 2.34, front, front + .15)
        part(shade, x-.46, x+.46, 0, 2.34, face + .048, front + .15)
        part(frame, x-.46, x+.46, 0, .006, front, face + .048)
        part(leaf, x-.455, x+.455, .012, 2.334, face, face + .048, .003)
        for y in (.23, 1.17, 2.11):
            k.cyl(steel, at((x-.459, y, face)), .006, .084, n=10)
        # Lock plate, stem, lever and return.
        h = x + .40
        part(frame, h - .027, h + .027, .913, 1.134, face - .011, face, .004)
        for a, b in (((h, 1.035, face), (h, 1.035, face - .065)),
                     ((h, 1.035, face - .065), (h - .136, 1.035, face - .065)),
                     ((h - .136, 1.035, face - .065), (h - .136, 1.035, face - .046))):
            k.rod(frame, at(a), at(b), .009, n=12)
        k.rod(steel, at((h, .956, face-.011)), at((h, .956, face-.014)), .009, n=12)
        part(cabinet, x+.145, x+.432, 2.27, 2.336, face - .056, face, .005)
        part(ready, x+.378, x+.421, 2.275, 2.286, face - .059, face - .056)
        # The placard and tablet at 32.03–33.37 s have a few distinct
        # bands and a small orange control. Leave all wording anonymous.
        part(plaster, c-.14, c+.14, 1.582, 1.784, front-.013, front, .005)
        for y, width in ((1.748, .145), (1.715, .235), (1.673, .186), (1.647, .231)):
            part(cabinet, c+.117-width, c+.117, y, y+.003, front-.014, front-.013)
        part(ready, c+.024, c+.119, 1.603, 1.615, front-.015, front-.013)
        part(shade, c-.091, c+.091, 1.282, 1.550, front-.025, front, .009)
        part(display, c-.076, c+.076, 1.306, 1.527, front-.027, front-.025)
        for y, width in ((1.294, .073), (1.538, .111)):
            part(steel, c-width/2, c+width/2, y-.002, y+.002, front-.026, front-.025)
        part(steel, c-.046, c+.046, 1.443, 1.446, front-.028, front-.027)
        radii = (.017, .010, .0005)
        k.ell(button, at((c, 1.371, front-.0275)), radii[::-1] if side else radii, n=16)
        fitting(c-.14, c+.14, 1.582, 1.784, .015)
        fitting(c-.091, c+.091, 1.282, 1.550, .028)

    # Return to the end of the last booth. Keep an actual passage behind it.
    slab(oak, EAST, EAST+.14, .035, 2.80, JAMB, TURN_Z)
    slab(frame, EAST, EAST+.14, 0, .035, JAMB, TURN_Z)
    slab(soffit, EAST, EAST+.14, 2.80, 3.55, JAMB, TURN_Z)
    for a, b in ((3.527, 4.0), (4.0, EAST)):
        slab(oak, a, b, .035, 2.80, FRONT, TURN_Z, .002)
    slab(frame, 3.527, EAST, 0, .035, FRONT+.009, TURN_Z)
    window(2.657, 3.527, FRONT+.002, (clear, None))
    for i in range(2):
        x = 2.707 + .389*i
        slab(cabinet, x, x+.382, .073, .628, .094, .524, .004)
        slab(soffit, x+.021, x+.36, .04, .073, .124, .504)
    slab(cabinet, 2.705, 3.477, .628, .647, .084, .524)
    # The narrow pane shows a pale stack and a deeper work surface at
    # 32.03 s. Their hidden depth and the supports are estimated.
    slab(steel, 2.811, 3.129, .647, .659, .16, .381, .002)
    slab(plaster, 2.816, 3.117, .659, .665, .168, .374)
    slab(taupe, 2.708, 3.485, .775, .800, .383, .676)
    for x in (2.741, 3.419):
        slab(soffit, x, x+.033, .04, .775, .577, .621)
    k.cyl(cabinet, (3.33, .861, .493), .041, .122, n=16)
    for i in range(11):
        x, y = 2.724 + i*.071, 1.094 + (i % 2)*.062
        slab(plaster, x-.02, x+.02, y, y+.033, -.048, -.045)

    # Bright meeting-room frontage and its curved plaster return.
    slab(plaster, 2.297, 2.657, .04, 2.40, FRONT, .124)
    slab(frame, 2.297, 2.657, 0, .04, FRONT+.009, .124)
    window(.847, 2.297, FRONT+.002, frost)
    portal(0, -.071, oak)
    slab(plaster, TURN_X, -.497, .04, 2.40, FRONT, TURN_Z)
    slab(frame, TURN_X, -.497, 0, .04, FRONT+.009, TURN_Z)
    slab(plaster, TURN_X, 3.527, 2.40, 2.80, FRONT, TURN_Z)
    slab(soffit, TURN_X, EAST, 2.80, 3.55, FRONT, TURN_Z)
    # A third, wall-mounted sign above the small clear pane at 7.34–10.45 s.
    exit_sign(k, 3.28, 2.63, FRONT-.016, wall=True)
    for m, lo, hi, radius in ((frame, 0, .04, RADIUS-.009), (plaster, .04, 2.80, RADIUS),
                              (soffit, 2.80, 3.55, RADIUS)):
        points, faces = [], []
        for i in range(17):
            angle = i*pi/32
            x, z = TURN_X - radius*sin(angle), TURN_Z - radius*cos(angle)
            points.extend(((x, lo, z), (x, hi, z)))
            if i:
                p = 2*i
                faces.append((p-2, p, p+1, p-1))
        k.mesh(m, points, faces, smooth=True)

    # Only the lower edges of furniture are legible through the clear margins.
    slab(taupe, .91, 2.244, .709, .759, .314, .674)
    for x in (1.363, 2.04):
        slab(cabinet, x-.026, x+.026, .073, .709, .354, .424)
        slab(cabinet, x-.128, x+.128, .04, .073, .274, .524, .006)
    for i in range(3):
        low = .079 + i*.183
        slab(cabinet, .915, 1.222, low, low+.176, .164, .614, .004)
        slab(taupe, 1.013, 1.132, low+.143, low+.156, .155, .164)
    slab(soffit, .936, 1.201, .04, .079, .194, .594)
    slab(taupe, .926, 1.211, .079, .622, .194, .594)
    k.cyl(cabinet, (2.151, .171, .123), .085, .262, n=20, top=.105)

    # Walk through the unblocked oblique opening beside the gallery.
    _approach(k)
    parquet = k.mat('Lounge herringbone', 0xE9D2B0, rough=.49, texture='parquet')
    _cap(k, parquet, -.09, 0, surface=True)
    _cap(k, soffit, 2.93, 3.55)
    # At 19–20 s the far end is frosted. Only on turning at 32–34 s
    # does the second access tablet appear on the wall beyond the albums.
    door = -END+.53
    portal(door, 0, taupe, side=True)
    for a, b in ((gz, -door-.847), (-door+.497, END)):
        slab(soffit, gx-.15, gx, .04, 2.40, a, b)
        slab(frame, gx-.15, gx+.003, 0, .04, a, b)
    slab(soffit, gx-.15, gx, 2.40, 3.55, gz, END+.25)
    slab(plaster, AISLE, TURN_X, .04, 2.80, TURN_Z, END+.25)
    slab(frame, AISLE+.009, TURN_X, 0, .04, TURN_Z, END+.25)
    slab(soffit, AISLE, TURN_X, 2.80, 3.55, TURN_Z, END+.25)
    # The high return grille follows the diagonal edge of the landing.
    angle = atan2(gz-TURN_Z, AISLE-gx)
    length = hypot(gz-TURN_Z, AISLE-gx)

    def grille(m, y, width, height, offset, depth):
        center = ((gx+AISLE)/2 - offset*sin(angle), y, (gz+TURN_Z)/2 - offset*cos(angle))
        k.box(m, center, (width, height, depth), rot=(0, angle, 0))

    grille(frame, 3.174, length-.112, .405, .018, .036)
    grille(shade, 3.174, length-.156, .361, .0375, .003)
    for i in range(10):
        grille(soffit, 3.012+i*.036, length-.176, .008, .0435, .009)

    window(gx, AISLE, END, dusk)
    slab(soffit, gx, AISLE, 2.40, 3.55, END, END+.25)
    k.block(TURN_X, FRONT, EAST, TURN_Z, top=3.55)
    k.block(EAST, JAMB, EAST+.14, TURN_Z, top=3.55)
    # Orient each strip tangent to the plaster instead of taking the box of
    # the whole arc. The largest offset from the finished surface is 1.3 mm.
    step = pi/16
    half = RADIUS*sin(step/2)/cos(step/2)
    for i in range(8):
        angle = (i+.5)*step
        x = TURN_X - (RADIUS-.016)*sin(angle)
        z = TURN_Z - (RADIUS-.016)*cos(angle)
        k.block(x-half, z-.016, x+half, z+.016, top=3.55, yaw=angle)
    k.block(AISLE, TURN_Z, TURN_X, END+.25, top=3.55)
    k.block(gx-.15, gz, gx, END+.25, top=3.55)
    k.block(gx, END, AISLE, END+.25, top=3.55)
    k.block(gx, TURN_Z, AISLE, END, bottom=2.93, top=3.55)
