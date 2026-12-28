import { type Material } from 'three';
import { sheet } from './space-shanghai-residential';
import type { Vec3 } from './space-state';
import { localFace, panel, wordmark } from './space-shanghai-block';
import type { Arcade } from './space-shanghai-jin-mao-base-kit';
import { bridge, east, ground, north, south, west } from './space-shanghai-jin-mao-base-kit';

// Residual surfaces of the manually authored west connector and vault.
// These are the only strips of the old courtyard shell intersected by
// the four rising flights. Retain the circular upper light and arch ribs.
export const firstJamb = -2.5, lastJamb = 7.25, head = 6.52;
export const entryX = 8.76;
export const northWall = (x: number) => -7.2 - x / 114;

function transom(k: Arcade) {
  const { box, m, rod, stock } = k;
  const r = (15 * 15 + 8 * 8) / 16;
  const top = (z: number) => 31.2 - r + Math.sqrt(r*r - (z+7)**2);
  const jamb = (z: number) => (8-z) / .75;
  const edge = (mat: Material, z0: number, z1: number, a: number, b: number) =>
    stock(mat).quad([.004,a,z0], [.004,b,z0], [.004,b,z1], [.004,a,z1], z0, a, z1, b);
  for (let z = firstJamb; z < lastJamb; z += .75) {
    const q = z + .75;
    stock(m.pane).quad([0,head,z], [0,top(z),z], [0,top(q),q], [0,head,q], z, head, q, top(q));
    if (z > firstJamb) {
      const d = (jamb(z) % 4 === 0 ? .11 : .055) * Math.SQRT1_2;
      box(m.silver, 0, (head+top(z))/2, z, d, top(z)-head, d);
    }
  }
  // The original rails span from the south jamb to the recessed north
  // corner on a chord, slightly in front of the east glazing.
  const railX = (z: number) => east(-22) * (8-z)/30;
  for (const [a,b] of [[-7.2, firstJamb], [lastJamb, 11]]) {
    edge(m.tint, a, b, .3, 3.3);
    edge(m.granite, a, b, 3.3, 6.7);
    for (const h of [4.4, 5.55]) rod(m.joint, [0,h,a], [0,h,b], .018*Math.SQRT1_2);
  }
  edge(m.granite, firstJamb, lastJamb, head, 6.7);
  for (const [a,b] of [[-22, firstJamb], [lastJamb, 8]]) {
    for (let j = 1; j <= 8; j++) {
      const h = .76*j;
      rod(m.silver, [railX(a),h,a], [railX(b),h,b], (j===5 ? .12 : .055)*Math.SQRT1_2);
    }
  }
}

// The bridge ends and both upper escalator pads originally ran into the
// intact 4F railing. Cut four short passages, leaving the other levels
// and the original columns, slabs, glass bridge and hangers untouched.
export const southPortals = [[-42.88, -39.23], [-35.27, -32.935]];
export const northPortals = [[-42.88, -39.23], [-9.273, -6.933]];
function returns(k: Arcade, z: number, wall: number, holes: number[][]) {
  const { m, rod, stock } = k;
  const start = west(wall), end = east(wall);
  const surface = (a: number, b: number, y0: number, y1: number) => {
    stock(m.tint).quad([a,y0,wall], [a,y1,wall], [b,y1,wall], [b,y0,wall], a, y0, b, y1);
  };
  surface(start, end, .55, bridge);
  surface(start, end, 15.58, 23);
  let x = start;
  for (const [a,b] of [...holes, [end, end]]) {
    surface(x, a, bridge, 15.58);
    stock(m.pane).quad([x,12.18,z], [x,13.25,z], [a,13.25,z], [a,12.18,z], x, 12.18, a, 13.25);
    rod(m.silver, [x,13.25,z], [a,13.25,z], .07, 8);
    for (const p of [x,a]) rod(m.inox, [p,bridge,z], [p,13.25,z], .042);
    x = b;
  }
}

// Slab 10 in jinmaoYard is at +.024, 242 mm below the original door
// landing. Take that rise over three metres rather than a single riser.
function approach(k: Arcade, z: number, s: number) {
  const { stock, m, rod }=k;
  const ramp=(dx:number,t:number,offset=0):Vec3=>
    [entryX+dx,.266-.242*t+offset,z+s*(1.8+3.024*t)];
  const l=-2.25*s,r=2.25*s;
  stock(m.granite).quad(ramp(l,0),ramp(l,1),ramp(r,1),ramp(r,0),0,0,4.5,3.024);
  for (const b of [l,r]) {
    stock(m.granite).quad(ramp(b,0),ramp(b,1),ramp(b,1,-.023),ramp(b,0,-.265));
    rod(m.bronze,ramp(b*.875,.002,.003),ramp(b*.875,.992,.003),.043,4,.006);
  }
  for (let j=0;j<4;j++) {
    const t=.828+.032*j;
    rod(m.step,ramp(-1.89,t,.003),ramp(1.89,t,.003),.024,4,.006);
  }
}

function doors(k: Arcade, isNorth: boolean) {
  const { g, m, stock, box, rod, deck, font } = k;
  const s = isNorth ? -1 : 1;
  const boundary = isNorth ? northWall : () => 11;
  const z = boundary(entryX), end = isNorth ? 11.4 : 11.5;
  const door = localFace(entryX, z, isNorth ? Math.PI-Math.atan(1/114) : 0);
  const a = entryX-1.41, b = entryX+1.41;
  const fixed = (left: number, right: number, low: number) => {
    stock(m.clear).quad([left,low,boundary(left)], [left,3.3,boundary(left)],
      [right,3.3,boundary(right)], [right,low,boundary(right)], left, low, right, 3.3);
    const count = Math.ceil((right-left)/1.58);
    for (let j = 1; j < count; j++) {
      const x = left+(right-left)*j/count;
      rod(m.inox,[x,low,boundary(x)],[x,3.3,boundary(x)],.047,4,.078);
    }
    rod(m.inox,[left,low+.035,boundary(left)],[right,low+.035,boundary(right)],.081,4,.067);
  };
  fixed(0, a, ground); fixed(b, end, ground); fixed(a,b,2.933);
  for (const dir of [-1,1]) {
    const at = dir*1.41;
    panel(g, door, [.116, 3.02, .176], [at, 1.81, .017], m.inox);
    // Airlock in open position, with both pull bars on the fixed side.
    const leaf = localFace(entryX+s*at, z-s*.667, s*dir*Math.PI/2);
    sheet(stock(m.clear), leaf, .367, 2.845, -.64, .64, 0);
    for (const j of [-1,1]) {
      rod(m.silver, leaf(j*.64,.36), leaf(j*.64,2.87), .045);
      rod(m.bronze, leaf(-.44,1.112,j*.087), leaf(-.44,1.867,j*.087), .037, 8);
      for (const h of [1.18,1.8]) rod(m.bronze, leaf(-.44,h,j*.087), leaf(-.44,h), .025, 6);
    }
    for (const y of [.382, 2.85]) rod(m.silver, leaf(-.64,y), leaf(.64,y), .066, 4, .083);
  }
  panel(g, door, [3.13, .211, .308], [0,2.997,.08], m.inox);
  panel(g, door, [2.727, .038, .055], [0,2.883,.171], m.lamp);
  panel(g, door,[3.14,.584,.126],[0,3.812,.11],m.grip);
  wordmark(g,door,font,'J-LIFE',[0,3.816,.184],1.826,.266,m.opal,{weight:0,depth:.023,curveSegments:2});
  panel(g, door, [3.31, .056, .382], [0,ground-.016,.026], m.granite);
  const x0 = entryX-2.25, x1 = entryX+2.25;
  deck(m.granite, [[x0,boundary(x0)], [x1,boundary(x1)], [x1,z+s*1.8], [x0,z+s*1.8]], .266, .264);
  approach(k,z,s);
  for (const dx of [-1.97,1.97]) {
    box(m.inox,entryX+dx,.299,z+s*.26,.076,.173,.521);
    rod(m.bronze,[entryX+dx,.273,z+s*.43],[entryX+dx,.273,z+s*1.758],.056);
  }
  for (let i=0; i<19; i++) panel(g,door,[2.689,.014,.018],[0,.27,.49+i*.047],m.joint);
}

export function openings(k: Arcade) {
  transom(k);
  doors(k, true);
  doors(k, false);
  returns(k, south, 8, southPortals);
  returns(k, north, -22, northPortals);
}
