import { between, type Plan, type Point } from './space-shanghai-block';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { bar, ceiling, downlight, flutes } from './space-shanghai-jhotel-sky-detail';
import { jhotelSkyWindow } from './space-shanghai-jhotel-sky-plan';

const westCore = 8.54;
const surrounds: Plan = [
  [4.75, 11.86], [9.85, 11.86], [11.48, 9.42], [18.55, 9.42],
  [18.55, 6.11], [11.48, 6.11], [10.3, 5.32], [westCore, 5.32],
  [westCore, -5.32], [18.55, -5.32], [18.55, -13.24], [6.65, -13.24], [4.35, -11.51],
];

// The release along the cross-shaped elevator core is 145 mm at the west
// edge. Both return corridors are behind the face of the composite shaft.
function enclosure(k: Studio, line: Plan) {
  const { m, span } = k;
  const path = [line[0], ...surrounds, line[line.length - 1]];
  const full = [...path, ...line.slice(1,-1).reverse()];
  k.deck(m.shell, full, 0, true, .765);
  k.deck(m.plaster, full, ceiling, false, 1.045);
  for (let i = 0; i < path.length - 1; ++i) {
    const a = path[i], b = path[i+1];
    const bridge = i >= 3 && i <= 5;
    const stone = i <= 2 || i === 7 || i === 8 || i > 11;
    span(a, b, w => {
      bar(k, stone ? m.shell : m.washed, 0, ceiling/2, 0, w+.082, ceiling+.012, .132, .72);
      if (bridge) return;
      bar(k, m.mirror, 0, .065, -.081, w, .126, .047);
      bar(k, m.gold, 0, .143, -.084, w, .012, .041);
      bar(k, m.bronze, 0, ceiling-.079, -.116, w, .101, .146);
      bar(k, m.glow, 0, ceiling-.121, -.155, w, .017, .087);
      const count = Math.round(w / (stone ? 1.36 : .895));
      for (let n = 1; n < count; n++) {
        const x = (n/count - .5) * w;
        bar(k, stone ? m.mirror : m.bronze, x, 2.093, -.066, .011, 3.868, .008);
      }
      // Annealed glass fins and the recessed band mark the change of room.
      if (i === 8) {
        for (const side of both) {
          bar(k, m.bronze, 3.671*side, 2.007, -.131, 2.035, 3.87, .12);
          bar(k, m.frost, 3.671*side, 2.073, -.201, 1.915, 3.701, .028, .59);
          for (const j of both) bar(k, m.glow, 3.671*side+j*.934, 2.071, -.219, .016, 3.66, .016);
        }
      }
    });
  }
  // Low-level slot terminating at the original reveal, wrapped on both sides.
  for (let i = 0; i + 1 < line.length; ++i) {
    const a = line[i], b = line[i+1];
    span(a, b, w => {
      bar(k, m.mirror, 0, 4.228, .006, w+.009, .118, .256);
      bar(k, m.washed, 0, 4.16, .041, w+.002, .019, .301);
      if (i >= 3 && i % 2 === 0) {
        bar(k, m.smoke, 0, 4.143, .303, w-.47, .02, .111);
        for (const s of both) bar(k, m.gold, 0, 4.131, .303+s*.019, w-.5, .013, .012);
      }
    });
  }
}

// Only the reception still has its low inner panes. The raised lounge
// bridges over the other seven sills into the triangular space to wall A.
function clearLeaves(k: Studio, line: Plan, low: number, top: number) {
  const { m, span } = k;
  const count = jhotelSkyWindow.terraceStart - jhotelSkyWindow.start;
  for (let i = 0; i < count; i++) {
    const a = line[i], b = line[i+1];
    span(a, b, w => {
      k.pane(0, (low+top)/2, 0, w, top-low);
      for (const u of i ? [0,w/2] : [-w/2,0,w/2]) {
        bar(k, m.smoke, u, (low+top)/2, .009, .046, top-low+.008, .088);
        bar(k, m.silver, u, (low+top)/2, .059, .023, top-low+.008, .021);
      }
      for (const y of [low,top-.012]) bar(k, m.mirror, 0, y, .005, w+.007, .045, .112);
      bar(k, m.shell, 0, .406, .124, w+.006, .819, .203, .53);
      bar(k, m.shell, 0, .842, .163, w+.011, .069, .295);
      bar(k, m.gold, 0, .802, .235, w, .015, .031);
    });
  }
}

function cloud(k: Studio, x: number, z: number, a: number, b: number) {
  const { m, slab } = k;
  const outline = (expand: number): Plan => Array.from({length: 72}, (_,i): Point => {
    const t = i * pi / 36, f = 1 + .143 * Math.cos(6*t+.42) + .079 * Math.sin(3*t+.28);
    return [x+(a*f+expand)*Math.cos(t),z+(b*f+expand)*Math.sin(t)];
  });
  slab(m.mirror, outline(0), ceiling-.049, .037);
  slab(m.gold, outline(.052), ceiling-.032, .037, [outline(.005)]);
  slab(m.glow, outline(.084), ceiling-.013, .014, [outline(.063)]);
}

export function skyEnvelope(k: Studio, line: Plan, sill: number, head: number) {
  enclosure(k, line);
  clearLeaves(k, line, sill, head);
  flutes(k, 3.08, 4.925, true);
  flutes(k, 3.08, -4.925, false);
  flutes(k, 4.212, 10.757, true, true);
  flutes(k, 4.212, -10.757, false, true);
  cloud(k, 8.01, 8.015, 2.873, 2.226);
  for (const [x,z] of [
    [6.785,4.057], [7.341,5.65], [6.02,9.811], [4.713,10.136], [4.12,7.657],
    [5.83,1.96], [7.23,-.35], [3.97,-1.593], [5.968,-3.571], [3.555,-7.159], [6.718,-7.67],
    [4.4,-9.627], [6.69,-11.059], [7.115,10.875], [2.014,2.2], [2.713,-8.849],
  ]) downlight(k, x, z);
  for (const x of [9.91,13.41,16.62]) for (const z of [-7.08,-10.5,-12.646]) downlight(k, x, z);
  // The desk light comes from the ceiling reveal just ahead of the cloud.
  downlight(k, 7.427, 6.81, ceiling-.053);
  for (const d of [.084,.107]) {
    const a = between([11.48,6.11],[11.48,9.42],d);
    const b = between([11.48,6.11],[11.48,9.42],1-d);
    k.span(a,b,w => bar(k, k.m.gold,0,.004,0,w,.007,.015));
  }
}
