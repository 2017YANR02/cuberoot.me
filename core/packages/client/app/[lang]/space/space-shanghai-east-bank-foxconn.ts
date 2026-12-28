import { block, front, panel, type Face, type Plan, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import folds from './space-shanghai-north-folds.json';
import { Members } from './space-shanghai-tower-members';

// KRIS YAO | ARTECH describes adjustable blinds inside the ventilated facade.
// https://krisyaoartech.com/zh-tw/projects/corporate/Foxconn-Headquarters-Shanghai
// Static snapshot. Blade pitch, tilt and the extent of each drop are estimates.
const drops = [0, 16, 0, 0, 0, 8, 21, 0, 0, 0, 0, 12, 0, 0, 0, 0, 0];
const bay = 1.4;

// A shallow folded section keeps both faces visible when looking up from
// the street. The crease gives a narrow highlight without a second skin.
function blind(g: CityGeometry, blades: Members, guides: Members, face: Face, u: number, ceiling: number,
  count: number, angle: number, topFloor: boolean) {
  const half = bay * 1.5 - .043;
  const depth = -.30, head = ceiling - .153, bottom = head - .116 - count * .084;
  const rise = .052 * Math.sin(angle), projection = .052 * Math.cos(angle);
  // The last office has no overhanging slab edge. Extend only the head box
  // upwards for the same 4 mm engagement with the underside of the crown.
  const extension = topFloor ? .084 : 0;
  panel(g, face, [3 * bay - .05, .146 + extension, .132], [u, head + extension / 2, depth], guides.material);
  panel(g, face, [3 * bay - .077, .051, .064], [u, bottom, depth], guides.material);
  const end = (x: number, y: number) => [
    face(x, y - rise, depth + projection),
    face(x, y + .009, depth),
    face(x, y + rise, depth - projection),
  ];
  for (let i = 0; i < count; i++) {
    const y = head - .137 - i * .084;
    const a = end(u - half, y), b = end(u + half, y);
    for (let j = 0; j < 3; j++) {
      const next = (j + 1) % 3;
      blades.quad(a[j], b[j], b[next], a[next]);
    }
    blades.triangle(a[0], a[1], a[2]);
    blades.triangle(b[2], b[1], b[0]);
  }
  for (const side of [-1, 1]) {
    const x = u + side * (half - .23);
    guides.strut(face(x, head, depth), face(x, bottom, depth), .014);
  }
}

export const foxconnFacade: ShanghaiSite = {
  key: 'foxconnCavityBlinds',
  ways: [],
  requires: folds.foxconn.ways,
  build(lots, material) {
    const { anchor, parts } = folds.foxconn;
    const { g, finish, group } = block('Foxconn Shanghai cavity blinds', anchor as Point, lots, material);
    const blades = new Members(g, finish('satin aluminium', 0xacb8bc, .44, .38, .045));
    const guides = new Members(g, finish('head boxes and guides', 0x53616a, .45, .42, .022));
    const offices = parts.filter(p => p.kind === 'tower');
    // Match foxconnInner's straight window wall (450 mm behind nominal).
    // The outer V folds come as close as 150 mm. Keep the two end panes
    // and the four-pane central recess free of fittings on each elevation.
    const corners = offices[0].base.filter((_, i) => i % 33 === 0) as Plan;
    for (const [side, a] of corners.entries()) {
      const face = front(corners[(side + 1) % 4], a);
      const tilt = [.67, .53, .29, .44][side];
      for (const [level, floor] of offices.entries()) {
        for (let j = 0; j < 8; j++) {
          const count = drops[(level * 7 + side * 9 + j) % drops.length];
          if (!count) continue;
          const u = (j < 4 ? -13.5 : 4.5) * bay + (j % 4) * 3 * bay;
          blind(g, blades, guides, face, u, floor.y[1], count, tilt, level === offices.length - 1);
        }
      }
    }
    blades.flush();
    guides.flush();
    return group();
  },
};
