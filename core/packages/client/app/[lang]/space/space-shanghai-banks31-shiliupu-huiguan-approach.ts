import { IcosahedronGeometry, LatheGeometry, SphereGeometry, Vector2 } from 'three';
import type { Plan } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { foot, street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';

const axis: [number, number, number] = [-395.9, 3036.9, Math.atan2(-14.1, 38.6)];

// Cycads in black planters flank the hotel's inner entrance. Keep them
// low so the lanterns and the lettering read from across the service road.
function cycad(k: Street, u: number, d: number, turn: number) {
  const { f, dark, hedge } = k;
  const section = [.344, .376, .455, .509, .512, .056]
    .map((r, i) => new Vector2(r, [0, .157, .559, .621, .697, .715][i]));
  k.g.add(new LatheGeometry(section, 12), dark.material, f(u, foot - .016, d));
  dark.strut(f(u, .778, d), f(u, 1.266, d), .253, 7);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.399 + turn, c = Math.cos(a), s = Math.sin(a);
    const reach = 1.037 - .648 * i / 13;
    const point = (j: number, side: number) => {
      const q = j / 6, w = side * (.015 + .146 * Math.sin(Math.PI * q));
      return f(u + c * q * reach - w * s,
        1.221 + 1.637 * q - (1.869 - 1.471 * i / 13) * q * q, d + s * q * reach + w * c);
    };
    for (let j = 0; j < 6; j++) hedge.quad(point(j, -1), point(j, 1), point(j + 1, 1), point(j + 1, -1));
  }
}

function riverview(k: Street) {
  const { f, dark, roof, pier, warm } = k;
  // The hotel and two east wings are on opposite sides of the hotel
  // driveway. Keep the south exit open onto Huiguan Lane.
  k.island([[-2.749, 7.874], [-8.591, -32.064], [-6.161, -33.458],
    [50.883, -35.199], [54.409, -33.199], [55.279, 7.639]]);
  k.walk(-.13, 54.87, 7.479, 3.554, -1);
  k.walk(3.117, 42.779, -29.688, 3.287, 1);
  const lane: Plan = [[-8.355, -31.468], [7.149, -31.521], [9.51, -30.865], [32.218, -30.886],
    [34.269, -31.674], [54.393, -32.986], [54.372, -34.311], [-7.033, -32.693]];
  k.island(lane, foot + .029, roof);
  for (const s of [-1, 1]) {
    cycad(k, 20.562 + s * 13.961, -21.352, 4.611 * s);
    cycad(k, 20.562 + s * 15.004, -21.828, 1.949 * s);
    for (const z of [-26.333, -23.871]) {
      const x = 20.562 + s * 13.667;
      dark.strut(f(x, foot, z), f(x, 1.046, z), .257, 8);
      warm.strut(f(x, .827, z), f(x, .956, z), .265, 8);
    }
    for (let j = 0; j < 4; j++) {
      const x = 20.562 + s * (13.657 + j * 2.625);
      box(f, pier, x, foot + .021, -28.237, .092, .037, 2.356);
    }
  }
  // South service doors and the line of plane trees along the lane.
  for (const x of [2.628, 12.426, 20.92, 30.183, 39.052, 50.326])
    k.tree(x, 3.85, 3.819, 2.249, 7.851 + .819 * Math.sin(x));
  for (const d of [-23.471, -13.917, -4.918]) k.tree(49.624, d, 4.345, 5.621, 9.339 + Math.sin(d));
  for (const [u, d] of [[3.414, -26.094], [39.485, -26.169], [46.064, 5.51]])
    k.lamp(u, d, d < 0 ? Math.PI : 0);
}

function shangshuGate(k: Street) {
  const g = shift(k.f, 102.215, -29.896, -1.6783);
  const { frame, warm, dark, hedge } = k;
  k.pavingBlock(g, dark, 0, .912, 9.373, 22.691, .444);
  k.pavingBlock(g, dark, 10.626, 1.433, 9.369, .747, .757);
  box(g, hedge, -.186, .941, 8.749, 21.433, .644, 1.253);
  for (let j = -10; j <= 10; j++) {
    const shrub = new IcosahedronGeometry(.642 + .095 * Math.sin(5.701 * j));
    shrub.scale(1.143, .738, .905).rotateY(j * 3.883);
    k.g.add(shrub, hedge.material, g(j, 1.065, 8.803));
  }
  const pole = shift(g, 2.066, 7.818);
  frame.strut(pole(0, foot), pole(0, 4.048), .144, 8);
  k.g.add(new SphereGeometry(.294, 10, 7), warm.material, pole(0, 4.154));
  for (let i = 0; i < 4; i++) {
    const branch = shift(pole, 0, 0, i * Math.PI / 2 - .366);
    frame.chain([branch(0, 3.89), branch(.543, 3.932), branch(.816, 3.778), branch(.816, 3.532)], .083, 5);
    k.g.add(new SphereGeometry(.283, 10, 6), warm.material, branch(.816, 3.354));
    frame.strut(branch(.816, 3.557), branch(.816, 3.645), .297, 8);
  }
}

function zhongshan(k: Street) {
  const { f, dark, hedge, roof, frame } = k;
  k.island([[60.43, 7.853], [59.523, -36.871], [60.677, -40.783],
    [94.728, -52.695], [102.586, -54.673], [113.428, -50.287], [126.448, 1.572],
    [115.927, 7.502], [99.874, 7.868]]);
  k.walk(101.518, 115, 7.218, 2.561, -1);
  // Step squares span the two entrances behind the planted verge. The
  // northern doors face a slightly different bearing on the same road.
  for (const [u, d, a, span] of [[109.502, -30.161, -.106, 13.115], [109.234, -.438, .006, 15.142]]) {
    const x = u - 2.739;
    for (let j = -3; j <= 3; j++)
      box(f, roof, x + a * j, foot + .006, d + j * 1.787, span, .024, .107);
  }
  const verge: [number, number][] = [[112.964, -43.996], [117.078, -29.213],
    [121.06, -12.557], [122.919, -5.745], [122.726, .815], [119.134, 1.782],
    [114.181, -12.827], [111.146, -31.115], [109.861, -39.969]];
  k.island(verge, .384, hedge);
  shangshuGate(k);
  for (const [u, d] of [[116.411, -17.269],
    [118.161, -10.873], [119.613, -6.664], [121.018, -.118]]) {
    k.groveTree(u, d, 8.798 + Math.sin(d), -.23);
  }
  for (const x of [67.741, 77.891, 88.582, 99.442]) k.tree(x, -44.326 - (x - 74) * .084, 3.615, 3.179, 8.52);
  for (const [u, d] of [[63.301, -29.262], [64.389, -18.613],
    [109.581, 3.977]]) k.tree(u, d, 2.919, 2.334, 7.824);
  for (const [u, d] of [[114.029, -17.188], [117.419, 4.316]]) {
    k.lamp(u, d, Math.PI / 2);
    for (const s of [-1, 1]) {
      const x = u - 2.988, z = d + .819 * s;
      k.pavingBlock(f, dark, x, .577, z, .461, .467);
      box(f, frame, x, .574, z, .494, .076, .497);
    }
  }
}

export const riverviewCourt = street('shiliupuRiverview', 'shiliupuRiverviewCourt',
  [447024807], [-379.95, 3020.65], riverview, axis);
export const quayCourt = street('shiliupuHuiguanEast', 'shiliupuQuayCourt',
  [1460171664, 1460171665], [-322.55, 2992.45], zhongshan, axis);
