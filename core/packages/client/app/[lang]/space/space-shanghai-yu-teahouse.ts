import { frame, offset, type Finish, type P, type YFrame, type YuKit } from './space-shanghai-yu-kit';
import { teaRoofs } from './space-shanghai-yu-teahouse-roofs';
import { teaRooms } from './space-shanghai-yu-teahouse-rooms';

// The bridge-side pavilion is the mapped way 228035340. The July 2025
// overhead view also shows the southern tea hall, missing from the footprint.
// Set out from the junction of ways 62072384 and 341360159. In this frame
// south is +z. The door, short landing and water stair share the same axis.
const floor = 1.43;
const upper = 3.81;
const bridgeToCentre = 6.35;
const landing = 1.195 - bridgeToCentre;
const front = -3.77;
const sides = [-1, 1];
const wing: P[] = [
  [3.44, -2.25], [5.32, -2.25], [6.64, -.93],
  [6.64, .93], [5.32, 2.25], [3.44, 2.25],
];
const north: P[] = [[3.44, front], ...wing, [3.44, 3.4]];
const mirror = (line: P[]): P[] => line.slice().reverse().map(([x, z]) => [-x, z]);

function structure(k: YuKit, f: YFrame) {
  // Single soffit around the octagonal bays. Leave the water visible
  // between the piers, including under the recessed south corners.
  const deck: P[] = [[3.8, landing], [3.8, -3.64], [4.91, -3.64], [5.45, -3.1],
    [5.45, -2.25], ...wing.slice(2), [3.44, 3.4], [3.9, 3.4], [3.9, 10.2]];
  const slab = (m: Finish, line: P[], y: number, h: number) => {
    k.slab(m, line.map(([x, z]) => {
      const p = f(x, 0, z);
      return [p[0], p[2]];
    }), floor + y, h);
  };
  slab('stone', [...deck, ...mirror(deck)], -.19, .19);
  slab('wood', [...north, ...mirror(north)], upper - .19, .19);
  // Split the floor around the return stair. The upper flight terminates
  // flush with the north floor so a walk through the entry can continue up.
  slab('wood', [[-3.9, 3.4], [-3.63, 3.4], [-3.63, 8.15], [-1.21, 8.15],
    [-1.21, 3.4], [3.9, 3.4], [3.9, 10.2], [-3.9, 10.2]], upper - .19, .19);

  function pier(x: number, z: number, w: number) {
    k.panel('stone', f, [x, -1.24, z], [w, 2.12, w]);
    k.panel('granite', f, [x, -1.52, z], [w + .014, .22, w + .014]);
    k.panel('marble', f, [x, -.34, z], [w + .094, .19, w + .094]);
    k.panel('stone', f, [x, -.23, z], [w + .22, .08, w + .22]);
  }
  for (const s of sides) {
    for (const [x, z] of [[3.59, -4.91], [3.43, front], [1.98, front], [3.3, -2.23],
      [5.19, -2.15], [6.5, -.88], [6.5, .88], [5.19, 2.16], [3.3, 2.21], [1.98, 1.12]]) {
      pier(s * x, z, .215);
    }
    for (const x of [1.26, 3.77]) {
      for (const z of [3.54, 6.8, 10.07]) pier(s * x, z, .245);
      k.panel('stone', f, [s * x, -.267, 6.8], [.25, .17, 6.66]);
    }
    for (const x of [1.98, 3.31]) k.panel('stone', f, [s * x, -.258, -.16], [.205, .152, 7.49]);
    k.panel('stone', f, [s * 5.19, -.26, 0], [.21, .148, 4.42]);
  }
  for (const z of [-2.19, 0, 2.19, 3.53, 6.8, 10.07]) {
    const length = z === 0 ? 13.16 : z < 3 ? 10.45 : 7.64;
    k.panel('stone', f, [0, -.272, z], [length, .187, .216]);
  }
  for (let i = 0; i < 12; i++) {
    const z = front + .29 + .584 * i;
    k.panel('ebony', f, [0, upper - .267, z], [Math.abs(z) < 2 ? 10.44 : 6.8, .155, .097]);
  }
  // The landing is the southern edge of the expanded part of the bridge.
  for (let i = -4; i <= 4; i++) k.panel('granite', f, [i * .82, .0015, -4.47], [.012, .003, 1.35]);
  for (const z of [-4.71, -4.23]) k.panel('granite', f, [0, .002, z], [7.55, .004, .01]);
  for (const s of sides) {
    k.rail(f, [3.716 * s, landing + .09], [3.716 * s, -3.57], 0, .93, 'wine');
    k.rail(f, [3.716 * s, -3.57], [4.88 * s, -3.57], 0, .925, 'wine');
    const p = offset(f, s * 4.52, 0, -2.92, s * .27);
    k.panel('granite', p, [0, .117, 0], [1.25, .23, .83]);
    k.panel('stone', p, [0, .25, 0], [1.33, .094, .91]);
    k.panel('moss', p, [0, .301, 0], [1.21, .02, .77]);
    k.line('bark', [p(.13, .3, 0), p(-.07, .63, 0), p(.05, .94, -.09), p(-.09, 1.29, -.11)], .087, 6);
    for (let j = 0; j < 6; j++) {
      const a = 2.39 * j, r = (5 - j) * .103;
      const x = r * Math.cos(a), y = .63 + .143 * j, z = r * .58 * Math.sin(a);
      k.beam('bark', p(0, y - .19, -.05), p(x, y, z), .052, 5);
      k.ball(j % 2 ? 'leaf' : 'pine', p(x, y, z), [.38 - .025 * j, .135, .286], 8, 4);
    }
  }
}

// White-backed continuous square fret, lit from the recess under the sill.
// Both halves of the key turn back into the neighbouring cell. Exposed faces
// stay in relief even when seen obliquely from the western zigzags.
function fret(k: YuKit, f: YFrame, length: number) {
  const w = length - .137;
  k.panel('paper', f, [0, .438, -.016], [length, .736, .09]);
  k.panel('wine', f, [0, .067, .007], [length, .144, .17]);
  k.panel('wood', f, [0, .803, .019], [length, .1, .202]);
  k.panel('amber', f, [0, .745, .07], [w, .024, .04]);
  k.panel('cedar', f, [0, .816, .124], [w, .018, .018]);
  for (const s of sides) k.panel('wine', f, [s * (w / 2 + .027), .43, .036], [.073, .7, .118]);
  const n = Math.max(1, Math.round(w / .479)), pitch = w / n;
  for (const s of sides) {
    k.beam('wine', f(-w / 2, .439 + s * .201, .047), f(w / 2, .439 + s * .201, .047), .036);
  }
  for (let i = 0; i < n; i++) {
    const cx = (i + .5) * pitch - w / 2;
    k.beam('wine', f(cx - .334 * pitch, .439, .05), f(cx + .334 * pitch, .439, .05), .035);
    for (const s of sides) {
      const at = (u: number, v: number) => f(cx + s * u * pitch, .439 + s * v, .051);
      k.line('wine', [at(-.334, 0), at(-.334, .103), at(.334, .103), at(.334, .201)], .035);
      k.beam('wine', at(0, .103), at(0, .201), .035);
      k.beam('wine', at(-.167, .201), at(-.167, .309), .035);
      k.beam('wine', at(-.5, 0), at(-.334, 0), .035);
    }
  }
}

function sash(k: YuKit, f: YFrame, width: number, y: number, head: number, count: number, rows: number,
  glazing: boolean, light = false) {
  const step = width / count, h = head - y;
  for (let i = 0; i <= count; i++) {
    const end = i === 0 || i === count;
    k.panel(end || i % 2 === 0 ? 'red' : 'wine', f, [step * i - width / 2, y + h / 2, 0],
      [end ? .097 : i % 2 === 0 ? .072 : .046, h, end ? .15 : .096]);
    if (i < count && glazing && i % 4 < 2) {
      k.panel(light ? 'paper' : 'glass', f, [step * (i + .5) - width / 2, y + h / 2, -.027], [step - .037, h - .037, .014]);
    } else if (i < count && light && (i < 2 || i >= count - 2)) {
      const high = h / rows;
      k.panel('paper', f, [step * (i + .5) - width / 2, head - high / 2, -.032], [step - .033, high - .02, .015]);
    }
  }
  for (let j = 0; j <= rows; j++) {
    const edge = j === 0 || j === rows;
    k.panel(edge ? 'red' : 'wine', f, [0, y + h * j / rows, .006], [width, edge ? .08 : .045, edge ? .122 : .08]);
  }
}

function corbel(k: YuKit, f: YFrame, y: number, x: number) {
  const p = offset(f, x, y, 0);
  k.panel('wood', p, [0, -.365, .072], [.234, .13, .261]);
  k.panel('red', p, [0, -.257, .136], [.162, .119, .497]);
  k.panel('wine', p, [0, -.174, .236], [.453, .078, .182]);
  k.panel('gold', p, [0, -.276, .387], [.12, .026, .014]);
  for (const s of sides) {
    k.beam('cedar', p(s * .121, -.219, .237), p(s * .245, -.11, .237), .089);
    k.panel('wood', p, [s * .236, -.073, .235], [.143, .105, .219]);
    k.panel('red', p, [s * .236, -.041, .316], [.108, .077, .31]);
    k.panel('gold', p, [s * .236, -.042, .475], [.076, .032, .012]);
  }
  k.panel('red', p, [0, -.044, .186], [.124, .105, .714]);
  k.panel('gold', p, [0, -.044, .548], [.081, .066, .016]);
  k.beam('wood', p(0, -.328, .101), p(0, -.03, .558), .081);
  k.panel('wine', p, [0, .044, .37], [.72, .078, .145]);
  k.panel('amber', p, [0, .015, .452], [.62, .022, .026]);
}

function northEntrance(k: YuKit, f: YFrame) {
  const door = offset(f, 0, 0, front, Math.PI);
  const up = offset(door, 0, upper, 0);
  for (const s of sides) {
    const x = 2.72 * s;
    const bay = offset(door, x, 0, 0);
    k.panel('wine', bay, [0, .436, 0], [1.44, .872, .124]);
    k.lattice(bay, [0, .459, .09], 1.28, .659, 'grid', 'ebony', null);
    sash(k, bay, 1.39, .895, 2.72, 4, 3, false, true);
    const upperBay = offset(up, x, 0, 0);
    fret(k, upperBay, 1.44);
    sash(k, upperBay, 1.38, .848, 1.978, 4, 2, true, true);
    k.panel('wine', door, [s * 1.952, 1.353, 0], [.146, 2.704, .229]);
    // Four folded leaves leave a 2.4 m passage in line with the bridge.
    for (let i = 0; i < 2; i++) {
      const q = offset(door, s * (1.333 + .188 * i), 0, -.222, s * (1.47 + i * .135));
      k.panel('wood', q, [0, .372, 0], [.792, .744, .082]);
      k.panel('ebony', q, [0, .376, .047], [.642, .552, .034]);
      sash(k, q, .734, .759, 2.56, 2, 3, false);
      k.panel('gold', q, [.304 * s, 1.094, .075], [.033, .265, .069]);
    }
    for (const u of [1.98, 3.44]) {
      k.post('red', door(s * u, 0, .03), .112, 2.846, 10);
      k.post('granite', door(s * u, 0, .03), .155, .129, 8, .137);
      k.post('red', up(s * u, 0, 0), .106, 2.28, 10);
      k.post('gold', door(s * u, .138, .03), .118, .024, 10);
      for (const y of [2.81, 6.015]) corbel(k, door, y, s * u);
    }
    const hook = door(3.08 * s, 2.802, .628);
    k.beam('wood', door(3.08 * s, 2.872, 0), hook, .074);
    k.beam('gold', hook, door(3.08 * s, 2.531, .628), .019);
    k.lantern(door(3.08 * s, 2.325, .628), .183, .439, 'silk');
    for (const t of sides) {
      k.panel('red', door, [3.08 * s + t * .133, 2.325, .743], [.017, .349, .015]);
      k.panel('wood', door, [3.08 * s, 2.325 + t * .194, .628], [.353, .026, .243]);
    }
  }
  // Five pairs of glazed lights, with solid raised panels below.
  for (let i = -2; i <= 2; i++) {
    const q = offset(up, i * .78, 0, 0);
    k.panel('wood', q, [0, .422, 0], [.777, .844, .109]);
    for (const s of sides) k.panel('red', q, [s * .179, .445, .06], [.321, .629, .031]);
    k.panel('ebony', q, [0, .062, .078], [.78, .115, .059]);
  }
  sash(k, up, 3.9, .846, 1.983, 10, 2, false, true);
  k.panel('ebony', door, [0, 2.678, 0], [6.88, .198, .282]);
  k.panel('wine', door, [0, 2.966, -.04], [6.89, .41, .19]);
  k.panel('plaster', door, [0, 3.426, 0], [6.88, .545, .153]);
  k.panel('wine', up, [0, -.084, 0], [6.9, .223, .219]);
  k.panel('ebony', up, [0, 2.226, 0], [6.91, .482, .244]);
  k.panel('amber', up, [0, 2.083, .129], [6.837, .027, .026]);
  k.panel('cedar', door, [0, 2.755, .151], [6.887, .039, .036]);
  k.sign(door, '亭心湖', [0, 2.619, .177], 1.65, .421, 'gold', 'black');
  k.panel('amber', door, [0, 2.849, .246], [1.683, .021, .045]);
}

function elevations(k: YuKit, f: YFrame) {
  northEntrance(k, f);
  // Every bay runs from right to left round the plan when seen from above.
  // Local +z points out of the building, also on the four oblique faces.
  function bay(a: P, b: P, rear: boolean, glass: boolean) {
    const dx = b[0] - a[0], dz = b[1] - a[1], w = Math.hypot(dx, dz);
    const p = offset(f, a[0] + dx / 2, 0, a[1] + dz / 2, Math.atan2(dz, dx));
    const q = offset(p, 0, upper, 0);
    const panes = Math.max(2, Math.round(w / .85) * 2);
    if (rear) {
      fret(k, p, w);
      sash(k, p, w - .095, .866, 2.587, panes, 3, glass);
      sash(k, p, w - .103, 2.647, 3.028, panes, 1, false, true);
      k.panel('ebony', p, [0, 3.323, 0], [w, .588, .19]);
      k.panel('amber', p, [0, 3.131, .128], [w, .042, .121]);
    } else {
      k.panel('plaster', p, [0, .322, -.017], [w, .644, .16]);
      k.panel('ebony', p, [0, .65, 0], [w, .22, .229]);
      k.panel('wood', p, [0, .688, .117], [w, .062, .051]);
      sash(k, p, w - .065, .781, 2.279, panes, 2, glass);
      sash(k, p, w - .07, 2.333, 2.723, panes, 1, false, true);
      k.panel('wood', p, [0, 2.903, 0], [w, .383, .207]);
      k.panel('plaster', p, [0, 3.379, 0], [w, .585, .145]);
      corbel(k, p, 2.79, -w / 2);
    }
    k.panel('wine', p, [0, 3.682, 0], [w, .249, .223]);
    fret(k, q, w);
    const head = rear ? 2.327 : 1.978;
    sash(k, q, w - .075, .852, head, panes, rear ? 3 : 2, glass, true);
    k.panel('ebony', q, [0, head + (rear ? .12 : .253), 0], [w, rear ? .248 : .517, .211]);
    k.panel('amber', q, [0, head + .095, .107], [w - .105, .035, .039]);
    if (rear) {
      k.panel('paper', q, [0, 2.659, .011], [w, .332, .16]);
      k.panel('amber', q, [0, 2.531, .093], [w, .02, .069]);
      const panels = Math.max(1, Math.round(w / 1.89));
      for (let i = 0; i < panels; i++) {
        const cx = w * ((i + .5) / panels - .5), r = w / panels * .452;
        const stem: P[] = [[-r, -.065], [-r + .075, -.115], [r - .075, -.115], [r, -.065],
          [r, .065], [r - .075, .115], [-r + .075, .115], [-r, .065]];
        k.line('granite', stem.map(([x, y]) => q(cx + x, 2.677 + y, .103)), .018, 4, true);
        for (const s of sides) k.line('granite', [q(cx, 2.617, .108), q(cx + s * r * .34, 2.711, .108),
          q(cx + s * r * .618, 2.714, .108), q(cx + s * r * .766, 2.658, .108)], .02);
      }
    }
    for (const h of [0, upper]) {
      k.panel('red', p, [-w / 2, h + (rear ? 1.556 : 1.397) - (h ? .173 : 0), .009],
        [rear ? .172 : .15, (rear ? 3.112 : 2.794) - (h ? .346 : 0), .185]);
    }
    corbel(k, q, rear ? 2.678 : 2.168, -w / 2);
  }
  for (const s of sides) {
    const line = s < 0 ? north.map(([x, z]): P => [-x, z]) : north.slice().reverse();
    for (let i = 1; i < line.length; i++) bay(line[i - 1], line[i], false, i >= 2 && i <= 6 && i % 2 === 0);
    const a: P = [s * 3.44, 3.4], b: P = [s * 3.9, 3.4];
    k.panel('wine', f, [s * 3.67, 3.31, 3.4], [.466, 6.62, .163]);
    for (const p of [a, b]) k.panel('wood', f, [p[0], 3.31, p[1]], [.18, 6.612, .2]);
    const rear: P[] = [[s * 3.9, 3.4], [s * 3.9, 5.012], [s * 3.9, 10.2]];
    if (s > 0) rear.reverse();
    for (let i = 1; i < rear.length; i++) bay(rear[i - 1], rear[i], true, true);
  }
  for (const x of [-3.9, 0]) bay([x, 10.2], [x + 3.9, 10.2], true, false);
}

export function teahouse(k: YuKit): void {
  const f = offset(frame(-1112.1, 2747.8, -.192, floor), 0, 0, bridgeToCentre);
  structure(k, f);
  elevations(k, f);
  teaRooms(k, f, upper);
  teaRoofs(k, f);
}
