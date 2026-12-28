import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { localFace, panel, planPoint, roundedPlan, type Face, type Plan } from './space-shanghai-block';
import type { CivicWorks } from './space-shanghai-civic';
import { member, spanDeck } from './space-shanghai-walkway';
import { border, lantern, rosette } from './space-shanghai-mandarin-garden-detail-beds';

const patio = .275;
const direction = Math.atan2(2.0753,1.5354);

function loungeChair({ g, surface }:CivicWorks, f:Face, heading:number, wide:boolean, red:boolean) {
  const wood=surface('deck-teak'), frame=surface('bronze-edging');
  const half=wide ? .724 : .354;
  const cushion=surface('off-white-paint');
  const ring=roundedPlan(f,half,.343,4.6,16);
  g.extrude({points:ring},patio+.304,.072,wood);
  g.add(new RoundedBoxGeometry(2*half-.072,.113,.627,1,.042).rotateY(-heading),cushion,f(0,patio+.431));
  for (const sign of [-1,1]) {
    const x=sign*(half-.11);
    for (const z of [-.211,.211]) {
      member(g,frame,f(x*1.128,patio,z*1.226),f(x,patio+.338,z),.048,.043);
    }
    panel(g,f,[.052,.332,.051],[sign*(half-.036),patio+.471,.193],wood);
    member(g,wood,f(sign*(half-.036),patio+.62,.238),f(sign*(half-.036),patio+.656,-.308),.064,.052);
  }
  // The inclined, open timber backs are visible from the garden path.
  const n=wide ? 14 : 7;
  for (let i=0; i<n; i++) {
    const x=(i/(n-1)-.5)*(half*2-.121);
    member(g,wood,f(x,patio+.315,-.317),f(x,patio+.798,-.409),.057,.046);
  }
  panel(g,f,[half*2-.032,.057,.069],[0,patio+.791,-.402],wood);
  const pad=new RoundedBoxGeometry(half*1.79,.306,.134,1,.047).rotateX(-.19).rotateY(-heading);
  g.add(pad,surface('beige-parasol'),f(0,patio+.629,-.259));
  if (red) {
    const pillow=new RoundedBoxGeometry(.268,.262,.142,1,.057).rotateX(-.204).rotateZ(-.132);
    g.add(pillow.rotateY(-heading),surface('parasol-burgundy'),f(half-.219,patio+.608,-.133));
  }
}

function teaTable(site:CivicWorks, f:Face, u:number, d:number) {
  const { g, surface }=site;
  const black=surface('charcoal');
  const disc=(r:number, h:number, elevation:number, m:THREE.Material, a=0, b=0) => {
    g.add(new THREE.CylinderGeometry(r,r,h,r>.12 ? 16 : 9),m,f(u+a,patio+elevation,d+b));
  };
  disc(.233,.038,.02,black);
  disc(.039,.461,.258,black);
  disc(.364,.05,.502,surface('bronze-edging'));
  disc(.348,.019,.533,surface('pale-grey-granite'));
  for (const side of [-1,1]) {
    const a=side*.193, b=side*.067;
    disc(.078,.012,.548,surface('off-white-paint'),a,b);
    g.add(new THREE.CylinderGeometry(.047,.034,.066,10),surface('off-white-paint'),f(u+a,patio+.582,d+b));
    disc(.038,.004,.616,surface('bronze-edging'),a,b);
    const handle=new THREE.TorusGeometry(.018,.0046,4,8).rotateY(-direction);
    g.add(handle,surface('off-white-paint'),f(u+a+side*.048,patio+.589,d+b));
  }
  disc(.047,.086,.584,surface('parasol-burgundy'),0,-.153);
  rosette(site,planPoint(f,u,d-.153),patio+.627,.104,u);
}

// The 76–78 door bays on the west hotel wing look straight onto this terrace.
// The hotel confirms tropical garden seating. The furniture and sizes are estimates.
export function loungeTerrace(site:CivicWorks) {
  const {g,surface}=site, origin=g.group.position;
  const f=localFace(350.0995-origin.x,880.014-origin.z,direction);
  const stone=surface('pale-pavers'), dark=surface('charcoal'), bronze=surface('bronze-edging');
  const warm=surface('warm-linear'), landing=surface('light-grey-flagstone');
  const shape=(points:Plan, bottom:number, top:number, m:THREE.Material) =>
    g.extrude({points:points.map(([u,d])=>planPoint(f,u,d))},bottom,top-bottom,m);
  // A 111.2 m radius across the front of the lobby. Tuck the rear of the
  // foundation just inside the sill, leaving its finished edge visible.
  const back:Plan=Array.from({length:21},(_,i)=>{
    const u=(i-10)*1.29;
    return [u,-.012-u*u/222.4];
  });
  shape([...back,[12.9,3.8],[-12.9,3.8]],-.368,patio,stone);
  for(const sign of [-1,1]) {
    const u=sign*7.2;
    panel(g,f,[11.3,.011,.076],[u,patio+.002,3.373],bronze);
    for (let j=0; j<7; j++) {
      const x=sign*(1.6+j*1.8);
      panel(g,f,[.037,.012,3.254],[x,patio+.003,1.698],dark);
    }
  }
  // The east end opens onto the original service walk. Keep the entrance
  // clear and provide a second route down along the edge of the patio.
  shape([[-1.62,3.799],[1.62,3.799],[1.62,4.26],[-1.62,4.26]],-.366,.15,stone);
  shape([[-3.55,3.798],[-1.62,3.798],[-1.62,5.57],[-3.55,5.57]],-.37,patio,stone);
  spanDeck(g,stone,[f(-3.55,patio,5.57),f(-8.65,.04,5.57)],
    [f(-3.55,patio,3.8),f(-8.65,.04,3.8)],.69);
  shape([[-13.079,3.794],[-8.65,3.794],[-8.65,5.57],[1.62,5.57],[1.62,3.8],
    [13.34,3.8],[13.81,6.12],[-13.079,6.2]],-.368,.04,landing);
  // Drain and intermediate landing under the nosing sit flush with the path.
  panel(g,f,[3.24,.397,1.315],[0,-.1595,4.913],landing);
  for (const [y,d] of [[patio,3.755],[.15,4.211]]) {
    panel(g,f,[3.16,.012,.053],[0,y+.002,d],bronze);
    panel(g,f,[3.094,.025,.021],[0,y-.044,d+.052],warm);
  }
  const stoneCap=surface('light-concrete');
  for (const sign of [-1,1]) {
    const u=sign*12.465;
    panel(g,f,[.872,1.006,4.25],[u,.151,1.675],dark);
    panel(g,f,[.906,.071,4.31],[u,.675,1.675],stoneCap);
    panel(g,f,[.722,.033,4.112],[u,.716,1.675],surface('low-shrub'));
    for (let j=0; j<6; j++) {
      rosette(site,planPoint(f,u+.077*Math.sin(j*3.6),-.032+j*.682),.732,.46+.117*(j%3),j+sign,true);
    }
  }
  // Raised beds protect the tables and preserve the full 2.8 m public path.
  for (const [a,b] of [[-11.97,-3.65],[1.67,11.967]]) {
    const w=b-a, u=(a+b)/2;
    const d=a<0 ? 3.087 : 4.473;
    const depth=a<0 ? .469 : 1.294;
    panel(g,f,[w,.914,depth],[u,.112,d],dark);
    panel(g,f,[w+.035,.064,depth+.04],[u,.594,d],stoneCap);
    panel(g,f,[w-.135,.031,depth-.12],[u,.636,d],surface('low-shrub'));
    panel(g,f,[w-.092,.024,.028],[u,.544,d+depth*.5],warm);
    border(site,f,a+.17,b-.17,d,.65,a);
    if (a>0) {
      for (const x of [2.17,5.765,8.107,11.363]) {
        rosette(site,planPoint(f,x,d-.208),.65,.453,x,true);
      }

    }
  }
  const seat=(u:number,d:number,a:number,wide=false,red=false) =>
    loungeChair(site,localFace(...planPoint(f,u,d),direction+a),direction+a,wide,red);
  for (const [u,d,side] of [[-9.33,1.296,-1],[-4.919,1.29,1],[4.43,1.841,-1],[9.21,1.863,1]]) {
    const shift=u<0 ? .837 : 1.024;
    teaTable(site,f,u,d);
    seat(u,d-shift,.047*side,true,side>0);
    seat(u-1.076,d+.422,-1.21,false,side<0);
    seat(u+1.076,d+.396,1.191,false,side>0);
  }
  for (const [u,d] of [[-11.393,2.22],[-7.116,.393],[2.163,1.317],[6.813,2.72],[11.393,.758]]) {
    const pot=[.197,.219,.283,.306,.302,.322,.319,.278].map((r,i)=>
      new THREE.Vector2(r,[0,.037,.202,.445,.479,.488,.531,.529][i]));
    g.add(new THREE.LatheGeometry(pot,14),bronze,f(u,patio,d));
    g.add(new THREE.CylinderGeometry(.288,.28,.032,14),dark,f(u,patio+.511,d));
    rosette(site,planPoint(f,u,d),patio+.526,.55,d+u,true);
  }
  for (const x of [-11.756,-3.92]) lantern(site,f,x,3.052,.65);
  for (const x of [1.809,6.883,11.71]) lantern(site,f,x,4.898,.65);
}
