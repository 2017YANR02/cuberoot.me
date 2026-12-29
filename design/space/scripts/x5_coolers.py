"""X5 pantry appliances facing -X, estimated from the 9–16.5 s and 41–47 s views."""

from math import cos, exp, floor, pi, sin
from random import Random


def _vessel(k, x, y, z, profile, angle=0, n=12):
    """Revolve height, radius and finish up to each ring. Only the two ends need caps."""
    directions = [(-cos(angle + 2*pi*i/n), sin(angle + 2*pi*i/n)) for i in range(n)]
    rings = [[(x + r*dx, y + h, z + r*dz) for dx, dz in directions] for h, r, _ in profile]
    first = 0
    for i in range(1, len(profile)):
        m = profile[i][2]
        if i + 1 < len(profile) and m == profile[i+1][2]:
            continue
        faces = [(p+t, p+(t+1)%n, p+(t+1)%n+n, p+t+n)
                 for p in range(0, (i-first)*n, n) for t in range(n)]
        k.mesh(m, [v for ring in rings[first:i+1] for v in ring], faces, smooth=True)
        first = i
    for i, step in ((0, -1), (-1, 1)):
        h, _, m = profile[i]
        k.mesh(m, rings[i] + [(x, y+h, z)], [(n, t, (t+step)%n) for t in range(n)])


def _packet(k, x, y, z, m, trim, width, height, length):
    """Crimped snack bag. The middle rests on the shelf and the seals turn up."""
    rings = []
    for d, thickness in ((-.5, .085), (-.37, .84), (0, 1), (.38, .84), (.5, .085)):
        for i in range(8):
            rise = max(0, .5 + .62*thickness*cos(i*pi/4))
            crease = thickness*sin(5*i+13*d)
            rings.append((x + d*length, y + height*rise*(1+.085*crease),
                          z + .5*width*(1+.065*crease)*sin(i*pi/4)))
    k.mesh(m, rings, [(p+i, p+(i+1)%8, p+(i+1)%8+8, p+i+8)
                      for p in range(0, 32, 8) for i in range(8)], smooth=True)
    for d in (-1, 1):
        k.box(trim, (x + d*length/2, y + height/2, z), (.009, .006 + .106*height, width))


def _bag(k, x, y, z, m, height, depth, width, handle=None):
    """Soft grocery pack, flat at the bottom and folded over at the top."""
    verts, faces = [], []
    for h, a, b, lean in ((0, .85, .85, 0), (.19, 1, 1, 0), (.72, .96, .98, .04),
                          (.91, .69, .92, .10), (1, .13, .83, .17)):
        for i in range(8):
            t = i*pi/4
            rise = h * height * (.96 + .04*sin(3*t))
            verts.append((x+depth*(lean-a*cos(t)), y+rise, z+width*b*sin(t)))
    for i in range(8):
        j = (i+1) % 8
        faces.extend((p+i, p+j, p+j+8, p+i+8) for p in range(0, 32, 8))
        faces.extend(((40, j, i), (41, 32+i, 32+j)))
    verts.extend(((x, y, z), (x+depth*.17, y+height*.96, z)))
    k.mesh(m, verts, faces, smooth=True)
    if handle is None:
        return
    # Both loops on the pale carrier are folded down towards the pane.
    for center, drop, radius, shift in ((.146, .103, .072, .010), (.184, .045, .061, -.020)):
        strap = []
        for i in range(9):
            t = i*pi/8
            for edge in (-.009, .009):
                strap.append((x-depth*(.06+1.08*sin(t)**.55), y+center-(drop+edge)*sin(t),
                              z+shift+(radius+edge)*cos(t)))
        k.mesh(handle, strap, [(i, i+2, i+3, i+1) for i in range(0, 16, 2)], smooth=True)


def _dispenser(k, white, steel, black, rubber, grey, paper, cream, sky, red, blue):
    z = 11.799
    # The stainless bin on the left is part of x5_pantry. Leave room for its pedestal.
    k.box(rubber, (4.796, .004, z), (.714, .008, .49))
    for i in range(17):
        k.box(grey, (4.457 + i*.042, .009, z), (.004, .002, .48))
    k.block(4.49, z-.22, 5.145, z+.22, top=1.534)
    k.box(rubber, (4.84, .032, z), (.526, .044, .403))
    k.box(white, (4.925, .791, z), (.44, 1.478, .434), bevel=.012)
    k.box(white, (4.628, .367, z), (.163, .633, .432), bevel=.011)
    k.cyl(steel, (4.542, .642, z), .011, .011, n=16, rot=(0, 0, pi/2))
    k.box(white, (4.875, .658, z-.218), (.132, .047, .008), bevel=.004)
    k.box(grey, (4.875, .661, z-.223), (.105, .025, .005), bevel=.002)
    k.box(paper, (5.049, 1.4, z-.218), (.091, .113, .003))
    k.box(steel, (4.703, .927, z), (.011, .352, .41))
    for d in (-1, 1):
        k.box(white, (4.639, .923, z+d*.208), (.14, .4, .016))
    k.box(black, (4.599, .716, z), (.218, .08, .44), bevel=.011)
    k.box(steel, (4.602, .757, z), (.188, .008, .393), bevel=.003)
    for side in (-.131, .131):
        for j in range(-3, 4):
            k.box(rubber, (4.593, .7618, z+side+j*.011), (.085, .002, .004))

    # All controls share the incline of the stainless panel.
    tilt = .225

    def point(depth, rise, side):
        return (4.625 + depth*cos(tilt) + rise*sin(tilt),
                1.342 - depth*sin(tilt) + rise*cos(tilt), z+side)

    def panel(m, depth, rise, side, size, bevel=0):
        k.box(m, point(depth, rise, side), size, bevel=bevel, rot=(0, 0, -tilt))

    k.box(black, (4.625, 1.122, z), (.181, .108, .43), bevel=.009)
    profile = [(4.593, 1.151), (4.783, 1.151), (4.783, 1.527), (4.676, 1.527)]
    k.mesh(white, [(x, y, z+dz) for dz in (-.214, .214) for x, y in profile],
           [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5),
            (2, 3, 7, 6), (3, 0, 4, 7)])
    panel(steel, 0, 0, 0, (.095, .372, .438), .011)
    panel(black, -.046, .012, 0, (.019, .246, .352), .009)
    for i, length in enumerate((.091, .043, .072, .052)):
        panel(blue, -.056, .042-i*.016, -.074+length/2, (.004, .006, length))
    for d, color in ((-1, sky), (1, red)):
        k.cyl(blue, point(-.056, .02+d*.021, .061), .01, .004, n=12, rot=(0, 0, pi/2-tilt))
        k.cyl(color, point(-.056, -.085, d*.136), .019, .006, n=16, rot=(0, 0, pi/2-tilt))
        panel(black, -.052, -.142, d*.137, (.022, .026, .057), .01)
        k.box(steel, (4.538, 1.107, z+d*.137), (.031, .071, .047), bevel=.006)
        k.cyl(steel, (4.582, 1.063, z+d*.137), .018, .032, n=14)
        k.cyl(black, (4.582, 1.047, z+d*.137), .012, .003, n=14)

    # Hard case, nested cups and the small loose packet on the lid.
    k.box(steel, (4.88, 1.53, z), (.496, .008, .431), bevel=.004)
    k.box(white, (4.963, 1.62, z), (.217, .172, .325), bevel=.012)
    for h in (1.671, 1.688, 1.707):
        k.box(steel, (4.963, h, z), (.22, .008, .328), bevel=.004)
    k.box(steel, (4.847, 1.674, z), (.018, .047, .04), bevel=.004)
    x, cup = 4.753, z-.092
    _vessel(k, x, 1.534, cup, [(0, .038, paper), (.086, .043, paper), (.091, .043, grey),
                                (.202, .048, paper), (.206, .048, grey), (.22, .049, paper)], n=24)
    # A repeating curved band follows the taper of the cup wall.
    for d in (-1, 1):
        band = []
        for i in range(61):
            t = i*pi/30
            for dh in (-.0027, .0027):
                h = .145 + d*(.026+.012*cos(6*t)) + dh
                r = .0435+.005*(h-.091)/.111
                band.append((x-r*cos(t), 1.534+h, cup+r*sin(t)))
        k.mesh(grey, band, [(i, i+2, i+3, i+1) for i in range(0, 120, 2)])
    for i in range(4):
        k.cyl(cream, (x, 1.754 + i*.009, cup), .051, .009, n=16)
    k.cyl(grey, (x, 1.786, cup), .045, .002, n=16)
    _packet(k, 4.773, 1.534, z+.091, paper, cream, .13, .063, .129)


def _fogged_door(k, mist, x, a, b, low, high):
    """Model one hazy pane, with cooler edges and streaks of uneven condensate.

    Broad neutral values are estimated from the 12.1 s and 14.7 s views.
    Shelf and package colours come from the geometry behind this single layer.
    """
    # The vertex-colour layer drives the entire base colour. Apply the cool
    # grey tint here, in linear light, instead of tinting the material twice.
    # Both factors and their product remain above the sRGB linear segment.
    def tinted(value, tint):
        offset = .055 * 255
        return round((value + offset) * (tint + offset) / (255 + offset) - offset)

    verts, faces, colors = [], [], []
    cols, rows = 14, 28
    for j in range(rows+1):
        v = j/rows
        for i in range(cols+1):
            u = i/cols
            edge = (2*u-1)**4 + .55*(2*v-1)**6
            run = exp(-((u-.26-.02*sin(5*v))/.072)**2)
            haze = 121 + 22*edge + 9*v + 10*sin(9*v+3*u) - 8*run - 21*v**8
            shade = haze + 3*sin(31*u+v) + 2*sin(23*v-4*u)
            # Condensate scatters the colours of the low red packs and the
            # pale carrier on the upper shelf over a much wider area.
            packs = exp(-((v-.068)/.081)**2)
            carrier = exp(-((v-.79)/.093)**2 - ((u-.69)/.37)**2)
            green = exp(-((v-.733)/.071)**2 - ((u-.31)/.18)**2)
            colors.append((tinted(shade+3+(65-29*u)*packs+31*carrier, 0xDC) << 16) |
                          (tinted(shade+22*carrier+16*green+(33*u-15)*packs, 0xE3) << 8) |
                          tinted(shade-7-21*packs-9*carrier, 0xE7))
            verts.append((x, low+(high-low)*v, a+(b-a)*u))
            if i and j:
                n = len(verts)-1
                faces.append((n-cols-2, n-cols-1, n, n-1))
    k.mesh(mist, verts, faces, colors=colors)


def _cabinet(k, front, z, width, height, base, header, shelves,
             white, case, liner, trim, foot, glass, led=None):
    """Closed box behind a framed pane. The two cabinets have different front setbacks."""
    back = 5.236
    half = width/2
    lower, upper = base+.052, header-.05
    mid = (base+header)/2
    k.block(front-.016, z-half, back, z+half, top=height)
    k.box(case, ((front+back)/2, (height+header)/2, z),
          (back-front, height-header, width), bevel=.014)
    bottom = .05 if led is not None else .028
    # The older door has much deeper dark reveals above the grille and below
    # the printed panel. Leave the aperture unchanged and recess the gaskets.
    toe = base - (.008 if led is not None else .017)
    cap = header - (.010 if led is not None else .016)
    k.box(case, ((front+back+.01)/2, (bottom+toe)/2, z),
          (back-front-.01, toe-bottom, width-.004), bevel=.009)
    k.box(foot, ((front+back+.01)/2, (toe+base)/2, z),
          (back-front-.014, base-toe, width-.012))
    k.box(foot, (front+.033, (cap+header)/2, z), (.054, header-cap, width-.012))
    # The side channel, diffuser and shelf lips share the same clear width.
    light_width = .031
    light_edge = half-.056
    sill_top = shelves[0]-.027
    k.box(liner, (back-.024, (base+header)/2, z), (.048, header-base, width-.088))
    for d in (-1, 1):
        for x in (front+.072, back-.073):
            k.cyl(foot, (x, bottom/2, z+d*(half-.066)), .024, bottom, n=12)
            if led is not None:
                k.cyl(trim, (x, .005, z+d*(half-.066)), .034, .01, n=14)
        k.box(white, ((front+.06+back)/2, mid, z+d*(half-.022)),
              (back-front-.06, header-base, .044), bevel=.006)
        k.box(case, (front+.027, (base+cap)/2, z+d*(half-.026)), (.054, cap-base, .052),
              bevel=.006)
        k.box(foot, (front+.057, (base+cap)/2, z+d*(half-.025)), (.006, cap-base, .042))
        k.box(liner, ((front+.069+back-.048)/2, mid, z+d*(half-.047)),
              (back-front-.117, header-base-.005, .006))
        # Thin seals around the glass keep the shelf fronts behind the door.
        k.box(trim, (front+.023, (lower+upper)/2, z+d*(half-.055)), (.018, upper-lower-.007, .006))
        if led is not None:
            span = upper-.016-sill_top
            axis = sill_top+span/2
            # The diffusers sit inside the return. From the dispenser the
            # near light disappears behind the jamb, then reappears head on.
            rail = z+d*(light_edge-light_width/2)
            k.box(trim, (front+.085, axis, z+d*(light_edge+.003)), (.026, span, .006))
            k.box(liner, (front+.089, axis, rail), (.009, span, light_width+.006))
            k.box(led, (front+.078, axis, rail), (.013, span, light_width), bevel=.004)
            k.box(foot, (front+.019, axis, z+d*(light_edge-.003)), (.006, span, .003))
    for start, end in ((base, lower), (upper, cap)):
        k.box(case, (front+.027, (start+end)/2, z), (.054, end-start, width-.104), bevel=.004)
    for y in (lower, upper):
        k.box(trim, (front+.023, y, z), (.018, .007, width-.106))
    a, b = z-half+.055, z+half-.055
    if led is None:
        _fogged_door(k, glass, front+.021, a, b, lower, upper)
    else:
        k.mesh(glass, [(front+.021, lower, a), (front+.021, lower, b),
                       (front+.021, upper, b), (front+.021, upper, a)], [(0, 1, 2, 3)])

    edge = front+(.101 if led is not None else .09)
    board, lip = (liner, liner) if led is not None else (case, white)
    lip_width = 2*(light_edge-light_width-.003) if led is not None else width-.102
    for y in shelves:
        k.box(board, ((edge+back-.048)/2, y-.012, z), (back-.048-edge, .024, width-.1))
        k.box(lip, (edge-.009, y-.009, z), (.018, .036, lip_width))
        if led is not None:
            k.box(white, (edge-.019, y+.007, z), (.003, .003, lip_width))
            k.box(trim, (edge-.014, y-.028, z), (.01, .003, lip_width-.012))
            for d in (-1, 1):
                k.box(liner, (edge+.005, y-.032, z+d*.145), (.045, .012, .098))
    if led is not None:
        # The dark intake is visible across the back of the nearly empty
        # third shelf. The bracket holes also run down both side returns.
        def slot(x, y, u, dx, dz, height):
            k.mesh(foot, [(x, y, u), (x+dx, y, u+dz),
                          (x+dx, y+height, u+dz), (x, y+height, u)], [(0, 1, 2, 3)])

        for j in range(-15, 16):
            slot(back-.049, shelves[2]+.036, z+j*.014, 0, .003, .011)
        k.box(liner, (front+.061, upper-.005, z), (.034, .009, width-.119))
        k.box(liner, (front+.075, (sill_top+base)/2, z), (.03, sill_top-base, 2*light_edge))
        k.box(liner, (front+.044, lower+.004, z), (.032, .008, width-.119))
        for d in (-1, 1):
            # Perforations for shelf brackets remain visible above the short cans.
            lane = z+d*(half-.119)
            k.box(liner, (back-.058, mid, lane), (.026, upper-lower, .026))
            side = z+d*(half-.054)
            k.box(liner, (edge+.218, mid, side), (.025, upper-lower, .008))
            for y in shelves[1:]:
                for j in range(5):
                    h = y-.082-j*.025
                    slot(back-.072, h, lane-.0035, 0, .007, .011)
                    slot(edge+.218+d*.003, h, side-d*.005, -d*.006, 0, .009)
    return edge


def _fridge_header(k, x, z, ink, cream):
    """A printed blue wash and amber splash, with no text or texture files."""
    k.box(cream, (x+.002, 1.939, z), (.016, .302, .635), bevel=.008)

    # Follow the curved edge of the white field with the grid so the narrow
    # orange keyline stays clean even at the close pass at 15.25 s.
    verts, colors, faces = [], [], []
    for j in range(15):
        v = j / 14
        edge = -.276 + .225*v*v*(3-2*v)
        row = [(-.302, 0xE8E7DF), (edge-.005, 0xFCF8EB),
               (edge, 0xDF6947 if v < .44 else 0xE49A43)]
        for i in range(12):
            u = edge+.005 + (.297-edge)*i/11
            light = exp(-((u+.015)/.14)**2 - ((v-.57)/.69)**2)
            rgb = round(25+173*light) << 16 | round(101+97*light) << 8 | round(173+64*light)
            row.append((u, rgb))
        for i, (u, color) in enumerate(row):
            n = len(verts)
            verts.append((x-.007, 1.806+.266*v, z+u))
            colors.append(color)
            if i and j:
                faces.append((n-len(row)-1, n-len(row), n, n-1))
    k.mesh(ink, verts, faces, colors=colors)

    # Dark rims, a pale centre and a second thin arc suggest translucent
    # liquid on the printed panel. All marks face the aisle.
    def ribbon(offset, points):
        palette = (0x704136, 0xBE764C, 0xF1BD81, 0xFAE0B5, 0xD7A57E, 0x8A503B)
        verts, faces = [], []
        # Round each turn with two points on the quadratic between its midpoints.
        samples = [points[0]]
        for a, b, c in zip(points, points[1:], points[2:]):
            for left, right in ((9, 1), (1, 9)):
                samples.append(tuple((left*u+22*v+right*w)/32 for u, v, w in zip(a, b, c)))
        samples.append(points[-1])
        for j, (u, low, high) in enumerate(samples):
            rails = (0, .06, .29+.12*sin(90*u), .66+.15*cos(66*u), .95, 1)
            for i, t in enumerate(rails):
                n = len(verts)
                verts.append((x-offset, 1.807+low+(high-low)*t, z+u))
                if i and j:
                    faces.append((n-len(rails)-1, n-1, n, n-len(rails)))
        k.mesh(ink, verts, faces, colors=palette*len(samples))

    ribbon(.008, [
        (-.224, .017, .023), (-.218, .007, .028), (-.207, .002, .029),
        (-.179, .001, .013), (-.162, .001, .025), (-.151, .001, .043),
        (-.132, .001, .039), (-.106, .001, .051), (-.092, .001, .065),
        (-.075, .001, .061), (-.043, .001, .058), (-.029, .001, .106),
        (-.018, .001, .123), (-.013, .001, .108), (.001, .001, .077),
        (.016, .001, .063), (.031, .001, .024), (.055, .001, .012),
        (.093, .001, .024), (.12, .001, .011), (.141, .001, .031),
        (.167, .001, .04), (.191, .001, .086), (.214, .001, .067),
        (.228, .001, .033), (.232, .023, .035),
    ])
    ribbon(.009, [
        (-.171, .063, .069), (-.153, .025, .061), (-.141, .01, .047),
        (-.113, .012, .031), (-.093, .039, .067), (-.071, .029, .053),
        (-.043, .017, .074), (-.029, .076, .13), (-.023, .126, .172),
        (-.019, .172, .181), (-.01, .156, .18), (-.004, .11, .139),
        (.017, .061, .101), (.035, .042, .073), (.049, .048, .07),
        (.074, .066, .078), (.104, .084, .112), (.124, .113, .153),
        (.128, .129, .169), (.136, .135, .171), (.144, .093, .15),
        (.162, .076, .13), (.174, .033, .112), (.19, .014, .097),
        (.211, .042, .104), (.226, .058, .093), (.247, .086, .121),
        (.251, .1, .142), (.259, .114, .144), (.261, .101, .126),
    ])
    ribbon(.010, [
        (-.166, .013, .019), (-.137, .022, .029), (-.119, .024, .042),
        (-.081, .013, .017), (-.064, .026, .039), (-.039, .052, .063),
        (-.019, .102, .128), (-.011, .084, .137), (-.001, .076, .112),
        (.015, .074, .083), (.035, .042, .049), (.051, .027, .031),
        (.083, .012, .019), (.096, .016, .022), (.113, .001, .012),
    ])
    for u, v, r in ((-.026, .19, .008), (.127, .184, .006), (.202, .131, .005),
                    (-.180, .084, .006), (.259, .155, .004), (.045, .22, .003),
                    (-.185, .059, .004), (-.217, .071, .003), (.266, .085, .004)):
        verts = [(x-.008, 1.807+v, z+u)]
        verts.extend((x-.008, 1.807+v+1.25*r*sin(i*pi/4), z+u+r*cos(i*pi/4)) for i in range(8))
        k.mesh(ink, verts, [(0, i+1, (i+1)%8+1) for i in range(8)],
               colors=[0xFFF1C6] + [0xB5754C]*8)


def _drink(k, x, y, z, product, steel, paper, ink, rng, rear=False):
    kind, body, label, lid = product
    twist = rng.uniform(-.66, .54)
    bottle = kind not in ('cup', 'tall', 'short', 'can')
    # Different closures, shoulders and sleeve lengths for juice, tea, soda and cans.
    if kind == 'cup':
        h, r = .114, .032
        low, high = .008, h-.013
        profile = [(0, .027, body), (low, .028, body), (high, r, label),
                   (high+.003, .0345, lid), (h, .0345, lid)]
    elif not bottle:
        h, r = {'tall': .149, 'short': .094, 'can': .123}[kind], .032
        low, high = .009, h-.009
        profile = [(0, .028, steel), (.004, .029, steel), (low, r, label), (high, r, label),
                   (h-.004, .029, label), (h, .03, steel)]
        k.box(steel, (x-.007, y+h+.001, z), (.016, .003, .009), rot=(0, twist, 0))
    else:
        h, low, high = {
            'water': (.233, .033, .158), 'soda': (.23, .085, .143),
            'tea': (.226, .078, .155), 'juice': (.193, .026, .145),
            'milk': (.165, .012, .117), 'fruit': (.213, .038, .152),
        }[kind]
        r = .032
        shoulder = h-(.057 if kind in ('water', 'soda', 'tea', 'fruit') else .039)
        neck = .019 if kind in ('juice', 'milk') else .015
        profile = [(0, .027, body), (.008, r, body), (low, r, body), (high, r, label),
                   (shoulder, r, body), ((shoulder+h-.024)/2, .028, body),
                   (h-.024, neck, body), (h-.021, neck+.002, lid),
                   (h-.018, neck, lid), (h-.016, neck+.002, lid), (h, neck+.002, lid)]
    if rear:
        # Occluded bottles keep the colours and cap silhouette. Eight sides
        # aligned with the shelf axes also preserve the fallback diameter.
        if bottle:
            profile = profile[:5] + [profile[6], profile[-2], profile[-1]]
        _vessel(k, x, y, z, profile, n=8)
        return
    _vessel(k, x, y, z, profile, twist)

    # Interpolate along the actual twelve-sided sleeve, including the taper of the cups.
    # A submillimetre print offset keeps the coloured bands flush around each corner.
    def shell(i, height, radius):
        index = floor(i)
        t, u = twist+index*pi/6, i-index
        dx = (1-u)*cos(t) + u*cos(t+pi/6)
        dz = (1-u)*sin(t) + u*sin(t+pi/6)
        return x-radius*dx, y+height, z+radius*dz

    def print_band(m, marks):
        verts = []
        for i, a, b in marks:
            for v in (a, b):
                radius = r+.00065 - (.004*(1-v) if kind == 'cup' else 0)
                verts.append(shell(i, low+(high-low)*v, radius))
        k.mesh(m, verts, [(p, p+2, p+3, p+1) for p in range(0, len(verts)-2, 2)])

    # Narrow glints from the two vertical diffusers follow the moulded
    # shoulder, leaving the matte paper sleeve clear. Stop each one at the
    # shoulder or foot so the fallback can discard it as a fine decal.
    def glint(side, rings):
        center = side - twist*6/pi
        points, colors = [], []
        for j, (height, radius, _) in enumerate(rings):
            width = .034 if j in (0, len(rings)-1) else .077
            for offset in (-width, width):
                points.append(shell(center+offset, height, radius+.00055))
                colors.append(0x87ABC6 if j == 0 else 0xDAF7FF)
        k.mesh(ink, points, [(i, i+1, i+3, i+2) for i in range(0, len(points)-2, 2)],
               colors=colors)

    mark = body if label == paper else paper
    if kind in ('soda', 'can', 'tall', 'short'):
        print_band(mark, [(-2, .26, .31), (-1, .36, .46), (0, .44, .64),
                          (1, .45, .61), (2, .59, .64)])
        print_band(mark, [(-.56, .12, .15), (0, .12, .15), (.56, .12, .15)])
        if kind != 'soda':
            glint(-1.85, profile[1:-1])
            print_band(steel, [(-1, .93, .95), (0, .93, .95), (1, .93, .95)])
    elif kind == 'juice':
        print_band(mark, [(-.68, .28, .39), (0, .39, .46), (.68, .49, .55)])
        print_band(mark, [(-.68, .65, .76), (0, .58, .65), (.68, .55, .6)])
    elif kind in ('tea', 'fruit'):
        print_band(mark, [(-1, .58, .85), (0, .6, .85), (1, .58, .85)])
        print_band(mark, [(-.74, .19, .24), (0, .19, .24), (.74, .19, .24)])
        print_band(steel, [(-.44, .32, .39), (0, .32, .39), (.44, .32, .39)])
    else:
        print_band(mark, [(-.46, .24, .69), (0, .24, .77), (.46, .24, .69)])
        print_band(mark, [(-1.27, .1, .56), (-1, .1, .61), (-.91, .1, .61)])
        print_band(steel, [(.65, .10, .46), (1, .10, .46), (1.52, .10, .46)])
    if bottle:
        glint(-1.84, profile[3:7])
        glint(1.17, profile[3:7])
        glint(-1.84, profile[:3])


def _stock(k, edge, z, levels, rng, steel, paper, liner, blue, tea, cola, red,
           gold, white, mint, lime, glass, ink):
    water = ('water', liner, blue, blue)
    soda = ('soda', cola, red, red)
    juice = ('juice', gold, paper, white)
    green = ('fruit', lime, paper, white)
    light_tea = ('fruit', gold, paper, white)
    black_tea = ('tea', tea, paper, white)
    cup = ('cup', red, red, lime)
    tall = ('tall', red, red, steel)
    # Each shelf runs from the aisle end (-Z) to the wood return (+Z).
    rows = (
        (('water', liner, paper, white), water, water, ('water', liner, paper, white),
         ('soda', cola, cola, white), soda, soda, ('water', tea, blue, blue)),
        (('fruit', liner, paper, white), green, light_tea, green, black_tea, black_tea, green, green),
        (None, None, None, None, None, None, cup, None),
        (None, None, None, None, ('short', gold, gold, steel), ('can', red, red, steel), tall, tall),
        (('milk', paper, red, white), ('milk', tea, paper, white), ('juice', gold, mint, white),
         juice, juice, ('juice', tea, tea, white), ('juice', tea, paper, white),
         ('juice', gold, gold, gold)),
    )
    pitch = .0735
    for i, (row, y) in enumerate(zip(rows, levels)):
        for j, product in enumerate(row):
            if product is None:
                continue
            u = z+(j-3.5)*pitch
            # A shallow sloping fence leaves the lower part of each label visible.
            divider = u-pitch/2
            k.mesh(glass, [(edge, y, divider), (edge, y+.022, divider),
                           (edge+.046, y+.057, divider), (edge+.238, y+.057, divider),
                           (edge+.238, y, divider)], [(0, 1, 2), (0, 2, 3, 4)])
            k.box(paper, (edge+.002, y+.012, divider), (.004, .024, .002))
            k.box(steel, (edge+.142, y+.057, divider), (.192, .0015, .002))
            for depth in range(3 if product == cup else 2):
                if depth and product != cup and rng.random() < .15:
                    continue
                x = edge+.049 + depth*.083 + rng.uniform(-.005, .005)
                _drink(k, x, y, u+rng.uniform(-.0017, .0017), product, steel, paper, ink, rng,
                       rear=depth > 0)
        if i == 2:
            # At 16.42 s the three yellow lids form one lane in depth. The
            # orange wrapper lies crosswise in front of the dark pouches.
            _bag(k, edge+.067, y, z-.231, red, .154, .04, .052)
            _packet(k, edge+.077, y, z-.13, mint, lime, .086, .063, .117)
            _packet(k, edge+.054, y, z+.02, gold, red, .195, .034, .067)
            _packet(k, edge+.155, y, z+.04, lime, paper, .127, .055, .121)
            _packet(k, edge+.224, y, z-.08, cola, red, .107, .077, .143)
        elif i == 3:
            _bag(k, edge+.062, y, z-.242, blue, .112, .037, .041)
            _packet(k, edge+.081, y, z-.147, paper, red, .101, .059, .129)
            _packet(k, edge+.074, y, z-.051, paper, tea, .084, .082, .108)
            _bag(k, edge+.212, y, z-.167, paper, .141, .053, .067)
            _bag(k, edge+.19, y, z-.048, liner, .087, .048, .04)


def _terminal(k, front, z, steel, white, blue, black, sky, paper, drinks):
    """Clamp on the right jamb, with a flush printed screen and a camera above it."""
    k.block(4.41, z-.076, front-.016, z+.076, bottom=1.397, top=1.627)
    k.box(steel, (4.464, 1.512, z+.044), (.041, .165, .06))
    k.box(white, (4.435, 1.512, z), (.036, .23, .152), bevel=.009)
    k.box(blue, (4.416, 1.512, z), (.005, .198, .13))
    k.box(black, (4.416, 1.619, z), (.004, .007, .015))
    k.mesh(sky, [(4.4125, 1.426, z-.048), (4.4125, 1.426, z+.048),
                 (4.4125, 1.448, z+.048), (4.4125, 1.448, z-.048)], [(0, 1, 2, 3)])
    for j, m in enumerate(drinks):
        side = z+(j-1)*.031
        angle = (j-1)*.24

        def strip(material, depth, profile):
            vertices = [(depth, 1.517+v*cos(angle)-u*sin(angle), side+u*cos(angle)+v*sin(angle))
                        for v, radius in profile for u in (-radius, radius)]
            k.mesh(material, vertices, [(i, i+1, i+3, i+2) for i in range(0, len(vertices)-2, 2)])

        strip(m, 4.4125, [(-.033, .01), (-.029, .012), (.019, .012), (.028, .006)])
        strip(paper, 4.4125, [(.028, .006), (.035, .006)])
        strip(sky, 4.4115, [(-.012, .012), (.003, .012)])


def _sales_notices(k, front, z, paper, ink):
    """Small adhesive labels on the glass and the return, visible at 15.5–16.1 s."""
    left = z-.258
    side = z-.371
    k.box(paper, (front+.020, 1.411, left), (.002, .294, .097))
    k.box(paper, (front+.078, 2.026, side-.001), (.112, .176, .002))
    verts, faces, colors = [], [], []

    def mark(u, y, width, height, color, on_side=False):
        n = len(verts)
        for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            xz, h = u+a*width/2, y+b*height/2
            if on_side:
                verts.append((front+.078-xz, h, side-.003))
            else:
                verts.append((front+.018, h, left+xz))
        faces.append((n, n+1, n+2, n+3))
        colors.extend([color]*4)

    for y, h in ((1.284, .031), (1.360, .009), (1.491, .011)):
        mark(0, y, .091, h, 0xD8663E)
    for y, width in ((1.536, .063), (1.515, .031), (1.505, .019),
                     (1.406, .054), (1.382, .033), (1.372, .046),
                     (1.332, .028), (1.322, .046)):
        mark(0, y, width, .004, 0x657B80)
    # Broken ink strokes preserve the scale of the square on the original
    # paper without encoding a link, an identifier or a payment destination.
    for j, gap in enumerate((-.008, .002, .012, -.002, -.013, .011, -.006, .004)):
        y = 1.475-j*.007
        mark((gap-.030)/2, y, gap+.022, .0045, 0x4E6267)
        mark((gap+.030)/2, y, .022-gap, .0045, 0x718A91)
    mark(-.023, 2.061, .044, .047, 0xB0CAD4, True)
    for y, width in ((2.099, .074), (2.024, .088), (2.011, .078), (1.994, .081), (1.982, .053)):
        mark(0, y, width, .004, 0x879096, True)
    k.mesh(ink, verts, faces, colors=colors)


def build(k):
    rng = Random(5406)
    white = k.mat('Cooler enamel', 0xEDEDE8, rough=.33)
    cream = k.mat('Cooler warm ABS', 0xACA79D, rough=.41)
    steel = k.mat('Cooler satin steel', 0xC0BDB9, rough=.29, metal=.64)
    black = k.mat('Cooler front glass', 0x101318, rough=.16, metal=.24)
    rubber = k.mat('Cooler rubber', 0x383B42, rough=.81)
    grey = k.mat('Cooler shadow', 0x797A76, rough=.58)
    paper = k.mat('Cooler paper', 0xFAF4E3, rough=.67, emit=.15)
    ink = k.mat('Cooler print', 0xFFFFFF, rough=.50)
    # The two displays read very differently in the 14.72 s close-up. The
    # sales cabinet has a cold blue cast, including its white labels. Keep
    # one pane per door so the tint cannot double along the oblique approach.
    glass = k.mat('Cooler window', 0x3362B0, rough=.16, metal=.09, alpha=.092, emit=.41)
    mist = k.mat('Cooler condensation', 0xFFFFFF, rough=.43, metal=.08, alpha=.957)
    liner = k.mat('Cooler lit lining', 0x587FBD, rough=.52, emit=.42)
    led = k.mat('Cooler strip', 0x86CBFF, rough=.26, emit=6.5)
    sky = k.mat('Cooler lightbox', 0x1166FF, rough=.55, emit=1.84)
    blue = k.mat('Cooler display', 0x1958C2, rough=.26, emit=.52)
    red = k.mat('Cooler cherry', 0xD51E29, rough=.23, emit=.17)
    tea = k.mat('Cooler tea', 0x612712, rough=.18, emit=.12)
    cola = k.mat('Cooler cola', 0x271C1C, rough=.17, emit=.10)
    gold = k.mat('Cooler mango', 0xEDA421, rough=.21, emit=.21)
    lime = k.mat('Cooler lime', 0xBDD936, rough=.24, emit=.29)
    mint = k.mat('Cooler mint', 0x56C5A3, rough=.26, emit=.21)

    _dispenser(k, white, steel, black, rubber, grey, paper, cream, sky, red, blue)

    # The older fridge sits further back. Three recessed grille slots and three stamped ribs.
    f = 12.538
    front = 4.537
    shelves = (.334, .575, .82, 1.048, 1.304)
    _cabinet(k, front, f, .664, 2.105, .27, 1.774, shelves, white, cream, grey, steel, rubber, mist)
    _fridge_header(k, front, f, ink, cream)
    for j in range(6):
        z = f + (j-2.5)*.095
        k.box(cream, (front+.012, .146, z), (.023, .211, .082), bevel=.009)
        if j < 3:
            k.box(rubber, (front+.005, .14, z+.0475), (.012, .133, .009))
    k.box(steel, (front+.016, .276, f-.297), (.054, .027, .039), bevel=.005)
    k.cyl(steel, (front-.01, .27, f-.311), .006, .039, n=10)
    # Shallow side pocket, rolled papers and the notices attached to the glass.
    k.box(white, (4.709, 1.607, f-.369), (.15, .073, .078), bevel=.01)
    for j, m in enumerate((paper, white, cream)):
        k.cyl(m, (4.666+j*.041, 1.689, f-.37), .014, .141+j*.036,
              n=10, rot=(0, 0, (1-j)*.13))
    for y, h, width in ((1.675, .061, .174), (1.542, .187, .158)):
        k.box(paper, (front+.020, y, f-.268+width/2), (.002, h, width))
        k.box(red, (front+.0185, y+h/2-.018, f-.189), (.001, .005, .106))
        for i in range(int(h/.027)-1):
            length = rng.uniform(.072, .118)
            k.box(grey, (front+.0185, y+h/2-.042-i*.023, f-.25+length/2), (.001, .003, length))
    k.box(gold, (front+.0185, 1.605, f-.188), (.001, .009, .048))
    k.box(gold, (front+.0185, 1.582, f-.12), (.001, .021, .011))
    # Food at the bottom, a partially empty middle shelf, and bags higher up.
    for j, y in enumerate(shelves):
        for d in (-1, 1):
            if (j, d) in ((1, 1), (2, -1)):
                continue
            z = f+d*.123
            if j == 0:
                # Both coloured packs are visible low in the door from the
                # corridor. Keep them at the front, clear of the shelf lip.
                x = front + rng.uniform(.194, .202) + d*.005
                _bag(k, x, y, z+.022, red if d < 0 else gold, .202, .086, .117)
                continue
            if j == 4:
                x = front + rng.uniform(.213, .223)
                if d > 0:
                    _bag(k, x, y, z+.033, gold, .216, .101, .114, paper)
                else:
                    _bag(k, x, y, z+.046, lime, .141, .108, .108)
            else:
                x = rng.uniform(4.763, 4.891)
                h = rng.uniform(.102, .15)
                k.box((grey, steel, cream)[j-1], (x, y+h/2, z), (.23, h, .195), bevel=.022)
                k.box(cream, (x, y+h+.005, z), (.238, .01, .199), bevel=.004)

    # The sales cabinet projects slightly forward and has a taller compressor housing.
    v = 13.258
    front = 4.473
    roof = 2.184
    levels = (.457, .774, 1.098, 1.354, 1.595)
    edge = _cabinet(k, front, v, .742, roof, .342, 1.883, levels, white, white, liner,
                    steel, rubber, glass, led)
    # The slender dark upright crosses the shelf in projection only. Its tip
    # triangulates ahead of the shelf in the 10.45, 14.72 and 41.85 s views.
    post_x, post_z = front+.329, v+.062
    k.cyl(rubber, (post_x, roof+.006, post_z), .017, .012, n=10, top=.012)
    k.cyl(black, (post_x, roof+.114, post_z), .007, .208, n=8, top=.0035)
    k.box(liner, (front-.003, 2.033, v), (.012, .223, .625), bevel=.006)
    k.box(sky, (front-.008, 2.033, v), (.012, .207, .609), bevel=.006)
    # At 14.72 and 15.73 s only the two ends of the seal catch the blue light.
    for side, span in ((-.247, .212), (.308, .094)):
        k.box(sky, (front+.005, 1.878, v+side), (.004, .005, span))
    for j in range(15):
        k.box(black, (front+.009, .325, v+(j-7)*.046), (.004, .008, .029))

    _terminal(k, front, v+.287, steel, white, blue, black, sky, paper, (mint, gold, red))
    _sales_notices(k, front, v, paper, ink)
    _stock(k, edge, v, levels, rng, steel, paper, liner, blue, tea, cola, red,
           gold, white, mint, lime, glass, ink)
