"""X5 placements in Three.js metres, before the campus world offset.

Coordinates were estimated from the walkthrough with the long table as a
reference. Keep the near and far cabinet jambs in one frame. The recesses
start behind the end of the cooler bank, so their origin includes the return
at the last jamb. Their interior depth is modelled in x5_nooks.
"""

import json
from math import cos, radians, sin
from pathlib import Path

PLAN = json.loads((Path(__file__).resolve().parents[3] /
                   'core/packages/client/app/[lang]/space/space-company-plan.json').read_text())


def _placement(angle, origin, target):
    """Precompute a flat rotation and translation from one measured point."""
    a = radians(angle)
    c, s = cos(a), sin(a)
    x, z = origin
    return a, c, s, target[0] - c * x - s * z, target[1] + s * x - c * z


_EAST_YAW = -17
_JAMB = 4.435, 8.402
_AISLE = 5.40, 9.58
_OFFICE = _placement(0, (0, 0), (-.88, -1.90))
_EAST = _placement(_EAST_YAW, _JAMB, _AISLE)
_RECESS = _placement(_EAST_YAW, (_JAMB[0] - .58, _JAMB[1]), _AISLE)
_WEST = _placement(2.5, (-5.60, 21.80), (-4.22, 21.80))
_REAR = _placement(_EAST_YAW, (0, 0), (-1.23, 22.85))
_PARTS = {
    **dict.fromkeys(('window', 'desks', 'devices', 'chairs', 'office_ceiling',
                     'office_entry', 'office_shell', 'office_roof'), _OFFICE),
    'pantry': _EAST,
    'pantry_rail': _EAST,
    'coolers': _EAST,
    'nooks': _RECESS,
    'gallery': _WEST,
    'pods': _WEST,
    'rear': _REAR,
}


def scale(part):
    """The east millwork shares one scale, fixed on the first cabinet jamb.

    Measured against the 407 doorway and the table from both directions.
    The hanging track and the structural ceiling are independent.
    """
    return .95 if part in ('pantry', 'coolers', 'nooks') else 1.


def yaw(part):
    """Additional right-handed Y rotation for local normals and mirrors."""
    placement = _PARTS.get(part)
    return placement[0] if placement else 0.


def transform(part, x, y, z):
    """Place a local vertex, blocker corner or reflection centre exactly once."""
    placement = _PARTS.get(part)
    if placement is None:
        return x, y, z
    _, c, s, tx, tz = placement
    u, v = c * x + s * z + tx, -s * x + c * z + tz
    f = scale(part)
    if f == 1:
        return u, y, v
    return _AISLE[0] + (u - _AISLE[0]) * f, y * f, _AISLE[1] + (v - _AISLE[1]) * f
