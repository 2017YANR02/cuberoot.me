import { type Studio, both, ceiling, curtain, downlight, grille, pi, plane, print, switchPlate, trim } from './space-shanghai-shimao-river-home-kit';
import { homeFrame, homeWindows } from './space-shanghai-shimao-river-home-windows';

// Add the interior stops half a frame behind the retained exterior mullions.
// All five panels keep the source vertex positions and the original reveals.
function windows(k: Studio) {
  const { m, span, pane } = k;
  for (const window of homeWindows) {
    const { left, right, edge, split, casement, count } = window;
    const lo = window.lo - homeFrame.floor, hi = window.hi - homeFrame.floor;
    const d = edge === 29 ? .17 : edge === 60 ? .34 : edge === 62 ? .36 : .262;
    span(left, right, w => {
      pane(0, (hi + lo) / 2, 0, w, hi - lo);
      trim(k, casement ? m.tile : m.shell, 0, lo / 2 - .003, -d / 2, w, lo + .006, d);
      trim(k, m.plaster, 0, (hi + ceiling + .022) / 2, -d / 2, w, ceiling + .022 - hi, d);
      for (const s of both) {
        trim(k, m.smoke, s * (w / 2 - .017), (hi + lo) / 2, -.033, .034, hi - lo, .066);
        trim(k, m.plaster, s * (w / 2 - .014), (hi + lo) / 2, -(d + .068) / 2, .028, hi - lo, d - .066);
      }
      for (let j = 1; j < count; j++)
        trim(k, m.smoke, w * (j / count - .5), (hi + lo) / 2, -.018,
          casement ? .054 : .056, hi - lo, .036);
      for (const h of [lo + .016, split - homeFrame.floor, hi - .016])
        trim(k, m.smoke, 0, h, -.04, w - .068, .034, .011);
      if (casement) {
        trim(k, m.silver, .072, split - homeFrame.floor + .039, -.069, .117, .017, .032);
        trim(k, m.silver, .024, split - homeFrame.floor + .036, -.049, .024, .073, .019);
      }
    });
  }
  curtain(k, 2.573, .247, 4.912);
  curtain(k, 7.389, 1.214, 4.255);
  k.place(5.965, 0, 17.254, pi, () => curtain(k, 0, 0, 3.42));
  k.place(2, 0, 17.016, pi, () => curtain(k, 0, 0, 3.56));
}

function rooms(k: Studio) {
  const { m, place } = k;
  // The living room projects 895 mm beyond the principal suite. The small
  // cut-out at the back belongs to the next lift core, not to this unit.
  function area(mtl: typeof m.oak, x0: number, x1: number, z0: number, z1: number) {
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    plane(k, mtl, x, 0, z, x1 - x0, z1 - z0, .363, -pi / 2);
    plane(k, m.plaster, x, ceiling, z, x1 - x0, z1 - z0, .506, pi / 2);
  }
  area(m.oak, .026, 5.15, .006, 9.32);
  area(m.oak, 5.15, 9.61, .954, 6.74);
  area(m.tile, 9.61, 12.65, .991, 6.74);
  area(m.tile, .026, 4.47, 9.32, 11.69);
  area(m.oak, 4.47, 5.15, 9.32, 11.69);
  area(m.oak, 5.15, 7.97, 6.74, 11.69);
  area(m.shell, 7.97, 9.91, 7.04, 9.48);
  area(m.oak, .026, 7.97, 11.69, 12.94);
  area(m.oak, .026, 3.97, 12.94, 17.33);
  area(m.oak, 3.97, 7.97, 12.94, 17.542);
  area(m.tile, .026, 3.97, 17.33, 19.22);
  area(m.shale, 7.97, 10.49, 11.69, 18.91);

  // The walls have two lit faces and returns at open doorways. Pocket
  // leaves are retracted, with a clear span rather than a collision plane.
  function straight(x: number, z: number, angle: number, w: number,
    material = m.plaster, base = 0, d = .132) {
    place(x, 0, z, angle, () => {
      const h = ceiling - base;
      for (const s of both) {
        place(0, 0, s * d / 2, s > 0 ? 0 : pi, () => {
          plane(k, material, 0, base + h / 2, 0, w, h, .435);
          if (!base && w > .12) trim(k, material === m.tile ? m.tile : m.linen, 0, .046, .008, w - .011, .092, .017);
        });
        place(s * w / 2, 0, 0, -s * pi / 2, () =>
          plane(k, material, 0, base + h / 2, 0, d, h, 2));
      }
      if (base > .2) plane(k, material, 0, base, 0, w, d, .9, pi / 2);
    });
  }
  const alongX = (a: number, b: number, z: number, mat = m.plaster) =>
    straight((a + b) / 2, z, 0, b - a, mat);
  const alongZ = (x: number, a: number, b: number, mat = m.plaster) =>
    straight(x, (a + b) / 2, pi / 2, b - a, mat);
  function portal(x: number, z: number, width: number, angle = 0) {
    straight(x, z, angle, width, m.plaster, 2.252);
    place(x, 0, z, angle, () => {
      trim(k, m.walnut, 0, 2.227, 0, width + .08, .05, .181);
      for (const s of both)
        trim(k, m.walnut, s * width / 2, 1.101, 0, .054, 2.202, .178);
      trim(k, m.wenge, width / 2 - .053, 1.094, 0, .056, 2.187, .042);
      trim(k, m.silver, width / 2 - .082, .986, 0, .012, .16, .022);
    });
  }
  alongZ(.078, .004, 19.215);
  alongZ(5.151, .043, 5.485);
  alongZ(9.609, .954, 4.703);
  portal(9.609, 5.263, 1.12, pi / 2);
  alongZ(9.609, 5.823, 6.734);
  alongZ(12.595, .992, 6.719, m.tile);
  alongX(5.092, 5.53, 6.74);
  portal(6.11, 6.74, 1.16);
  alongX(6.69, 9.616, 6.74);
  alongX(9.62, 12.654, 6.74, m.tile);
  // The two punched casements have a deep stone reveal on either side.
  alongX(9.635, 10.053, 1.023, m.tile);
  alongX(12.261, 12.621, 1.035, m.tile);
  alongX(.124, 4.47, 9.32);
  alongZ(2.486, 9.364, 11.659, m.tile);
  alongZ(4.47, 9.294, 11.734);
  alongX(.146, 1.224, 11.69, m.tile);
  portal(1.728, 11.69, 1.008);
  alongX(2.232, 3.135, 11.69, m.tile);
  portal(3.65, 11.69, 1.03);
  alongX(4.165, 4.493, 11.69, m.tile);
  alongX(.143, 2.533, 12.94);
  portal(3.09, 12.94, 1.114);
  alongX(3.647, 4.247, 12.94);
  portal(4.82, 12.94, 1.146);
  alongX(5.393, 7.951, 12.94);
  alongZ(3.97, 12.97, 19.309);
  alongX(3.998, 4.624, 17.516);
  alongX(7.292, 7.911, 17.568);
  alongZ(7.97, 6.752, 7.551);
  alongZ(7.97, 8.985, 11.826);
  portal(7.97, 12.362, 1.072, pi / 2);
  alongZ(7.97, 12.898, 18.917);
  alongX(7.984, 10.51, 11.69);
  alongZ(10.49, 11.692, 18.911);
  alongX(7.976, 10.503, 18.911);

  // Original rear balcony, with a two-track slider parked to one side.
  for (const y of [.014, 2.425])
    trim(k, m.silver, 2.025, y, 17.33, 3.784, .028, .118);
  for (const x of [.183, 1.234, 2.256, 3.855])
    trim(k, m.wenge, x, 1.22, 17.331, .056, 2.386, .056);
  for (const x of [.706, 1.747]) k.pane(x, 1.22, 17.328, .991, 2.386);
  trim(k, m.plaster, 2.025, 2.555, 17.33, 3.784, .241, .162);
  trim(k, m.silver, 2.241, .996, 17.279, .025, .292, .048);

  // The return grille spans the change from living to dining. Split
  // downlights and a narrow warm lip define the actual soffit height.
  trim(k, m.plaster, 2.618, 2.534, 6.261, 4.914, .281, .803);
  place(2.62, 0, 5.861, pi, () => grille(k, 0, 0, 4.36, 2.51));
  for (const x of [.852, 2.58, 4.342]) downlight(k, x, 5.61);
  for (const [x,z] of [
    [.86, 1.47], [2.71, 2.78], [4.19, 1.47], [4.04, 4.19],
    [5.93, 2.17], [7.45, 2.34], [7.49, 5.24], [5.97, 5.36],
    [10.69, 2.172], [11.35, 3.61], [11.753, 5.77],
    [1.49, 10.52], [3.44, 10.43], [1.86, 12.25], [6.62, 12.30],
    [4.82, 7.94], [6.747, 8.255], [6.13, 10.531], [3.91, 8.34],
    [2.78, 14.72], [2.54, 16.21], [5.37, 14.27], [5.26, 16.19], [1.986, 18.55],
  ]) downlight(k, x, z);
}

function foyer(k: Studio) {
  const { m, place } = k;
  // Open lift on the private landing. The service door remains shut on the
  // other side of the call station. There is no invented public corridor.
  for (const s of both) {
    trim(k, m.walnut, 8.926, 1.285, 8.268 + s * 1.153, 1.88, 2.57, .085);
    trim(k, m.silver, 7.959, 1.128, 8.268 + s * .69, .22, 2.256, .086);
    trim(k, m.wenge, 7.782, 1.135, 8.268 + s * .835, .183, 2.267, .264);
    trim(k, m.silver, 8.947, .894, 8.268 + s * 1.036, 1.614, .042, .047);
    for (const x of [8.272, 9.643])
      trim(k, m.silver, x, .89, 8.268 + s * 1.074, .022, .032, .08);
    trim(k, m.glow, 8.94, 2.54, 8.268 + s * .843, 1.713, .037, .058);
  }
  trim(k, m.walnut, 9.874, 1.285, 8.268, .071, 2.57, 2.224);
  trim(k, m.silver, 8.952, 2.588, 8.268, 1.865, .081, 2.237);
  trim(k, m.silver, 7.958, 2.292, 8.268, .224, .083, 1.487);
  trim(k, m.wenge, 7.822, 2.46, 8.268, .167, .44, 1.944);
  trim(k, m.wenge, 7.969, .013, 8.268, .202, .026, 1.386);
  trim(k, m.silver, 7.885, 1.108, 9.593, .044, .346, .124);
  for (const y of [1.145, 1.057]) trim(k, m.piano, 7.856, y, 9.593, .016, .041, .047);
  for (const z of [10.11, 11.304]) trim(k, m.wenge, 7.864, 1.123, z, .094, 2.245, .074);
  trim(k, m.walnut, 7.878, 1.093, 10.707, .073, 2.181, 1.123);
  trim(k, m.wenge, 7.858, 2.214, 10.707, .09, .062, 1.136);
  trim(k, m.silver, 7.823, 1.012, 10.264, .04, .209, .058);
  trim(k, m.silver, 7.773, 1.031, 10.336, .069, .032, .17);
  // Entry storage leaves a clear line to the dining table.
  trim(k, m.walnut, 4.77, 1.301, 10.551, .447, 2.602, 2.142);
  for (const s of both) {
    trim(k, m.wenge, 5.022, .393, 10.551 + s * .526, .066, .731, 1.045);
    trim(k, m.wenge, 5.025, 2.132, 10.551 + s * .526, .067, .939, 1.045);
    trim(k, m.gold, 5.067, .648, 10.551 + s * .056, .022, .118, .017);
  }
  trim(k, m.shell, 5.024, .797, 10.551, .526, .061, 2.122);
  trim(k, m.wick, 5.024, 1.644, 10.551, .025, .015, 1.962);
  place(4.984, 0, 10.56, -pi / 2, () => {
    print(k, .35, 1.149, .009, .537, .592, true);
    k.turn(m.aqua, -.396, .826, .115, [[.075,0],[.121,.107],[.077,.218],[.046,.246],[.044,.313],[.035,.31],[.032,.272]], 1, 15);
  });
  // Private cars use the resident card, with no floor keypad.
  trim(k, m.silver, 8.337, 1.29, 7.176, .281, 1.365, .049);
  trim(k, m.piano, 8.337, 1.768, 7.206, .214, .286, .021);
  trim(k, m.piano, 8.337, 1.126, 7.207, .164, .194, .024);
  trim(k, m.wenge, 8.337, 1.126, 7.221, .128, .132, .009);
  trim(k, m.glow, 8.337, 1.208, 7.221, .048, .007, .005);
  trim(k, m.gold, 8.337, .874, 7.209, .047, .045, .02);
  for (let row = 0; row < 5; row++)
    trim(k, m.wenge, 8.337, 1.344 + .012 * row, 7.203, .105, .005, .007);
  switchPlate(k, 7.13, 1.12, 6.811, 3);
  place(7.858, 0, 7.228, pi / 2, () => switchPlate(k, 0, 1.09, 0));
}

export function envelope(k: Studio) {
  rooms(k);
  windows(k);
  foyer(k);
}
