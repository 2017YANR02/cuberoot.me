import { both, pi } from './space-bund-regent-interiors-kit';
import { landing, passage, type Hall } from './space-shanghai-regent-hall-kit';

export const halfBay = .915;
const { north, south, west, east, room, ceiling } = passage;
const axis = (north + south) / 2;

// Restore the two original pearl partitions except for the actual openings.
// The existing floor finish ends at Z=-2.854. Extend it to the new threshold.
function originalEntrance(k: Hall, x: number) {
  const { m, place, bar, box, disc, dot, plane, turn, rod } = k;
  place(x, 0, 0, 0, () => {
    for (const [a, b, low] of [[-.6325, -.544, 0], [.544, 4.0705, 0], [-.544, .544, 2.394]]) {
      box(m.washed, (a + b) / 2, (2.9 + low) / 2, -2.847, b - a, 2.9 - low, .099);
    }
    plane(m.shell, 0, 0, -2.877, 1.086, .046, 'up');
    for (const s of both) {
      bar(m.umber, s * .527, 1.18, -2.846, .034, 2.36, .113);
      bar(m.bronze, s * .534, 1.194, -2.779, .046, 2.387, .026);
      bar(m.gold, s * .515, 1.181, -2.764, .006, 2.362, .005);
    }
    bar(m.umber, 0, 2.377, -2.846, 1.09, .034, .118);
    bar(m.bronze, 0, 2.382, -2.78, 1.113, .043, .026);
    // Leave the hinged leaves open against the west wall. The short return
    // stops before the wardrobe so that a guest can turn into the wash area.
    for (const y of [.245, 1.176, 2.121]) {
      disc(m.gold, -.49, y, -2.787, .014, .116);
      bar(m.bronze, -.507, y, -2.803, .036, .092, .036);
    }
    place(-.487, 0, -2.787, pi / 2 - .028, () => {
      bar(m.walnut, .502, 1.18, 0, 1.002, 2.338, .051);
      plane(m.umber, .489, 1.18, -.026, .974, 2.33, 'back', .31);
      plane(m.maple, .502, 1.18, .027, .925, 2.268, 'front', .34);
      for (const u of [.034, .968]) bar(m.bronze, u, 1.18, .03, .012, 2.288, .011);
      for (const y of [.04, 2.318]) bar(m.bronze, .502, y, .03, .921, .009, .011);
      bar(m.piano, .933, 1.149, -.031, .085, .418, .014);
      bar(m.bronze, .968, 1.148, -.041, .019, .416, .015);
      turn(m.gold, .936, .957, -.044, [[.025, 0], [.03, .006], [.03, .382], [.025, .388]],
        1, 12, pi, pi / 2);
      for (const y of [.959, 1.341]) bar(m.gold, .937, y, -.044, .067, .009, .032);
      dot(m.gold, .508, 1.525, -.03, .012, .009);
      dot(m.piano, .508, 1.525, -.036, .007, .005);
      bar(m.umber, .918, 1.12, .037, .053, .216, .02);
      rod(m.gold, [.918, 1.071, .043], [.918, 1.071, .066], .019);
      bar(m.gold, .865, 1.071, .067, .122, .018, .015);
      dot(m.gold, .918, 1.16, .049, .018, .013);
      bar(m.bronze, .918, 1.16, .058, .023, .009, .008);
      bar(m.gold, 1.003, 1.116, 0, .002, .202, .033);
      bar(m.umber, 1.006, 1.076, 0, .008, .027, .019);
    });
  });
}

// Bay 2 remains closed on this floor. The twin room is several storeys below.
function closedDoor(k: Hall) {
  const { m, bar, plane, dot, turn } = k;
  bar(m.piano, 0, 1.181, -.047, 1.046, 2.362, .096);
  plane(m.umber, 0, 1.182, .004, 1.003, 2.337, 'front');
  dot(m.gold, 0, 1.533, .007, .011, .009);
  dot(m.piano, 0, 1.533, .013, .006, .004);
  bar(m.piano, .422, 1.116, .011, .109, .406, .013);
  bar(m.bronze, .412, 1.116, .017, .078, .399, .009);
  turn(m.gold, .432, .925, .023, [[.026, 0], [.034, .007], [.034, .378], [.026, .385]], 1, 12, pi, -pi / 2);
  bar(m.bronze, .465, 1.117, .024, .008, 2.222, .023);
  for (const y of [.925, 1.31]) bar(m.gold, .429, y, .032, .071, .006, .035);
}

// The recess remains outside Z=-2.90. Only the high-floor rooms need the
// replacement walls in originalEntrance(). The twin keeps its own door.
export function roomNiche(k: Hall, x: number, door: 'existing' | 'closed') {
  const { m, place, bar, dot, plane, lantern, strip, ring, pin } = k;
  const recess = room - south;
  // The bronze bell and illuminated tablet face along the corridor.
  // There is no reliable room-number schedule for these three display bays.
  place(x, 0, room, pi, () => {
    if (door === 'closed') closedDoor(k);
    plane(m.walnut, 0, 0, recess / 2, 2 * halfBay, recess, 'up');
    plane(m.umber, 0, ceiling, recess / 2, 2 * halfBay, recess, 'down');
    pin(-.382, ceiling, .294);
    bar(m.umber, 0, (2.36 + ceiling) / 2, .018, 1.031, ceiling - 2.36, .035);
    for (const s of both) {
      bar(m.umber, s * (halfBay + .51) / 2, ceiling / 2, .017,
        halfBay - .51, ceiling, .034);
      bar(m.bronze, s * .532, 1.181, .037, .039, 2.362, .019);
      bar(m.gold, s * .554, 1.184, .042, .005, 2.369, .013);
      bar(m.umber, s * (halfBay - .02), ceiling / 2, recess / 2, .04, ceiling, recess);
      bar(m.bronze, s * (halfBay - .028), ceiling / 2, recess + .002, .052, ceiling, .008);
    }
    bar(m.bronze, 0, 2.382, .034, 1.113, .044, .028);
    bar(m.umber, -.706, 1.935, .039, .019, 1.398, .009);
    bar(m.gold, -.706, 1.951, .046, .005, 1.367, .008);
    lantern(-.706, .169, 0);
    place(halfBay - .04, 0, .308, pi / 2, () => {
      for (const h of [.987, 1.231]) bar(m.piano, 0, h, .003, .544, .005, .007);
      bar(m.bronze, -.131, 1.109, .006, .254, .237, .01);
      dot(m.piano, -.084, 1.109, .02, .031, .024);
      ring(m.gold, -.084, 1.109, .033, .014, .0014, .014, true, 12);
      bar(m.gold, -.178, 1.109, .014, .04, .007, .006);
      bar(m.gold, .209, 1.867, .011, .006, 1.535, .011);
      bar(m.gold, .125, 1.093, .02, .191, .036, .044);
      bar(m.glow, .125, 1.116, .025, .164, .009, .018);
      // A pair of swept wings marks the sample entrance on the brass rail.
      for (const s of both) strip(m.gold, 8, (u, high) => {
        const t = s > 0 ? u : 1 - u;
        return [.125 + s * (.001 + .073 * t), 1.127 + .028 * Math.sin(2.43 * t)
          + (high ? .009 - .006 * t : 0), .024];
      });
    });
  });
}

// The pale, narrow wall joints run all the way to a dark ceiling reveal.
// The toe light is recessed under the face and stops at every return.
export function wallRun(k: Hall, a: number, b: number, isNorth: boolean) {
  const { m, place, bar, plane } = k;
  const w = b - a;
  place((a + b) / 2, 0, isNorth ? north : south, isNorth ? 0 : pi, () => {
    bar(m.bronze, 0, ceiling / 2, -.045, w, ceiling, .082);
    bar(m.bronze, 0, .038, .002, w, .076, .017);
    bar(m.glow, 0, .087, .007, w - .025, .016, .012);
    bar(m.washed, 0, .11, .004, w, .025, .025);
    bar(m.piano, 0, ceiling - .022, .002, w, .041, .014);
    const count = Math.ceil(w / .742);
    for (let i = 0; i < count; i++) {
      const cx = w * ((i + .5) / count - .5);
      plane(m.reed, cx, 1.354, .008, w / count - .0028, 2.482, 'front', .234);
    }
  });
}

function egress(k: Hall) {
  const { m, place, bar, dot, disc, rod, ball, plane } = k;
  function exitLight(x: number, y: number, z: number, front: number) {
    place(x, y, z, front, () => {
      bar(m.piano, 0, 0, 0, .284, .118, .019);
      bar(m.bronze, 0, 0, .009, .26, .101, .003);
      // Arrow and running figure. Keep these separate from the sign font.
      bar(m.exit, -.065, 0, .012, .092, .01, .002);
      for (const s of both) {
        rod(m.exit, [-.107, 0, .012], [-.08, .021 * s, .012], .009, .003, false);
        bar(m.exit, .061 + .037 * s, 0, .013, .007, .078, .003);
      }
      bar(m.exit, .061, .037, .013, .069, .006, .003);
      dot(m.exit, .051, .021, .013, .008, .002, 8);
      rod(m.exit, [.057, .011, .014], [.045, -.012, .014], .011, .002, false);
      rod(m.exit, [.045, -.01, .014], [.031, -.031, .014], .008, .003, false);
      rod(m.exit, [.043, -.01, .014], [.078, -.032, .014], .008, .003, false);
      rod(m.exit, [.034, .007, .014], [.075, .002, .014], .007, .003, false);
    });
  }
  const service = 4.684;
  place(service, 0, north, 0, () => {
    bar(m.umber, 0, ceiling / 2, -.061, 1.221, ceiling, .089);
    plane(m.walnut, 0, 1.139, .002, 1.08, 2.259, 'front');
    for (const s of both) bar(m.bronze, s * .56, 1.145, .002, .035, 2.287, .033);
    bar(m.bronze, 0, 2.291, .005, 1.156, .044, .045);
    dot(m.gold, .449, 1.076, .017, .026, .031);
    bar(m.bronze, .393, 1.076, .048, .141, .022, .04);
    dot(m.bronze, .449, .969, .013, .019, .015);
    bar(m.umber, -.377, 2.207, .03, .291, .063, .059);
    rod(m.smoke, [-.298, 2.22, .052], [.05, 2.292, .097], .018, .022, false);
    exitLight(0, 2.463, .002, 0);
  });
  for (const x of [-5.095, 8.885]) exitLight(x, .298, north + .02, 0);
  // Recessed speakers and dark hemispheres along the actual centreline.
  for (const x of [-5.56, -.814, 4.012, 8.776]) {
    disc(m.plaster, x, ceiling - .022, axis, .073, .044);
    disc(m.umber, x, ceiling - .045, axis, .057, .012);
    ball(m.piano, x, ceiling - .052, axis, .046, .039, .046, 9);
    disc(m.washed, x + .351, ceiling - .004, axis, .085, .012);
    disc(m.plaster, x + .351, ceiling - .012, axis, .078, .009);
    disc(m.shell, x + .792, ceiling - .012, axis, .048, .027, .048, .79);
  }
  wallRun(k, landing.wall + .392, service - .61, true);
  wallRun(k, service + .61, east, true);
}

export function gallery(k: Hall) {
  const { m, bar, place, plane, pin, dot } = k;
  const doors = [-2.52, 2.281, 7.081];
  plane(m.plaster, (west + east) / 2, ceiling, axis, east - west, south - north, 'down', .295);
  let start = west;
  const carpet = (a: number, b: number) => {
    const w = b - a;
    wallRun(k, a, b, false);
    plane(m.runner, (a + b) / 2, 0, axis, w, south - north, 'up', .175);
    for (const s of both) {
      bar(m.shale, (a + b) / 2, .001, axis + s * .786, w, .0014, .014);
      bar(m.bronze, (a + b) / 2, .0013, axis + s * .766, w, .0016, .004);
    }
  };
  for (const [i, x] of doors.entries()) {
    carpet(start, x - halfBay);
    plane(m.walnut, x, 0, axis, 2 * halfBay, south - north, 'up');
    for (const s of both) {
      bar(m.bronze, x + s * (halfBay - .008), .001, axis, .011, .0016, south - north);
    }
    if (i > 0) originalEntrance(k, x);
    roomNiche(k, x, i > 0 ? 'existing' : 'closed');
    start = x + halfBay;
  }
  carpet(start, east);
  wallRun(k, west, landing.pier - .392, true);
  egress(k);
  for (const s of both) {
    place(s < 0 ? west : east, 0, axis, s * pi / 2, () => {
      bar(m.umber, 0, ceiling / 2, -.047, 1.738, ceiling, .086);
      for (const side of both) {
        plane(m.umber, side * .383, 1.296, .005, .761, 2.473, 'front', .234);
        bar(m.bronze, side * .773, 1.32, .006, .011, 2.616, .018);
      }
      dot(m.gold, -.348, 1.53, .011, .012, .009);
      bar(m.glow, 0, .031, .002, 1.521, .017, .012);
      bar(m.gold, -.094, 1.084, .026, .128, .021, .041);
    });
  }
  for (let i = 0; i < 9; i++) pin(-7.26 + i * 2.149, ceiling, axis + .431 * (i % 2 ? -1 : 1));
}
