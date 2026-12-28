import { around, bay, lower, main, point, side, type Sky } from './space-shanghai-pearl-sky-kit';

// Sloping glass fills the original two drum openings. The mullions, upper
// steel ring, edge lights and lower globe panels still belong to root/133.
export const radius259 = (y: number) => 20.15 + (y-259.25)*1.03/3.65;
export const radius263 = (y: number) => 20.7 + (y-263)*1.22/3.85;

export function shellGlass(k: Sky) {
  const { m, profile, quad, plate, rod } = k;
  const lowTop = lower + 2.37;
  profile(m.pane, [[radius259(lower),lower], [radius259(lowTop),lowTop]]);
  // The outdoor walk has an open ventilation slot over the glass wall.
  profile(m.alloy, [[20.025,262.66],[20.025,262.25],[20.28,262.34],[radius259(262.66),262.66]]);
  profile(m.pane, [[radius263(main),main], [radius263(266.58),266.58]]);
  profile(m.nickel, [[21.743,266.51],[21.824,266.51],[21.833,266.64],[21.743,266.64]]);
  // Three facets in each of 24 fan modules. The 2.10 m strip ends at the
  // revised R20.05 inner lip of the retained steel ring. A single upward
  // collision face represents the clear layup, without triple reflections.
  for (let i = 0; i < 72; i++) {
    const a = i * bay, b = (i+1)*bay;
    quad(m.floorGlass, point(a,17.95,lower), point(b,17.95,lower),
      point(b,20.05,lower), point(a,20.05,lower));
    const f = around(a, 19);
    const primary = i % 3 === 0;
    const w = primary ? .144 : .064;
    plate(f, m.joint, [0,lower-.033,0], [w,.073,2.102]);
    plate(f, m.nickel, [0,lower-.083,0], [w+.022,.04,2.10]);
    if (primary) {
      // Tapered radial web, end bearing and flange support each fan.
      const at = (s: number, out: number, dy: number) => f(.044*s,lower+dy,out);
      for (const s of side) {
        const strip = [at(s,-1.045,-.10),at(s,1.05,-.10),at(s,1.05,-.28),at(s,-1.045,-.46)];
        const [p,q,r,t] = s > 0 ? strip : strip.reverse();
        quad(m.nickel,p,q,r,t);
      }
      rod(f(0,lower-.46,-1.048), f(0,lower-.28,1.052), .162, m.alloy, 4, .044);
      plate(f, m.alloy, [0,lower-.225,-1.011], [.194,.434,.095]);
      plate(f, m.alloy, [0,lower-.165,1.006], [.194,.312,.097]);
    }
  }
  // Each V runs inboard of the retained vertical window clamps.
  for (let sector = 0; sector < 24; sector++) {
    const a = (3 * sector + 1.5)*bay;
    for (const s of side) {
      rod(point(a+.003*s,20.536,main+.091), point(a+s*1.47*bay,21.511,266.36),
        .168, m.nickel, 4, .124);
    }
    plate(around(a, 20.54), m.alloy, [0,main+.212,0], [.434,.39,.244]);
  }
}
