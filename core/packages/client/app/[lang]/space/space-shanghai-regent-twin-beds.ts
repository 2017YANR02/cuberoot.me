import { Euler, PlaneGeometry, Vector3, type Material } from 'three';
import type { Vec3 } from './space-state';
import { both, pi, samples, type Studio } from './space-bund-regent-interiors-kit';
import type { Furniture } from './space-bund-regent-interiors-furniture';
import { guestService } from './space-bund-regent-interiors-service';

type Surface = (u: number, v: number) => Vec3;

// Plane rows run from the head of a bed towards the river. Sample the
// continuous surface for the edges too so the hem follows each pleat.
function skin(k: Studio, finish: Material, nx: number, nz: number, at: Surface) {
  const sheet = new PlaneGeometry(1, 1, nx, nz);
  const p = sheet.attributes.position;
  for (let j = 0; j <= nz; ++j) for (let i = 0; i <= nx; ++i)
    p.setXYZ(j * (nx + 1) + i, ...at(i / nx, j / nz));
  sheet.computeVertexNormals();
  k.add(finish, sheet);
}

// Two separate 1.35 x 2 m mattresses, each with its own drape and cuff.
// At a foot corner, project around a common rounded quadrant to keep the
// remaining cloth continuous from the foot of the bed to the side.
function bedding(k: Studio, side: number) {
  const { m, strip } = k;
  const shift = side * .63;
  const width = 36, depth = 34;
  const drape: Surface = (u, v) => {
    const x = 2.052 * (u - .5);
    const z = 1.506 + v * 1.864 + (1 - v) * (.017 * Math.sin(6 * x + shift) + .016 * side * x);
    const a = Math.max(0, Math.abs(x) - .603), b = Math.max(0, z - 2.886);
    const r = Math.hypot(a, b), q = Math.max(.0001, r);
    const skirt = Math.sqrt(.0064 + r * r) - .08;
    const fan = 2 * (a / q) * (b / q);
    // Compress the extra fabric near the corner into two shallow flutes.
    // The hem must leave the approach to the shared nightstand open.
    const corner = .119 * Math.tanh(r / .119) + skirt * (.088 + .03 * Math.cos(19 * a / q + shift)) * fan;
    const along = Math.sin(7.83 * x - 6 * z + shift);
    const bias = .006 * Math.sin(11 * x + 2 * z) + .011 * Math.sin(8 * z + shift) * along;
    const tuck = .021 * Math.exp(-((z - 1.675) ** 2) / .005)
      + .016 * Math.exp(-((z - 2.22 + .221 * side * x) ** 2) / .0021)
      - .012 * Math.exp(-((z - 2.34 + .198 * side * x) ** 2) / .0033)
      + .014 * Math.exp(-((z - 2.778 - .167 * x - .023 * along) ** 2) / .0047);
    const creases = .003 * Math.sin(29 * x + z * 5 + shift) + .002 * Math.cos(37 * z - 9 * x);
    return [
      x + Math.sign(x) * a * (corner / q - 1 + .032 * Math.cos(z * 23 + shift)),
      .721 + bias + creases + tuck - (.852 + .026 * along) * skirt,
      z + b * (corner / q - 1 + .024 * Math.sin(28 * x - shift)),
    ];
  };
  skin(k, m.duvet, width, depth, drape);
  for (const edge of [0, 1]) strip(m.duvet, depth, (u, out) => {
    const [x, y, z] = drape(edge, edge ? 1 - u : u);
    return out ? [x, y, z] : [x * .923, y - .015, z];
  });
  strip(m.duvet, width, (u, out) => {
    const [x, y, z] = drape(u, 1);
    return out ? [x, y, z] : [x, y - .013, z - .076];
  });
  const cuff: Surface = (u, v) => {
    const wave = .164 * v;
    const [x, y, z] = drape(u, wave);
    return [
      x * (1.028 - .006 * Math.cos(9 * v)),
      y + .019 + .021 * Math.sin(pi * v) + .009 * Math.sin(x * 12 + shift),
      z - .063 + .021 * v,
    ];
  };
  skin(k, m.silk, width, 8, cuff);
  for (const edge of [0, 1]) {
    strip(m.silk, width, (u, upper) => {
      const t = edge ? u : 1 - u;
      const [x, y, z] = cuff(t, edge);
      return upper ? [x, y, z] : [x * .975, y - .043, z + (edge ? -.02 : .071)];
    });
    strip(m.silk, 8, (u, upper) => {
      const [x, y, z] = cuff(edge, edge ? 1 - u : u);
      return upper ? [x, y, z] : [x * .956, y - .016, z];
    });
  }
  for (const end of [.75, .875]) {
    // The two narrow woven bands follow the actual tessellated cuff.
    // Interpolate with its neighbouring rows so the bands stay attached.
    strip(m.linen, width, (t, near) => {
      const [x, y, z] = cuff(t, end);
      const [u, v, w] = cuff(t, end + (near ? -.125 : .125));
      return [x * .911 + u * .089, y * .911 + v * .089 + .0016, z * .911 + w * .089];
    });
  }
}

// A pillowcase is two joined panels, almost flat where the seam binds
// the fabric. A few shallow gathers radiate inwards from its pinched edge.
function pillow(k: Studio, side: number, front: boolean) {
  const phase = side * (front ? 1.31 : .79);
  const rotate = new Euler(front ? -.451 : -.214, -.044 * side, (front ? .032 : -.027) * side, 'ZYX');
  const center = new Vector3((front ? -.047 : .015) * side, front ? .835 : .913, front ? 1.342 : 1.107);
  const w = front ? .464 : .579, h = front ? .209 : .271;
  const at = (x: number, y: number, face: number): Vec3 => {
    const seam = (1 - x * x) * (1 - y * y);
    const ripple = .013 * Math.sin(16 * x + phase + 4 * y) * y ** 6
      + .015 * Math.sin(17 * y + phase - 7 * x) * x ** 6;
    const loft = .143 * Math.pow(seam, .391);
    const dent = .015 * Math.exp(-((x - .19 * side) ** 2) / .092);
    return new Vector3(w * x * (.979 + .042 * y * y),
      h * y * (.954 + .099 * x * x) + .012 * Math.sin(5 * x + phase) * y ** 4 - dent * Math.max(0, y),
      face * (loft + .0017) + ripple + .016 * (1 - seam) * Math.sin(4 * x - y * 3 + phase),
    ).applyEuler(rotate).add(center).toArray();
  };
  for (const face of both) {
    skin(k, front ? k.m.duvet : k.m.silk, 18, 10, (u, v) =>
      at(face * Math.sin(pi * (u - .5)), Math.cos(pi * v), face));
  }
  const piping: Vec3[] = [];
  for (const s of both) {
    for (let i = 0; i < 15; ++i) piping.push(at(-s * Math.cos(pi * i / 15), -s, 0));
    for (let i = 0; i < 8; ++i) piping.push(at(s, -s * Math.cos(pi * i / 8), 0));
  }
  k.tube(k.m.linen, piping, .0037, 46, true);
}

function headboard(k: Studio) {
  const { m, box, strip, tube } = k;
  box(m.walnut, 0, .654, .843, 1.391, 1.19, .105, .048);
  // A shallow sprung top and a recessed vertical welt. Continue around
  // the exposed ends since both sides are visible from the washstand.
  const face: Surface = (u, v) => {
    const a = 2 * u - 1;
    const h = 1.304 - .056 * (a ** 2) - .054 * (a ** 12);
    const seam = Math.exp(-((Math.abs(a) - .872) ** 2) / .0012);
    return [
      .69 * a,
      h * (1 - v) + .164 * v,
      .929 + .047 * (1 - a ** 6) * (1 - (2 * v - 1) ** 8) - .01 * seam,
    ];
  };
  skin(k, m.olive, 28, 10, face);
  for (const edge of [0, 1]) {
    strip(m.olive, 28, (u, front) => {
      const [x, y, z] = face(edge ? u : 1 - u, edge);
      return [x, y, front ? z : .801];
    });
    strip(m.olive, 10, (v, front) => {
      const [x, y, z] = face(edge, edge ? 1 - v : v);
      return [x, y, front ? z : .801];
    });
    tube(m.gold, samples(10, v => face(edge, v)), .006, 10);
  }
  tube(m.linen, samples(28, u => face(u, 0)), .006, 28);
}

export function beds(k: Studio, f: Furniture) {
  const { m, box, place, disc, rod, tube, ball } = k;
  const service = guestService(k);
  for (const s of both) {
    // The reverse of the suspended mirror is an ink silk panel.
    // Reuse the stationery motif on its narrow bronze picture rail.
    for (const edge of both) {
      box(m.bronze, .543 * s + .265 * edge, 1.887, .725, .006, 1.312, .006);
      box(m.bronze, .543 * s, 1.887 + .656 * edge, .725, .536, .006, .006);
    }
    service.gull(.408 * s, 2.415, .726, .074);
    service.gull(.505 * s, 2.367, .726, .043);
    place(s * .956, 0, 0, 0, () => {
      headboard(k);
      box(m.wenge, 0, .096, 1.989, 1.188, .187, 1.896, .057);
      box(m.walnut, 0, .208, 1.968, 1.39, .136, 2.036, .049);
      box(m.linen, 0, .313, 1.964, 1.382, .155, 2.034, .053);
      box(m.duvet, 0, .474, 1.972, 1.35, .314, 2, .084);
      box(m.silk, 0, .622, 1.97, 1.336, .086, 2.014, .04);
      // Slightly different folds on the two beds. The second pillow
      // pitches down towards the occupant and meets the turned-back edge.
      pillow(k, s, false);
      pillow(k, s, true);
      bedding(k, s);
    });
    // Articulated reading spots on the inboard ends of the two headboards.
    const x = .419 * s;
    rod(m.bronze, [x, 1.139, .901], [x, 1.139, .99], .084);
    tube(m.gold, [[x, 1.139, .984], [x, 1.228, 1.052],
      [x + .081 * s, 1.319, 1.106], [x + .167 * s, 1.322, 1.128]], .011, 12);
    ball(m.bronze, x + .167 * s, 1.322, 1.128, .022);
    rod(m.bronze, [x + .167 * s, 1.322, 1.128], [x + .208 * s, 1.283, 1.193], .055);
    rod(m.glow, [x + .208 * s, 1.283, 1.193], [x + .211 * s, 1.28, 1.198], .034);
  }

  // One shared telephone and separate bedside controls.
  box(m.wenge, 0, .616, .833, .478, 1.144, .089, .021);
  box(m.walnut, 0, .318, 1.12, .468, .511, .527, .039);
  box(m.smoke, 0, .586, 1.125, .482, .028, .558, .011);
  box(m.bronze, 0, .422, 1.385, .435, .005, .009);
  for (const y of [.281, .491]) box(m.gold, 0, y, 1.408, .221, .012, .046);
  box(m.smoke, 0, 1.102, .884, .451, .124, .023, .011);
  for (const s of both) {
    for (let j = 0; j < 4; ++j) {
      const x = s * (.033 + j * .053);
      box(m.bronze, x, 1.1, .899, .046, .076, .01);
      box(j ? m.gold : m.silk, x, 1.119, .906, .018, .004, .005);
    }
    const x = .173 * s;
    box(m.bronze, x, .886, .882, .083, .132, .014);
    for (const edge of both) {
      box(m.smoke, x + edge * .015, .909, .89, .005, .016, .003);
      box(m.smoke, x + edge * .014, .877, .89, .005, .015, .003, 0, 0, -.465 * edge);
    }
    box(m.smoke, x, .892, .89, .004, .011, .003);
    box(m.gold, x, .841, .89, .024, .012, .003);
    box(m.smoke, x, .841, .892, .018, .006, .002);
  }
  disc(m.bronze, 0, .6045, 1.018, .114, .009);
  f.lamp(0, .609, 1.018, 'night');
  place(0, .001, .909, 0, () => service.nightstand(0));
}
