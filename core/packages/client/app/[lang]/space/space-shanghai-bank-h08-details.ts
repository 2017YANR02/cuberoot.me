import { ExtrudeGeometry, Shape, Vector2 } from 'three';
import { Font } from 'three/addons/loaders/FontLoader.js';
import {
  between, block, front, length, onFace, panel, planPoint, wordmark, type Face, type Point,
} from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

const way = 524011532;

// A vertical Members.strut uses world X for its cross-section. Fold the
// channel on the oblique facade grid so the ties butt against a flat side.
function upright(m: Members, f: Face, x: number, low: number, high: number, d: number, w: number) {
  const ring = (y: number) => [
    f(x - w, y, d + w), f(x + w, y, d + w), f(x + w, y, d - w), f(x - w, y, d - w),
  ];
  const a = ring(low), b = ring(high);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    m.quad(a[i], a[j], b[j], b[i]);
  }
}

// DDB's section and the built facade show a deep, dark reveal above the
// point-fixed glazing. Keep the original five galleries and all their lights.
// https://www.credaward.com/project/招商局集团上海中心/
// https://www.pdzsjzx.cn/
function gardenHead(a: Point, b: Point, c: Point, trim: Members, silver: Members) {
  const north = front(a, b), east = front(b, c);
  const n = length(a, b) / 2, e = length(b, c) / 2;
  const normal = (f: Face): Point => {
    const p = f(0, 0, 1), q = f(0, 0);
    return [p[0] - q[0], p[2] - q[2]];
  };
  const u = normal(north), v = normal(east);
  // The OSM corner is oblique. Mitre both edges at each fold depth.
  const scale = 1 / (1 + u[0] * v[0] + u[1] * v[1]);
  const bend = (y: number, z: number): Vec3 => [
    b[0] + (u[0] + v[0]) * z * scale, y, b[1] + (u[1] + v[1]) * z * scale,
  ];
  const profile = [
    [28.645, -.68], [28.645, -.093], [28.716, -.031], [28.873, -.031],
    [28.911, -.505], [30.263, -.505], [30.302, -.088], [30.415, -.088],
    [30.415, -.68], [28.645, -.68],
  ].map(([y, z]) => [east(.052 - e, y, z), bend(y, z), north(n - .292, y, z)]);
  for (let j = 1; j < profile.length; j++) {
    const p = profile[j - 1], q = profile[j];
    for (let i = 0; i < 2; i++) trim.quad(p[i], p[i + 1], q[i + 1], q[i]);
  }
  for (const corners of [[0, 1, 2, 3, 4], [0, 4, 5, 8], [5, 6, 7, 8]]) {
    const [p, ...others] = corners.map(i => profile[i]);
    for (let i = 1; i < others.length; i++) {
      trim.triangle(p[0], others[i - 1][0], others[i][0]);
      trim.triangle(p[2], others[i][2], others[i - 1][2]);
    }
  }

  // Secondary ties are one half-bay away from the heavy existing clamps.
  // Terminate them on the rear face of each horizontal channel.
  function hangers(f: Face, half: number) {
    for (const i of [-3, -1, 1, 3]) {
      const x = i * half / 4;
      upright(silver, f, x, 6.8, 28.645, -.476, .019);
      for (let j = 1; j <= 10; j++) {
        const y = 6.8 + j * 2.18;
        silver.strut(f(x, y, -.457), f(x, y, -.168), .035);
      }
    }
  }
  hangers(north, n);
  hangers(east, e);
}

// In the bundled face the horizontal stroke of 局 starts inside the
// upright at x=293. Trim just this channel letter before extrusion.
function canopyFont(font: Font) {
  const { 招, 商, 局 } = font.data.glyphs;
  const { ha, x_min, x_max, o } = 局;
  if (!o?.includes('m 233 526 l 233 618')) return font;
  const glyphs = { 招, 商, 局: { ha, x_min, x_max, o: o.replace(/\b233 (526|618)\b/g, '296 $1') } };
  return new Font({ ...font.data, glyphs });
}

// The three gold characters and round emblem belong on the courtyard
// canopy. The high street-side logo is only visible in the design images.
function emblem(f: Face, x: number, gold: Members, g: ReturnType<typeof block>['g']) {
  const y = 6.194, z = 5.217;
  const point = (i: number, r: number, d: number) => {
    const angle = .092 + (2 * Math.PI - .224) * i / 28;
    return f(x + r * Math.cos(angle), y + r * Math.sin(angle), z + d);
  };
  function section(i: number) {
    return [point(i, .625, .08), point(i, .545, .08), point(i, .545, 0), point(i, .625, 0)];
  }
  let p = section(0);
  gold.quad(p[0], p[1], p[2], p[3]);
  for (let i = 1; i <= 28; i++) {
    const q = section(i);
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      gold.quad(p[j], q[j], q[k], p[k]);
    }
    p = q;
  }
  gold.quad(p[3], p[2], p[1], p[0]);
  const peaks = new Shape([
    [-.417, -.025], [-.164, .352], [0, .125], [.164, .352], [.417, -.025],
    [.251, -.264], [.164, -.124], [0, -.363], [-.164, -.124], [-.251, -.264],
  ].map(([a, b]) => new Vector2(a, b)));
  onFace(g, f, new ExtrudeGeometry(peaks, { bevelEnabled: false, depth: .08 }).translate(x, y, z), gold.material);
}

export const expoMerchantsDetails: ShanghaiSite = {
  key: 'expoMerchantsDetails',
  ways: [],
  requires: [way],
  build(lots, material, font) {
    const { g, outline, finish, group } = block('China Merchants courtyard', [-1681, 7725], lots, material);
    const [nw, ne, se, sw, elbow, west] = outline(way);
    const trim = new Members(g, finish('Graphite folds', 0x303d44, .5, .34, .047));
    const silver = new Members(g, finish('Satin stainless', 0x98a8ae, .56, .33, .107));
    const gold = new Members(g, finish('Brushed brass letters', 0xe2b673, .63, .32, .39));
    const glass = new Members(g, architecturalGlass(finish('Canopy upstand', 0x9fc6cc, .23, .14, .001)));
    gardenHead(between(ne, nw, 8 / 34), ne, between(ne, se, 15.7 / length(ne, se)), trim, silver);

    const foot = planPoint(front(se, sw), -length(se, sw) / 2 - 11.2, 6);
    const shoulder = between(elbow, west, 11.2 / length(elbow, west));
    const entry = front(foot, shoulder), u = -length(foot, shoulder) / 12;
    // The existing canopy ends at z=5.056. Set the folded fascia off
    // that beam, leaving the tie rods and the two glass door mouths free.
    const rail = (m: Members, y: number, d: number, h: number, t: number) =>
      panel(g, entry, [12.984, h, t], [u, y, d], m.material);
    rail(silver, 5.455, 5.137, .106, .15);
    rail(trim, 5.819, 5.098, .614, .072);
    rail(trim, 6.185, 5.116, .11, .2);
    rail(silver, 6.824, 5.096, .048, .106);
    for (let j = -4; j <= 4; j++) {
      const x = u + 1.59 * j;
      upright(trim, entry, x, 6.24, 6.8, 5.061, .028);
      if (j === 4) break;
      glass.quad(entry(x, 6.24, 5.092), entry(x + 1.59, 6.24, 5.092),
        entry(x + 1.59, 6.8, 5.092), entry(x, 6.8, 5.092));
    }
    emblem(entry, u - 2.35, gold, g);
    wordmark(g, entry, canopyFont(font), '招商局', [u + .84, 6.194, 5.217], 4.48, 1.06, gold.material,
      { depth: .08, weight: 0, spacing: .18, curveSegments: 2 });
    for (const m of [trim, silver, gold, glass]) m.flush();
    return group();
  },
};
