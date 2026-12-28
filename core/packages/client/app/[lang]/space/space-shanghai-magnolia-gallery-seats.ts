import type { Material } from 'three';
import type { Vec3 } from './space-state';
import { ribbon } from './space-shanghai-block';
import { depth, half, near, soffit, type Stage } from './space-shanghai-magnolia-gallery-kit';

// The cove turns from the left jamb into the soffit and then around the
// opposite wall in plan. At the opening it unwinds to a straight lintel.
const radius = .632;
function rear(x: number) {
  const d = Math.max(0, x - half + radius);
  return -depth + radius - Math.sqrt(Math.max(0, radius * radius - d * d));
}

function alcove({ g, m }: Stage) {
  const crown: Vec3[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i * Math.PI / 24;
    crown.push([-half + radius * (1 - Math.cos(t)), soffit - radius * (1 - Math.sin(t)), -depth]);
  }
  for (let i = 1; i <= 21; i++) {
    crown.push([(half - radius) * (2 * i / 21 - 1), soffit, -depth]);
  }
  for (let i = 1; i <= 12; i++) {
    const t = i * Math.PI / 24, x = half - radius + radius * Math.sin(t);
    crown.push([x, soffit + .413 * (1 - Math.cos(t)), rear(x)]);
  }
  const lip = crown.map(([x]): Vec3 => [x, soffit, near]);
  ribbon(g, lip, crown, m.soffit);
  ribbon(g, [lip[0], crown[0]], [[-half, 0, near], [-half, 0, -depth]], m.soffit);
  const tail = crown[crown.length - 1];
  ribbon(g, [tail, lip[lip.length - 1]], [[half, 0, tail[2]], [half, 0, near]], m.red);

  // A fine interleave of the two neighbouring colours keeps the gradient
  // in the geometry even after export, which retains no vertex colours.
  const wash = [m.crimson, m.coral, m.flame, m.orange, m.apricot, m.peach, m.honey];
  function band(u: number): Vec3[] {
    return crown.map(([x, h, z]): Vec3 => {
      const curl = .023 * Math.cos(3 * x) + .018 * Math.sin(7 * x) + .013 * x;
      const t = u + 4 * u * (1 - u) * curl;
      return [x, 1.364 + (h - 1.364) * t, z];
    });
  }
  let previous = band(0);
  ribbon(g, previous, crown.map(([x,,z]): Vec3 => [x, 0, z]), wash[0]);
  const fill = (u: number, colour: Material) => {
    const next = band(u);
    ribbon(g, next, previous, colour);
    previous = next;
  };
  const count = 12;
  for (let i = 0; i < wash.length - 1; i++) {
    for (let j = 0; j < count; j++) {
      const p = (j + .68) / (count + .36);
      fill((i + (j + 1 - p) / count) / (wash.length - 1), wash[i]);
      fill((i + (j + 1) / count) / (wash.length - 1), wash[i + 1]);
    }
  }
  // A flush linear diffuser is recessed behind the rolled upper reveal.
  g.box([4.812, .043, .118], [0, soffit - .009, -2.293], m.red);
  g.box([4.731, .012, .028], [0, soffit - .036, -2.333], m.strip);
}

const start = [0, -.869, -1.67];
const rise = (x: number, centre: number) => {
  const t = Math.max(0, Math.min(1, (x - centre) / 1.276 + .5));
  return t * t * (3 - 2 * t);
};
const level = (i: number, x: number) =>
  i < 0 ? 0 : i === 0 ? .414 : i === 1 ? .445 + .36 * rise(x, -.196) : .842 + .373 * rise(x, 1.362);

function benches({ g, m, triangles }: Stage) {
  const count = 298;
  const samples = Array.from({length: count + 1}, (_, i) => half * (2 * i / count - 1));
  const light = (xs: number[], y: (x: number) => number, z: number, width: number) => {
    const edge = (dy: number, out: number) => xs.map((x): Vec3 => [x, y(x) + dy, z + out]);
    ribbon(g, edge(width + .004, .001), edge(-.004, .001), m.red);
    ribbon(g, edge(width, .003), edge(0, .003), m.strip);
  };
  for (let row = 0; row < start.length; row++) {
    const z = start[row];
    // The carpet carries over a small round nosing. The two rear benches
    // have independent S-shaped rises, with the upper break to the right.
    const lip = (theta: number) => samples.map((x): Vec3 =>
      [x, level(row, x) - .014 * (1 - Math.cos(theta)), z - .014 * (1 - Math.sin(theta))]);
    const back = samples.map((x): Vec3 =>
      [x, level(row, x), row === 2 ? rear(x) - .011 : start[row + 1]]);
    ribbon(g, back, lip(0), m.carpet);
    for (let i = 0; i < 3; i++) ribbon(g, lip(i * Math.PI / 6), lip((i + 1) * Math.PI / 6), m.carpet);

    // A narrow facet returns into each woven rib. Its two sides share
    // exactly the same fold at the top, including on the sloping part.
    const warp: number[] = [], weft: number[] = [];
    const pt = (x: number, up: boolean, dz: number): Vec3 =>
      [x, up ? level(row, x) - .014 : level(row - 1, x), z + dz];
    for (let i = 0; i < count; i++) {
      const a = samples[i], b = samples[i+1], c = a * .616 + b * .384;
      const aa = pt(a,true,0), ab = pt(a,false,0), ca = pt(c,true,-.0026), cb = pt(c,false,-.0026);
      const ba = pt(b,true,0), bb = pt(b,false,0);
      warp.push(...aa,...ab,...ca, ...ca,...ab,...cb);
      weft.push(...ca,...cb,...ba, ...ba,...cb,...bb);
    }
    triangles(warp, m.cords);
    triangles(weft, m.carpet);
  }
  light([-half, half], () => .068, .001, .016);
  light([-half, half], () => .005, .001, .008);
  light([-.343, half], () => .448, start[1], .012);
  light(samples, x => level(2, x) - .031, start[2], .009);
}

export function foldedSeats(stage: Stage) {
  alcove(stage);
  benches(stage);
}
