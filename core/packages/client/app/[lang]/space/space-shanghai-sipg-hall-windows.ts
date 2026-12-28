import { between, front, length, type Face } from './space-shanghai-block';
import { pairs, seq } from './space-shanghai-bund-port-kit';
import type { Vec3 } from './space-state';
import { pi, type Hall } from './space-shanghai-sipg-hall-kit';
import { head } from './space-shanghai-sipg-hall-survey';

// Four openings in the interior joinery, each following three panes of
// the original curved glazing. The reveals stand clear of the outer truss.
export function windows(room: Hall) {
  const { m, box, survey: { stations } } = room;
  for (const i of seq(stations.length - 1)) {
    const a = stations[i], b = stations[i+1];
    const f = front(a, b), w = length(a, b), r = w/2;
    const skin = (mat: typeof m.glass, low: number, high: number) =>
      mat.quad(f(r, low), f(r, high), f(-r, high), f(-r, low));
    skin(m.pewter, -.15, .171);
    skin(m.glass, .171, 3.264);
    skin(m.pewter, 3.264, 3.976);
    box(m.dark, [0, .09, -.061], [w + .005, .18, .117], f);
    box(m.chair, [0, .187, -.099], [w + .012, .038, .194], f);
    box(m.nickel, [0, 3.216, -.055], [w + .006, .094, .104], f);
    // Oak handrail rests on the fine vertical stays just inside the glass.
    m.chestnut.strut(f(-r - .012, .991, -.153), f(r + .012, .991, -.153), .053, 8);
  }
  for (const [i, [x, z]] of stations.entries()) {
    box(m.pewter, [x, 1.732, z - .049], [.054, 3.464, .088]);
    box(m.nickel, [x, 1.686, z - .091], [.018, 3.31, .021]);
    m.nickel.strut([x, .185, z - .152], [x, .979, z - .152], .022, 6);
    box(m.nickel, [x, .931, z - .128], [.035, .062, .087]);
    if (i % 3 !== 0) continue;
    const outer = i === 0 || i === stations.length - 1;
    const shift = outer ? (i ? .119 : -.119) : 0;
    box(m.dark, [x + shift, head/2, z - .243], [outer ? .235 : .462, head, .447]);
    box(m.grey, [x + shift, head/2, z - .475], [outer ? .221 : .43, head - .034, .032]);
    box(m.nickel, [x + shift, 1.77, z - .495], [.013, 3.47, .014]);
    if (i === 3 || i === 9) {
      box(m.plaster, [x, 3.003, z - .59], [.322, .147, .21]);
      for (const dx of [-.066, .066])
        m.pewter.strut([x + dx, 3, z - .695], [x + dx, 3, z - .707], .084, 10);
      box(m.grey, [x, 3.003, z - .71], [.279, .107, .008]);
    }
  }
  // A small pan-and-tilt conferencing camera in the 2016 side view.
  const [cx,cz] = stations[9];
  const desk = cz - .692;
  box(m.black,[cx,2.061,cz - .604],[.216,.037,.254]);
  room.drum(m.black,[cx,2.118,desk],.081,.081,12,.072);
  room.round(m.plaster,[cx,2.12,desk],[[.062,0],[.09,.069],[.082,.113],
    [.063,.154],[.033,.173],[.002,.181]],12);
  m.black.strut([cx,2.21,desk-.065],[cx+.009,2.201,desk-.115],.092,10);
  box(m.pewter,[cx+.009,2.201,desk-.115],[.064,.06,.019]);
  for (const start of [0, 3, 6, 9]) {
    const a = stations[start], b = stations[start + 3];
    const f = front(a, b), half = length(a, b)/2 - .216;
    box(m.dark, [0, 3.391, -.267], [2*half + .034, .334, .496], f);
    box(m.elm, [0, 3.219, -.486], [2*half + .061, .084, .102], f);
    box(m.gilt, [0, 3.197, -.547], [2*half + .03, .023, .024], f);
    for (const sign of pairs) drape(room, f, half, sign);
    // A deeper centre fall sits behind the two gathered scallops.
    festoon(room, f, 0, half * .61, .762, .393, false);
    for (const sign of pairs) festoon(room, f, sign*half*.494, half*.506, .659, .496, true);
    const mid = between(a, b, .5);
    room.bounce([mid[0], 3.174, mid[1] - .57], .145);
  }
}

function drape({ m, patch, drum }: Hall, f: Face, half: number, side: number) {
  const pleat = (u: number, v: number) => {
    const high = Math.max(0, (v - .354)/.646);
    const low = Math.max(0, 1 - v/.354);
    const width = .132 + .461*high*high + .209*low;
    const phase = u*8*pi + .29*Math.sin(8.1*u + 4*v) + .33*low;
    const x = half + .028 - u*width - .103*high**1.6 - .024*low;
    const z = -.342 + (.044 + .011*u)*Math.cos(phase)*(.46 + .54*high + .41*low);
    return f(side*x, .046 + 3.135*v + .018*low*Math.sin(1.7*phase), z);
  };
  patch(m.drape, 24, 12, pleat);
  const folds = seq(13).map(i => pleat(.992, i/12));
  m.gilt.chain(folds, .013);
  const sash = (u: number, v: number) =>
    f(side*(half - .045 + .107*Math.sin((u-.5)*pi)), 1.11 + .076*v + .021*Math.sin(pi*u),
      -.338 - .063*Math.sin(u*pi));
  patch(m.gilt, 9, 2, sash);
  for (const j of [0, 1]) {
    const gap = j*.056;
    const end = f(side*(half - .142 - gap), .989 + gap, -.395);
    m.gilt.chain([sash(.06,.67), f(side*(half - .19), 1.105 + gap, -.44), end], .008);
    drum(m.gilt, end, .026, .049, 8);
    drum(m.velvet, [end[0], end[1] - .071, end[2]], .039, .106, 8, .014);
  }
}

function festoon({ m, patch }: Hall, f: Face, mid: number, half: number,
  depth: number, setback: number, upper: boolean) {
  const point = (u: number, v: number): Vec3 => {
    const x = mid + (u*2 - 1) * half * (1 - .053 * v);
    const sag = Math.sin(pi*u) ** .72;
    const y = 3.216 - .113*v - sag*(depth - .113)*(.078 + .922*v);
    const z = -setback - .052*sag - (.017 + .029*sag)*Math.sin(10*pi*v + .41*sag);
    return f(x, y, z);
  };
  patch(upper ? m.velvet : m.drape, 22, 20, point);
  const hem = seq(23).map(i => point(i/22, 1));
  m.gilt.chain(hem, .019);
  // The braid is sewn into the bottom of the swags, leaving a fringe of
  // alternating long and short drops, visible from the seats at the window.
  for (let j = 1; j < 22; j++) {
    const [x, y, z] = hem[j];
    const end: Vec3 = [x, y - (j%2 ? .048 : .072), z];
    m.gilt.strut(hem[j], end, .016);
    if (j%2 === 0) m.gilt.strut(end, [x, end[1] - .029, z], .028, 5);
  }
}
