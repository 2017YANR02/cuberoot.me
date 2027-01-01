"""406 window and shelves in room-local metres, estimated from the two walk-throughs.

The room builder supplies the reflective plane behind the window. No duplicate glazing,
screen imagery, photo textures or runtime puzzle objects are embedded here.
"""

from math import cos, dist, pi, sin, sqrt


def build(k):
    frame = k.mat("Sill powder coat", 0xD9D6CB, rough=.42, metal=.12)
    fascia = k.mat("Sill warm edge trim", 0xCBC3B2, rough=.55, metal=.10)
    ledge_finish = k.mat("Sill keyboard ledge", 0xEAE1D0, rough=.49, metal=.10)
    display_finish = k.mat("Sill puzzle display", 0xD9D6CB, rough=.43, metal=.12)
    alloy = k.mat("Sill satin metal", 0xACAAA1, rough=.32, metal=.62)
    seal = k.mat("Sill charcoal", 0x37373A, rough=.48)
    black = k.mat("Sill polished black", 0x18191C, rough=.21)
    blind = k.mat("Sill sunscreen", 0xE5E3DD, rough=.86, texture="fabric")
    white = k.mat("Sill warm white", 0xF8F7F0, rough=.48)
    cream = k.mat("Sill ivory glaze", 0xEAD7AD, rough=.28)
    coral = k.mat("Sill orange plastic", 0xF64704, rough=.39)
    green = k.mat("Sill lime", 0x35D644, rough=.31)
    blue = k.mat("Sill azure", 0x2864BC, rough=.33)
    red = k.mat("Sill vermilion", 0xCC2E39, rough=.34)
    yellow = k.mat("Sill lemon", 0xFADB25, rough=.34)
    purple = k.mat("Sill violet", 0x5752A1, rough=.57)
    teal = k.mat("Sill turquoise", 0x268DA2, rough=.51)
    # Every vertex in this batch carries its own dye. Keep these surfaces
    # separate from the constant-colour finishes used by the other props.
    printed = k.mat("Sill printed finish", 0xFFFFFF, rough=.57)
    mint = 0xAECE99
    rose = k.mat("Sill blush", 0xDD95A6, rough=.56)
    navy = k.mat("Sill folded denim", 0x314574, rough=.78, texture="fabric")
    box, rod, cyl, ell = k.box, k.rod, k.cyl, k.ell
    # Estimated from both desk corners at .745 m and the shelf/rail crossings
    # in three doorway frames. Check spacing against the keyboard in close-up.
    low, ledge, display, upper, header = .350, .865, 1.345, 1.825, 2.305
    uprights = (-1.550, 1.325)

    def trail(mat, points, radius, sides=7):
        for a, b in zip(points, points[1:]):
            rod(mat, a, b, radius, n=sides)

    # A full-height curtain wall with pressure caps, glazing stops and a transom.
    # The reflection plane is 10 mm beyond the inner frame.
    for x in (-2.67, *uprights):
        box(seal, (x, 1.375, .006), (.060, 2.75, .012))
        box(frame, (x, 1.375, .032), (.049, 2.75, .042))
        box(alloy, (x, 1.375, .054), (.020, 2.75, .003))
    for y in (.041, 2.706):
        box(frame, (0, y, .033), (5.397, .070, .058))
        box(seal, (0, y+.036, .014), (5.397, .004, .022))
    support_top = header-.026
    for x in uprights:
        box(frame, (x, support_top/2, .139), (.032, support_top, .168))
        box(alloy, (x, support_top/2, .224), (.017, support_top, .003))
    # The upper sashes stop at the second upright. The shelf continues
    # across the fixed right pane, which has no transom behind it.
    # Both doorway views put the sash sill 120 mm above the shelf front.
    left_edge, right_edge = -2.640, uprights[1]-.0245
    center, span = (left_edge+right_edge)/2, right_edge-left_edge
    bottom, sill, head = header+.028, header+.120, 2.671
    box(frame, (center, (bottom+sill)/2, .037), (span, sill-bottom, .050))
    box(alloy, (center, sill-.047, .06275), (span, .004, .002))
    box(alloy, (-.096, (sill+head)/2, .036), (.154, head-sill, .049))
    box(frame, (right_edge-.054, (sill+head)/2, .036), (.108, head-sill, .049))

    # The room shell's round column is centred at (2.494, .552), radius
    # .328. Wrap the leading edge behind it with a 6 mm fitting allowance.
    run = [(-2.6985, .2425)]
    for step in range(-3, 4):
        dx = step*.042
        run.append((2.494+dx, min(.2425, .552-sqrt(.334**2-dx**2))))
    run.append((2.6985, .2425))

    def shelf_strip(mat, top, bottom, front_offset, depth=None, *, tint=None):
        vs, fs = [], []
        for x, edge in run:
            front = edge-front_offset
            back = front-depth if depth else .0525
            i = len(vs)
            vs.extend(((x, top, back), (x, top, front), (x, bottom, front), (x, bottom, back)))
            if i:
                for j in range(4):
                    a, b = i+j, i+(j+1)%4
                    fs.append((a-4, b-4, b, a))
        fs.extend(((3, 2, 1, 0), (i, i+1, i+2, i+3)))
        if (mat is fascia) != (tint is not None):
            raise ValueError("Only shelf edge trim carries a local tint")
        k.mesh(mat, vs, fs, colors=[tint]*len(vs) if tint is not None else None)

    # Both low boards have the same thin fold. The cantilever on the upper
    # three shelves casts a deeper shadow under the cap near the ceiling.
    recessed = {display: 0x625C57, upper: 0x4B4642, header: 0x3D3936}
    for y in (low, ledge, display, upper, header):
        if y in (low, ledge):
            if y == ledge:
                shelf_strip(ledge_finish, y, y-.014, .005)
            else:
                shelf_strip(frame, y, y-.014, .005)
            edge = 0xC6BDB1 if y == ledge else 0x736D64
            shelf_strip(fascia, y, y-.018, 0, .005, tint=edge)
            shelf_strip(alloy, y-.014, y-.018, .005, .013)
        else:
            # Seen from below, a pale top edge sits over a recessed shadow.
            shelf_strip(display_finish if y == display else frame, y, y-.014, 0)
            shelf_strip(fascia, y-.014, y-.026, .001, tint=recessed[y])
            shelf_strip(fascia, y-.026, y-.036, .001, .017, tint=recessed[y])
        box(frame, (0, y+.014, .062), (5.396, .028, .018))
        box(alloy, (0, y+.001, .076), (5.391, .002, .010))
    k.block(-2.7, 0, 2.7, .243, bottom=0, top=2.75)

    # Faint arcs behind the cables in both close-ups. Their exact finish
    # cannot be resolved. Only the strokes overlay the room's reflected view.
    etch = k.mat("Sill glass detail", 0x939E9D, rough=.83, alpha=.125)
    cuts, strips = [], []
    x0, x1 = uprights[0]+.031, uprights[1]-.031
    # The close-up resolves an approximately 8 cm horizontal repeat. Keep
    # six staggered rows across the narrow band to limit distant aliasing.
    steps = 34*6
    for base in (low, ledge):
        for row in range(6):
            for i in range(steps+1):
                x = x0+(x1-x0)*i/steps
                y = base+.091+row*.0136+.0061*(1-cos(pi*(i/3+row)))
                a = len(cuts)
                cuts.extend(((x, y, .001), (x, y+.0014, .001)))
                if i:
                    strips.append((a-2, a, a+1, a-1))
    k.mesh(etch, cuts, strips)

    # Blind seams are offset from the two structural supports. The first
    # hem is noticeably lower than its neighbour in the entrance view.
    seams = (-1.279, .071, 1.873)
    edges = (-2.7, *seams, 2.7)
    for lo, hi, hem in zip(edges, edges[1:], (2.438, 2.524, 2.611, 2.535)):
        x0, x1 = lo+.007, hi-.007
        x, w = (x0+x1)/2, x1-x0
        z = .168 if lo == seams[-1] else .188
        rod(alloy, (x0, 2.698, z), (x1, 2.698, z), .040, n=16)
        box(blind, (x, (hem+2.698)/2, z+.041), (w-.008, 2.698-hem, .003))
        box(frame, (x, hem, z+.041), (w, .016, .012))
        for end in (x0+.006, x1-.006):
            box(frame, (end, 2.699, z+.002), (.012, .1, .091))
            box(frame, (end, 2.736, (z+.060)/2), (.016, .007, z-.060))

    # The middle loop rests across the front of the display. Only the two
    # chains by the main seat need individual ball links at normal viewing range.
    def chain(points, close):
        trail(alloy if close else frame, points, .00085 if close else .00165, sides=5)
        if not close:
            return
        vs, fs = [], []
        along = .0035
        for start, end in zip(points, points[1:]):
            length = dist(start, end)
            while along < length:
                u, y, z = (a+(b-a)*along/length for a, b in zip(start, end))
                v = len(vs)
                vs.extend(((u, y+.0023, z), (u, y-.0023, z), (u+.00195, y, z),
                           (u, y, z+.00195), (u-.00195, y, z), (u, y, z-.00195)))
                for j in range(4):
                    a, b = v+2+j, v+2+(j+1)%4
                    fs.extend(((v, b, a), (v+1, a, b)))
                along += .007
            along -= length
        k.mesh(frame, vs, fs)

    for x in seams:
        rod(frame, (x, 2.699, .222), (x, 2.699, .246), .013, n=12)
    for x, drop in ((seams[0], .53), (seams[2], .72)):
        arc = [(x+.011*cos(i*pi/8), drop-.011*sin(i*pi/8), .246) for i in range(9)]
        chain([(x+.011, 2.699, .246), *arc, (x-.011, 2.699, .246)], x == seams[0])
    for side in (-1, 1):
        x = seams[1]+side*.011
        arc = [(x+.292*(1-cos(i*pi/24)), display+.033-(.102-.012*side)*sin(i*pi/12), .246)
               for i in range(13)]
        chain([(x, 2.699, .246), *arc, (x+.292, display+.018, .190)], True)
    box(frame, (seams[1]+.292, display+.010, .190), (.031, .020, .016), bevel=.003)

    def oriented(axis, u, v, d):
        # Local +Z points along the outward normal. Each face has a right-
        # handed frame so the reflected rear and side colours stay consistent.
        if axis == "up":
            return u, d, -v
        if axis == "down":
            return u, -d, v
        if axis == "back":
            return -u, v, -d
        if axis == "right":
            return d, v, -u
        if axis == "left":
            return -d, v, u
        return u, v, d

    # Compact, rounded-corner prisms for flat key caps and tile faces.
    def tile(mat, xyz, width, height, depth, radius, axis="front", attached=False, tint=None):
        a, b, r = width/2, height/2, radius
        loop = ((-a+r, -b), (a-r, -b), (a, -b+r), (a, b-r),
                (a-r, b), (-a+r, b), (-a, b-r), (-a, -b+r))
        x, y, z = xyz
        vertices = []
        for d in (-depth/2, depth/2):
            for u, v in loop:
                if attached and d > 0:
                    u *= 1-.00030/a
                    v *= 1-.00030/b
                dx, dy, dz = oriented(axis, u, v, d)
                vertices.append((x+dx, y+dy, z+dz))
        faces = [(i, (i+1)%8, (i+1)%8+8, i+8) for i in range(8)]
        faces += [(8, 8+i, 9+i) for i in range(1, 7)]
        if not attached:
            faces += [(0, i+1, i) for i in range(1, 7)]
        if (mat is printed) != (tint is not None):
            raise ValueError("Only printed tiles need a vertex tint")
        if mat is printed:
            k.mesh(mat, vertices, faces, colors=[tint]*len(vertices))
        else:
            k.mesh(mat, vertices, faces)

    # Spare extended keyboard, matching glass trackpad and low curved mouse.
    # Each key is positioned in pitch units, including the inverted T and tall +/Enter.
    left, mid = -1.074, .160
    tile(alloy, (left+.209, ledge+.0035, mid), .418, .115, .007, .005, "up")
    rows = ([1]*15, [1]*13+[2], [1.5]+[1]*12+[1.5], [1.75]+[1]*11+[2.25],
            [2.25]+[1]*10+[2.75], [1.25, 1.25, 1.25, 1.5, 6, 1.5, 1.25, 1])
    pitch = .0182
    marks, quads = [], []
    for row, widths in enumerate(rows):
        z = mid+(row-2.5)*pitch

        def key(unit, span=1, tall=False):
            center = (left+.004+(unit+span*.5)*pitch, ledge+.00775, z+pitch*.5*tall)
            tile(seal, center, span*pitch-.002, pitch*(1+tall)-.002, .0019, .0018, "up", True)
            if span < 3:
                x, y, v = center
                # Fine light key markings, too small to resolve as text.
                r, i = .0015*span, len(marks)
                marks.extend((x+u, y+.0012, v+w) for u, w in
                             ((-r, .0005), (r, .0005), (r, -.0005), (-r, -.0005)))
                quads.append((i, i+1, i+2, i+3))

        start = 0
        for width in widths:
            key(start, width)
            start += width
        for col in range(3):
            if row in (0, 1, 2, 5) or (row == 4 and col == 1):
                key(15.25+col)
        if row == 5:
            key(18.5, 2)
            key(20.5)
        else:
            for col in range(3):
                key(18.5+col)
            if row != 3:
                key(21.5, tall=row in (2, 4))
    k.mesh(alloy, marks, quads)
    tile(alloy, (left+.500, ledge+.003, mid), .159, .115, .006, .006, "up")
    tile(printed, (left+.500, ledge+.0063, mid), .157, .113, .0013, .005, "up", tint=0x423C38)
    mouse = left+.631
    tile(alloy, (mouse, ledge+.003, mid), .056, .102, .006, .017, "up")
    # Arch of the glass shell, with a broader rear and a flat underside.
    cross = ((-.051, .010, .002), (-.047, .021, .005), (-.035, .026, .009),
             (-.009, .028, .014), (.014, .028, .015), (.037, .026, .011),
             (.048, .019, .005), (.051, .010, .002))
    n = 9
    shell = [(mouse+w*cos(i*pi/(n-1)), ledge+.0059+h*sin(i*pi/(n-1)), mid+v)
             for v, w, h in cross for i in range(n)]
    end = len(shell)-n
    panels = [(i+j, i+(j+1)%n, i+(j+1)%n+n, i+j+n)
              for i in range(0, end, n) for j in range(n)]
    for j in range(1, n-1):
        panels.extend(((0, j+1, j), (end, end+j, end+j+1)))
    k.mesh(black, shell, panels, smooth=True)
    box(seal, (left+.711, ledge+.007, .148), (.030, .014, .017), bevel=.002)

    # Small orange pixel figures sit on the narrow lip behind the peripherals.
    for x, h, w in ((-.683, .016, .045), (-.620, .039, .057),
                    (-.552, .014, .051), (-.497, .040, .029)):
        y = ledge+.028
        for dx in (-.31, 0, .31):
            box(coral, (x+dx*w, y+.003, .063), (.007, .006, .016))
        box(coral, (x, y+h/2+.005, .063), (w, h, .026), bevel=.0015)
        for side in (-1, 1):
            box(black, (x+side*w*.26, y+h*.74, .077), (.003, .004, .002))
            box(coral, (x+side*w*.52, y+h*.48, .065), (.006, .009, .016))
    tile(blue, (-.683, ledge+.050, .063), .012, .010, .003, .002, "up")
    for i in range(5):
        box(coral, (-.571+.009*i, ledge+.049, .063), (.005, .005, .028))
    # The tall key fob has a ribbed middle and a hanging loop above its head.
    for i in range(4):
        box(coral, (-.497, ledge+.038+.0045*i, .076), (.029, .002, .003))
    box(coral, (-.497, ledge+.065, .063), (.038, .016, .027), bevel=.001)
    trail(coral, [(-.497+.007*cos(i*pi/7), ledge+.073+.007*sin(i*pi/7), .063)
                  for i in range(8)], .0016, sides=6)
    tile(white, (-.405, ledge+.074, .072), .058, .092, .008, .010)
    tile(coral, (-.405, ledge+.052, .077), .024, .014, .003, .003)
    for side in (-1, 1):
        box(black, (-.405+side*.006, ledge+.053, .079), (.002, .002, .001))
    trail(white, [(-.414, ledge+.12, .072), (-.414, ledge+.139, .065),
                  (-.396, ledge+.139, .065), (-.396, ledge+.12, .072)], .002)
    box(teal, (-.373, ledge+.032, .098), (.024, .064, .019), bevel=.003)
    tile(printed, (-.373, ledge+.026, .108), .021, .028, .002, .002, tint=mint)

    # Rounded, uneven folds across the wipe packets and the cloth. Keeping
    # a flat part of each underside allows the stack to rest on the ledge.
    def folded(mat, x, base, w, h, d, phase):
        vs, fs = [], []
        edge = ((1, 0), (1, .65), (.82, .92), (0, 1), (-.82, .92), (-1, .65),
                (-1, 0), (-1, -.65), (-.82, -.92), (0, -1), (.82, -.92), (1, -.65))
        n = len(edge)
        for t in (-1, -.94, -.71, -.4, -.07, .28, .54, .78, .94, 1):
            a = len(vs)
            taper = 1-.58*max(0, (abs(t)-.86)/.14)**2
            for i, (v, u) in enumerate(edge):
                ripple = .0022*sin(8*t+phase)+.0017*cos(14*t+phase+i*.65)
                y = base+h*(1+v*taper)/2 + max(0, v)*ripple*.44
                z = .148+.5*d*u*(.85+.15*taper)+ripple
                vs.append((x+w*t/2, y, z))
                if a:
                    j, k1 = a+i, a+(i+1)%n
                    fs.append((j-n, k1-n, k1, j))
        for i in range(1, n-1):
            fs.extend(((0, i+1, i), (a, a+i, a+i+1)))
        k.mesh(mat, vs, fs, smooth=True, colors=[mint]*len(vs) if mat is printed else None)

    # Tissue boxes, stacked wipes and a folded navy cloth with a stitched seam.
    base = ledge
    for mat, dx, w, h, d in ((teal, 0, .174, .028, .129), (white, 0, .174, .006, .129),
                              (cream, -.005, .164, .014, .120), (white, -.004, .167, .016, .118),
                              (blue, -.012, .146, .020, .115), (printed, -.018, .120, .042, .096)):
        if mat in (blue, printed):
            folded(mat, -.242+dx, base, w, h, d, 0 if mat == blue else 2)
        else:
            box(mat, (-.242+dx, base+h/2, .148), (w, h, d), bevel=min(.004, h*.25))
        base += h
    for i in (-1, 1):
        box(white, (-.254+i*.076, base-.048, .147), (.012, .003, .101))
    # A folded edge and an uneven fan of paper rise through the soft packet.
    for j, mat in enumerate((white, rose)):
        verts, faces = [], []
        for row in range(4):
            for i in range(13):
                u, v = i/12, row/3
                x = -.260+(.081+.022*v)*(u-.5)
                y = base-.003+v*(.037-.014*j+.006*sin(8*u+j)+.003*cos(19*u))
                z = .148+.007*j+(.006+.011*v)*sin(12*u+.7*j)+.010*(2*j-1)*v
                verts.append((x, y, z))
                a = len(verts)-1
                if i and row:
                    faces.append((a-14, a-13, a, a-1))
        k.mesh(mat, verts, faces, smooth=True)
    for i in range(3):
        folded(navy, -.083+i*.004, ledge+.016*i, .123-.008*i, .016, .113-.009*i, 2*i)
    trail(frame, [(-.118, ledge+.048, .117), (-.094, ledge+.048, .117),
                  (-.082, ledge+.048, .127), (-.073, ledge+.048, .151),
                  (-.076, ledge+.048, .163), (-.108, ledge+.048, .17)], .001)
    box(black, (.059, ledge+.005, .180), (.055, .010, .037), bevel=.002)
    box(alloy, (.059, ledge+.0104, .180), (.002, .0008, .018))
    box(seal, (.094, ledge+.005, .180), (.016, .008, .009))
    curl = [(.114+.045*sin(i*pi/12), ledge+.002, .135+.045*cos(i*pi/12))
            for i in range(13)]
    trail(seal, [(.101, ledge+.005, .180), *curl, (.024, ledge+.002, .090)], .0017)
    box(seal, (.016, ledge+.003, .09), (.018, .006, .014), bevel=.001)
    box(alloy, (.001, ledge+.003, .09), (.012, .004, .012))
    for z in (.087, .093):
        box(black, (.001, ledge+.0053, z), (.002, .0006, .002))

    # The display row is static. Face frames are viewed from outside each side.
    # The mixed pattern comes from six layer turns. Each string is row-major,
    # read from outside in front, back, right, left, top order. The second
    # scrambled puzzle uses the same turns about a different starting axis.
    colors = dict(G=green, B=blue, R=red, O=coral, W=white, Y=yellow)
    mixed = ("OWBOGYYYG", "YRWWBWBRR", "RBBGRGWRW", "BOWBOWYBG", "OBOGWOGRY")
    rotated = tuple(s.translate(str.maketrans("GWBY", "WBYG")) for s in mixed)
    axes = ("front", "back", "right", "left", "up", "down")

    def cube(x, size, order=3, pattern=None, corner=.002):
        y, z = display+size/2, .175
        box(seal, (x, y-.0005, z), (size-.002, size-.001, size-.002))
        step, edge = size/order, size/2-.0006
        for row in range(order):
            for col in range(order):
                u, v = (col+.5)*step-size/2, size/2-(row+.5)*step
                for side, axis in enumerate(axes[:5]):
                    dx, dy, dz = oriented(axis, u, v, edge)
                    code = pattern[side][row*order+col] if pattern else "GBROW"[side]
                    width = step-(.0015 if pattern else .00045)
                    tile(colors[code], (x+dx, y+dy, z+dz), width, width, .0012, corner, axis, True)

    cube(-.592, .055, pattern=mixed)
    # Project a subdivided cube onto each ball. Continue the colour between
    # the balls and weld the matching faces for uninterrupted curved highlights.
    patches = [(i, i+1, i+4, i+3) for i in (0, 1, 3, 4)]
    grid = [[oriented(axis, u, v, 1) for v in (-1, 0, 1) for u in (-1, 0, 1)]
            for axis in axes]
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            for layer in (-1, 0, 1):
                if i == j == layer == 0:
                    continue
                center = (-.530+i*.018, display+.027+j*.018, .175+layer*.018)
                sides = (layer, -layer, i, -i, j, -j)
                inner = "GBROWY"[sides.index(1)]
                groups = {}
                for face, code, outer in zip(grid, "GBROWY", sides):
                    index, faces = groups.setdefault(code if outer == 1 else inner, ({}, []))
                    ids = [index.setdefault(pt, len(index)) for pt in face]
                    faces.extend(tuple(ids[p] for p in quad) for quad in patches)
                for code, (index, faces) in groups.items():
                    pts = [tuple(c+.009*d/sqrt(sum(v*v for v in pt)) for c, d in zip(center, pt))
                           for pt in index]
                    k.mesh(colors[code], pts, faces, smooth=True)
    cube(-.469, .059, order=4, corner=.0011)
    # Skewb with one diamond centre and four corner triangles per face.
    box(seal, (-.406, display+.0275, .175), (.054, .055, .054))
    for axis, code in zip(axes, "GBROW"):
        verts = []
        for side in range(4):
            ca, sa = cos(side*pi/2), sin(side*pi/2)
            for u, v in ((.0262, 0), (.0275, .0011), (.0275, .0275), (.0011, .0275)):
                dx, dy, dz = oriented(axis, ca*u-sa*v, sa*u+ca*v, .028)
                verts.append((-.406+dx, display+.028+dy, .175+dz))
        k.mesh(colors[code], verts, [(0, 4, 8, 12), (1, 2, 3), (5, 6, 7),
                                     (9, 10, 11), (13, 14, 15)])

    # Tetrahedral puzzle. Each triangular side has three rows (1, 3, 5 tiles).
    a, b = (-.375, display, .208), (-.279, display, .208)
    c, tip = (-.327, display, .125), (-.327, display+.0784, .180)
    for mat, p, q, r in ((blue, a, b, tip), (red, b, c, tip),
                         (green, c, a, tip), (yellow, a, c, b)):
        k.mesh(seal, [p, q, r], [(0, 1, 2)])

        def point(i, j):
            return tuple(p[m]+((q[m]-p[m])*i+(r[m]-p[m])*j)/3 for m in range(3))

        for j in range(3):
            for i in range(3-j):
                pieces = [(point(i, j), point(i+1, j), point(i, j+1))]
                if i+j < 2:
                    pieces.append((point(i+1, j), point(i+1, j+1), point(i, j+1)))
                for tri in pieces:
                    center = [sum(v[m] for v in tri)/3 for m in range(3)]
                    verts = [tuple(.95*v[m]+.05*center[m]+.013*(center[m]-(-.327, display+.020, .180)[m])
                                   for m in range(3)) for v in tri]
                    k.mesh(mat, verts, [(0, 1, 2)])
    box(white, (-.239, display+.037, .172), (.071, .074, .066), bevel=.010)
    box(navy, (-.239, display+.064, .172), (.074, .009, .069), bevel=.003)
    box(cream, (-.239, display+.066, .172), (.075, .002, .070))
    for t in (-1, 1):
        box(alloy, (-.239+.011*t, display+.031, .2055), (.0008, .053, .001))
        box(alloy, (-.239, display+.031+.009*t, .2055), (.058, .0008, .001))
    for i, radius in enumerate((.0018, .0035, .0011)):
        cube(-.171+.061*i, .056, corner=radius)
    cube(.015, .060, pattern=rotated, corner=.0026)

    # A rounded toy, white earbud case, purple packages and anodised display base.
    ell(white, (.097, display+.043, .143), (.046, .043, .040), n=16)
    ell(coral, (.097, display+.066, .140), (.045, .023, .039), n=14)
    for side in (-1, 1):
        ell(coral, (.097+.030*side, display+.084, .139), (.010, .012, .009), n=10)
        ell(black, (.097+.012*side, display+.060, .179), (.0026,)*3, n=8)
        for i in range(2):
            rod(seal, (.097+.023*side, display+.048-.008*i, .178),
                (.097+.043*side, display+.050-.011*i, .161), .0012, n=6)
    ell(black, (.097, display+.059, .180), (.0036, .0025, .0025), n=8)
    # A spherical 3x3 sits between the ears. White faces the room, green
    # points down. Rotate the whole puzzle so its orange side is visible.
    center = (.097, display+.113, .142)
    ell(seal, center, (.0237,)*3, n=14)
    sa, ca = sin(.23), cos(.23)
    for axis, code in zip(axes, "WYROBG"):
        vs, fs = [], []
        for u in (-2/3, 0, 2/3):
            for v in (-2/3, 0, 2/3):
                a = len(vs)
                for dy in (-.304, 0, .304):
                    for dx in (-.304, 0, .304):
                        x, y, z = oriented(axis, u+dx, v+dy, 1)
                        r = .0245/sqrt(x*x+y*y+z*z)
                        vs.append((center[0]+r*(ca*x+sa*z), center[1]+r*y,
                                   center[2]+r*(ca*z-sa*x)))
                fs.extend(tuple(a+p for p in quad) for quad in patches)
        k.mesh(colors[code], vs, fs, smooth=True)
    box(white, (.095, display+.025, .205), (.056, .050, .023), bevel=.007)
    box(alloy, (.095, display+.032, .217), (.047, .0009, .001))
    # The flat lid sits below a smaller red carton. Leave space for the
    # sign's foot behind the box and the loose pull chain in front of it.
    box(purple, (.219, display+.035, .178), (.135, .070, .109), bevel=.002)
    box(navy, (.219, display+.073, .178), (.136, .006, .110))
    box(red, (.202, display+.112, .173), (.088, .072, .080), bevel=.002)
    box(white, (.198, display+.113, .2136), (.033, .033, .0015), rot=(0, 0, pi/4))
    k.mesh(blue, [(.198, display+.136, .2145), (.221, display+.113, .2145),
                  (.232, display+.121, .2145), (.209, display+.144, .2145)], [(0, 1, 2, 3)])
    for i, mat in enumerate((black, red, seal, alloy, black)):
        cyl(mat, (-.660, display+.005+i*.010, .164), .032 if i != 3 else .017, .010, n=16)

    # Only the upper row is fully legible in the daytime footage. Keep
    # the abstract colour bands for blocked captions and the compact set.
    def sign(x, y, w, h, ridge, slant, ink, emblem, stock, key=None):
        z = .087 if y == display else .145
        # A 24-bit depth step approaches 1 mm in the far lounge view.
        # Separate each print layer from the face that carries it.
        face, relief = .004, .001
        ink_depth = face+relief

        def point(u, v, depth):
            return x+(u-.5)*w, y+.009+(v+slant*(u-.5))*h, z+depth

        verts, faces = [], []
        for i, (u, v) in enumerate(ridge):
            base = .12 if i in (0, len(ridge)-1) else .025
            a = len(verts)
            verts.extend(point(u, dy, dz) for dz in (-face, face) for dy in (base, v))
            if i:
                faces.extend(((a-2, a+2, a+3, a-1), (a-4, a-3, a+1, a),
                              (a-4, a, a+2, a-2), (a-3, a-1, a+3, a+1)))
        faces.extend(((0, 2, 3, 1), (a, a+1, a+3, a+2)))
        k.mesh(printed, verts, faces, colors=[stock]*len(verts))
        label = [point(u, v, ink_depth) for u, v in ((.04,.10), (.96,.10), (.96,.63), (.04,.63))]
        if not key or not k.printed_face(key, label):
            for mat, u, v, width, height in ink:
                # Sloped ends and a single bright notch break up the colour fields.
                xy = ((u, v), (u+width-.022, v), (u+width, v+height), (u+.022, v+height))
                k.mesh(mat, [point(*pt, ink_depth) for pt in xy], [(0, 1, 2, 3)])
                if width > .28:
                    xy = ((u+.23*width, v), (u+.29*width, v), (u+.32*width, v+.7*height))
                    k.mesh(white, [point(*pt, ink_depth+relief) for pt in xy], [(0, 1, 2)])
            u, v, scale, mat = emblem
            thickness = .003
            cyl(mat, point(u, v, ink_depth), h*scale, thickness, n=14, rot=(pi/2, 0, 0))
            cx, cy, cz = point(u, v, ink_depth+thickness/2+relief)
            gleam = [(cx+h*scale*dx, cy+h*scale*dy, cz)
                     for dx, dy in ((-.64, -.18), (.04, -.48), (.59, .23), (-.06, .67))]
            k.mesh(white, gleam, [(0, 1, 2, 3)])
        box(alloy, (x, y+.003, z+.013), (.55*w, .006, .031))
        for dx in (-.19, .19):
            box(frame, (x+w*dx, y+.012, z), (.012, .022, .007))

    sign(-2.405, display, .412, .179,
         ((0,.55),(.05,.73),(.23,.79),(.51,.70),(.65,.78),(.77,.97),(.90,.99),(1,.75)),
         -.047, ((purple,.12,.15,.72,.20),(seal,.05,.41,.48,.12),(teal,.24,.58,.24,.11)),
         (.81,.61,.20,purple), 0xD3CDC5)
    sign(-.143, display, .428, .198,
         ((0,.60),(.07,.68),(.14,.94),(.23,1),(.32,.78),(.66,.83),(.96,.89),(1,.74)),
         .060, ((purple,.05,.15,.30,.19),(teal,.35,.18,.49,.18),(seal,.34,.41,.57,.11),
                (blue,.38,.59,.43,.13)), (.19,.66,.18,purple), 0xBBB3AD)
    sign(.338, display, .437, .203,
         ((0,.69),(.08,.95),(.19,1),(.27,.91),(.37,.70),(.68,.71),(.87,.81),(.98,.79),(1,.64)),
         -.077, ((purple,.23,.14,.61,.20),(seal,.27,.42,.30,.16),(blue,.59,.42,.35,.21)),
         (.16,.62,.20,blue), 0xA7A3A2)
    sign(-1.847, upper, .466, .191,
         ((0,.54),(.04,.78),(.66,.83),(.73,.92),(.83,.99),(.91,.95),(1,.74)),
         .053, ((purple,.06,.17,.30,.20),(purple,.39,.23,.36,.15),(seal,.07,.48,.59,.16)),
         (.81,.49,.21,purple), 0xEFEAE0, 'sill-id')
    sign(-.376, upper, .397, .170,
         ((0,.54),(.06,.89),(.24,.92),(.37,.82),(.64,.90),(.85,.95),(.98,.86),(1,.62)),
         .018, ((seal,.07,.16,.81,.13),(navy,.29,.38,.65,.16),(teal,.23,.63,.34,.11),
                (blue,.62,.64,.21,.13)), (.14,.57,.16,purple), 0xEFEAE0, 'sill-ai')
    sign(.103, upper, .445, .249,
         ((0,.55),(.035,.84),(.10,.68),(.15,1),(.24,.79),(.34,.63),(.41,.79),
          (.59,.81),(.68,.74),(.76,.92),(.89,.96),(.96,.87),(1,.55)),
         .034, ((purple,.10,.19,.24,.19),(blue,.37,.15,.35,.24),(seal,.28,.47,.28,.10),
                (teal,.73,.28,.17,.12)), (.80,.65,.19,purple), 0xEFEAE0, 'sill-real')

    # Secondary shelf items follow the wider view, with the high shelf left clear.
    for i, mat in enumerate((cream, teal, white)):
        box(mat, (-2.49, ledge+.010+i*.020, .159), (.260-.016*i, .020, .155))
    for i, (mat, h) in enumerate(((red, .217), (white, .212), (cream, .220), (teal, .195))):
        x = -2.567+.031*i
        box(white, (x, ledge+.060+h/2, .151), (.025, h-.004, .138))
        for dx in (-.013, .013):
            box(mat, (x+dx, ledge+.060+h/2, .151), (.002, h, .142))
        box(mat, (x, ledge+.060+h/2, .223), (.028, h, .003))
        for dy in (.085, .048, .037):
            box(navy if i in (1, 2) else cream, (x, ledge+.060+h-dy, .225), (.022, .005, .0015))
    for y, x in ((ledge, -1.452), (display, -1.362)):
        cyl(cream, (x, y+.056, .146), .038, .112, n=18, top=.033)
        cyl(cream, (x, y+.118, .146), .029, .012, n=18)
        cyl(alloy, (x, y+.125, .146), .031, .003, n=18)
    for i, mat in enumerate((white, cream, navy, white)):
        box(mat, (.547, ledge+.007+i*.014, .159), (.235-i*.009, .014, .154))

    # The little flip calendar is seen end-on when panning past the USB lead.
    box(purple, (.255, ledge+.003, .156), (.126, .006, .132))
    for side in (-1, 1):
        box(white, (.255, ledge+.071, .156+side*.030),
            (.119, .145, .006), rot=(side*-.43, 0, 0))
    for i in range(3):
        h = .033+.040*i
        box((rose, cream, teal)[i], (.255, ledge+h, .223-.459*h),
            (.115, .034, .002), rot=(-.43, 0, 0))
    for x in (.212, .298):
        trail(alloy, [(x, ledge+.137+.011*sin(i*pi/8), .156+.011*cos(i*pi/8))
                      for i in range(9)], .0016)

    # Folded pouch behind a much smaller dark carton. Give the crimped top
    # and gusset a different silhouette from the tall, patterned rose package.
    # A narrow glint stays on the right fold in the doorway frames. The
    # broad, nearly upright front shares the desk notebook's red finish.
    wrap = k.mat("406 notebook vermilion", 0x920620, rough=.74, metal=.48)
    pouch = [(.704, ledge, .096), (.838, ledge, .096), (.842, ledge, .169), (.700, ledge, .169),
             (.712, ledge+.191, .140), (.845, ledge+.187, .140),
             (.845, ledge+.187, .152), (.712, ledge+.191, .152)]
    k.mesh(wrap, pouch, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1),
                         (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)])
    box(wrap, (.778, ledge+.191, .146), (.136, .012, .015), rot=(0, 0, -.03))
    box(rose, (.776, ledge+.194, .154), (.114, .0015, .001), rot=(0, 0, -.03))
    box(seal, (.758, ledge+.026, .199), (.137, .052, .057), bevel=.002)
    box(cream, (.758, ledge+.049, .228), (.133, .005, .0015))
    tile(alloy, (.758, ledge+.034, .228), .038, .008, .0015, .002)

    box(rose, (1.178, ledge+.147, .136), (.125, .294, .084), bevel=.002)
    box(rose, (1.178, ledge+.289, .136), (.127, .011, .086))
    tile(printed, (1.178, ledge+.149, .1787), .116, .254, .002, .005, tint=0x61453B)
    # Small overlapping petal shapes in the border, no photographed artwork.
    petals, leaves = [], []
    for row in range(13):
        for col in range(5):
            x = 1.178+(col-2)*.021+.003*sin(row*2)
            y = ledge+.04+row*.018
            a = len(petals)
            skew = .004*(-1)**(row+col)
            petals.extend(((x-.009, y, .1803), (x-skew, y-.008, .1803),
                           (x+.009, y, .1803), (x+skew, y+.008, .1803)))
            leaves.append((a, a+1, a+2, a+3))
    k.mesh(printed, petals, leaves, colors=[0xA56766]*len(petals))
    cyl(cream, (1.178, ledge+.159, .181), .033, .001, n=20, rot=(pi/2, 0, 0))
    cyl(rose, (1.178, ledge+.159, .182), .028, .0012, n=20, rot=(pi/2, 0, 0))
    tile(cream, (1.178, ledge+.055, .181), .059, .014, .001, .003)
    box(white, (1.432, ledge+.057, .129), (.115, .114, .087), bevel=.002)
    box(rose, (1.432, ledge+.091, .173), (.112, .022, .002))
    box(red, (1.432, ledge+.015, .173), (.112, .009, .002))
    for x, y, mat in ((.376, ledge, red), (1.646, ledge, alloy), (1.784, display, teal)):
        cyl(mat, (x, y+.064, .147), .034, .128, n=16, top=.038)
        cyl(black, (x, y+.132, .147), .039, .009, n=16)
        cyl(seal, (x, y+.139, .147), .034, .006, n=16)
    box(cream, (2.349, ledge+.101, .149), (.168, .202, .100))
    for z in (.119, .179):
        trail(frame, [(2.349+.045*cos(i*pi/8), ledge+.202+.064*sin(i*pi/8), z)
                      for i in range(9)], .0025)

    # Lower ledge. The white adapter has a dark loop behind it and a tag
    # in front. The small round object beside it is separate from the cup.
    # The pale watch band lies slightly diagonally across the carton.
    box(frame, (-.594, low+.010, .145), (.285, .020, .100), bevel=.003)
    k.mesh(printed, [(-.680, low+.0205, .182), (-.606, low+.0205, .182),
                     (-.646, low+.0205, .141), (-.553, low+.0205, .103),
                     (-.670, low+.0205, .103)],
           [(0, 1, 2), (2, 3, 4)], colors=[0xDEB3A2, 0xE3542D, 0xE96333, 0xDCBEAA, 0xE2A683])
    box(white, (-.606, low+.0218, .139), (.318, .0026, .022), rot=(0, .09, 0))
    tile(black, (-.648, low+.0266, .143), .038, .044, .007, .009, "up")
    marks, quads = [], []
    for i in range(6):
        x = -.541+i*.009
        z = .139-.09*(x+.606)
        a = len(marks)
        marks.extend((x+u, low+.0235, z+v) for u, v in
                     ((-.0017, 0), (0, .0017), (.0017, 0), (0, -.0017)))
        quads.append((a, a+1, a+2, a+3))
    k.mesh(printed, marks, quads, colors=[0x9F9489]*len(marks))
    for x, tone in ((-.469, 0xAC9891), (-.462, 0xC38379)):
        pts = [(x+u, low+.0205, z) for u, z in
               ((-.0018, .184), (.0018, .184), (.0018, .149), (-.0018, .149))]
        k.mesh(printed, pts, [(0, 1, 2, 3)], colors=[tone]*4)
    box(white, (-.414, low+.017, .150), (.053, .034, .058), bevel=.005)
    for dx in (-.010, .010):
        box(seal, (-.414+dx, low+.017, .1795), (.004, .011, .001))
    tile(seal, (-.414, low+.0345, .145), .011, .003, .001, .001, "up")
    trail(seal, [(-.414+.026*cos(i*pi/10), low+.019+.019*sin(i*pi/10), .122-.015*sin(i*pi/10))
                 for i in range(11)], .0023)
    trail(seal, [(-.390, low+.007, .164), (-.378, low+.002, .178),
                 (-.381, low+.002, .198)], .0012)
    tile(cream, (-.387, low+.0015, .208), .031, .025, .003, .002, "up")
    cyl(alloy, (-.330, low+.011, .151), .037, .022, n=20)
    cyl(black, (-.330, low+.023, .151), .036, .003, n=20)

    # A single smooth tumbler wall. The muted blue and leaf-green patches
    # run through neighbouring rows instead of separate hard-edged bands.
    shades = (
        (0x274D58, 0x496D7D, 0x759898),
        (0x374E70, 0x667D98, 0x98AABC),
        (0x426180, 0x7991A4, 0xABBDBD),
        (0x395F61, 0x788F8E, 0x9EB4A2),
        (0x33534D, 0x598451, 0x88A46F),
        (0x234744, 0x487360, 0x799579),
    )
    n, shell, sides, dye = 22, [], [], []
    for layer, palette in enumerate(shades):
        for i in range(n):
            a = 2*pi*i/n
            y = layer*.022
            if 0 < layer < 5:
                y += .006*sin(3*a+layer)+.004*cos(7*a-layer)
            r = .035+.082*y
            shell.append((-.232+r*cos(a), low+y, .146+r*sin(a)))
            fleck = sin(3*a+layer*.62)+.63*cos(7*a-layer*.48)
            dye.append(palette[0 if fleck < -.78 else 2 if fleck > .65 else 1])
            if layer:
                p, q = layer*n+i, layer*n+(i+1)%n
                sides.append((p-n, p, q, q-n))
    k.mesh(printed, shell, sides, smooth=True, colors=dye)
    cyl(black, (-.232, low+.113, .146), .046, .008, n=22)
    cyl(black, (-.232, low+.118, .146), .039, .003, n=22)
    cyl(black, (-.232, low+.121, .146), .019, .005, n=16)
    tile(black, (-.232, low+.120, .175), .018, .007, .001, .002, "up")
    cyl(navy, (-.119, low+.074, .146), .033, .148, n=18, top=.032)
    cyl(seal, (-.119, low+.149, .146), .032, .002, n=18)
    cyl(navy, (-.119, low+.158, .146), .033, .016, n=18)
