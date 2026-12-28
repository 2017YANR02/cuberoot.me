import { front, length, planPoint, type Plan, type Point } from './space-shanghai-block';
import crown from './space-shanghai-tower-crown.json';
import { up } from './space-shanghai-tower-layout';
import { railing } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';
import { lower, platform, radial, upper, type DeckKit } from './space-shanghai-sh-tower-deck-kit';

// The four measured approaches rise from the lift lobby to the 118th-floor
// window platform. Preserve the six existing treads, their seats and lights.
function approaches(k: DeckKit) {
  const { g, m, member } = k;
  for (const [base,end] of crown.view.flights as Vec3[][][]) {
    const edge = (i: number, t: number): Point => [
      base[i][0] + t*(end[i][0]-base[i][0]), base[i][2] + t*(end[i][2]-base[i][2]),
    ];
    // The existing first rise is 250 mm. Split it into two 125 mm rises.
    // The upper fascia bridges the arc/chord gap beyond the last nosing.
    for (const [a,b,y,thickness,finish] of [
      [-.207,.012,lower+.125,.126,m.pier],
      [.98,1.204,platform+.008,.107,m.steel],
    ] as const) {
      const p = [edge(0,a),edge(1,a),edge(1,b),edge(0,b)];
      g.extrude({points:p},y-thickness,thickness,finish);
      const c = a+.022;
      member(m.shadow).strut(up(edge(0,c),y),up(edge(1,c),y),.022,4,.006);
    }
  }
}

// The structural and ceiling plates of the tower share this opening.
// It clears the original inclined posts, girders and viewing scopes.
export const stair = radial(24.23,136);
const left = -2.78, right = 2.82, half = 1.68, stride = .30;
const turn = left + 13*stride;
export const stairOpening: Plan = [
  planPoint(stair,left,-half),planPoint(stair,right,-half),
  planPoint(stair,right,half),planPoint(stair,left,half),
];

function lineOpening(k: DeckKit) {
  const { m, box } = k;
  // Close the exposed service void, leaving both plate edges expressed.
  for (let i=0; i<4; i++) {
    const a = stairOpening[i], b = stairOpening[(i+1)%4];
    box(front(a,b),m.steel,length(a,b),.417,.052,0,551.5735,.026);
  }
}

function returnStair(k: DeckKit) {
  const { g,m,box,member } = k;
  const rise = (upper-platform)/28, mid = platform+14*rise;
  const S = stair, posts = new Set<string>();
  // A continuous folded slab per flight keeps all riser faces, including
  // the final one against each landing. The bearer follows the soffit slope.
  for (const side of [-1,1]) {
    const base = side===-1 ? platform : mid, v = side*.819;
    const u = (i:number) => side===-1 ? left+stride*i : turn-stride*i;
    // Build the two cheeks per step. Triangulating the entire sawtooth as
    // one cap joins collinear nosings, which collapse at float32 tower heights.
    const slab=member(m.pier);
    const edge = (i:number, j:number, offset=0) => S(u(i),base+i*rise+offset,v-side*j*.761);
    slab.quad(edge(0,-1,-.189),edge(0,1,-.189),edge(0,1),edge(0,-1));
    slab.quad(edge(13,-1),edge(13,1),edge(13,1,-.189),edge(13,-1,-.189));
    for (let i=0; i<13; i++) {
      const h = (i+1)*rise;
      slab.quad(edge(i,-1),edge(i,1),edge(i,1,rise),edge(i,-1,rise));
      slab.quad(edge(i,-1,rise),edge(i,1,rise),edge(i+1,1),edge(i+1,-1));
      slab.quad(edge(i,-1,-.189),edge(i+1,-1,-.189),edge(i+1,1,-.189),edge(i,1,-.189));
      for (const j of [-1,1]) {
        const heel=edge(i,j,-.189), foot=edge(i,j), nose=edge(i,j,rise);
        const back=edge(i+1,j), sole=edge(i+1,j,-.189);
        if(j<0) {
          slab.triangle(heel,foot,sole); slab.quad(foot,nose,back,sole);
        } else {
          slab.triangle(sole,foot,heel); slab.quad(sole,back,nose,foot);
        }
      }
      const leading = u(i)-side*.039;
      box(S,m.shadow,.026,.005,1.413,leading,base+h+.001,v);
      box(S,m.brass,.017,.029,1.477,u(i)+side*.004,base+h-.025,v);
      if (!(i%2)) box(S,m.cove,.014,.023,.274,u(i)+side*.004,base+h-.092,v);
    }
    for (const j of [-1,1]) {
      const d = v+.751*j;
      const hand: Vec3[] = [S(u(0),base+rise,d),S(u(13),base+14*rise,d)];
      railing(g,m.steel,hand,1.04,1.08,m.glass,posts);
      member(m.brass).strut(S(u(0),base+rise+1.037,d),S(u(13),base+14*rise+1.037,d),.032,8);
      member(m.shadow).strut(S(u(0),base-.13,d),S(u(13),base+13*rise-.13,d),.078,4,.146);
    }
  }
  const lip = right-.085;
  box(S,m.pier,lip-turn,.236,3.162,(lip+turn)/2,mid-.118);
  for (const d of [-1.31,1.31]) {
    member(m.steel).strut(S(lip-.202,platform,d),S(lip-.202,mid-.23,d),.151,10);
    box(S,m.steel,.292,.064,.292,lip-.202,platform+.032,d);
  }
  railing(g,m.steel,[S(turn,mid,-1.57),S(lip,mid,-1.57),S(lip,mid,1.57),S(turn,mid,1.57)],1.04,1.14,m.glass,posts);
  // Full-height edge protection on the upper storey, except at the exit.
  const guard = [[left-.062,.043],[left-.062,-half-.064],[right+.064,-half-.064],
    [right+.064,half+.064],[left-.062,half+.064]].map(([u,v])=>S(u,upper,v));
  railing(g,m.steel,guard,1.117,1.2,m.glass,posts);
  member(m.brass).chain(guard.map(([x,y,z])=>[x,y+1.113,z]),.031,8);
  for (const [u,d] of [[-1.21,-.82],[1.92,0],[-1.21,.82]]) k.fixture(S(u,555.889,d),.102);
}

export function deckStairs(k: DeckKit) {
  lineOpening(k);
  approaches(k);
  returnStair(k);
}
