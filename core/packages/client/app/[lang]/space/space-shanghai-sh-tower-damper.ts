import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { panel, type Lot } from './space-shanghai-block';
import { at, circle, tau } from './space-shanghai-tower-layout';
import { bay, damperKit, deck, rad, upper, type DamperKit } from './space-shanghai-sh-tower-damper-kit';
import { magneticBrake } from './space-shanghai-sh-tower-damper-machine';
import { windGallery } from './space-shanghai-sh-tower-damper-art';
import { goldModel } from './space-shanghai-sh-tower-damper-model';
import { theatre } from './space-shanghai-sh-tower-damper-theatre';

// The upper drum, both structural slabs, rail, twelve suspension cables,
// glass Eye and radial ceiling are in the existing tower. This group only
// supplies the public exhibition and the fittings visible from its galleries.
export function shanghaiDamper(lots: Lot, material: MaterialFactory, font: Font) {
  const k = damperKit(lots, material, font);
  magneticBrake(k);
  enclosure(k);
  displayWindows(k);
  windGallery(k);
  goldModel(k);
  doorway(k, 22.5, false);
  doorway(k, 292.5, false);
  doorway(k, 292.5, true);
  theatre(k);
  return k.group();
}

function enclosure(k: DamperKit) {
  const { m, g, pin, lines } = k;
  // The service-core cap and the bare deck both end at local y=0. A
  // continuous thin terrazzo finish hides that seam, including in reflections.
  const plan = circle(14.052);
  g.extrude({ points: plan, holes: [circle(6.52)] }, -.002, deck + .002, m.floor);
  pin([0, .0004, 0], [0, .004, 0], 6.535, m.black, 64);
  g.extrude({ points: plan, holes: [circle(7.073)] }, 3.431, .102, m.liner);
  const flat = 13.67, w = 2 * flat * Math.tan(tau / 32);
  for (let i = 0; i < 16; i++) {
    const a = i * 22.5, f = bay(a, flat);
    panel(g, f, [w + .008, 3.41, .068], [0, 1.735, -.034], m.liner);
    panel(g, f, [w - .018, .126, .058], [0, .101, .022], m.basalt);
    panel(g, f, [w - .077, .012, .014], [0, .174, .021], m.bronze);
    panel(g, f, [w - .018, .175, .218], [0, 3.349, .087], m.black);
    panel(g, f, [w - .103, .013, .029], [0, 3.25, .089], m.iron);
    const span = 2 * 11.82 * Math.tan(tau / 32), track = bay(a, 11.82);
    panel(g, track, [span, .052, .089], [0, 3.401, 0], m.black);
    for (const side of [-1, 1])
      lines(m.basalt).strut(f(side * 1.351, 3.421, .197), f(side * 1.351, 3.421, 5.711), .021);
    for (const u of [-1.33, 0, 1.33]) {
      if (i === 9 && !u) continue; // Canopy of the scale model.
      const lamp = track(u, 3.247), tip = track(u, 3.126);
      pin(track(u, 3.397), lamp, .038, m.iron, 8);
      pin(lamp, tip, .089, m.black, 10, .111);
      pin(tip, track(u, 3.119), .077, m.spot, 10, .07);
    }
    for (const side of [-1, 1]) {
      const x = a + 5.625 * side;
      const inlet = (y: number) => at(rad(x), y, 9.227);
      lines(m.basalt).strut(inlet(3.435), inlet(3.402), .454, 12);
      k.flushDisc(inlet(3.402), .227, m.basalt, false);
      k.flushDisc(inlet(3.396), .184, m.black, false);
      k.flushDisc(inlet(3.388), .126, m.iron, false);
    }
    // Fine joints are seated in the finished floor. They do not bridge
    // the service pit or the step up to the model.
    for (let n = 0; n < 3; n++) {
      const p = rad(a + n * 7.5);
      lines(m.basalt).strut(at(p, deck + .0006, 7.31), at(p, deck + .0006, 13.734), .006, 4, .0018);
    }
  }
  for (const r of [8.28, 10.36, 12.44]) lines(m.basalt).chain(
    circle(r).map(([x, z]) => [x, deck + .0005, z]), .006, 4, true, .0016);
}

function displayWindows(k: DamperKit) {
  const { g, m, lines, text } = k;
  // Follow the inner structural octagon. The visible public route remains
  // outside the protection system. The 125F poles stand at radius 7.45 m.
  const radius = 7.201, w = 2 * radius * Math.tan(tau / 16);
  for (let i = 0; i < 8; i++) {
    const a = i * 45, f = bay(a, radius, false);
    panel(g, f, [w + .076, .225, .139], [0, .145, .036], m.basalt);
    panel(g, f, [w + .059, .484, .146], [0, 3.202, .047], m.black);
    for (const u of [-.5 * w, -.16667 * w, .16667 * w]) {
      panel(g, f, [.053, 2.742, .082], [u, 1.611, .028], m.basalt);
      panel(g, f, [.012, 2.708, .006], [u, 1.611, .071], m.iron);
      const end = u + w / 3;
      lines(m.glass).quad(f(u, .235), f(end, .235), f(end, 2.975), f(u, 2.975));
    }
    for (const y of [.26, 2.953]) panel(g, f, [w + .046, .034, .141], [0, y, .039], m.bronze);
    for (const u of [-2.02, 0, 2.02]) {
      panel(g, f, [.061, .07, .19], [u, .916, .149], m.iron);
      lines(m.iron).strut(f(u, .917, .211), f(u, .968, .211), .037, 6);
    }
    lines(m.bronze).strut(f(-w / 2 - .085, .963, .211), f(w / 2 + .085, .963, .211), .059, 10);
    if (i % 2) {
      // Blackouts opposite the brighter display walls stop the two
      // projections fighting one another. Four bays remain fully transparent.
      panel(g, f, [w - .06, 2.704, .067], [0, 1.609, -.053], m.black);
      for (let n = 0; n < 48; n++) {
        const u = (n - 23.5) * .115;
        panel(g, f, [.042, 2.635, .031], [u, 1.606, -.013], m.basalt);
      }
    }
    if (i % 2 === 0) {
      panel(g, f, [1.133, .143, .33], [0, 3.163, -.175], m.basalt);
      for (const u of [-.469, .469]) lines(m.iron).strut(f(u, 3.221, -.261), f(u, 3.257, .003), .043);
      panel(g, f, [.985, .035, .134], [0, 3.076, -.266], m.spot);
    }
    if (i === 6) text(f, '1000 T', [0, 3.174, .125], .778, .169, m.white);
    if (i === 1) {
      text(f, '天时632', [0, 1.834, .082], 1.837, .314, m.white);
      text(f, 'SKY632', [0, 1.432, .081], .958, .132, m.aqua);
    }
  }
}

// The lift landings mark the limits of the visit. Both jambs terminate in
// closed sliding doors. There is no opening to the mechanical void behind.
function doorway(k: DamperKit, a: number, high: boolean) {
  const { m, g, lines, text } = k;
  const f = bay(a, high ? 13.968 : 13.584), y = high ? upper : deck;
  panel(g, f, [2.816, 2.974, high ? .421 : .093], [0, y + 1.486, high ? -.208 : -.044], m.basalt);
  panel(g, f, [1.963, 2.369, .053], [0, y + 1.192, .047], m.black);
  for (const s of [-1, 1]) {
    panel(g, f, [.959, 2.328, .048], [s * .485, y + 1.174, .083], m.iron);
    panel(g, f, [.066, 2.463, .126], [s * 1.011, y + 1.232, .083], m.bronze);
    panel(g, f, [.011, 2.284, .005], [s * .948, y + 1.175, .109], m.steel);
  }
  panel(g, f, [2.093, .096, .131], [0, y + 2.425, .086], m.bronze);
  panel(g, f, [2.049, .018, .037], [0, y + 2.37, .099], m.spot);
  panel(g, f, [.117, .382, .019], [1.22, y + 1.157, .029], m.black);
  for (const dy of [-.068, .068]) {
    k.disc(f, 1.22, y + 1.158 + dy, .041, .035, m.bronze, 10);
    k.disc(f, 1.22, y + 1.158 + dy, .044, .023, m.iron, 10);
  }
  lines(m.steel).strut(f(-.983, y + .009, .106), f(.983, y + .009, .106), .137, 4, .016);
  text(f, high ? '126' : '125', [0, y + 2.717, .013], .352, .159, m.white);
}
