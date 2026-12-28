import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import { landing, passage, type GuestLevel, type Hall } from './space-shanghai-regent-hall-kit';

// Face the three lifts from the landing. Local U increases to the north
// and V increases from the lift doors towards the chair and staircase core.
const { sill, middle, pier, window } = landing;
type LiftStop = 'G' | 2 | GuestLevel | 15;
const depth = pier - sill;
const doorHead = 2.295;
const transom = 2.48;
const cars = [
  { centre: -2.151, width: 1.018 },
  { centre: 0, width: 1.054 },
  { centre: 2.152, width: .953 },
];

function liftPanel(k: Hall, side: number) {
  const { m, bar, legend, place, rod } = k;
  // Both photographed consoles group the ten upper buttons in a single
  // row, with wider 2 and G buttons below. Controls here are static.
  place(side * .843, 1.167, -.582, side * pi / 2, () => {
    bar(m.umber, 0, 0, .002, .711, .259, .014);
    const key = (x: number, y: number, w: number, title?: string) => {
      const lit = title === '13';
      bar(lit ? m.glow : m.gold, x, y, .012, w, .043, .005);
      bar(m.piano, x, y, .016, w - .005, .038, .004);
      if (title) legend(title, x + (w > .1 ? -.083 : 0), y + .003, .02, .035, .021, lit ? m.glow : m.shell);
    };
    for (let i = 0; i < 10; i++) key(-.31 + .055 * i, .079, .044, String(i === 9 ? 15 : i + 5));
    key(-.206, .006, .255, '2');
    key(-.206, -.067, .255, 'G');
    for (const y of [.006, -.067]) {
      bar(m.bronze, -.181, y, .02, .152, .003, .001);
    }
    for (const s of both) {
      const cx = .026 + s * .04;
      key(cx, -.067, .04);
      for (const a of both) for (const b of both) {
        rod(m.shell, [cx + a * .012, -.067 + b * .007, .02],
          [cx + a * (.01 - .006 * s), -.067, .02], .002, .002, false);
      }
    }
    key(.293, .079, .042);
    k.dot(m.gold, .293, .08, .021, .007, .004);
    bar(m.gold, .293, .074, .023, .02, .005, .002);
    bar(m.piano, .278, -.052, .015, .105, .104, .007);
    for (const s of both) bar(m.bronze, .278, -.052 + s * .014, .02, .058, .003, .003);
    // The direction arrow and landing display are on the door end of the wall.
    const u = .238 * side;
    bar(m.bronze, u, .511, .002, .132, .413, .01);
    bar(m.piano, u, .511, .009, .12, .398, .006);
    legend('13', u + .017, .542, .014, .048, .043, m.glow);
    bar(m.glow, u - .03, .54, .014, .004, .032, .003);
    for (const s of both) rod(m.glow, [u - .03 + .009 * s, .547, .015],
      [u - .03, .558, .015], .004, .002, false);
  });
}

function car(k: Hall, w: number) {
  const { m, add, place, plane, bar, pin, disc, rod } = k;
  const half = .855, back = -1.778, top = 2.415;
  plane(m.shell, 0, 0, back / 2, 2 * half, -back, 'up');
  plane(m.plaster, 0, top, back / 2, 2 * half, -back, 'down');
  bar(m.umber, 0, top / 2, back - .042, 2 * half, top, .084);
  // The rear consists of six by four rippled gilt panels, with a light
  // grazing the return on all four sides. Keep the seams and relief physical.
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
    const plate = new THREE.PlaneGeometry(.265, .557, 6, 9);
    const p = plate.getAttribute('position');
    for (let n = 0; n < p.count; n++) {
      const q = 5.75 * n + 11.14 * i + j * 3.72;
      p.setZ(n, .0029 * Math.sin(q * q) + .00175 * Math.cos(q * 1.77));
    }
    plate.computeVertexNormals();
    add(m.gold, plate, (i - 2.5) * .269, .088 + (j + .5) * .563, back + .029);
  }
  for (const y of [.073, 2.353]) bar(m.glow, 0, y, back + .043, 1.648, .014, .027);
  for (const s of both) {
    bar(m.glow, .822 * s, 1.214, back + .045, .017, 2.272, .027);
    bar(m.bronze, .836 * s, 1.205, back + .07, .014, 2.409, .029);
    place(half * s, 0, back / 2, s * pi / 2, () => {
      plane(m.washed, 0, top / 2, 0, -back, top, 'front', .263);
      bar(m.umber, 0, .049, .009, -back, .097, .018);
      for (let i = -1; i <= 1; i++) bar(m.bronze, i * .447, 1.243, .001, .005, 2.294, .005);
      rod(m.gold, [-.635, .881, .07], [.642, .881, .07], .035);
      for (const t of both) rod(m.bronze, [t * .56, .881, .003], [t * .56, .881, .07], .023);
      bar(m.glow, 0, top - .018, .023, 1.712, .013, .026);
      bar(m.bronze, 0, top - .018, .044, 1.716, .036, .012);
    });
    pin(.575 * s, top, -.461);
    liftPanel(k, s);
    const jamb = half - w / 2;
    bar(m.umber, s * (half - jamb / 2), doorHead / 2, -.057, jamb, doorHead, .106);
    bar(m.gold, s * (w / 2 + .016), doorHead / 2, -.113, .025, doorHead, .013);
    bar(m.bronze, s * (w / 2 + .018), doorHead / 2, .017, .032, doorHead, .049);
    // Exposed edges of the open telescoping leaves and their sill grooves.
    for (let i = 0; i < 2; i++) {
      bar(m.bronze, s * (w / 2 - .005 - i * .008), doorHead / 2, -.067 + i * .047,
        .016, doorHead - .018, .033);
    }
  }
  bar(m.umber, 0, doorHead + .061, -.069, 1.705, .123, .136);
  bar(m.bronze, 0, doorHead - .009, -.052, 1.071, .024, .101);
  bar(m.bronze, 0, .004, -.02, w, .008, .164);
  for (const v of [-.068, -.023, .026]) bar(m.piano, 0, .008, v, w - .006, .003, .011);
  disc(m.washed, 0, top - .005, -.817, .111, .014);
  disc(m.plaster, 0, top - .014, -.817, .088, .007);
}

function pushStand(k: Hall, u: number, level: LiftStop) {
  const { m, place, bar, disc, rod, ring, slab } = k;
  place(u, 0, depth + .021, 0, () => {
    const profile: [number, number][] = [[-.071, -.016], [.071, -.016]];
    for (let i = 0; i <= 12; i++) {
      const a = pi * i / 12;
      profile.push([.071 * Math.cos(a), .084 + .071 * Math.sin(a)]);
    }
    slab(m.umber, profile, 0, .081);
    slab(m.washed, profile, .08, 1.021);
    slab(m.bronze, profile, 1.1, .015);
    bar(m.bronze, 0, 1.099, -.002, .172, .22, .032);
    bar(m.umber, 0, 1.164, .018, .12, .061, .009);
    // Tiny caution pictogram above the two thumb buttons.
    bar(m.gold, 0, 1.163, .024, .024, .029, .003);
    bar(m.umber, 0, 1.162, .027, .021, .026, .002);
    rod(m.gold, [-.019, 1.143, .029], [.019, 1.182, .029], .003, .003, false);
    for (const s of both) {
      if ((level === 'G' && s < 0) || (level === 15 && s > 0)) continue;
      const v = .083 + s * .032;
      const face = level === 13 && s === 1 && u < 0 ? m.wick : m.gold;
      disc(m.piano, 0, 1.118, v, .026, .008);
      ring(face, 0, 1.123, v, .025, .0016, .025, false, 14);
      bar(face, 0, 1.124, v, .0034, .003, .026);
      for (const t of both) rod(face, [0, 1.124, v + .012 * s],
        [.009 * t, 1.124, v + .003 * s], .003, .003, false);
    }
  });
}

// One continuous profile per stone pier. The grooves follow each bullnose
// all the way back to the bronze jamb, including the horizontal shadow joint.
function flutedPier(k: Hall, a: number, b: number) {
  const { m, bar, strip } = k;
  const r = .078, w = b - a, leg = depth - r, corner = pi * r / 2;
  const span = 2 * (leg + corner) + w - 2 * r;
  const flutes = Math.round(span / .021);
  const at = (u: number, relief: number): [number, number] => {
    const s = u > .5 ? 1 : -1;
    const d = Math.min(u, 1 - u) * span;
    const end = s > 0 ? b : a;
    if (d < leg) return [end + s * relief, d];
    if (d < leg + corner) {
      const angle = (d - leg) / r;
      return [end - s * r + s * (r + relief) * Math.cos(angle), leg + (r + relief) * Math.sin(angle)];
    }
    return [end - s * (r + d - leg - corner), depth + relief];
  };
  bar(m.umber, (a + b) / 2, transom / 2, .159, w - .012, transom, .33);
  bar(m.umber, (a + b) / 2, transom / 2, .357, w - .166, transom, .119);
  for (const [bottom, top] of [[.034, .591], [.6, 1.54], [1.54, transom]]) {
    strip(m.washed, flutes * 4, (u, high) => {
      const [x, z] = at(u, .0023 * Math.cos(2 * pi * flutes * u));
      return [x, high ? top : bottom, z];
    });
  }
  for (const [bottom, top] of [[.001, .035], [.59, .601]]) {
    strip(m.bronze, 54, (u, high) => {
      const [x, z] = at(u, -.002);
      return [x, high ? top : bottom, z];
    });
  }
}

export function bank(k: Hall, level: LiftStop) {
  const { m, place, bar, pin, dot, legend, plane } = k;
  place(sill, 0, middle, -pi / 2, () => {
    // On public levels the south face meets an existing through passage.
    // Pull its fluting inside the wall line and end the lintel at that face.
    const publicFloor = level === 'G' || level === 2;
    const endWall = publicFloor ? landing.throat : passage.north;
    let prev = middle - landing.throat + (publicFloor ? .003 : 0);
    for (const [i, { centre: u, width: w }] of cars.entries()) {
      const start = u - w / 2, end = u + w / 2;
      flutedPier(k, prev, start);
      if (i > 0) pushStand(k, (prev + start) / 2, level);
      prev = end;
      place(u, 0, 0, 0, () => {
        if (level === 13 && i === 1) car(k, w);
        else {
          bar(m.umber, 0, doorHead / 2, -.036, w + .015, doorHead, .067);
          for (const s of both) {
            plane(m.bronze, s * w / 4, doorHead / 2, .002, w / 2 - .006, doorHead - .01);
          }
          dot(m.gold, -.111, 1.866, .005, .014, .006);
          dot(m.piano, -.111, 1.866, .009, .007, .004);
          bar(m.gold, 0, .005, .03, w, .01, .058);
        }
        bar(m.umber, 0, (doorHead + transom) / 2, -.044, w + .004, transom - doorHead, .092);
        bar(m.gold, 0, doorHead + .017, .003, w, .007, .008);
        pin(.038, transom - .017, .228);
        place(w / 2 - .006, 1.518, .215, pi / 2,
          () => legend(String(level), 0, 0, .002, .084, .061, m.umber));
      });
    }
    flutedPier(k, prev, middle - window);
    bar(m.umber, middle - (endWall + window) / 2, transom + .019, depth / 2,
      endWall - window, .065, depth + .075);
  });
}
