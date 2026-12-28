"""406 suspended ceiling, in room-local Y-up metres.

The entrance views (60.78 and 61.07 s) put the lights 1.5, 4.5 and 6.5
tiles from the left wall. The pitch is fitted to the modelled room width.
"""

from math import cos, sin, tau


_Y = 2.75
_WIDTH, _DEPTH = 5.4, 4.2
_COLS, _ROWS = 8, 6
_PITCH = _WIDTH / _COLS
_HALF = _PITCH / 2 - .010  # 14 mm tee with a 3 mm reveal either side
# The width leaves 150 mm of cut tile along the other axis. The lamp
# reflected at the bottom of the tablet puts most of it at the window.
_START = .110


def _trim(k, material, x, z, section, opening_shift=0):
    """Sweep a closed section (half-width, height from ceiling) around a square."""
    corners = ((-1, -1), (1, -1), (1, 1), (-1, 1))
    verts = []
    for index, (r, h) in enumerate(section):
        # The first two rings form the outside edge of the carrier plate.
        centre = z if index < 2 else z + opening_shift
        verts.extend((x + i * r, _Y + h, centre + j * r) for i, j in corners)
    faces = []
    for a in range(0, len(verts), 4):
        b = (a + 4) % len(verts)
        for i in range(4):
            j = (i + 1) % 4
            faces.append((a + i, a + j, b + j, b + i))
    k.mesh(material, verts, faces)


def _vent(k, frame, vane, well, x, z, supply, opening_shift=0):
    # Recess the dark plenum behind the blades so an oblique view has depth.
    _trim(k, frame, x, z, ((_HALF, .030), (_HALF, .001), (.208, .001),
                           (.199, -.004), (.195, -.004), (.195, .026)), opening_shift)
    z += opening_shift
    k.box(well, (x, _Y + .026, z), (.405, .009, .405))
    if supply:
        for angle in (0, tau / 4):
            k.box(well, (x, _Y + .018, z), (.401, .007, .009), rot=(0, angle, 0))
        # Four-way diffuser with folded, mitred lips and a removable centre.
        for r in (.185, .151, .117, .083):
            _trim(k, vane, x, z, ((r, .002), (r, -.002), (r - .004, -.002),
                                  (r - .028, .018), (r - .026, .021)))
        k.box(vane, (x, _Y + .009, z), (.100, .020, .100), bevel=.003)
    else:
        for i in range(-8, 9):
            k.box(vane, (x, _Y + .009, z + i * .022),
                  (.395, .023, .005), rot=(.53, 0, 0))
        for side in (-1, 1):
            k.box(well, (x + side * .100, _Y + .017, z), (.005, .012, .393))


def _detector(k, plastic, shadow, x, z):
    k.cyl(plastic, (x, _Y - .006, z), .059, .018, n=32, top=.062)
    k.cyl(plastic, (x, _Y - .020, z), .048, .012, n=32, top=.058)
    k.cyl(shadow, (x, _Y - .032, z), .042, .014, n=32)
    for i in range(18):
        angle = i * tau / 18
        k.box(plastic, (x + .043 * sin(angle), _Y - .032, z + .043 * cos(angle)),
              (.005, .015, .006), rot=(0, angle, 0))
    k.cyl(plastic, (x, _Y - .041, z), .042, .007, n=32, top=.048)
    k.cyl(plastic, (x, _Y - .046, z), .031, .005, n=32, top=.039)


def build(k):
    # The downward area light misses the ceiling above it. Approximate the
    # warm bounce visible in the walk-through, retaining a darker tee line.
    tile = k.mat('406 chalk ceiling panel', 0xF1E7DB, rough=.88, emit=.17)
    rail = k.mat('406 anodised ceiling tee', 0xBDBEBB, rough=.49, metal=.32, emit=.12)
    frame = k.mat('406 satin white trim', 0xE5E5DE, rough=.42, metal=.13, emit=.08)
    vane = k.mat('406 air diffuser blade', 0xC5C7C6, rough=.52, metal=.22)
    well = k.mat('406 ceiling reveal', 0x565A5B, rough=.82)
    # Keep reflected highlights below the bloom threshold of the live window.
    lens = k.mat('406 opal light panel', 0xFFFCF2, rough=.48, emit=3.0)
    plastic = k.mat('406 ivory detector', 0xE1DED5, rough=.61)

    # The recessed backing seals the narrow reveals between tiles and tees.
    k.box(well, (0, _Y + .035, _DEPTH / 2), (_WIDTH, .010, _DEPTH))
    grid_end = _START + _ROWS * _PITCH
    for col in range(1, _COLS):
        k.box(rail, (col * _PITCH - _WIDTH / 2, _Y + .015, (grid_end + _START) / 2),
              (.014, .032, grid_end - _START))
    for col in range(_COLS):
        x = (col + .5) * _PITCH - _WIDTH / 2
        for row in range(_ROWS):
            z = _START + (row + .5) * _PITCH
            if row:
                k.box(rail, (x, _Y + .015, _START + row * _PITCH), (_PITCH - .014, .032, .014))
            if col in (1, 4, 6) and row in (1, 4):
                r = _HALF
                _trim(k, frame, x, z, ((r, .030), (r, .001), (r - .003, -.002),
                                        (r - .013, -.002), (r - .018, .003), (r - .018, .030)))
                aperture = 2 * (r - .017)
                k.box(lens, (x, _Y + .017, z), (aperture, .026, aperture))
            elif col in (2, 7) and row in (1, 4):
                # The round pillar reaches z=.880. Keep the diffuser lip clear.
                offset = max(0, .880 + .222 - z) if col == 7 else 0
                _vent(k, frame, vane, well, x, z, supply=row == 1, opening_shift=offset)
                if (col, row) == (2, 1):
                    # At 1.57 and 61.07 s the marker spans about 5 pixels at 720p.
                    # Soft fill keeps its lower half from flashing pink where
                    # the one-sided area light crosses it at 2.715 m.
                    strip = k.mat('406 rose vent ribbon', 0x795F5D, rough=.84, emit=.90)
                    k.box(strip, (x - .012, _Y - .039, z - .185), (.038, .083, .0015),
                          rot=(.047, .08, -.063))
            else:
                k.box(tile, (x, _Y + .016, z), (2 * _HALF, .030, 2 * _HALF), bevel=.0015)

    # A continuous closure spans both the 90 mm glass head and 160 mm door head.
    head_start = grid_end - .018
    k.box(frame, (0, _Y + .013, (head_start + _DEPTH) / 2),
          (_WIDTH, .036, _DEPTH - head_start))
    # The glazing stop ends 6 mm below the ceiling. Return the edge over
    # the stop and close the full height of the cavity behind the reveals.
    sill = _START + .018
    k.box(frame, (0, _Y + .010, sill / 2), (_WIDTH, .042, sill))
    for side in (-1, 1):
        k.box(frame, (side * (_WIDTH / 2 - .010), _Y + .013, (head_start + sill) / 2),
              (.020, .036, head_start - sill))
    _detector(k, plastic, well, -.5 * _PITCH, _START + 3.5 * _PITCH)
    k.cyl(frame, (-2.5 * _PITCH, _Y - .001, _START + .5 * _PITCH), .043, .006, n=24, top=.047)
