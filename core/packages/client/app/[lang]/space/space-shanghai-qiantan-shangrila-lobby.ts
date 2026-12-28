import * as THREE from 'three';
import type { Face } from './space-shanghai-block';
import { at, lobby, pair, pi, tools, type ShangriLa } from './space-shanghai-qiantan-shangrila-kit';
import { display } from './space-shanghai-qiantan-shangrila-collection';
import { crystalTree } from './space-shanghai-qiantan-shangrila-blossom';
import { coffeeCorner, library } from './space-shanghai-qiantan-shangrila-lounge';

function innerCourt(k: ShangriLa,f: Face) {
  const {m}=k,{box,drum,rod}=tools(k,f);
  const w=lobby.right-lobby.left, d=lobby.rear-lobby.z;
  box(m.stone,[0,-.04,d/2],[w,.08,d]);
  box(m.ivory,[0,7.947,d/2],[w,.119,d]);
  box(m.walnut,[0,3.949,d],[w,7.91,.171]);
  for(const s of pair) {
    box(m.oak,[s*w/2,3.949,d/2],[.161,7.91,d]);
    box(m.dark,[s*w*.5-s*.088,.1,d/2],[.039,.2,d]);
    // Two bays of timber blades, terminating clear of the suspended tree.
    for(let j=0;j<24;j++){
      const x=s*(5.92+.673*j);
      box(m.oak,[x,7.573,11.576],[.137,.653,22.96]);
      if(j%4===2) box(m.line,[x+s*.081,7.78,11.576],[.045,.092,22.94]);
    }
    box(m.ivory,[s*20.994,7.114,11.5],[4.08,.53,23]);
    box(m.champagne,[s*18.953,6.868,11.5],[.038,.102,22.98]);
    for(const x of [3.831,4.2,9.71,18.93]) {
      box(m.walnut,[s*x,.008,11.43],[.097,.021,22.727]);
      box(m.champagne,[s*(x+.062),.009,11.43],[.025,.023,22.728]);
    }
    for(const z of [5.88,14.48,19.65])box(m.walnut,[s*11.91,.005,z],[22.01,.018,.077]);
    for(let j=0;j<12;j++) {
      const z=1.1+1.746*j;
      const X=19.57*s;
      box(m.dark,[X,6.754,z],[.145,.196,.145]);
      drum(m.light,[X,6.631,z],.065,.053,.056,8);
    }
  }
  // Circular inlays use thin individual fillets, leaving solid terrazzo
  // under the walk and a genuine brass edge seen at the entrance.
  for(const radius of [1.482,1.683,3.212,3.286]) {
    const geometry=new THREE.RingGeometry(radius,radius+.047,48).rotateX(-pi/2);
    tools(k,f).solid(radius<2?m.champagne:m.walnut,[0,.017,8.85],geometry);
  }
  for (const s of pair) for (const dz of [5.712,14.425]) {
    const x=8.617*s;
    drum(m.dark,[x,3.959,dz],.503,7.917,.521,18);
    for(let i=0;i<11;i++) {
      const a=2*pi*i/11;
      rod(m.champagne,[x+.518*Math.cos(a),.194,dz+.518*Math.sin(a)],
        [x+.503*Math.cos(a),7.28,dz+.503*Math.sin(a)],.025);
    }
    drum(m.champagne,[x,.102,dz],.553,.205,.56,16);
    drum(m.line,[x,7.22,dz],.579,.088,.584,16);
  }
  // Recess over the magnolia, with hanging points kept above the branches.
  for(const r of [3.98,4.23]) {
    tools(k,f).solid(r<4?m.champagne:m.light,[0,7.821,8.85],
      new THREE.TorusGeometry(r,.037,5,48).rotateX(pi/2));
  }
  for(let j=0;j<12;j++) {
    const a=pi*j/6;
    drum(m.light,[3.72*Math.cos(a),7.852,8.85+3.72*Math.sin(a)],.113,.061,.111,10);
  }
  drum(m.light,[0,7.851,8.85],.174,.058,.182,12);
}

function registration(k: ShangriLa,f: Face) {
  const {m}=k,{box,drum,rod,orb,solid}=tools(k,f);
  // Two low green concierge desks stand in front of the sage silk wall
  // behind the bouquet. The slatted walnut returns are open, not glass.
  box(m.sage,[0,3.238,.028],[15.73,6.484,.112]);
  box(m.champagne,[0,6.313,.183],[15.617,.103,.44]);
  for(let i=-7;i<=7;i++) {
    const x=.974*i;
    box(m.oak,[x,2.894,.105],[.039,5.809,.044]);
    box(m.champagne,[x,5.809,.173],[.048,1.312,.082]);
    box(m.champagne,[x,4.67,.137],[.013,1.287,.052]);
    if(i%2===0) {
      box(m.line,[x,.092,.158],[.319,.082,.09]);
      box(m.light,[x,6.237,.266],[.571,.046,.092]);
    }
  }
  box(m.floor,[0,.018,3.691],[13.722,.035,5.694]);
  for(const s of pair) {
    const x=s*2.118;
    box(m.dark,[x,.558,3.098],[2.438,1.056,.843],.023);
    box(m.sage,[x,.548,3.536],[2.222,.854,.052]);
    box(m.champagne,[x,.136,3.552],[2.362,.049,.064]);
    box(m.champagne,[x,.97,3.552],[2.362,.042,.064]);
    box(m.dark,[x,1.113,3.098],[2.502,.078,.882],.016);
    for(const d of [-1.123,1.123])box(m.champagne,[x+d,.558,3.556],[.04,.867,.029]);
    for(let j=0;j<3;j++){
      const u=x+(j-1)*.756;
      rod(m.metal,[u,3.192,3.045],[u,7.257,3.045],.016,true);
      drum(m.dark,[u,3.196,3.045],.052,.132,.061,9);
      drum(m.light,[u,3.013,3.045],.103,.263,.154,12);
    }
    box(m.metal,[x-s*.199,1.302,3.008],[.069,.314,.061]);
    box(m.metal,[x-s*.199,1.451,3.018],[.51,.315,.053],.012,0,.123);
    box(m.dark,[x+s*.677,1.235,3.316],[.231,.128,.186],.025,0,-.112);
    box(m.champagne,[x+s*.677,1.291,3.267],[.204,.028,.032]);
    box(m.marble,[x+s*.212,1.156,3.408],[.295,.012,.168]);
    for (let i=0;i<11;i++) {
      const u=s*(4.342+i*.192);
      box(m.walnut,[u,3.137,4.872],[.079,6.201,.144]);
      if(i%5===0)box(m.line,[u,.095,5.018],[.064,.128,.066]);
    }
    for(const y of [.105,2.23,4.41,6.22]) box(m.walnut,[s*5.304,y,4.872],[2.018,.105,.169]);
    const cabinet=s*5.241;
    box(m.oak,[cabinet,1.493,1.11],[1.327,2.8,.734]);
    for (const y of [.114,1.691,2.868,3.617,4.371])box(m.dark,[cabinet,y,1.12],[1.394,.061,.824]);
    for (const u of [-.653,.653]) box(m.dark,[cabinet+u,2.201,1.501],[.051,4.398,.068]);
    box(m.line,[cabinet,3.544,1.343],[1.28,.044,.054]);
    for (const y of [3.147,3.864]) orb(m.dark,[cabinet,y,1.238],[.188,.211,.15],8);
  }
  box(m.dark,[0,.867,2.296],[1.392,.076,.563]);
  for (const s of pair)box(m.champagne,[s*.63,.457,2.296],[.058,.795,.528]);
  for(const s of pair) {
    const geo=new THREE.TorusGeometry(.345,.09,5,15,pi*.83);
    solid(m.champagne,[s*.076,1.306,2.297],geo.rotateZ(s===1?-1.04:2.01).scale(.825,1.28,1));
  }
  drum(m.metal,[0,.966,2.297],.224,.096,.237,12);
}

export function hotelLobby(k: ShangriLa) {
  const f=at(k.f,lobby.x,lobby.h,lobby.z);
  innerCourt(k,f);
  crystalTree(k,at(f,0,0,8.85));
  registration(k,at(f,-22.78,0,10.88,-pi/2));
  display(k,at(f,-14.59,0,22.82,pi));
  library(k,at(f,0,0,22.83,pi));
  coffeeCorner(k,at(f,15.9,0,8.51,pi/2));
}
