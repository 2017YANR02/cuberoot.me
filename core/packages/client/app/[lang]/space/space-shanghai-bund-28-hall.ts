import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { ceiling, first, hallKit, halfWidth, north, pair, pi, south, type Hall } from './space-shanghai-bund-28-hall-kit';
import { corridorDoor, southDoor } from './space-shanghai-bund-28-hall-doors';
import { fittings } from './space-shanghai-bund-28-hall-lights';
import { plasterwork } from './space-shanghai-bund-28-hall-plaster';
import { stair } from './space-shanghai-bund-28-hall-stair';

function paving(k: Hall) {
  const {m,frame}=k;
  const f=frame();
  // Match the 0.241 m top of the original southern entrance paving.
  f.flat(m.floor,0,0,0,2*halfWidth,2*south,.292);
  f.box(m.walls,0,-.127,0,2*halfWidth,.237,2*south);
  const l=2.874, z=3.909;
  for (const s of pair) {
    f.flat(m.black,s*l,.002,0,.069,z*2+.066,.355);
    f.flat(m.black,0,.002,s*z,2*l-.069,.066,.355);
    for (let i=-2;i<=2;i++) f.flat(m.black,i*1.127,.0025,s*3.422,.118,.118);
    for (let j=-2;j<=2;j++) f.flat(m.black,s*2.254,.0025,j*1.141,.118,.118);
    f.flat(m.black,s*3.961,.0025,2.747,.864,.058);
    f.flat(m.black,s*3.961,.0025,-2.747,.864,.058);
  }
  for (let i=-1;i<=1;i++) for (let j=-2;j<=2;j++) {
    f.flat(m.black,i*1.127,.0025,j*1.141,.118,.118);
  }
  f.flat(m.black,0,.0025,first+.018,5.592,.027);
}

function hallSides(k: Hall) {
  const {frame,m}=k;
  for (const s of pair) {
    const side=frame(s*halfWidth,0,0,s*pi/2);
    const door=2.926;
    for (const [u,v] of [[north,door-.619],[door+.619,south]]) {
      const c=s*(u+v)/2;
      side.box(m.plaster,c,ceiling/2,-.107,v-u,ceiling,.211);
      side.sheet(m.walls,c,.961,.022,v-u,1.726,.456);
      side.box(m.black,c,.114,.032,v-u,.227,.097);
      side.box(m.black,c,.232,.049,v-u,.038,.073);
      side.box(m.relief,c,1.812,.029,v-u,.062,.084);
      side.box(m.plaster,c,1.885,.013,v-u,.096,.06);
    }
    side.box(m.plaster,s*door,3.52,-.087,1.238,2.417,.174);
    corridorDoor(k,side.at(s*door,0,0));
    // The dark wall panels are unlit in the photographs.
    side.box(m.iron,-s*.157,2.701,.059,3.781,1.574,.084);
    side.sheet(m.body,-s*.157,2.701,.104,3.725,1.519);
    for (const u of [-1.55,1.237]) side.box(m.iron,s*u,1.031,.063,.116,.136,.041);
  }
}

// The Bund 28, Shanghai Clearing House. The 2025 yearbook shows the clock
// end, the 2022 restoration pictures the stair end. Dimensions behind the
// original Beijing Road portal are fitted to the photos, not survey data.
export function bund28Hall(lots: Lot, material: MaterialFactory, font: Font) {
  const k=hallKit(lots,material);
  paving(k);
  southDoor(k,font);
  hallSides(k);
  plasterwork(k);
  stair(k);
  fittings(k);
  return k.complete();
}
