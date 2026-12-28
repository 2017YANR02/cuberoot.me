import type { Face, Plan } from './space-shanghai-block';
import { bay, both, type Gallery } from './space-shanghai-bund01-studio';
import { bench, steelLeaf } from './space-shanghai-bund01-windows';
import labels from './space-shanghai-inscriptions.json';

const rightAngle = Math.PI / 2;

// All public-facing finishes return onto the real core. At the entry, one
// side of the U is deliberately left open for the central passenger lift.
export function plasterWall(k: Gallery, f: Face, w: number) {
  const { box, height, m } = k;
  box(m.white, 0, height / 2, -.079, w, height + .048, .219, f);
  box(m.trim, 0, .041, .036, w - .003, .085, .026, f);
  box(m.shadow, 0, height - .012, .037, w - .011, .043, .059, f);
  box(m.nickel, 0, height - .072, .036, w - .013, .018, .031, f);
}

export function passengerLift(k: Gallery, f: Face, level: string) {
  const { box, m, letters } = k;
  box(m.iron, 0, 1.182, .051, 1.753, 2.373, .108, f);
  for (const s of both) {
    box(m.nickel, s * .364, 1.127, .113, .72, 2.244, .039, f);
    box(m.lacquer, s * .771, 1.164, .133, .084, 2.332, .157, f);
    box(m.nickel, s * .837, 1.174, .099, .088, 2.336, .149, f);
    box(m.brass, s * .835, 1.145, .181, .012, 2.276, .017, f);
  }
  box(m.nickel, 0, 2.324, .132, 1.769, .136, .161, f);
  box(m.iron, 0, 2.326, .219, .492, .085, .018, f);
  letters(m.opal, f, level, 0, 2.327, .232, .039, .056);
  box(m.lacquer, 1.176, 1.184, .069, .126, .388, .061, f);
  for (const y of [1.102, 1.221]) {
    box(m.nickel, 1.176, y, .102, .076, .075, .019, f);
    box(m.opal, 1.176, y, .116, .038, .006, .007, f);
  }
  box(m.nickel, 0, .013, .162, 1.741, .029, .265, f);
  for (const z of [.219,.251,.278]) box(m.iron, 0, .029, z, 1.407, .004, .008, f);
}

export function serviceDoor(k: Gallery, f: Face, w: number, indexed: boolean) {
  const { box, m } = k;
  box(m.shadow, 0, 1.105, .053, w + .133, 2.219, .081, f);
  box(m.trim, 0, 1.082, .094, w - .029, 2.14, .057, f);
  for (const s of both) box(m.nickel, s * (w / 2 + .019), 1.094, .111, .039, 2.193, .075, f);
  box(m.nickel, 0, 2.176, .112, w + .066, .046, .077, f);
  box(m.iron, .5 * w - .124, 1.02, .143, .069, .172, .052, f);
  box(m.nickel, .5 * w - .185, 1.047, .191, .182, .029, .046, f);
  if (indexed) {
    box(m.lacquer, -.5 * w - .215, 1.522, .064, .179, .194, .047, f);
    for (const y of [1.473, 1.534, 1.558]) {
      box(m.trim, -.5 * w - .212, y, .09, y < 1.5 ? .083 : .111, .008, .007, f);
    }
  }
}

// An old black steel window is framed in the new transparent entrance.
// The centre panes are fixed, with clear routes on both sides of the object.
function retainedSash(k: Gallery) {
  const { m, box, pane, edge, height } = k;
  const f = edge(6.103, 18.095, -rightAngle);
  const w = 2.271;
  box(m.lacquer, 0, .328, 0, w, .65, .178, f);
  box(m.iron, 0, .653, 0, w + .079, .043, .227, f);
  for (const side of both) {
    box(m.iron, side * (w / 2 - .042), 1.666, 0, .087, 3.344, .163, f);
    box(m.nickel, side * (w / 2 - .037), 3.338, 0, .094, .032, .174, f);
    box(m.iron, side * (w / 2 - .037), (height + 3.342) / 2, 0, .024, height - 3.32, .024, f);
  }
  pane(m.clear, f, 0, 1.936, -.01, w - .146, 2.562);
  for (const j of bay(5)) {
    const x = (j - 2) * .353, w0 = j % 2 ? .035 : .024;
    box(m.iron, x, 1.967, .003, w0, 2.608, .061, f);
  }
  for (const y of [1.174,1.687,2.201,2.712,3.226]) {
    box(m.iron, 0, y, -.003, w - .149, y > 2.7 ? .052 : .026, .063, f);
  }
  box(m.lacquer, 0, 3.291, 0, w, .088, .184, f);
  for (const s of both) {
    box(m.brass, s * .059, 1.507, .046, .022, .114, .037, f);
    box(m.brass, s * .092, 1.532, .077, .101, .026, .032, f);
  }
  box(m.stone, 0, .042, -.003, w + .045, .094, .279, f);
  box(m.trim, 0, .342, .099, 1.573, .232, .021, f);
  k.letters(m.iron, f, labels.bundJiushiArt, 0, .344, .113, .946, .093);
}

function glassDoors(k: Gallery) {
  const { m, box, pane, edge, height } = k;
  const f = edge(10.625, 18.069, rightAngle);
  for (const s of both) {
    const outer = s * 1.881, inner = s * .994;
    box(m.iron, outer, height / 2, -.002, .076, height + .011, .116, f);
    box(m.iron, inner, 1.328, -.017, .067, 2.668, .113, f);
    pane(m.clear, f, s * 1.439, 1.371, 0, .857, 2.509);
    box(m.iron, s * 1.439, .085, -.022, .856, .155, .086, f);
    box(m.iron, s * 1.439, 1.329, -.007, .897, .039, .049, f);
    const leaf: Face = (u, y, d = 0) => f(s * (.994 - d), y, .482 + s * u);
    steelLeaf(k, leaf, .934, 2.605, .023, s);
  }
  box(m.iron, 0, 2.656, .003, 3.837, .098, .131, f);
  pane(m.clear, f, 0, (2.689 + height) / 2, 0, 3.705, height - 2.68);
  for (const j of bay(5)) box(m.iron, (j - 2) * .623, (height + 2.69) / 2, 0, .036, height - 2.669, .056, f);
  box(m.iron, 0, height - .038, 0, 3.847, .09, .142, f);
  box(m.brass, 0, .004, .006, 1.945, .014, .133, f);
}

function coatCheck(k: Gallery) {
  const { m, box, edge } = k;
  const f = edge(5.615, 10.961, 0);
  box(m.lacquer, 0, 1.951, -1.969, 8.969, .622, .084, f);
  for (const x of [-3.924, -1.988, -.052, 1.884, 3.82]) {
    box(m.iron, x, 1.945, -1.914, 1.896, .606, .03, f);
  }
  // Three independent black counters are let between the existing columns.
  for (const [u, v] of [[.91, 3.276], [3.705, 6.816], [7.245, 10.316]]) {
    const x = (u + v) * .5 - 5.615, w = v - u - .024;
    box(m.iron, x, .062, 0, w - .118, .134, .667, f);
    box(m.lacquer, x, .574, 0, w, .922, .772, f);
    box(m.iron, x, 1.056, 0, w + .022, .049, .812, f);
    box(m.brass, x, 1.022, .388, w - .033, .006, .013, f);
    box(m.nickel, x, .091, .352, w - .116, .014, .029, f);
    for (const s of both) box(m.iron, x + s * w / 6, .566, .388, .012, .891, .007, f);
    for (const i of bay(4)) {
      box(i % 2 ? m.pale : m.mist, x + w * .313 + i * .005, 1.086 + i * .007,
        .139, .18, .006, .256, f);
    }
  }
}

export function galleryCore(k: Gallery) {
  const { edge } = k;
  // The former stores and service shafts are not part of the public route.
  const court: Plan = [
    [13.06,10.84], [26.08,10.84], [26.08,27.81], [10.09,27.81],
    [10.09,20.02], [16.02,20.02], [16.02,16.01], [13.06,16.01],
  ];
  court.forEach(([x,z], i) => {
    const [u,v] = court[(i + 1) % court.length];
    plasterWall(k, edge((u + x) * .5, (v + z) * .5, Math.atan2(z - v, x - u)), Math.hypot(x - u, z - v) + .071);
  });
  plasterWall(k, edge(14.618, 8.92, 0), 28.964);
  plasterWall(k, edge(29.04, 4.524, -rightAngle), 8.934);
  passengerLift(k, edge(16.02, 18.01, rightAngle), '2');
  serviceDoor(k, edge(12.448, 20.02, Math.PI), 1.154, true);
  passengerLift(k, edge(16.334, 8.92, 0), '2');
  for (const x of [12.93, 20.247, 24.251, 27.036]) {
    serviceDoor(k, edge(x, 8.92, 0), x > 24 ? .965 : 1.162, true);
  }
  serviceDoor(k, edge(13.06, 13.841, rightAngle), .995, false);
  coatCheck(k);
  glassDoors(k);
  retainedSash(k);
  bench(k, [32.36, 19.165], rightAngle, 3.515);
  bench(k, [32.36, 8.286], rightAngle, 3.259);
  bench(k, [18.392, 33.21], 0, 3.427);
  bench(k, [7.03, 22.591], rightAngle, 2.963);
}
