import type { Vec3 } from './space-state';
import { localFace, offsetPoint } from './space-shanghai-block';
import { canopy, posts, south, type Arrival } from './space-shanghai-mandarin-entry-frame';
import hotels from './space-shanghai-north-hotels.json';

// Fit serrated grilles into the two retained circular roof curbs.
function ventScreens({ box, disc, m }: Arrival) {
  for (const part of hotels.mandarin.parts) {
    if (!part.id.startsWith('canopy-vent-')) continue;
    const x = (part.base[0][0]+part.base[8][0])/2, z = part.base[0][1];
    const f = localFace(x,z,Math.atan2(z,x)-1.588);
    disc(m.ink,[x,4.893,z],1.533,.03,32);
    for (let i=-12; i<=12; i++) {
      const v = i*.115;
      const w = 2*Math.sqrt(1.504**2-v*v);
      box(f,m.steel,[0,4.922,v],[w,.046,.065]);
      box(f,m.nickel,[0,4.942,v+.021],[w-.016,.011,.017]);
    }
    box(f,m.steel,[0,4.956,0],[.084,.047,2.99]);
  }
}

// The retained nameplate runs along a chord of the curved outer fascia. Add
// returns at its ends and steel brackets behind it, never a second inscription.
function fascia({ m, box }: Arrival) {
  const sign = hotels.mandarin.signs[0];
  const [x,y,z] = sign.center, [nx,nz] = sign.normal;
  const f = localFace(x,z,Math.atan2(-nx,nz));
  for (let i=-6; i<=6; i++) {
    const d = .579+.0069*i*i;
    box(f,m.steel,[i,y,-(d+.378)/2],[.071,.325,d-.378]);
    box(f,m.nickel,[i,y,d*-.99],[.269,.364,.041]);
  }
  for (const i of [-1,1]) box(f,m.steel,[6.418*i,y,-.48],[.064,.496,.758]);
}

function ceiling({ m, box, disc }: Arrival) {
  const edge = canopy.slice(21,62);
  const at = (i: number, d: number, y: number): Vec3 => {
    const [x,z] = offsetPoint(edge,i,d);
    return [x,y,z];
  };
  // Follow the existing arc rather than extending a rectangular ceiling
  // through the two wing walls. Ribs land between the outer posts.
  // The return beside the apartment wing cuts into the canopy at 14.68 m.
  const innerBand = 14.02;
  for (const d of [.14,.389,1.088,2.96,5.882,8.742,11.636,innerBand]) {
    const start = d>11 ? 5 : d>4 ? 2 : 1;
    const end = edge.length-(d>11 ? 6 : d>4 ? 3 : 2);
    for (let i=start; i<=end; i++) {
      const under = d===.389 || d===5.882 || d===11.636;
      m.steel.strut(at(i-1,d,4.044),at(i,d,4.044),under?.119:.043,4,.062);
      if (under) m.lamp.strut(at(i-1,d,4.01),at(i,d,4.01),.056,4,.017);
      if (i%2 && d>=2.96 && !under) {
        disc(m.bronze,at(i,d,4.015),.155,.058);
        disc(m.brass,at(i,d,3.98),.12,.014);
        disc(m.lamp,at(i,d,3.971),.094,.009);
      }
    }
  }
  for (let i=1; i<edge.length-1; i++) {
    const depth = i<3 || i>37 ? 5.8 : i<6 || i>35 ? 11.6 : innerBand;
    m.steel.strut(at(i,.14,4.057),at(i,depth,4.057),.035,4,.031);
    const a = edge[i], b = edge[i+1];
    m.nickel.strut([a[0],4.111,a[1]],[b[0],4.111,b[1]],.057,4,.061);
    m.steel.strut(at(i,-.012,4.155),at(i,-.012,4.59),.021,4,.027);
  }
  // Two bronze-edged recessed soffit panels and concealed light slots
  // bridge the shallow gap at the entrance, behind the front row of posts.
  box(south,m.coffer,[0,4.035,2.925],[11.526,.098,4.237]);
  for (const side of [-1,1]) {
    for (const u of [2.817,5.481]) {
      box(south,m.bronze,[side*u,3.979,2.932],[.082,.043,4.165]);
      box(south,m.lamp,[side*u,3.954,2.932],[.033,.016,4.082]);
    }
    for (let i=0; i<4; i++) {
      const v = 1.392+i*.987;
      disc(m.steel,south(1.74*side,3.97,v),.11,.041);
      disc(m.lamp,south(1.74*side,3.946,v),.077,.017);
    }
  }
}

function collars({ m, disc }: Arrival) {
  for (const [[x,,z]] of posts) {
    // Existing shafts are 375 mm and their retained feet are 510 mm.
    disc(m.bronze,[x,.814,z],.265,.046);
    disc(m.brass,[x,.848,z],.204,.031);
    disc(m.steel,[x,3.906,z],.215,.152);
    disc(m.nickel,[x,3.997,z],.285,.055);
    disc(m.bronze,[x,4.046,z],.394,.054,16);
    disc(m.lamp,[x,3.815,z],.198,.022);
  }
}

export function canopyDetails(site: Arrival) {
  ventScreens(site);
  fascia(site);
  ceiling(site);
  collars(site);
}
