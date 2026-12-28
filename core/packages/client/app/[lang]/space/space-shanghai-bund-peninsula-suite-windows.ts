import * as THREE from 'three';
import { length, type Point } from './space-shanghai-block';
import { storey } from './space-bund-peninsula-front';
import { both, pi, type Suite, type Mat } from './space-shanghai-bund-peninsula-suite-kit';
import { centreRatio, doorHeight, thresholdRise, double, single, type Light, type WindowWall } from './space-shanghai-bund-peninsula-suite-openings';

// The curtain rail carries a deep folded damask in front of the narrow
// sheer track. Draw both clear of the centre light and French doors.
function drape(k: Suite, x: number, h: number, direction: number, narrow: boolean) {
  const { m, add, box, disc } = k;
  const width = narrow ? .265 : .398;
  const tie = 1.16;
  function folds(mat: Mat, w: number, back: number, offset: number, pleats: number) {
    const sheet = new THREE.PlaneGeometry(1, 1, pleats * 5, 5);
    const p = sheet.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + .5, v = p.getY(i) + .5;
      const y = .043 + v * (h - .166);
      const pull = Math.exp(-(((y - tie) / (.175 * h)) ** 2));
      const wave = 2 * pi * pleats * u + .26 * (1 - v) * Math.sin(15 * u);
      const scale = 1.12 - .27 * pull - .121 * v;
      const hem = .014 * Math.sin(wave - .6) * (1 - v);
      p.setXYZ(i,
        direction * (x + offset + .055 * pull) + w * (u - .5) * scale,
        y + hem,
        back + (.052 * Math.cos(wave) + .012 * Math.sin(wave * 2)) * (1 - .36 * pull) + .029 * (1 - pull));
    }
    sheet.computeVertexNormals();
    add(mat, sheet);
  }
  folds(m.veil, width * .71, .427, -width * .57, 3);
  folds(m.flax, width, .568, 0, 4);
  const cx = direction * (x + .049);
  disc(m.bronze, cx, tie, .552, width * .51, .083, .103, 1.04, 10);
  for (const s of both) disc(m.brass, cx, tie + s * .037, .552, width * .539, .009, .106, 1, 10);
  box(m.brass, cx - direction * .03, tie - .139, .661, .013, .23, .014);
  disc(m.brass, cx - direction * .03, tie - .291, .661, .033, .129, .032, .54, 8);
}

function casement(k: Suite, bay: Light) {
  const { m, box, pane, frame, rod } = k;
  const w = bay.width;
  const tall = w > 2.35, sill = tall ? .11 : .49, head = storey - (tall ? .45 : .68);
  const masonry = (start: number, end: number) => {
    box(m.ivory, 0, (start + end) / 2, .166, w, end - start, .301, 0, .55);
  };
  masonry(-.016, sill);
  if (bay.top) masonry(head, sill + storey);
  masonry(bay.top ? head + storey : head, bay.top ? double : single);
  const span = w - .184;
  for (let i = 0; i < (bay.top ? 2 : 1); i++) {
    const lo = sill + i * storey, hi = head + i * storey, mid = (lo + hi) * .5;
    const open = bay.french && i === 0;
    // The original external splay ends at 199 mm. Return the jambs to the
    // plaster line and give each flat exterior mullion an actual rear face.
    for (const s of both) {
      box(m.bronze, s * (w / 2 - .046), mid, .225, .092, hi - lo, .049);
      box(m.macassar, s * (w / 2 - .034), mid, .269, .068, hi - lo, .132);
      box(m.brass, s * (w / 2 - .069), mid, .313, .009, hi - lo, .032);
    }
    box(m.bronze, 0, hi - .046, .225, span, .092, .049);
    box(m.macassar, 0, hi - .037, .27, w - .126, .074, .123);
    const gap = open ? span * centreRatio : 0;
    const bottom = lo + (open ? thresholdRise : .092), top = hi - .092;
    if (open) {
      box(m.brass, 0, bottom - thresholdRise * .5, .271, w - .188, thresholdRise, .144);
      box(m.nero, 0, .053, .416, w - .2, .106, .182);
    } else {
      box(m.bronze, 0, lo + .046, .225, span, .092, .049);
      box(m.nero, 0, lo + .042, .283, w + .044, .086, .17);
    }
    const bar = w > 3 ? 2 : w > 2.25 ? 1 : 0;
    if (!open) {
      if (w >= 1.37) box(m.macassar, 0, bottom + (tall ? .952 : .74), .241, span, .061, .079);
    } else {
      const lintel = doorHeight;
      for (const s of both) {
        const fixed = (span - gap) * .5, x = s * (gap + fixed) * .5;
        box(m.macassar, x, 1.154, .241, fixed, .059, .079);
        frame(s * (gap / 2 - .037), .228, -s * 1.426, () => {
          const cx = -s * (gap * .25 - .045), door = gap * .5 - .09;
          pane(cx, (lintel + bottom) * .5, 0, door, lintel - bottom);
          k.border(m.macassar, cx, (lintel + bottom) * .5, 0, door, lintel - bottom, .064, .081);
          box(m.bronze, cx, 1.143, 0, door - .1, .061, .069);
          const handle = cx - s * (door * .5 - .096);
          for (const t of both) {
            box(m.brass, handle, 1.081 + t * .15, -.061, .021, .023, .07);
          }
          rod(m.brass, [handle, .908, -.099], [handle, 1.258, -.099], .022);
        });
      }
      box(m.macassar, 0, lintel, .242, gap, .067, .079);
    }
    for (let b = 0; b < bar; b++) {
      const x = (bar === 2 ? (b ? .269 : -.269) : 0) * span;
      box(m.macassar, x, (bottom + top) / 2, .242, .072, top - bottom, .079);
      box(m.bronze, x, (bottom + top) / 2, .282, .051, top - bottom, .019);
    }
  }
}

export function windows(k: Suite, walls: WindowWall[]) {
  const { m, span, box, frame } = k;
  m.veil.side = m.flax.side = THREE.DoubleSide;
  // A concave corner leaves a wedge between the two plaster backs. Close
  // only those two wedges, keeping the OSM corner as the exterior vertex.
  for (const i of [7, 10]) {
    const { a, b } = walls.find(w => w.edge === i)!;
    const { b: c } = walls.find(w => w.edge === i - 1)!;
    const inset = (u: Point, v: Point): Point => [
      -.319 * (v[1] - u[1]) / length(u, v), .319 * (v[0] - u[0]) / length(u, v),
    ];
    const [u, v] = inset(a, b), [s, t] = inset(b, c), [x, z] = b;
    k.slab(m.ivory, [b, [x + u, z + v], [x + u + s, z + v + t], [x + s, z + t]], -.005, (i === 7 ? single : double) + .01);
  }
  for (const { a, b, lights, edge } of walls) {
    span(a, b, w => {
      let left = -w * .5;
      const high = [8, 9, 10, 11].includes(edge) ? double : single;
      function pier(end: number) {
        if (end - left < .002) return;
        const x = (end + left) / 2, width = end - left;
        box(m.ivory, x, .5 * high, .161, width, high, .317, 0, .83);
        box(m.macassar, x, .064, .33, width, .128, .043);
        box(m.brass, x, .137, .338, width, .012, .032);
      }
      for (const bay of lights) {
        pier(bay.centre - bay.width * .5);
        frame(bay.centre, 0, 0, () => {
          casement(k, bay);
          const bathroom = edge === 7 || (edge === 8 && bay.centre > 3);
          const kitchen = edge === 11 && !bay.top;
          const h = bay.top ? double : single;
          if (bathroom || kitchen) {
            // Raised Roman blinds leave a direct view downriver above the tub.
            for (let i = 0; i < 4; i++) {
              box(m.veil, 0, h - .431 + i * .068, .366 + i * .021, bay.width + .087, .086, .063);
            }
            box(m.brass, 0, h - .46, .388, bay.width + .126, .022, .04);
          } else {
            const w = bay.width;
            box(m.macassar, 0, h - .078, .481, w + .649, .161, .369);
            box(m.brass, 0, h - .138, .67, w + .69, .027, .017);
            for (const s of both) drape(k, w * .5 + .029, h, s, w < 1.74);
          }
        });
        left = bay.centre + bay.width * .5;
      }
      pier(w * .5);
    });
    if (lights.some(bay => Math.abs(bay.centre) + bay.width / 2 > length(a, b) / 2))
      throw new Error('A Peninsula casement extends past the adjoining wall');
  }
}
