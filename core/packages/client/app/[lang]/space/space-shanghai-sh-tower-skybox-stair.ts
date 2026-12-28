import type { Face, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { climb as f, upper, steps, tread, riser, run, finishY, lift, absolutePlan, origin, type SkyKit } from './space-shanghai-sh-tower-skybox-kit';
import { frameAt, spectrum, crest } from './space-shanghai-sh-tower-skybox-film';

const rim = .901;
const slope = (d: number) => upper - d * riser / tread;

function treads(k: SkyKit) {
  const { box, m, pen } = k;
  // 24 rises between the finish at the lift and the upper platform.
  // Form the risers individually. There is no hidden collision ramp.
  for (let j = 0; j < steps; j++) {
    const d = tread * j, y = upper - j * riser;
    if (j > 0) {
      box([1.811, .077, tread + .008], [0, y - .0385, d - tread/2], m.iron, f);
      box([1.776, .016, tread - .054], [0, y - .004, d - tread/2 - .008], m.taupe, f);
    }
    box([1.797, .168, .029], [0, y - .092, d - .014], m.frame, f);
    box([1.74, .012, .035], [0, y - .001, d - .018], m.silver, f);
    box([1.69, .009, .009], [0, y - .032, d + .002], m.spot, f);
    if (j > 0) for (const off of [.048, .074, .1]) {
      const p = (u: number) => f(u, y + .0045, d - off);
      pen(m.soot).strut(p(-.822), p(.822), .006, 4, .003);
    }
  }
  for (const u of [-.834, .834]) {
    pen(m.iron).strut(f(u, upper - .194, 0), f(u, .108, run), .113, 4, .228);
    box([.157, .074, .267], [u, .043, run - .121], m.iron, f);
    for (const t of [1/3, 2/3]) {
      const d = run * t, a = f(u, .02, d), b = f(u, slope(d) - .207, d);
      pen(m.iron).strut(a, b, .137, 8);
      box([.238, .041, .282], [u, .029, d], m.iron, f);
      for (const sign of [-1,1])
        pen(m.iron).strut(lift(b, -.551), f(u, slope(d + sign*.52) - .193, d + sign*.52), .078, 8);
    }
  }
}

function stairGlass(k: SkyKit) {
  const { m, pen, box } = k;
  const level = 2.376;
  const length = run / 6;
  // The roof follows the incline, with clear upper side screens and
  // a band of changing coloured film between the stainless clamps.
  for (let j = 0; j < 6; j++) {
    const a = j * length, b = (j + 1) * length;
    const roof = (u: number, d: number) => f(u, slope(d) + level, d);
    pen(m.laminate).quad(roof(-rim, a), roof(-rim, b), roof(rim, b), roof(rim, a));
    pen(m.silver).strut(roof(-rim, a), roof(rim, a), .039, 4, .056);
    for (const s of [-1, 1]) {
      const u = s * rim;
      const rail = (d: number, h: number) => f(u, slope(d) + h, d);
      pen(m.glass).quad(rail(a, -.168), rail(b, -.168), rail(b, level), rail(a, level));
      const foil = frameAt(rail(a, 0), rail(b, 0));
      for (const t of [-1, 1]) spectrum(k, foil, length - .025, slope(a) - .116, slope(b) - .116,
        .996, (j % 3) * 2 + 5, t * .009, t === -1);
      // Steel sockets bolt through the paired glass panes.
      pen(m.frame).strut(rail(a, -.181), rail(a, level), .035, 4, .057);
      for (const t of [a + .055, b - .055]) {
        for (const h of [.068, .806, 2.293]) {
          const pin = (x: number) => f(x, slope(t) + h, t);
          pen(m.frame).strut(pin(u - .033), pin(u + .033), .04, 6);
          box([.014, .061, .069], [s * .939, slope(t) + h, t], m.silver, f);
        }
      }
      pen(m.iron).strut(rail(a, .911), f(s * .805, slope(a) + .911, a), .027, 6);
      pen(m.silver).strut(rail(a, .883), rail(b, .883), .035);
      pen(m.frame).strut(rail(a, -.127), rail(b, -.127), .074, 4, .105);
    }
  }
  for (const s of [-1,1]) {
    const u = s * .804, a = f(u, upper + .968, 0), b = f(u, slope(run) + .968, run);
    pen(m.silver).chain([lift(a, -.129), a, b, lift(b, -.148)], .053, 10);
    for (const h of [level, level - .033]) {
      const p = (d: number) => f(s * rim, slope(d) + h, d);
      pen(h === level ? m.frame : m.spot).strut(p(0), p(run), h === level ? .068 : .019);
    }
  }
}

const ceiling = 2.551, turn = 8.249, end = 10.423, bank = 3.521;
const endWall: Face = (u, h, d = 0) => f(bank - d, h, (turn + end) / 2 + u);

function liftLobby(k: SkyKit) {
  const { m, pen, box, text, light } = k;
  const depth = end - turn;
  box([2*rim + .024, .032, turn - run], [0, .016, (turn + run) / 2], m.stone, f);
  box([rim + bank + .014, .032, depth], [(bank - rim)/2, .016, (turn + end)/2], m.stone, f);
  box([2*rim + .131, .117, turn - run + .086], [0, ceiling + .058, (turn + run) / 2], m.frame, f);
  box([rim + bank + .127, .12, depth + .103], [(bank - rim)/2, ceiling + .063, (turn + end)/2], m.frame, f);
  for (const [u, d] of [[0, 7.175], [0, 9.32], [1.432, 9.32], [2.883, 9.32]]) light(f(u, ceiling, d), .061);
  for (const s of [-1, 1]) {
    pen(m.silver).strut(f(.652*s, ceiling, run), f(.652*s, ceiling, turn), .048, 4, .029);
    pen(m.spot).strut(f(.652*s, ceiling - .019, run), f(.652*s, ceiling - .019, turn), .02, 4, .014);
  }
  // Glazed outer panels of the L-shaped colour gallery.
  const wall = (a: Vec3, b: Vec3, count: number, phase: number, sign = false) => {
    const width = Math.hypot(a[0] - b[0], a[2] - b[2]), h = ceiling - finishY;
    const g = frameAt(a, b);
    pen(m.glass).quad(a, b, lift(b, h), lift(a, h));
    for (let j = 0; j < count; j++) {
      const u = width * ((j + .5) / count - .5);
      const panel: Face = (x, y, z) => g(u + x, y, z);
      for (const s of [-1, 1]) spectrum(k, panel, width / count - .016, .109, .109, h - .156, 2 * j + phase, s*.009, s < 0);
      for (let i = 0; i < 3; i++) {
        const p = (y: number) => panel((i - 1) * .173, y, .019);
        pen(m.fascia[(phase + i + j * 3) % 8]).strut(p(.117), p(2.446), .029, 4, .01);
      }
    }
    for (let i = 0; i <= count; i++) {
      const x = width * (i / count - .5);
      box([.031, h + .012, .076], [x, finishY + h/2, 0], m.iron, g);
      box([.018, h - .017, .086], [x, finishY + h/2, 0], m.silver, g);
    }
    box([width + .018, .103, .112], [0, .078, 0], m.iron, g);
    box([width + .033, .094, .115], [0, ceiling - .04, 0], m.frame, g);
    if (sign) {
      crest(k, g, 1.877, .043, .374);
      text(g, 'SHANGHAI', [0, 1.483, .048], 1.027, .151, m.linen);
      text(g, 'TOWER', [0, 1.299, .049], .791, .149, m.linen);
    }
  };
  const p = (u: number, d: number) => f(u, finishY, d);
  wall(p(-rim, end), p(-rim, run), 3, 1, true);
  wall(p(-rim, end), p(bank, end), 3, 5);
  wall(p(bank, turn), p(rim, turn), 3, 7);
  wall(p(rim, turn), p(rim, run), 2, 3);
  pen(m.silver).strut(f(-rim, 2.563, run), f(rim, 2.563, run), .072);
  // The lift is a closed landing, fitted against the survey core. The
  // cabin and lift shaft are outside this local visitor route.
  // Close the widening wedge between the landing and the round service
  // drum. Its radius comes from the original observatory, not the crown.
  const [px,,pz] = f(0,0,0), [qx,,qz] = f(1,0,0);
  const dx = qx-px, dz = qz-pz, x = -origin[0]-px, z = -origin[1]-pz;
  const normal = x*dx + z*dz, along = z*dx - x*dz;
  const plan: Point[] = [absolutePlan(f(bank+.047, 0, turn-.026)), absolutePlan(f(bank+.047, 0, end+.026))];
  for (let i=0; i<=6; i++) {
    const d = end+.026-(depth+.052)*i/6;
    const u = normal - Math.sqrt(17.74**2-(along-d)**2);
    plan.push(absolutePlan(f(u,0,d)));
  }
  k.g.extrude({points:plan}, .016, 2.614, m.iron);
  box([2.194, 2.552, .173], [0, 1.291, -.083], m.iron, endWall);
  for (const s of [-1, 1]) {
    box([.711, 2.147, .038], [s*.36, 1.115, .029], m.frame, endWall);
    box([.062, 2.254, .115], [s*.756, 1.159, .048], m.silver, endWall);
    box([.263, 2.518, .074], [s*.929, 1.289, .024], m.taupe, endWall);
  }
  box([1.557, .074, .128], [0, 2.243, .052], m.silver, endWall);
  box([1.468, .048, .117], [0, .056, .052], m.iron, endWall);
  box([1.219, .013, .043], [0, 2.208, .089], m.spot, endWall);
  box([.13, .416, .026], [.912, 1.114, .077], m.soot, endWall);
  for (const h of [1.036, 1.19]) {
    pen(m.frame).strut(endWall(.912, h, .082), endWall(.912, h, .112), .073, 10);
    pen(m.spot).strut(endWall(.912, h, .108), endWall(.912, h, .117), .048, 10);
  }
  text(endWall, '121', [0, 2.389, .015], .302, .134, m.spot);
}

export function stair(k: SkyKit) {
  treads(k);
  stairGlass(k);
  liftLobby(k);
}
