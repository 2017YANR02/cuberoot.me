import { both, pi, samples } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';
import type { GuestLevel, Hall } from './space-shanghai-regent-hall-kit';
import { screen } from './space-shanghai-regent-hall-screen';

function chair(k: Hall, level: GuestLevel) {
  const { m, place, turn, strip, tube, disc } = k;
  place(-.625, 0, -10.372, level === 13 ? .38 : .196, () => {
    // Open underneath, with curved side supports, a separate loose seat
    // and a rolled back that follows the raised crest at the window.
    for (const s of both) place(.302 * s, 0, .015, -.057 * s, () => {
      turn(m.ochre, 0, 0, 0, [[.041, .009], [.054, .025], [.057, .319], [.049, .355]], 4.9, 14);
      disc(m.umber, 0, .008, 0, .044, .016, .196, 1, 14);
    });
    turn(m.umber, 0, 0, 0, [[.003, .269], [.308, .269], [.321, .28], [.321, .314]], 1, 24);
    turn(m.ochre, 0, 0, .034, [[.003, .293], [.284, .293], [.311, .302], [.324, .326],
      [.326, .389], [.321, .414], [.297, .43], [.233, .44], [.004, .442]], 1.036, 32);
    disc(m.ochre, 0, .44, .034, .014, .004);
    const crest = (u: number) => .689 + .137 * Math.sin(u * pi);
    const p = (t: number, r: number, y: number): Vec3 => {
      const a = (t - .5) * 4.61;
      return [r * Math.sin(a), y, -.97 * r * Math.cos(a)];
    };
    strip(m.ochre, 26, (u, high) => p(1 - u, high ? .392 : .36, high ? crest(u) - .028 : .301));
    strip(m.ochre, 26, (u, high) => p(u, high ? .318 : .307, high ? crest(u) - .03 : .353));
    for (let i = 0; i < 5; i++) {
      strip(m.ochre, 26, (u, high) => {
        const a = pi * (i + Number(high)) / 5;
        return p(u, .355 - .037 * Math.cos(a), crest(u) - .029 + .035 * Math.sin(a));
      });
    }
    for (const s of [0, 1]) {
      const [x, , z] = p(s, .354, .502);
      turn(m.ochre, x, 0, z, [[.028, .298], [.038, .325], [.04, .636], [.035, .677], [.017, .69], [.003, .691]], 1, 10);
    }
    tube(m.umber, samples(24, t => p(t, .383, crest(t) - .003)), .0028, 24);
    for (const t of [.193, .807]) {
      tube(m.umber, [p(t, .312, .415), p(t, .315, .564), p(t, .321, crest(t) - .023),
        p(t, .356, crest(t) + .005), p(t, .387, crest(t) - .011)], .0018, 12);
    }
    tube(m.umber, samples(25, t => [.325 * Math.cos(2 * pi * t), .397,
      .034 + .337 * Math.sin(2 * pi * t)] as Vec3).slice(0, -1), .0023, 28, true);
  });
}

function telephone(k: Hall) {
  const { m, place, bar, box, turn, disc, tube, ball, ring } = k;
  place(-.415, 0, -9.738, .841, () => {
    turn(m.bronze, 0, 0, 0, [[.137, .002], [.142, .01], [.143, .026], [.097, .113],
      [.056, .197], [.028, .24], [.02, .253]], 1, 24);
    for (const s of both) for (const t of both) disc(m.umber, s * .031, .384, t * .03, .007, .349);
    disc(m.gold, 0, .546, 0, .109, .025, .109, 1.28, 22);
    turn(m.umber, 0, 0, 0, [[.01, .557], [.208, .557], [.218, .562], [.218, .582]], 1, 30);
    disc(m.bronze, 0, .586, 0, .218, .009, .218, 1, 30);
    ring(m.gold, 0, .59, 0, .214, .003, .214, false, 28);
    place(-.066, .591, .016, -.226, () => {
      box(m.piano, 0, .018, 0, .123, .034, .182, .011);
      box(m.umber, .03, .037, -.049, .048, .004, .025);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
        bar(m.shale, .013 + .017 * j, .037, -.019 + .021 * i, .012, .006, .013);
      }
      for (const s of both) box(m.piano, -.036, .043, .074 * s, .062, .041, .052, .014);
      tube(m.piano, [[-.036, .054, -.084], [-.035, .066, -.055], [-.035, .067, .052], [-.036, .055, .085]], .015);
      tube(m.piano, samples(48, t => [-.045 - .09 * Math.sin(pi * t) + .006 * Math.sin(21 * pi * t),
        .035 - .026 * Math.sin(pi * t) + .005 * Math.cos(21 * pi * t), .089 - .147 * t] as Vec3), .0024, 48);
    });
    disc(m.bronze, .081, .633, -.042, .044, .084, .044, 1.12, 16);
    ring(m.gold, .081, .675, -.042, .049, .0024, .049, false, 14);
    ball(m.olive, .081, .683, -.042, .064, .038, .064, 10);
    for (let i = 0; i < 16; i++) {
      const a = 2.39996 * i, v = (i + .5) / 16, r = .057 * Math.sqrt(1 - v * v);
      ball(i % 5 ? m.olive : m.ochre, .081 + r * Math.cos(a), .685 + .036 * v,
        -.042 + r * Math.sin(a), .015, .012, .014, 5);
    }
  });
}

function standingLamp(k: Hall) {
  const { m, place, bar, disc, ring, strip, rod } = k;
  place(.181, 0, -9.945, .092, () => {
    // Crossed dark frames support a pleated shade on one short drop.
    for (const yaw of [-.39, .595]) place(0, 0, 0, yaw, () => {
      for (const s of both) bar(m.umber, s * .331, 1.039, 0, .033, 2.078, .033);
      for (const s of both) {
        bar(m.umber, s * .177, .019, 0, .279, .038, .032);
        bar(m.umber, s * .177, 2.063, 0, .28, .032, .031);
        rod(m.umber, [s * .246, 2.048, 0], [s * .314, 1.978, 0], .019, .021, false);
      }
    });
    for (const y of [.02, 2.062]) bar(m.bronze, 0, y, 0, .077, .038, .077);
    disc(m.gold, 0, 1.993, 0, .013, .125);
    disc(m.bronze, 0, 1.942, 0, .085, .017);
    strip(m.glow, 120, (u, high) => {
      const r = .157 + .004 * Math.cos(120 * pi * u);
      return [r * Math.sin(2 * pi * u), high ? 1.936 : 1.159, r * Math.cos(2 * pi * u)];
    });
    for (let i = 0; i < 60; i++) {
      const a = (i + .5) * pi / 30;
      const x = .155 * Math.cos(a), z = .155 * Math.sin(a);
      rod(m.gold, [x, 1.164, z], [x, 1.933, z], .002, .002, false);
    }
    for (const y of [1.159, 1.937]) {
      ring(m.gold, 0, y, 0, .156, .004, .156, false, 24);
      disc(m.silk, 0, y, 0, .153, .003, .153, 1, 24);
    }
  });
}

export function landingSeat(k: Hall, level: GuestLevel) {
  screen(k, level);
  landingFurniture(k, level);
}

export function landingFurniture(k: Hall, level: GuestLevel) {
  chair(k, level);
  telephone(k);
  standingLamp(k);
}
