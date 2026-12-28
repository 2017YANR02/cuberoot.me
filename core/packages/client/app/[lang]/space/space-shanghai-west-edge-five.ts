import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf, Plants } from './space-xuhui-botany';
import { tau } from './space-xuhui-kit';
import { parkGrade } from './space-xuhui-land';
import { plot, type Plot } from './space-xuhui-plot';
import { drums, tankWays } from './space-xuhui-survey';

// OPEN's event lawn, east face of Tank 5, with the stage open and closed.
// https://www.metalocus.es/sites/default/files/metalocus_open-architecture_tank_shanghai_10.jpg
// https://www.behance.net/gallery/119339455/Tank-Shanghai-
// The white bent cowls are separate from the shell's two rainwater pipes.
// Estimate their 460 mm diameter, the 1.15 m cabinet and shrub heights
// from the 17.08 m stage frame. Positions follow the existing planted slope.
const five = drums[4];
const front = five.x + 20.22;

function cowl(p: Plot, x: number, z: number, angle: number) {
  const c = Math.cos(angle), s = Math.sin(angle), y = parkGrade(x,z);
  const bend = .414;
  // Follow the elbow with a circular cross-section, then return the
  // rolled edge back into the dark throat. Sink the foot into the turf.
  type Section = [turn: number, extension: number, radius: number, finish: string];
  const profile: Section[] = [[0,-.83,.25,'zinc'],[0,-.518,.25,'zinc'],
    [0,-.487,.23,'chalk'],[0,0,.23,'chalk']];
  const end = Math.PI/2;
  for (let i=1; i<=9; i++) profile.push([end*i/9,0,.23,'chalk']);
  profile.push([end,.142,.23,'chalk'], [end,.148,.244,'zinc'],
    [end,.176,.244,'chalk'], [end,.176,.207,'chalk'], [end,.052,.207,'liner']);
  const point = (i: number, j: number, center = false): Vec3 => {
    const [a,d,r] = profile[i], t = j*tau/18;
    const u = center ? 0 : r*Math.cos(t);
    const k = bend + (center ? 0 : r*Math.sin(t));
    const v = bend - k*Math.cos(a) + d*Math.sin(a);
    return [x+c*u+s*v, y+.64+k*Math.sin(a)+d*Math.cos(a), z-s*u+c*v];
  };
  const last = profile.length-1;
  for (let j=0; j<18; j++) {
    p.tri('zinc',point(0,j,true),point(0,j+1),point(0,j));
    for (let i=1; i<=last; i++) {
      p.quad(profile[i][3],point(i-1,j),point(i-1,j+1),point(i,j+1),point(i,j));
    }
    p.tri('liner',point(last,j,true),point(last,j),point(last,j+1));
  }
}

export const westEdgeFive: ShanghaiSite = {
  key: 'westBundTankFiveLawn', ways: [], requires: tankWays,
  build: plot('TANK 5 lawn cowls and hedge', [five.x, five.z], p => {
    cowl(p, front-3.9, five.z+9.86, 2.68);
    const north = five.z-13.26;
    cowl(p, front-3.3, north, .43);
    cowl(p, front-5.06, north+1.16, 1.32);

    // Narrow pale cabinet at the edge of the cantilever's shadow.
    const x = front-.86, z = five.z-9.34, y = parkGrade(x,z);
    p.box('zinc',x,y-.018,z,.57,.36,.734);
    p.box('chalk',x,y+.621,z,.492,1.018,.667);
    p.box('zinc',x,y+1.128,z,.56,.051,.728);
    p.box('liner',x+.245,y+.624,z,.012,.897,.592);
    p.box('chalk',x+.254,y+.624,z,.017,.875,.569);
    p.box('zinc',x+.271,y+.624,z+.207,.033,.117,.041);

    // Stop short of the path and leave the event field in front of the
    // stage bare. Reuse the park's existing privet and spiraea atlas.
    const plants = new Plants(p);
    for (let i=0; i<15; i++) for (let j=0; j<6; j++) {
      const a = front-6.83+j*.927+p.random()*.28;
      const b = five.z-16.59+i*.459+p.random()*.19;
      if (Math.hypot(a-front+3.3,b-north)<.92 || Math.hypot(a-front+5.06,b-north-1.16)<.91) continue;
      const h = .72+.15*p.random(), phase = p.random()*tau;
      for (let n=0; n<4; n++) {
        plants.spray(i%4 ? leaf.privet : leaf.spiraea, 'shrub', a,parkGrade(a,b)-.101,b,
          1.12,h+.09*p.random(),phase+n*tau/4,.24,p.random()*.11-.055);
      }
    }
    plants.flush();
  }),
};
