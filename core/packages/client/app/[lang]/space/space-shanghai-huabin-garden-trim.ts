import { localFace, offsetPoint, type Plan } from './space-shanghai-block';
import { courtLevel, pavedWalks, paving, walkLevel, walkWidth } from './space-shanghai-huabin-garden-paths';
import {
  fitnessAngle, fitnessBays, fitnessBed, fitnessEave, fitnessGrid,
  fitnessOrigin, fitnessSeat, fitnessSeats, fitnessSides,
} from './space-shanghai-huabin-garden-fitness-plan';
import { courtAngle, courtPoint, shelters } from './space-shanghai-huabin-garden-plan';
import type { Plot } from './space-xuhui-plot';

// Detail batches share the city's day/night material controls. Only the
// surfaces facing the fixtures pick up their warmer reflected light.
export function pavilionTrim(p: Plot, sites=shelters) {
  p.surface('warm-flags','pavers',0xd0c3af,.05,.81,.162);
  p.surface('stone-edge','concrete',0x717475,.048,.79,.057);
  for (const [pt,yaw] of sites) {
    const f=localFace(...pt,yaw);
    const box=(key:string,u:number,y:number,v:number,w:number,h:number,d:number)=>
      p.box(key,...f(u,courtLevel+y,v),w,h,d,yaw);
    // Outer grey course around the pale square, as in the aerial view.
    box('warm-flags',0,.063,0,3.39,.011,3.39);
    for (const side of [-1,1]) {
      box('stone-edge',0,.063,2.363*side,4.82,.012,.102);
      box('stone-edge',2.363*side,.063,0,.102,.012,4.624);
      for (const s of [-1,1]) {
        const u=side*1.9,v=s*1.9;
        box('stone-edge',u,.148,v,.302,.176,.302);
        box('curb',u,.244,v,.316,.038,.316);
        box('teak',u,2.653,v,.308,.142,.308);
        p.beam('teak',f(u,courtLevel+2.201,v),f(.662*u,courtLevel+2.75,v),.105);
        p.beam('teak',f(u,courtLevel+2.201,v),f(u,courtLevel+2.75,.662*v),.105);
      }
      // Slim rafters terminate at the inside of each sloping roof plane.
      for (const t of [-1.26,0,1.26]) {
        const stop=Math.abs(t)+.09, high=courtLevel+4.223-stop*.565;
        p.beam('teak',f(2.34*side,courtLevel+2.89,t),f(stop*side,high,t),.091);
        p.beam('teak',f(t,courtLevel+2.89,2.34*side),f(t,high,stop*side),.091);
      }
    }
    // Closing the bottom of the shade matters when viewed from beneath.
    p.lathe('lens',...pt,[[.006,courtLevel+2.642],[.136,courtLevel+2.68]],8);
  }
}

// The public eye-level photo shows paired pale seat boards with a thin
// joint, exposed rafter ends and projecting caps on a rose-coloured base.
function gallery(p: Plot) {
  const f=localFace(...fitnessOrigin,fitnessAngle);
  const box=(key:string,u:number,y:number,v:number,w:number,h:number,d:number)=>
    p.box(key,...f(u,paving+y,v),w,h,d,fitnessAngle);
  for (const u of fitnessSides) {
    box('stone-edge',u,.004,0,.564,.007,13.686);
    for (const v of fitnessBays) {
      box('rose-stone',u,.281,v,.555,.051,.555);
      box('rose-stone',u,fitnessEave-.206,v,.562,.049,.562);
      box('stone-edge',u,.042,v,.558,.059,.558);
    }
    for (const v of fitnessSeats) {
      for (const side of [-1,1]) {
        box('wood-light',u+side*.117,.471,v,.222,.014,fitnessSeat.length-.217);
      }
    }
    for (let k=-10;k<=10;k++) {
      const v=k*.644;
      // Round fixings on the crossbeam above each longitudinal bearer.
      for (const side of [-1,1]) {
        const head=(a:number)=>f(u+.022*Math.cos(a),paving+fitnessEave+.189+.022*Math.sin(a),v+side*.071);
        for (let j=1;j<7;j++) p.tri('stone-edge',head(0),head(j*side*Math.PI/4),head((j+1)*side*Math.PI/4));
      }
      if (k%2===0) box('wood-light',u,fitnessEave-.102,v,.416,.044,.211);
    }
  }
  // Joints follow the planter and the red stone inserts, independent of
  // texture rotation. No paving projects into the exercise-equipment mat.
  for (let k=-7;k<=7;k++) {
    box('stone-edge',fitnessBed.u+fitnessBed.w/2+.021,.161,k,.024,.26,.023);
    box('stone-edge',fitnessBed.u,.339,k,fitnessBed.w+.083,.006,.016);
  }
  for (let k=-14;k<=14;k++)
    box('curb',0,.004,(k+.249)*fitnessGrid.along+fitnessGrid.origin,2.216,.003,.008);
}

function edging(p: Plot) {
  for (const i of [0,4,9,10,11,12,14,15]) {
    const path=pavedWalks[i];
    for (const side of [-1,1]) {
      const edge: Plan=path.map((_,j)=>offsetPoint(path,j,side*(walkWidth(i)/2-.115)));
      p.strip('stone-edge',edge,walkLevel(i)+.005,.082);
    }
  }
  // Expansion joints interrupt the curved seat edges but leave each
  // planted band intact.
  for (let i=0;i<3;i++) {
    const r=8.1+i*.978,y=courtLevel+.17*(i+1);
    for (let j=1;j<13;j++) {
      const t=.58+1.25*j/13;
      const at=(d:number)=>courtPoint((r+d)*Math.cos(t),6+(r+d)*Math.sin(t));
      p.stick('stone-edge',at(-.008),at(.261),y,.011,.018);
      const [x,z]=at(-.002);
      p.box('stone-edge',x,y-.079,z,.011,.168,.018,t+courtAngle);
    }
  }
}

export function gardenTrim(p: Plot) {
  p.surface('wood-light','wood',0xbca68e,.04,.8,.078);
  p.surface('rose-stone','concrete',0xc09a87,.029,.82,.051);
  pavilionTrim(p);
  gallery(p);
  edging(p);
}
