"""Profiles of the North Bund towers facing the shipyard.

Every ring is a local reconstruction of a specific /space footprint. See
references/hongkou-river.md for height sources and interpolation limits.
"""
from hongkou_facade import WARM, base_storeys, mullions, offices, outline


def sdic(tower):
    """The river side is two folded panes, not one flat rack of X's."""
    edges = tower.edges()
    if len(edges) != 9 or not (23 < edges[0].width < 24 and 24 < edges[1].width < 25):
        raise RuntimeError('Recheck the two folded river-facing edges of 499430059')
    sill, parapet, top = 9.6, 187.52, 188.
    base_storeys(tower, sill)
    tower.part = 'curtain-wall'
    tower.shell('G_Indigo', sill, top)
    span = (parapet-sill) / 8
    for side, edge in enumerate(edges):
        w = edge.width
        front = side in (0, 1)
        if front:
            a, b = (.56*w, w) if side == 0 else (0, .44*w)
            # The centre of the two folded glass faces reflects a pale sky
            # even when all the offices behind the frame are closed.
            edge.pane('L_X_Silver', a, b, sill, parapet, .159)
        count = mullions(edge, sill, parapet, 1.52, 'M_Pewter', .105)
        offices(edge, count, sill, span/4, 32, .193 if front else .154,
                d=.294 if front else .043, skip=(11, 23))
        for j in range(8):
            edge.rail('M_Pewter', sill+j*span+.45, .75, .184, depth=.24)
        if not front:
            edge.rail('M_Foil', top-.62, 1.24, .265, depth=.31)
            for i in range(0, count, 5):
                edge.rib('M_Pewter', w*i/count+.184, sill, top, .36, .236, .24)
    tower.part = 'river-trusses'
    for side, edge in enumerate(edges[:2]):
        w = edge.width
        outer = .345 if side == 0 else w-.345
        inner = .56*w if side == 0 else .44*w
        left, right = sorted((inner, outer))
        glass = (inner, w) if side == 0 else (0, inner)
        for j in range(8):
            z = parapet - j*span
            s, t = (outer, inner) if not j % 2 else (inner, outer)
            start, end = (s, z), (t, z-span)
            edge.member('M_Bronze', start, end, 1.79, .439, .48)
            edge.member('L_X_Chord', start, end, 1.005, .46)
            edge.member('L_X_Spine', start, end, .43, .483)
            edge.rail('L_X_Crossbar', z-.284, .562, .529, *glass)
            for p in range(1, 5):
                level = z - p*span/4 + .43
                edge.rail('L_Reveal' if p < 4 else 'L_X_Joint',
                          level, .398 if p < 4 else .548, .386, left, right)
                if p < 4:
                    # Light strips above a staggered row of lowered blinds.
                    a, b = glass
                    step = (b-a)/6
                    edge.rail('L_X_Transom' if j < 5 else 'L_Blind',
                              level, .61, .496, a, b)
                    if (j+p+side) % 3 != 1:
                        i = (j*7+side*3+p*2) % 4
                        length = 2 if (j+p) % 2 else 1
                        edge.pane('L_SilverOffice' if (j+p+side) % 2 else 'L_WarmOffice',
                                  a+step*i+.18, a+step*(i+length)-.12,
                                  level+1.23, level+3.98, .509)
            edge.rib('L_X_White', s, z-1.27, min(top, z+1.33), 1.016, .722)
        # The caps are carried up to the parapet. In particular the top
        # diagonal starts at the OUTER corner, below the full-height spine.
        for u in (outer, inner):
            edge.rib('M_Bronze', u, sill, top, 1.692, .629, .693)
            edge.rib('L_X_Spine', u, sill, top, 1.061, .672)
            edge.rib('L_X_White', u, sill, top, .47 if u == outer else .32, .691)
            edge.rib('L_X_White', u, top-1.13, top, 1.15, .739, .109)
        edge.rail('M_Foil', top-.31, .62, .31, depth=.38)
        edge.rail('L_X_Joint', top-.19, .32, .352, left, right)
        edge.rib('L_White', w-.37 if side == 0 else .37, top-.81, top, .655, .393)


def pujiang(tower):
    base, last, roof = 8.4, 163.2, 180.
    base_storeys(tower, base)
    tower.part = 'folded-glass'
    tower.shell('G_Indigo', base, last)
    edges = tower.edges()
    for index, edge in enumerate(edges):
        w = edge.width
        n = mullions(edge, base, last, 1.45, 'M_Black', .196, .139)
        offices(edge, n, base, 4.3, 36, .241, skip=(10, 21, 32))
        for j in range(36):
            z = base+4.3*j
            edge.rail('M_Pewter', z+.76, .27, .108)
            if j in (1, 10, 21, 32, 35):
                edge.rail('L_Balcony', z+1.09, .34, .114)
            elif w > 13 and tower.rand.random() < .24:
                edge.rail('L_Reveal', z+1.01, .292, .131)
        for j in range(0, n, 5):
            edge.rib('M_Pewter', w*j/n+.211, base, last, .334, .177, .19)
        if index in (1, 3, 11, 13):
            for low, high in ((base, 51.4), (55.7, 98.7), (103., 146.), (150.3, last)):
                edge.rib('G_Ink', w*.53, low, high, 1.96, .222)
                edge.rib('M_Pewter', w*.53, low, high, .165, .246)
    tower.part = 'three-crown-belts'
    tower.shell('G_Ink', last, roof)
    # Adjacent, solid return faces keep the light uninterrupted even when
    # two nearby layers round to the same far-field depth buffer value.
    for z in (165.12, 171.42, 177.88):
        tower.cornice(z, [
            (-1.34, -.06, None), (-1.34, .54, 'M_Bronze'),
            (-.53, .54, 'L_Pujiang_Wash'), (-.53, .81, 'L_Pujiang_Wash'),
            (.947, .81, 'L_Pujiang_Crown'), (1.295, .81, 'L_Pujiang_Wash'),
            (1.295, -.06, 'M_Bronze'),
        ])
    for side, edge in enumerate(edges):
        w = edge.width
        mullions(edge, last, roof, 1.54, 'M_Pewter')
        edge.rail('L_Balcony', roof-.156, .309, .241)
        if side == 1:
            # Clerestory behind the curved corner, with no invented tenant lettering.
            for j in range(5):
                a = .084*w+j*2.81
                edge.pane('L_Clerestory' if j else 'L_BlueOffice',
                          a, a+2.52, 173.32, 175.85, .158)


def twin(tower, east):
    # Both original outlines start at the south-west corner, but the east
    # tower has one extra point along its wide south window.
    facade_count = 2 if east else 1
    wide = sum(e.width for e in tower.edges()[:facade_count])
    if not (70 < wide < 75):
        raise RuntimeError('Check the south return of the Raffles towers')
    base_storeys(tower, 8.8)
    tower.part = 'core'
    tower.shell('G_Ink', 8.8, 27.)
    for edge in tower.edges():
        n = mullions(edge, 8.8, 27., 2.15)
        offices(edge, n, 8.8, (27-8.8)/3, 3, .461)
    pitch = (239.5-27)/46
    # Frame setbacks change at the sky lobbies. The split back face and
    # short returns stay tied to the real outline throughout.
    tower.part = 'office-bays'
    stops = [0, 9, 18, 29, 40, 46]
    for zone, (lo, hi) in enumerate(zip(stops, stops[1:])):
        swell = (0.927, .946, .968, .986, 1.)[zone]
        ring = [(swell*x, swell*y) for x, y in tower.ring]
        bottom, top = 27 + lo*pitch, 27 + hi*pitch
        tower.shell('G_Harbour' if zone % 2 else 'G_Indigo', bottom, top, ring)
        along = 0.
        for side, edge in enumerate(tower.edges(ring)):
            w = edge.width
            n = mullions(edge, bottom, top, 1.58, 'M_Black', .131)
            offices(edge, n, bottom, pitch, hi-lo, .116, skip=(hi-lo-1,))
            if side < facade_count:
                # One continuous glass slot through the middle. Never put a
                # second pair of lit corners at the collinear OSM midpoint.
                wings = ((max(0., a*wide*swell-along), min(w, b*wide*swell-along))
                         for a, b in ((0., .265), (.735, 1.)))
                limits = [(a, b) for a, b in wings if b > a]
                along += w
            elif w > 30:
                limits = [(0., w*.427), (w*.609, w)]
            else:
                limits = [(0., w)]
            for i in range(lo, hi):
                if i % 2 == 0 or i == hi-1:
                    edge.rail('L_Raffles_Return', 27+i*pitch+.594, .615, .541)
            for a, b in limits:
                for end in (a+.247, b-.247):
                    edge.rib('M_Pewter', end, bottom, top, .388, .343, .362)
                for i in range(lo, hi):
                    z = 27 + i*pitch + .532
                    edge.rail('M_Pewter', z, .54, .272, a, b, .288)
                    if i % 2 == 0 or i == hi-1:
                        edge.rail('L_Raffles_Edge' if side < facade_count or w > 16 else 'L_Balcony',
                                  z+.062, .785 if i != hi-1 else .916, .853, a, b, .315)
            # Mechanical floor edge has a narrow continuous setback below the slab.
            edge.rail('G_Ink', top-1.52, 3.02, .39)
            edge.rail('M_Foil', top-.383, .631, .503, depth=.54)
            edge.rail('L_Raffles_Edge', top-.429, .729, .815)
    tower.part = 'lantern'
    cut, roof = 247.05, 263.
    tower.shell('G_Ink', 239.5, roof)
    for side, edge in enumerate(tower.edges()):
        w = edge.width
        mullions(edge, 239.5, cut, 1.57)
        for j in range(4):
            edge.rail('L_Louvre', 240.7+j*1.46, .191, .162)
        edge.rail('L_Raffles_Edge', cut-.986, .431, .214)
        n = max(1, round(w/1.5))
        for j in range(n):
            x, y = j*w/n, (j+1)*w/n
            edge.pane('L_Raffles_Screen' if (j+side) % 5 else 'L_Raffles_Amber',
                      x, y, cut+.74, roof-.649, .262)
            edge.rib('M_Bronze', x+.12, cut, roof, .237, .385, .396)
            edge.rib('L_Raffles_Crown', x+.12, cut+.352, roof-.321, .156, .668)
        for z, width in ((cut+.42, .81), (cut+5.7, .249), (cut+10.8, .24), (roof-.646, 1.15)):
            edge.rail('M_Bronze', z, width, .561, depth=.58)
            edge.rail('L_Raffles_Crown', z+.058, width*.74, .575)


def amber(tower):
    base, crown, top = 7.4, 124.85, 130.
    base_storeys(tower, base)
    tower.part = 'bronze-bays'
    tower.shell('G_Smoke', base, crown, roof_cap=False)
    tower.shell('G_Ink', crown, top, floor_cap=False)
    for side, edge in enumerate(tower.edges()):
        w = edge.width
        n = mullions(edge, base, top, 1.485, 'M_Bronze', .187, .138)
        offices(edge, n, base, 4.35, 27, .536 if w > 8 else .303, WARM, d=.165, skip=(7, 15, 22))
        for j in range(27):
            z = base+j*4.35
            edge.rail('M_Bronze', z+.423, .644, .206, depth=.21)
            edge.rail('L_Amber_Grille' if j % 4 else 'L_Warm_Fin', z+.52, .558, .39)
        for i in range(0, n, 3):
            s = i*w/n+.234
            edge.rib('M_Bronze', s, base, crown, .468, .295, .32)
            edge.rib('L_Amber_Grille', s, base, crown, .252, .522)
        if side in (1, 4, 6):
            edge.rib('L_Amber_Rib', .37, base, top, .652, .358, .28)
        edge.rail('L_Amber_Rib', crown-.61, .512, .346, depth=.363)
        edge.rail('L_Warm_Fin', top-.391, .772, .332, depth=.358)


def ruifeng(tower):
    # The shipping block includes six retail levels in its captured contour.
    # Approximate the curved upper floors with the south lobe of that footprint.
    base_storeys(tower, 5.1)
    podium = 23.8
    tower.part = 'commercial'
    tower.shell('G_Smoke', 5.1, podium)
    for edge in tower.edges():
        n = mullions(edge, 5.1, podium, 1.85)
        offices(edge, n, 5.1, (podium-5.1)/5, 5, .495, WARM)
        edge.rail('L_Balcony', podium-.511, .57, .218, depth=.256)
    # The terminal arc and vertical reveals are kept on surveyed points.
    ring = outline(tower.ring[9:24])
    tower.part = 'arc'
    service, crown, top = 27.4, 96.07, 99.6
    tower.shell('M_Pewter', podium, service, ring, roof_cap=False)
    tower.shell('G_Harbour', service, crown, ring, floor_cap=False, roof_cap=False)
    tower.shell('G_Ink', crown, top, ring, floor_cap=False)
    for side, edge in enumerate(tower.edges(ring)):
        pitch = (crown-service) / 21
        n = mullions(edge, service, top, 1.662, 'M_Black', .124)
        offices(edge, n, service, pitch, 21, .153)
        for j in range(21):
            z = service+j*pitch+.453
            edge.rail('M_Foil', z, .735, .177)
            if j % 2 == 0:
                edge.rail('L_Ruifeng_Eave' if 3 <= side <= 12 else 'L_Balcony',
                          z+.124, .437, .212)
        edge.rail('L_Ruifeng_Eave', crown-.46, .345, .236)
        edge.rail('L_Ruifeng_Blue', crown+.376, .591, .296, depth=.318)
        edge.rail('L_Ruifeng_Blue', top-.287, .573, .279, depth=.312)
        edge.rib('M_Pewter', .126, service, crown, .224, .281)


def waterfront(tower, height, floors):
    """Low stepped shipping-centre frontages, on their individual contours."""
    base = 5.65
    base_storeys(tower, base)
    tower.part = 'terraces'
    pitch = (height-2.3-base) / (floors-1)
    tower.shell('G_Indigo', base, height)
    for edge in tower.edges():
        w = edge.width
        n = mullions(edge, base, height, 1.62, 'M_Bronze', .148)
        offices(edge, n, base, pitch, floors-1, .344, WARM)
        for j in range(1, floors):
            z = base + pitch*j
            edge.rail('M_Pewter', z-.093, .85, .46, depth=.495)
            edge.rail('L_Warm_Fin' if w > 16 and j % 3 else 'L_Balcony',
                      z+.045, .47, .495, depth=.083)
        edge.rail('M_Stone', height-.845, 1.683, .591, depth=.628)
        edge.rail('L_Pujiang_Wash', height-.338, .621, .618)
        for j in range(0, n, 5):
            edge.rib('M_Bronze', j*w/n+.249, base, height-1.81, .449, .654, .672)

