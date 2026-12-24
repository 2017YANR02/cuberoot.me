import * as THREE from 'three';
import type { Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { type MuseumKit, pair, seq, tau } from './space-bund-astor-kit';

// The four brass-and-glass pendants are on the rib crossings, not in
// the centres of the nine sails. The foyer has darker metal armatures.
export function chandelier(k:MuseumKit,f:Face,ceiling:number,base:number,scale:number,foyer=false) {
  const {g,m,cyl,spark,tube,bead}=k;
  const glass=m.crystal, metal=foyer?m.steel:m.gilt;
  const p:Face=(u,h,v=0)=>f(u*scale,base+h*scale,v*scale);
  const crown=base+2.4*scale;
  cyl(f,0,(ceiling+crown)/2,0,.019,ceiling-crown,metal,.019,8);
  for(const [off,r,h] of [[.046,.236,.087],[.137,.163,.103],[.209,.088,.049]]) {
    cyl(f,0,ceiling-off,0,r,h,metal);
  }
  for(const [h,r,t,r1,mat] of [
    [.149,.064,.19,.022,glass],[.309,.117,.156,.219,metal],[.442,.226,.119,.156,glass],
    [.883,.067,.746,.094,glass],[1.401,.106,.343,.056,metal],[1.711,.073,.274,.106,glass],
    [1.932,.152,.202,.031,metal],[2.169,.067,.272,.024,glass],[2.347,.041,.159,.043,metal],
  ] as const) cyl(p,0,h,0,r*scale,t*scale,mat,r1*scale);
  for(const [h,w] of [[.556,.222],[1.206,.173],[1.811,.177],[2.316,.111]]) {
    bead(p(0,h),w*scale,w*.61*scale,glass,10);
    cyl(p,0,h-.097,0,w*.917*scale,.04*scale,metal);
  }
  const drop=(pos:Vec3,r:number,h:number)=>g.add(new THREE.OctahedronGeometry(r*scale).scale(.828,h/r,.936),glass,pos);
  drop(p(0,0),.111,.169);
  const tiers = foyer?[[7,.986,.553,.418],[5,.619,1.191,.429]]:
    [[9,1.074,.553,.441],[6,.763,1.184,.384],[4,.425,1.792,.268]];
  for(const [level,[count,radius,h,rise]] of tiers.entries()) {
    const arm=(a:number,t:number,y:number)=>p(t*Math.cos(a),y,t*Math.sin(a));
    for(const i of seq(count)) {
      const a=tau*(i+.372*level)/count;
      const at=(r:number,y:number)=>arm(a,r*radius,h+y);
      const tip=at(1,rise);
      tube([at(.083,.033),at(.39,-.086),at(.781,-.117),at(1.026,.113),tip],.022*scale,metal,9);
      const px=Math.cos(a)*radius,pz=Math.sin(a)*radius;
      cyl(p,px,h+rise+.026,pz,.044*scale,.067*scale,glass,.112*scale,8);
      cyl(p,px,h+rise+.075,pz,.105*scale,.017*scale,metal,.105*scale,8);
      cyl(p,px,h+rise+.164,pz,.03*scale,.181*scale,m.ivory,.024*scale,7);
      bead(at(1,rise+.303),.044*scale,.091*scale,m.light,6);
      for(const t of [.58,.819,.981]) {
        const y=t>.95?.027:-.109;
        drop(at(t,y-.089),.033,.106);
        drop(at(t,y-.245),.05,.091);
      }
      const a1=a+tau/count;
      // Sagging strings between the cups, with alternating bevels.
      const samples=seq(7).map(j=>{
        const t=j/6;
        return arm(a+(a1-a)*t,radius*(1-.083*Math.sin(Math.PI*t)),h+rise-.367*Math.sin(Math.PI*t));
      });
      for(let j=1;j<samples.length;j+=2)drop(samples[j],.032,.049);
      tube(samples,.007*scale,glass,6,3);
      if(!level && !foyer) {
        // Two pierced hanging strands below the outer arms, with a long
        // faceted pendant at the bottom of the outermost scallop.
        drop(at(.818,-.401),.042,.105);
        drop(at(.584,-.382),.037,.076);
        for(const j of seq(4)) {
          const t=.52+.113*j;
          drop(at(t,.049*(j-2)),.024,.039);
        }
      }
      if(!level) {
        const strand=[at(.109,1.284),at(.376,.716),at(.692,.452),tip];
        tube(strand,.011*scale,glass,7);
        for(let j=1;j<6;j++) {
          const t=j/6;
          drop(at(.109+.89*t,rise+.842*(1-t)**3),.036,.044);
        }
      }
    }
    for(const a of [0,Math.PI])spark(arm(a,radius*.81,h+rise+.32),.216);
  }
}

export function sconces(k:MuseumKit,f:Face,oval=true) {
  const {m,disc,cyl,tube,spark,bead}=k;
  if(oval) {
    disc(f,0,0,0,.797,1.018,.087,m.bronze);
    disc(f,0,0,.053,.721,.945,.041,m.marble);
    k.oval(f,0,0,.093,.732,.954,.017,m.gilt);
  }
  disc(f,0,0,.094,.132,.201,.073,m.bronze,12);
  for(const side of pair) {
    tube([f(0,-.024,.128),f(.096*side,-.048,.197),f(.139*side,.051,.238)],.018,m.bronze,4);
    cyl(f,.139*side,.06,.237,.073,.057,m.gilt,.049,8);
    cyl(f,.139*side,.153,.238,.047,.145,m.light,.068,8);
    bead(f(.139*side,.237,.237),.031,.049,m.light,6);
  }
  spark(f(0,.211,.394),.337);
}
