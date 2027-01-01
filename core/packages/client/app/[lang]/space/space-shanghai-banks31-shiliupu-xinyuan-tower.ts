import type { Face, Point } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { cornerSteps } from './space-shanghai-banks31-shiliupu-xinyuan-crown';
import { towerDoor } from './space-shanghai-banks31-shiliupu-xinyuan-door';
import {
  arc, bend, lobby, pitch, plate, plaza, shoulder, side, towerAxes, type Plaza, type Tower,
} from './space-shanghai-banks31-shiliupu-xinyuan-kit';

// The easterly tower presents a very broad bowed face to the river.
// From the north both narrow faces show the paired long shadow slots.
function curtainBand(k: Plaza, f: Face, w: number, long: boolean) {
  const { frame, glass, dark } = k;
  const half = w / 2;
  sheet(glass, f, lobby, shoulder, -half, half, .009, 0, 0, 3, 31);
  for (let j = 0; j < 3; j++) {
    const x = w * (j / 3 - .5);
    cap(f, frame, x, (lobby + shoulder) / 2, .026, j === 0 ? .079 : .048, shoulder - lobby, .093);
  }
  for (let j = 0; j < 31; j++) {
    const y = lobby + j * pitch;
    sheet(dark, f, y, y + .391, -half, half, .096);
    sheet(frame, f, y + .354, y + .519, -half, half, .112);
    if (j % 3 === 0) {
      const reach = long ? .262 : .199;
      frame.quad(f(-half, y, reach), f(-half, y, -.085), f(half, y, -.085), f(half, y, reach));
      sheet(frame, f, y - .019, y + .084, -half, half, reach);
    }
  }
}

function jamb(k: Plaza, t: Tower, i: number) {
  const { f, w } = side(t, i);
  const post = shift(f, w / 2, 0, -Math.PI / 4);
  const { bronze, frame, pier, dark } = k;
  const centre = shoulder / 2, y = lobby + 19 * pitch;
  box(post, pier, 0, centre, -.086, 2.313, shoulder + .03, 1.495);
  cap(post, bronze, 0, centre, .639, 1.782, shoulder, .379);
  cap(post, dark, 0, centre, .837, .424, shoulder, .071);
  for (const s of [-1, 1]) cap(post, frame, s * .237, centre, .881, .066, shoulder, .096);
  for (const dy of [lobby, y, shoulder - .596]) {
    box(post, bronze, 0, dy, .196, 2.566, .37, 1.623);
    box(post, frame, 0, dy + .192, .186, 2.711, .097, 1.762);
  }
}

function shaft(k: Plaza, t: Tower) {
  const { dark, bronze, frame, plant } = k;
  plate(k, t, lobby - .222, shoulder - lobby + .293, .329);
  plate(k, t, lobby - .213, .293, -.121, true);
  plate(k, t, shoulder - .19, .437, -.124, true);
  for (let i = 0; i < 4; i++) {
    const { f, w, long } = side(t, i);
    const curve = arc(f, w, long ? 1.292 : .915, long ? 8 : 6);
    bend(curve, (face, span, j) => {
      curtainBand(k, face, span, long);
      // Two groups of horizontal air intakes interrupt the film glass
      // below the stepped floors. The two buildings face opposite ways.
      const returnBay = j === 1 || j === curve.length - 3;
      if (returnBay || (!long && (j === 2 || j === 3))) {
        const lo = lobby + pitch * (returnBay ? 24 : 11) + .577;
        sheet(plant, face, lo, lo + 2.456, -span / 2, span / 2, .16);
        box(face, dark, 0, lo + .024, .151, span, .112, .154);
        box(face, frame, 0, lo + 2.456, .134, span, .105, .168);
      }
    });
    if (!long) {
      for (const s of [-1, 1]) {
        const path = shift(f, s * w * .177, .883);
        cap(path, bronze, 0, (lobby + shoulder) / 2, .012, .186, shoulder - lobby, .249);
      }
    }
    jamb(k, t, i);
  }
}

function towerSite(east: boolean, way: number, anchor: Point): ShanghaiSite {
  return {
    key: east ? 'shiliupuXinyuan268' : 'shiliupuXinyuan318',
    ways: [way],
    build(lots, material, font) {
      const k = plaza(east ? 'Xinyuan Zhongshan South 268' : 'Xinyuan Zhongshan South 318',
        anchor, lots, material, font);
      const t = towerAxes(k.outline(way), east);
      towerDoor(k, t);
      shaft(k, t);
      cornerSteps(k, t);
      return k.complete();
    },
  };
}

export const tower268 = towerSite(true, 505655117, [-51.85, 3322.75]);
export const tower318 = towerSite(false, 505655118, [-104.8, 3326.75]);
