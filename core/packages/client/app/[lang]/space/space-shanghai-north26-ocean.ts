import { front, offsetPoint, type Face } from './space-shanghai-block';
import { base, bends, faces, oceanKit, pitch, segments, shaft, shaftR, signs, step, type Ocean } from './space-shanghai-bund-ocean-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// Ocean Plaza, 378 East Daming Road. Keep the original fluted shaft,
// rounded glass, paired flat windows and stepped aluminium screens.
// https://m.chinahongrun.com/index.php?a=show&c=index&catid=76&id=6114&m=content
// https://commons.wikimedia.org/wiki/File:20191114_Hongkou_District-5.jpg
// https://m.thepaper.cn/newsDetail_forward_9047068

// Return a folded lip into the existing spandrel or blade. The stone
// jambs hide the outer ends. Cap the exposed ends by the centre mullion.
function lip({ m }: Ocean, f: Face, x0: number, x1: number, y: number, d: number, cap?: 'left' | 'right') {
  const at = (x: number) => [
    f(x, y, d), f(x, y - .038, d + .119),
    f(x, y - .064, d + .119), f(x, y - .044, d),
  ] as const;
  const l = at(x0), r = at(x1);
  m.silver.quad(l[1], r[1], r[0], l[0]);
  m.sash.quad(l[2], r[2], r[1], l[1]);
  m.dark.quad(l[3], r[3], r[2], l[2]);
  if (cap === 'left') m.sash.quad(l[3], l[2], l[1], l[0]);
  if (cap === 'right') m.sash.quad(...r);
}

function shoulders(site: Ocean) {
  const { m, part } = site;
  // The north porch already owns its granite joints, sills and anchors.
  // Unit widths follow squareCorners in the original construction.
  for (const { face, half, gap, sides } of faces.slice(1)) {
    const bay = (half - gap) / 2;
    for (const side of sides) for (const j of [0, 1]) {
      const u = side * (gap + (j + .5) * bay);
      const inner = gap + j * bay + (j ? .39 : .475);
      const outer = gap + (j + 1) * bay - (j ? .486 : .39);
      const l = side > 0 ? inner : -outer, r = side > 0 ? outer : -inner;
      for (let n = 0; n < 15; n++) {
        if (n === 13) continue; // Full-depth 17F clear office frontage.
        const y = base + pitch * n + .549;
        lip(site, face, l, u - .114, y, -.067, 'right');
        lip(site, face, u + .114, r, y, -.067, 'left');
      }
      const low = step - 5.96, high = step - .68;
      for (let i = 0; i < 16; i++) {
        const y = low + (high - low) * (i + .42) / 16;
        lip(site, face, l, r, y - .019, .198);
      }
      part(m.sash, face, u, (high + low) / 2, .219, .089, high - low, .276);
      part(m.silver, face, u, (high + low) / 2, .36, .052, high - low, .017);
    }
  }
}

type Bow = 1 | 2;

// At the first and last chord a stone pier masks part of the window.
// Intersect each return with the jamb in its own coordinate frame,
// allowing 16 mm of embedment. The granite plinth is wider than the pier.
function cut(j: Bow, first: boolean, f: Face, d: number, ground: boolean) {
  const onShaft = j === 1 ? !first : first;
  const wall = faces[j + 1];
  const frame = onShaft ? shaft : wall.face;
  const target = (j === 1 ? 1 : -1) * (onShaft
    ? shaftR + .3155 - .016
    : wall.gap - (ground ? .69 : .484) + .016);
  const [x, , z] = frame(0, 0), [a, , b] = frame(1, 0);
  const project = (u: number) => {
    const [px, , pz] = f(u, 0, d);
    return (px - x) * (a - x) + (pz - z) * (b - z);
  };
  const origin = project(0);
  return (target - origin) / (project(1) - origin);
}

function sill({ m }: Ocean, j: Bow) {
  const arc = bends[j];
  // The 135 mm granite sill and the steel cap share a continuous seam
  // through each bow. Turn the free edge down in front of the stone.
  const sections = arc.map((_, i) => {
    const at = (depth: number, y: number): Vec3 => {
      if (!i || i === arc.length - 1) {
        const n = i ? i - 1 : 0;
        const f = front(arc[n], arc[n + 1]);
        return f(cut(j, !i, f, depth, true), y, depth);
      }
      const [x, z] = offsetPoint(arc, i, -depth);
      return [x, y, z];
    };
    return [at(-.008, .552), at(.179, .509), at(.179, .445), at(.124, .469)] as const;
  });
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1], b = sections[i];
    m.silver.quad(a[0], b[0], b[1], a[1]);
    m.sash.quad(a[1], b[1], b[2], a[2]);
    m.dark.quad(a[2], b[2], b[3], a[3]);
  }
}

function ventStays({ m, part }: Ocean, j: Bow) {
  // Reuse glazing's actual open vents. The fixed jambs are 192 mm
  // behind the bottom rail. Link dimensions are inferred from that gap.
  segments(bends[j], (f, w, i) => {
    const col = 132 + 30 * j + i;
    if (col % 3) return;
    const half = w * .361;
    const last = i === bends[j].length - 2;
    const l = last ? cut(j, false, f, .016, false) : -half;
    const r = i === 0 ? cut(j, true, f, .016, false) : half;
    const left = last ? cut(j, false, f, .225, false) : -half - .0285;
    const right = i === 0 ? cut(j, true, f, .225, false) : half + .0285;
    for (let n = 0; n < 17; n++) {
      if (n === 13 || (n * 7 + col) % 9 > 1) continue;
      const y = base + n * pitch + 1.1;
      for (const side of signs) {
        const x = side * half;
        if (x < l || x > r) continue;
        const closed = (h: number, offset = 0) => f(x + offset, y + h, .016);
        const tilted = (h: number, offset: number) => f(x + offset, y + h, .219 - h * .192 / 1.312);
        m.dark.strut(closed(-.025), closed(1.312), .04);
        // Offset the two arms across the jamb. Their projected centre
        // lines meet 320 mm above the sill and 75 mm off the glazing.
        const offset = side * .014;
        m.sash.strut(closed(.094, offset), tilted(.56, offset), .029);
        m.silver.strut(tilted(.157, -offset), closed(.398, -offset), .02);
        part(m.silver, f, x, y + .32, .075, .061, .037, .037);
        part(m.sash, f, x, y + 1.312, .027, .086, .069, .072);
      }
      m.dark.strut(f(l, y - .009, .016), f(r, y - .009, .016), .04);
      part(m.sash, f, (left + right) / 2, y - .032, .225, right - left, .036, .07);
    }
  });
}

export const ocean26: ShanghaiSite = {
  key: 'north26Ocean', ways: [], requires: [446937832],
  build(lots, material, font) {
    const site = oceanKit(lots, material, font);
    site.m.silver.material.name = 'Ocean Plaza | folded aluminium';
    site.m.sash.material.name = 'Ocean Plaza | louvre returns and window stays';
    site.m.dark.material.name = 'Ocean Plaza | seals and rebates';
    shoulders(site);
    for (const j of [1, 2] as const) {
      sill(site, j);
      ventStays(site, j);
    }
    const group = site.group();
    group.name = 'Ocean Plaza | river facade fittings';
    return group;
  },
};
