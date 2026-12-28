import type { Face, Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { TAU, circle, east, facing, lid, lower, main, plan, side, type Sky } from './space-shanghai-pearl-sky-kit';

// Visitors descend a crescent stair between the two galleries. The exact
// well isn't published. Fit two runs and a landing in the NE interstice of
// the three original 9 m diameter shafts, clear of the central transfer.
const axis = east - TAU / 6, inner = 5.1, outer = 7.65;
const edges = Array.from({ length: 24 }, (_, i) => i < 12 ? -.655 + .05*i : .105 + .05*(i-12));
const rise = (main - lower) / 24;
function stair(a: number, r: number, y: number): Vec3 {
  const u = 8.7 + r * Math.sin(a), v = 5.25 - r * Math.cos(a);
  return [u*Math.cos(axis)-v*Math.sin(axis), y, u*Math.sin(axis)+v*Math.cos(axis)];
}
const wellEdge = (r: number): Plan => edges.map(a => {
  const [x,,z] = stair(a, r, 0);
  return [x,z];
});

const shaftsAt = () => [0, 1, 2].map(i => plan(east + i * TAU / 3, 9.1));

export function decks(k: Sky) {
  const { g, m } = k;
  const piers = shaftsAt();
  // Tuck the cut edges just inside the existing 32-sided shafts.
  const shafts = piers.map(p => circle(4.492, 32, p));
  const well = [...wellEdge(inner), ...wellEdge(outer).reverse()];
  g.extrude({ points: circle(17.95), holes: shafts }, 258.8, lower - 258.8, m.granite);
  g.extrude({ points: circle(19.83), holes: [...shafts, well] }, 262.66, main - 262.66, m.granite);
  // Shared with the 267 m restaurant. Twenty-two chord intervals for
  // the curved run between the east and southwest concrete tubes.
  const diningEdge = (r: number) => Array.from({ length: 23 }, (_, i) =>
    plan(east + Math.PI/3 + (i/11 - 1)*Math.PI/10, r));
  const dining = [...diningEdge(10.2), ...diningEdge(12.2).reverse()];
  g.extrude({ points: circle(21.818), holes: [...shafts, dining] }, 266.52, lid - 266.52, m.white);
}

export function links(k: Sky) {
  const { m, profile } = k;
  const piers = shaftsAt();
  // Short stainless returns meet the exposed concrete cores. Do not
  // duplicate the long structural tubes or the 267 m restaurant plate.
  for (const c of piers) for (const [y, roof] of [[lower, 262.66], [main, 266.52]]) {
    profile(m.nickel, [[4.535,y],[4.535,y+.146],[4.495,y+.146]], 32, 0, TAU, c);
    profile(m.white, [[4.49,roof-.21],[4.565,roof-.21],[4.565,roof]], 32, 0, TAU, c);
    profile(m.lamp, [[4.5,roof-.235],[4.54,roof-.235],[4.54,roof-.213]], 32, 0, TAU, c);
  }
  const eastTube = piers[0];
  const f = facing(east + TAU/3, eastTube);
  for (const h of [lower, main]) arrival(k, f, h);
  flights(k);
}

// Closed sliding doors outside a solid existing shaft. The car to the
// capsule has its own open boarding recess in the 263 m waiting area.
function arrival(k: Sky, f: Face, h: number) {
  const { m, plate, label } = k;
  plate(f, m.nickel, [0,h+1.365,4.427], [2.79,2.73,.265]);
  plate(f, m.joint, [0,h+1.205,4.57], [1.862,2.41,.034]);
  for (const s of side) {
    plate(f, m.chrome, [s*.446,h+1.18,4.59], [.88,2.344,.025]);
    plate(f, m.alloy, [s*1.117,h+1.17,4.515], [.344,2.34,.204]);
    plate(f, m.white, [s*.927,h+1.204,4.622], [.055,2.41,.146]);
    plate(f, m.joint, [s*1.305,h+1.332,4.566], [.038,2.664,.094]);
    plate(f, m.lamp, [s*1.26,h+1.38,4.623], [.026,2.14,.025]);
  }
  plate(f, m.white, [0,h+2.53,4.61], [2.395,.281,.084]);
  plate(f, m.night, [0,h+2.535,4.662], [.65,.243,.026]);
  label(f, h === main ? '263' : '259', [0,h+2.535,4.681], .385, .164, m.screen);
  plate(f, m.joint, [1.105,h+1.161,4.628], [.125,.319,.042]);
  for (const dh of [-.053,.053]) {
    const y = h+1.161+dh;
    plate(f, m.chrome, [1.105,y,4.657], [.077,.077,.017]);
    const v = Math.sign(dh)*.011;
    k.batch(m.cyan).triangle(f(1.105-2*v,y-v,4.667), f(1.105+2*v,y-v,4.667), f(1.105,y+v,4.667));
  }
  plate(f, m.nickel, [0,h+.005,4.679], [1.91,.01,.207]);
  for (const d of [4.664,4.708]) plate(f,m.joint,[0,h+.011,d],[1.78,.004,.013]);
}

function flights(k: Sky) {
  const { m, quad, rod, plate, label } = k;
  for (let i = 0; i < edges.length; i++) {
    const a = edges[i], b = edges[i+1];
    const y0 = lower + i*rise, y = y0 + rise;
    // Erect each riser only once. The last tread is the upper landing.
    quad(m.white, stair(a,inner,y0), stair(a,inner,y), stair(a,outer,y), stair(a,outer,y0));
    if (b === undefined) break;
    quad(m.granite, stair(a,inner,y), stair(b,inner,y), stair(b,outer,y), stair(a,outer,y));
    quad(m.nickel, stair(a,inner+.005,lower), stair(b,inner+.005,lower), stair(b,inner+.005,y), stair(a,inner+.005,y));
    quad(m.nickel, stair(a,outer-.005,y), stair(b,outer-.005,y), stair(b,outer-.005,lower), stair(a,outer-.005,lower));
    const stripe = (from: number, to: number, mat: typeof m.ice) => {
      quad(mat, stair(a+from,inner+.08,y+.002), stair(a+to,inner+.08,y+.002),
        stair(a+to,outer-.08,y+.002), stair(a+from,outer-.08,y+.002));
    };
    stripe(.002, .007, m.joint);
    stripe(.0085, .0121, i%12 === 0 ? m.gold : m.chrome);
    for (const s of side) {
      const r = s === 1 ? outer : inner;
      const h = i === 11 ? y : y - rise / 2;
      const next = i === 11 ? y : y + rise / 2;
      const glass = r - s*.067, guard = r + s*.076;
      quad(m.pane, stair(a,glass,y0), stair(a,glass,h+.975),
        stair(b,glass,next+.975), stair(b,glass,y0));
      rod(stair(a,glass,h+1.013), stair(b,glass,next+1.013), .077, m.chrome, 8);
      rod(stair(a,glass,h+.099), stair(b,glass,next+.099), .047, m.nickel);
      quad(m.pane, stair(a,guard,main+.066), stair(a,guard,main+1.094),
        stair(b,guard,main+1.094), stair(b,guard,main+.066));
      rod(stair(a,guard,main+.059), stair(b,guard,main+.059), .087, m.alloy);
      rod(stair(a,guard,main+1.125), stair(b,guard,main+1.125), .071, m.chrome, 8);
      if (i%3 === 0 || i === 11 || i === 22) {
        rod(stair(a,glass,y0), stair(a,glass,h+1.01), .043, m.chrome);
        rod(stair(a,guard,main), stair(a,guard,main+1.121), .048, m.chrome);
      }
    }
  }
  const bottom = edges[0], top = edges.at(-1)!;
  for (const r of [inner-.076,outer+.076]) {
    rod(stair(top,r,main), stair(top,r,main+1.125), .079, m.nickel);
    rod(stair(bottom,r,main), stair(bottom,r,main+1.125), .079, m.nickel);
  }
  for (const r of [inner+.067, outer-.067]) {
    rod(stair(top,r,main-rise), stair(top,r,main+1.013-rise/2), .053, m.chrome);
  }
  const guard = (r: number, y: number) => stair(bottom,r,y);
  quad(m.pane, guard(inner-.076,main+.065), guard(inner-.076,main+1.09),
    guard(outer+.076,main+1.09), guard(outer+.076,main+.065));
  for (const h of [.061,1.125]) rod(guard(inner-.076,main+h), guard(outer+.076,main+h), .073, m.chrome, 8);
  // Suspended direction boards at the two ends leave 2.38 m below.
  for (const [height, angle, direction, text] of [
    [main, top, 1, '259 m'], [lower, bottom, -1, '263 m'],
  ] as const) {
    const [x,,z] = stair(angle, (inner+outer)/2, 0);
    const centre: Point = [x, z];
    const f = facing(axis + angle + (direction < 0 ? Math.PI : 0), centre);
    const roof = direction > 0 ? 266.52 : 262.66;
    for (const u of [-.55,.55]) rod(f(u,height+2.708,.45), f(u,roof,.45), .025, m.nickel);
    plate(f, m.night, [0,height+2.535,.45], [1.65,.36,.086]);
    label(f, text, [.118,height+2.536,.498], 1.015, .205, m.screen);
    for (let j = 0; j < 3; j++) plate(f, m.ice,
      [-.637+j*.06,height+2.535+direction*(.061-j*.061),.501], [.065,.052,.009]);
  }
}
