import * as THREE from 'three';
import { bent, both, casework, pi, podium, stamp, type Exhibit, type Frame, type Paint, type Palette } from './space-shanghai-bund-consulate-gallery-kit';

// The Rambouillet pair has an Etruscan silhouette, thin colour bands and
// pastoral decoration. The relief is original, built directly on the vessel.
function sheep(f: Frame, m: Palette) {
  stamp(f, m.silk, .044, .030, 18);
  for (const k of [-1, 1]) {
    f.line(m.dark, [k * .013, -.006, .001], [k * .015, -.021, .001], .0022, .0016);
    f.line(m.dark, [k * .009, -.006, .001], [k * .008, -.019, .001], .0022, .0016);
  }
  stamp(f.at(0, .001, .0018), m.terra, .022, .0115);
  stamp(f.at(-.019, .009, .0022), m.terra, .006, .012, 8, .34);
  stamp(f.at(-.024, .015, .0028), m.dark, .009, .005, 10, .16);
  stamp(f.at(.021, .003, .0028), m.terra, .007, .0028, 7, .42);
  stamp(f.at(-.024, .017, .0034), m.silk, .00125, .00135, 6);
  for (const s of both) for (let k = 0; k < 3; k++) {
    const a = (k - 1) * .41;
    stamp(f.at(s * .034, -.008 + k * .007, .0013), m.green, .0022, .006, 7, a);
  }
}

function garland(f: Frame, m: Palette, r: number, y: number, n: number) {
  for (let i = 0; i < n; i++) {
    const a = i * 2 * pi / n;
    const v = f.at(0, y - .005 * Math.cos(a * 4), 0, a).at(0, 0, r);
    stamp(v, m.green, .0091, .0037, 7, i % 2 ? .53 : -.53);
    if (i % 3 === 0) stamp(v.at(.006, .005, .0008), m.rose, .0041, .0042, 7);
  }
}

function dairy(f: Frame, m: Palette) {
  f.turn(m.china, 0, 0, 0, [[.037, 0], [.041, .006], [.039, .014], [.024, .022],
    [.027, .029], [.059, .063], [.068, .083], [.070, .131], [.063, .153],
    [.048, .165], [.047, .188], [.056, .199], [.055, .204], [.049, .204],
    [.044, .192], [.043, .168], [.051, .142]], 24);
  for (const [y, r, h, dr, paint] of [
    [.003, .0419, .007, 0, m.terra], [.022, .025, .008, .004, m.ink],
    [.041, .0398, .008, .0075, m.terra], [.056, .0542, .0037, .0037, m.ink],
    [.067, .0615, .003, .0016, m.gilding], [.139, .0682, .003, -.0004, m.ink],
    [.149, .0658, .008, -.007, m.terra], [.167, .049, .009, -.0004, m.dark],
    [.187, .048, .005, .004, m.terra], [.198, .0563, .006, 0, m.gilding],
  ] as const) f.turn(paint, 0, y, 0, [[r, 0], [r + dr, h]], 24);
  for (const s of both) {
    const a = f.at(0, .104, 0, s < 0 ? pi : 0);
    stamp(a.at(0, 0, .0707), m.terra, .047, .034, 20);
    sheep(a.at(0, 0, .0717), m);
  }
  garland(f, m, .0596, .064, 21);
  bent(f, m.china, [[.055, .141, 0], [.087, .172, 0], [.106, .232, 0],
    [.076, .241, 0], [.048, .202, 0]], .0077, 15, 7);
  bent(f, m.terra, [[.055, .141, .006], [.087, .172, .006], [.106, .232, .006],
    [.076, .241, .006], [.048, .202, .006]], .0019, 12, 4);
  f.ball(m.terra, .068, .153, .004, .009, .008, .009);
}

function sugar(f: Frame, m: Palette) {
  f.turn(m.china, 0, 0, 0, [[.051, 0], [.053, .008], [.032, .017], [.039, .032],
    [.074, .045], [.097, .066], [.109, .112], [.112, .126], [.105, .128], [.1, .111],
    [.093, .077], [.066, .052], [.027, .043]], 28);
  f.shape(m.china, new THREE.CircleGeometry(.0275, 16).rotateX(-pi / 2), 0, .043, 0);
  f.turn(m.terra, 0, 0, 0, [[.053, .002], [.0536, .009], [.036, .018]], 18);
  f.turn(m.ink, 0, 0, 0, [[.078, .047], [.088, .056]], 28);
  f.turn(m.terra, 0, 0, 0, [[.1088, .108], [.1116, .118]], 28);
  f.turn(m.gilding, 0, 0, 0, [[.1127, .123], [.113, .127], [.106, .1287]], 28);
  garland(f, m, .104, .085, 30);
  stamp(f.at(0, .088, .1065), m.terra, .028, .014);
  stamp(f.at(0, .088, .1075), m.silk, .022, .011);
  stamp(f.at(0, .088, .1084), m.green, .005, .009, 9, .746);
}

function urn(f: Frame, m: Palette, tall: boolean) {
  const slip = tall ? m.terra : m.inlay;
  const contrast = tall ? m.inlay : m.terra;
  f.turn(slip, 0, 0, 0, [[.056, 0], [.065, .009], [.04, .022], [.027, .036],
    [.084, .097], [.104, .163], [.097, .19], [.046, .222],
    [.047, .277], [.063, .281], [.063, .291], [.051, .292], [.039, .257]], 18);
  f.turn(contrast, 0, 0, 0, [[.092, .119], [.105, .162], [.1032, .177]], 18);
  f.turn(contrast, 0, 0, 0, [[.0468, .238], [.0473, .258]], 18);
  for (const sign of both) {
    const a = f.at(0, 0, 0, sign < 0 ? pi : 0);
    bent(a, slip, [[.086, .19, 0], [.114, .24, 0], [.086, .271, 0], [.046, .256, 0]], .01);
  }
  for (let i = 0; i < 14; i++) {
    const a = f.at(0, .149, 0, i * pi / 7);
    stamp(a.at(0, 0, .103), slip, .011, .017, 7, .55);
  }
}

// The window room pairs a Rococo turquoise body with a cobalt cover.
export function finial(f: Frame, m: Palette, colour: Paint) {
  f.turn(colour, 0, 0, 0, [[.089, 0], [.061, .034], [.057, .061],
    [.081, .092], [.087, .107], [.043, .126], [.026, .158]], 18);
  f.turn(m.gilding, 0, .111, 0, [[.084, 0], [.035, .025], [.014, .047]], 18);
  f.ball(m.gilding, 0, .169, 0, .022, .036, .022, 1);
}

function rococo(f: Frame, m: Palette) {
  f.turn(m.gilding, 0, 0, 0, [[.108, 0], [.115, .014], [.093, .047], [.071, .059]], 24);
  f.turn(m.jade, 0, 0, 0, [[.088, .048], [.058, .087], [.054, .119], [.106, .161],
    [.184, .207], [.194, .302], [.178, .38], [.168, .432], [.184, .451],
    [.164, .463], [.148, .488], [.085, .501]], 24);
  f.turn(m.gilding, 0, 0, 0, [[.06, .104], [.058, .123], [.096, .151]], 18);
  f.turn(m.gilding, 0, 0, 0, [[.167, .422], [.186, .443], [.184, .463]], 24);
  f.turn(m.gilding, 0, 0, 0, [[.189, .228], [.191, .248]], 24);
  for (const s of both) {
    const side = f.at(0, 0, 0, s < 0 ? pi : 0);
    bent(side, m.gilding, [[.168, .243, 0], [.226, .291, 0], [.25, .397, 0],
      [.218, .452, 0], [.183, .431, 0]], .013, 11);
    bent(side, m.jade, [[.171, .264, .011], [.221, .323, .011], [.222, .405, .011],
      [.186, .421, .011]], .007, 7);
    for (const [d, w, h, mat] of [[.195, .083, .099, m.gilding],
      [.196, .074, .091, m.silk], [.197, .068, .083, m.china]] as const) stamp(side.at(0, .317, d), mat, w, h, 22);
    for (let i = 0; i < 6; i++) {
      const a = i * pi / 3;
      stamp(side.at(.021 * Math.cos(a), .317 + .021 * Math.sin(a), .1979), i % 2 ? m.rose : m.red, .021, .014, 9, a);
    }
    stamp(side.at(0, .317, .1986), m.gilding, .013, .014, 9);
  }
  finial(f.at(0, .499, 0), m, m.cobalt);
  for (let i = 0; i < 18; i++) {
    const a = f.at(0, 0, 0, 2 * pi * i / 18);
    a.ball(m.gilding, 0, .47, .161, .0096, .014, .0096);
  }
}

function cup(f: Frame, m: Palette, colour: Paint) {
  f.turn(m.china, 0, 0, 0, [[.054, 0], [.091, .013], [.089, .021],
    [.049, .01], [.022, .009], [.023, .018], [.042, .05], [.045, .093],
    [.04, .093], [.038, .045], [.021, .021]], 14);
  f.turn(colour, 0, 0, 0, [[.0435, .067], [.0451, .084]], 14);
  f.shape(m.china, new THREE.CircleGeometry(.0217, 14).rotateX(-pi / 2), 0, .0215, 0);
  f.turn(m.gilding, 0, .084, 0, [[.0454, 0], [.046, .008], [.041, .01]], 14);
  bent(f, m.gilding, [[.043, .075, 0], [.067, .079, 0], [.069, .052, 0], [.038, .042, 0]], .0034);
}

export function gardenCases(e: Exhibit) {
  const { room, m } = e;
  const dairyTable = casework(room.at(3.641, 0, 11.219), e,
    { width: 2.748, depth: .967, bottom: .969, top: 2.032, label: 'RAMBOUILLET', fabric: m.ink, tiers: 3 });
  dairy(podium(dairyTable.at(-.216, 0, .157), m, .178, .272), m);
  sugar(podium(dairyTable.at(.187, 0, .148), m, .178, .185), m);
  for (const s of both) {
    urn(podium(dairyTable.at(s * .939, 0, -.046), m, .218, .128, m.terra), m, s === 1);
  }
  const early = casework(room.at(-3.641, 0, 11.219), e,
    { width: 2.872, depth: 1.152, bottom: .876, top: 2.12, label: 'ROCAILLE', fabric: m.celadon, tiers: 3 });
  rococo(podium(early.at(0, 0, -.053), m, .317, .127, m.ink), m);
  for (const s of both) {
    const set = podium(early.at(s * .902, 0, .011, s * .353), m, .269, .194, m.ink);
    cup(set.at(-.101, 0, .086, -.217), m, m.rose);
    cup(set.at(.109, 0, -.076, .774), m, m.jade);
  }
}
