import * as THREE from 'three';
import { front, type Plan, type Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { pi, shoulder, signs, type Kit } from './space-shanghai-bund-centre-kit';
import type { Vec3 } from './space-state';

// BCI's axial night view shows sixteen illuminated tips on the cardinal
// axes and sixteen closed scallops halfway between the open fans.
const count = 16, step = 2 * pi / count;
const base = 184.32, seat = 170.28;
const at = (a: number, r: number, y: number): Vec3 => [r * Math.sin(a), y, r * Math.cos(a)];
const point = (a: number, r: number): Point => [r * Math.sin(a), r * Math.cos(a)];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function terraces(k: Kit) {
  const { m, slab, rect, sheet } = k;
  const octagon = (r: number): Plan => Array.from({length: 8}, (_, i) => point((2 * i - 1) * step, r));
  const ring = octagon(19.98);
  slab(m.facade, octagon(20.19), seat - 1.06, .92);
  slab(m.steel, octagon(20.12), seat - .14, .14);
  for (let i = 0; i < 8; i++) {
    const f = front(ring[(i + 1) % 8], ring[i]);
    const r = Math.sin(step) * 19.98;
    m.steel.strut(f(-r - .25, seat - .56, .36), f(r + .25, seat - .56, .36), .563, 8);
    const ledge = seat - 4.43;
    const division = i % 2 ? [0] : [-3.1, 3.1];
    const spans = i % 2 ? [2, 2] : [1, 3, 1];
    sheet(m.vision, f, -r, r, shoulder, seat - .9, -.28, i * 17, 39, 6, 5);
    for (const s of signs) {
      rect(m.facade, f, s * (r - .885), (shoulder + seat - 1) / 2, -.091, 1.79, seat - shoulder - 1, 1.21);
      const u = s * (r - 1.92);
      m.warm.strut(f(u, shoulder + .24, .063), f(u, shoulder + 3.32, .063), .098);
      const c = s * (r - .89);
      m.flood.quad(f(c + .32, shoulder + .27, .55), f(c + .76, ledge - 1, .55),
        f(c - .76, ledge - 1, .55), f(c - .32, shoulder + .27, .55));
    }
    for (const u of division) rect(m.facade, f, u, (shoulder + ledge) / 2, -.06, 1.23, ledge - shoulder, .97);
    rect(m.facade, f, 0, ledge, -.05, 2 * r - 3.53, 1.26, 1.06);
    rect(m.facade, f, 0, ledge + 2.05, .05, 1.03, 2.97, .98);
    const edges = [-r + 1.756, ...division, r - 1.756];
    for (const [j, n] of spans.entries()) {
      for (let t = 1; t < n; t++) {
        const x = lerp(edges[j], edges[j + 1], t / n);
        m.steel.strut(f(x, shoulder, -.215), f(x, ledge, -.215), .097);
      }
    }
    for (let p = 1; p <= 5; p++) {
      const y = shoulder + (ledge - shoulder) * p / 6;
      m.steel.strut(f(-r + 1.76, y, -.226), f(r - 1.76, y, -.226), .105);
    }
    // The upper courses step down onto eight independent projecting
    // shoulders and four shallower central spurs around the octagon.
    if (i % 2 === 0) {
      for (const s of signs) {
        const x = s * 10.51, y = shoulder + 10.54;
        rect(m.facade, f, x, (shoulder + y) / 2, 4.27, 6.72, y - shoulder, 8.55);
        rect(m.reveal, f, x, y + .08, 4.27, 6.46, .16, 8.33);
        rect(m.sash, f, x, y - 3.32, 8.558, 3.59, 4.09, .053);
        sheet(m.vision, f, x - 1.69, x + 1.69, y - 5.27, y - 1.37, 8.61, 20 + i + s, 42, 3, 2);
        for (const q of signs) {
          m.steel.strut(f(x + q * .59, y - 5.3, 8.64), f(x + q * .59, y - 1.33, 8.64), .073);
          rect(m.warm, f, x + q * 2.61, shoulder + 1.03, 8.586, .106, 1.81, .087);
          rect(m.sash, f, x + q * 2.13, y + .29, 7.03, .63, .29, .64);
          const u = x + q * 2.528;
          sheet(m.flood, f, u - .759, u + .759, shoulder + .27, y - .029, 8.584);
        }
      }
      const centre = shoulder + 5.24;
      rect(m.facade, f, 0, (shoulder + centre) / 2, 4.061, 8.43, centre - shoulder, 8.72);
      rect(m.steel, f, 0, centre + .049, 4.03, 8.15, .1, 8.52);
      sheet(m.vision, f, -2.89, 2.89, shoulder + .31, centre - 1.23, 8.45, i * 4, 41, 3, 1);
      for (const s of signs) rect(m.facade, f, s * .974, shoulder + 2.09, 8.481, .405, 3.96, .154);
    }
  }
}

function lantern(k: Kit) {
  const { m, g, drum } = k;
  const torus = (mat: Members, y: number, r: number, thickness: number) => {
    g.add(new THREE.TorusGeometry(r, thickness, 6, 64).rotateX(pi / 2), mat.material, [0, y, 0]);
  };
  drum(m.sash, 0, seat + 6.44, 0, 15.22, 12.92, 15.22, 64);
  drum(m.facade, 0, seat + 3.61, 0, 15.98, .87, 15.98, 64);
  drum(m.facade, 0, base - 1.64, 0, 16.05, 1.93, 16.05, 64);
  drum(m.silver, 0, base - .476, 0, 16.96, .969, 16.96, 64);
  torus(m.warm, seat + .14, 16.72, .101);
  torus(m.warm, base - .99, 16.71, .113);
  torus(m.steel, base + .135, 16.36, .096);
  for (let i = 0; i < count; i++) {
    const a = i * step;
    const [x, z] = point(a, 16.28);
    m.silver.strut([x, seat, z], [x, base - .8, z], 1.092, 10);
    const [cx, cz] = point(a + step / 2, 15.83);
    m.facade.strut([cx, seat + 3.9, cz], [cx, base - 2.57, cz], .71, 8);
    for (const y of [seat + 1.7, seat + 3.43, seat + 5.56, seat + 7.57, base - 4.52, base - 2.35]) {
      m.steel.strut([x, y - .036, z], [x, y + .036, z], 1.129, 10);
    }
    for (const s of signs) {
      const r = 16.768;
      m.warm.strut(at(a + s * .008, r, seat), at(a + s * .008, r, base - .94), .125);
      const b = a + s * .062;
      m.sash.strut(at(b, 16.48, base), at(b - s * .008, 16.39, base + .37), .26);
      m.warm.strut(at(b - s * .008, 16.39, base + .37), at(b - s * .01, 16.38, base + .46), .201);
    }
    for (let j = 0; j < 4; j++) {
      const b = a + j * step / 4, end = b + step / 4;
      for (const [y, top] of [[seat + .05, seat + 3.18], [seat + 4.03, base - 2.58]]) {
        m.vision.quad(at(end, 15.725, y), at(end, 15.725, top), at(b, 15.725, top), at(b, 15.725, y),
          4 * i + j, 44, 4 * i + j + .977, 44.98);
        m.wash.quad(at(end, 15.755, y), at(end, 15.755, y + .61), at(b, 15.755, y + .61), at(b, 15.755, y));
        m.flood.quad(at(end, 15.75, y + .61), at(end, 15.75, top), at(b, 15.75, top), at(b, 15.75, y + .61));
        if (j % 2) m.steel.strut(at(b, 15.768, y), at(b, 15.768, top), .082);
      }
    }
  }
  // The dark enclosure and four fan wells remain visible between blades
  // from above. Keep the service walk clear of the projecting flower.
  k.box(m.sash, 0, base + .52, 0, 17.26, 1.13, 19.15);
  for (const s of signs) {
    k.box(m.steel, 0, base + 1.14, s * 9.49, 17.29, .26, .17);
    k.box(m.steel, s * 8.51, base + 1.18, 0, .19, .27, 18.95);
    for (const t of signs) {
      const x = s * 3.87, z = t * 4.04;
      drum(m.steel, x, base + 1.24, z, 2.65, .34, 2.91, 24);
      drum(m.ink, x, base + 1.43, z, 2.46, .058, 2.46, 24);
      drum(m.sash, x, base + 1.53, z, .45, .17);
      for (let i = 0; i < 9; i++) {
        const a = i * 2 * pi / 9;
        const p = (r: number, da: number): Vec3 => [x + r * Math.cos(a + da), base + 1.51, z + r * Math.sin(a + da)];
        m.sash.quad(p(.41, -.23), p(.44, .17), p(2.29, .42), p(2.35, .172));
      }
    }
  }
}

// A rolled section follows the tangent of the outward bend. The two ends
// of a blade meet at one apex, preserving the 58 m tip-to-tip diameter.
function openFan(k: Kit, a: number) {
  const { m } = k;
  const angle = (t: number) => .193 * (1 - .19 * t * t - .81 * t ** 3.7);
  function blade(t: number, side: number, cross = 0, normal = 0): Vec3 {
    const u = 1.66 + 22.7 * t, v = 14.5484 * (1.72 - 1.44 * t);
    const h = Math.hypot(u, v);
    const y = base + 14.5484 * t * (1.72 - .72 * t) - normal * u / h;
    const r = 15.955 + t * (1.66 + 11.35 * t) + normal * v / h;
    return at(a + side * angle(t) + cross / r, r, y);
  }
  for (const s of signs) {
    for (let i = 0; i < 10; i++) {
      const t = i / 10, q = (i + 1) / 10;
      for (const side of signs) {
        const d = side * .213;
        m.silver.quad(blade(t, s, -.177, d), blade(t, s, .177, d), blade(q, s, .177, d), blade(q, s, -.177, d));
        m.silver.quad(blade(t, s, d * .831, -.213), blade(t, s, d * .831, .213),
          blade(q, s, d * .831, .213), blade(q, s, d * .831, -.213));
      }
      m.wash.quad(blade(t, s, -.166, .239), blade(t, s, .166, .239), blade(q, s, .166, .239), blade(q, s, -.166, .239));
      m.wash.quad(blade(t, s, -.149, -.245), blade(t, s, .149, -.245), blade(q, s, .149, -.245), blade(q, s, -.149, -.245));
    }
  }
  // Interior spokes stop on the curved rim rather than meeting in a web
  // at the tip. The central spoke carries the red obstruction light.
  for (let spoke = -2; spoke <= 2; spoke++) {
    const end = 1 - .119 * Math.abs(spoke);
    const path = Array.from({length: 7}, (_, i) => {
      const t = i * end / 6;
      return blade(t, 0, Math.sign(spoke) * angle(end) * (15.955 + end * (1.66 + 11.35 * end)) * i / 6);
    });
    m.silver.chain(path, spoke ? .169 : .273);
    for (let i = 1; i < 6; i++) {
      const p = (j: number, side: number, normal = .164) => {
        const r = 15.955 + end * (1.66 + 11.35 * end);
        const x = Math.sign(spoke) * angle(end) * r * j / 6;
        return blade(end * j / 6, 0, x + side * .075, normal);
      };
      m.wash.quad(p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1));
      if (i < 4) m.wash.quad(p(i, -1, -.196), p(i, 1, -.196), p(i + 1, 1, -.196), p(i + 1, -1, -.196));
    }
  }
  // A fretted diamond sits in the gap between two adjacent solid foils.
  const lozenge = (x: number, y: number) => at(a + .083 * x, 17 + 1.78 * y, base + 4.52 + 5.1 * y);
  m.silver.chain([lozenge(0, 0), lozenge(1, .52), lozenge(0, 1), lozenge(-1, .52)], .273, 4, true);
  m.steel.strut(lozenge(0, 0), blade(.194, 0), .172);
  m.steel.strut(lozenge(0, 1), blade(.481, 0), .172);
  for (const s of signs) {
    for (let j = 1; j < 5; j++) {
      const t = j / 5;
      m.steel.strut(lozenge(s * t, t * .52), lozenge(-s * (1 - t), .52 + .48 * t), .073);
    }
  }
  const [x, y, z] = blade(.957, 0, 0, .25);
  m.ink.strut([x, y - .09, z], [x, y + .33, z], .385, 6);
  k.oval(m.beacon, x, y - .21, z, .379, .356, .379);
}

function scallop(k: Kit, a: number) {
  const { m } = k;
  // Nested pressed metal skins step back at each rib. Their common lower
  // arc matches the rim, while the pointed arches end at different heights.
  function foil(layer: number, side: number, t: number, offset = 0) {
    const peak = 1 - .137 * layer;
    const h = peak * t;
    const r = 16.85 + h * (.83 + 3.88 * h) - layer * .115 + offset;
    return at(a + side * .19 * peak * (1 - .26 * t - .74 * t * t), r, base + h * 9.16);
  }
  for (const s of signs) {
    for (let layer = 0; layer < 5; layer++) {
      const next = layer + 1;
      for (let i = 0; i < 6; i++) {
        const t = i / 6, q = (i + 1) / 6;
        const strip = (mat: Members, lift: number) => mat.quad(foil(layer, s, t, lift), foil(next, s, t, lift),
          foil(next, s, q, lift), foil(layer, s, q, lift));
        strip(m.silver, 0);
        strip(m.wash, .042);
        strip(m.wash, -.061);
        m.reveal.quad(foil(layer, s, t, 0), foil(layer, s, t, .188),
          foil(layer, s, q, .188), foil(layer, s, q, 0));
        m.silver.quad(foil(layer, s, t, .188), foil(layer + .211, s, t, .188),
          foil(layer + .211, s, q, .188), foil(layer, s, q, .188));
        if (!layer) m.steel.quad(foil(0, s, t), foil(0, s, t, -.31), foil(0, s, q, -.31), foil(0, s, q));
      }
    }
  }
  for (let i = 0; i < 6; i++) {
    const t = i / 6, q = (i + 1) / 6;
    for (const mat of [m.silver, m.wash]) {
      const v = mat === m.silver ? 0 : .041;
      if (i < 5) mat.quad(foil(5, -1, t, v), foil(5, 1, t, v), foil(5, 1, q, v), foil(5, -1, q, v));
      else mat.triangle(foil(5, -1, t, v), foil(5, 1, t, v), foil(5, 0, 1, v));
    }
  }
}

export function crown(k: Kit) {
  terraces(k);
  lantern(k);
  for (let i = 0; i < count; i++) {
    openFan(k, step * i);
    scallop(k, step * (i + .5));
  }
}
