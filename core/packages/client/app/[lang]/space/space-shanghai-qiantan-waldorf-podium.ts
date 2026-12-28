import * as THREE from 'three';
import { front, length, panel, planPoint, wall, wordmark, type Plan } from './space-shanghai-block';
import { cornersOf, frame, grade, level, lounge, oblong, run, type Waldorf } from './space-shanghai-qiantan-waldorf-kit';
import { nose } from './space-shanghai-qiantan-waldorf-decks';
import { fittings } from './space-shanghai-qiantan-waldorf-fitout';

export const stair = { x:14.3, z:25.5, r:3.62, count:34 };
export const sweep = (t:number) => -Math.PI*(.5+1.5*t);

function shell(k: Waldorf, upper: boolean) {
  const { m, g, north, west, glass, plate, guard }=k;
  const n=planPoint.bind(null,north), w=planPoint.bind(null,west);
  // The 2F lounge opens behind the long western deck. Under the northern
  // arm, retain the whole two-storey drop-off and its enclosed garden gate.
  const recess=upper?8.95:1.84;
  const y=upper?lounge:grade;
  const top=upper?level(3)-.29:lounge;
  const ring=cornersOf([
    n(9.3,16.2), n(73.4,16.2), n(73.4,1.32), n(95.37,1.32), n(95.37,30.8),
    n(37.7,30.8), w(118.5,-47.9), w(138.5,-15.5), w(132.9,-recess), w(10,-recess),
  ],[1.9,1.83,2.8,3.15,2.5,2.78,3.6,3.96,3.9,1.45]);
  const lip=upper?ring.flat():cornersOf([
    n(9.3,15.96), n(73.03,15.96), n(73.03,.79), n(95.92,.79), n(95.92,31.2),
    n(37.82,31.2), w(118.82,-48.26), w(139.3,-15.63), w(133.16,-.77), w(9.76,-.77),
  ],[1.85,1.8,2.8,3.25,2.79,2.75,3.7,4.4,4.6,1.73]).flat();
  const {x,z,r,count}=stair;
  const opening=run(count,t=>n(x+r*Math.cos(sweep(t)),z+r*Math.sin(sweep(t))));
  opening.push(n(x,z));
  plate(m.hull,lip,top,.541,upper?undefined:[opening]);
  nose(k,lip,top);
  const h=top-y-.48;
  function windows(a: Plan) {
    glass(a,y,h,m.lobby,upper?1:0,upper?1.86:1.55,7);
  }
  for(let i=0;i<ring.length;i++) {
    const a=ring[i], b=ring[(i+1)%ring.length];
    const l=a[a.length-1], r=b[0];
    windows(a);
    if (i===0 && !upper) {
      windows([l,n(30.65,16.2)]);
      windows([n(41.35,16.2),r]);
    } else if(i===8 && upper) {
      windows([l,w(42,-recess)]);
      const panes=[w(42,-recess),w(23,-recess),w(20,-recess),r];
      wall(g,panes.slice(0,2),y,y+h,m.clear,undefined,false);
      wall(g,panes.slice(2),y,y+h,m.clear,undefined,false);
      wall(g,panes.slice(1,3),y+3.32,y+h,m.clear,undefined,false);
      panel(g,west,[4.964,.11,.16],[21.5,y+3.32,-recess],m.sill);
      for(const side of [-1,1]) {
        const at=21.5+side*2.41;
        panel(g,west,[.106,3.27,.096],[at,y+1.635,-recess+.045],m.bronze);
        panel(g,west,[.939,.082,.104],[at-side*.46,y+.069,-recess],m.bronze);
        panel(g,west,[.033,.591,.03],[at-side*.791,y+1.286,-recess+.118],m.gold);
        for (const h of [1.022,1.55]) panel(g,west,[.026,.026,.143],[at-side*.791,y+h,-recess+.054],m.gold);
      }
    } else windows([l,r]);
  }
  if (upper) {
    // Sedum covers the lower service roof on the court side, but stays
    // clear of the pool, the promenade deck and the north drop-off.
    const garden=cornersOf([
      k.elbow(17.58,27.98),n(94.31,17.58),n(94.31,29.59),n(37.24,29.59),
      w(117.81,-46.64),w(128.38,-27.98),
    ],[1.4,2.24,2.31,3.69,2.61,2.18]).flat();
    plate(m.leaves,garden,top+.084,.091);
    guard(garden.slice(1,-4),top+.079,.905);
    for(let s=12;s<=128;s+=2) {
      if(s===22) continue;
      panel(g,west,[.097,h,.217],[s,y+h/2,-recess+.076],m.sill);
    }
    panel(g,west,[.097,h,.217],[23,y+h/2,-recess+.076],m.sill);
    guard([w(10,-7.7),w(10,-2.62),w(11.6,-1.02),w(128.46,-1.02),w(132,-2),w(137.8,-15.7)],y,1.138,3.8);
    // Cross mullion above the hinged doors at Peacock Alley.
    panel(g,west,[29.92,.08,.142],[27,y+3.92,-recess+.087],m.gold);
    for (let i=0;i<9;i++) {
      const s=35.4+i*10.9;
      panel(g,west,[6.32,.484,1.17],[s,y+.242,-2.22],m.ivory);
      panel(g,west,[6.161,.51,1.04],[s,y+.671,-2.225],m.leaves);
      for(let j=-1;j<2;j++) {
        g.add(new THREE.IcosahedronGeometry(1,0).scale(1.21,.493,.623),j===0?m.lime:m.leaves,west(s+j*1.85,y+.83,-2.21));
      }
    }
  } else {
    for(let i=0;i<18;i++) {
      const s=15.61+6.44*i;
      fittings(k,west).arch(m.ivory,s,y,-recess+.095,6.436,h-.014,.323,5.88,h-.85,.83);
      panel(g,west,[.13,h-.93,.18],[s,y+(h-.93)/2,-recess+.047],m.sill);
    }
    panel(g,west,[116.18,.327,.48],[70.36,y+.161,-recess+.054],m.ivory);
    for(let i=0;i<12;i++) {
      panel(g,west,[7.93,.77,1.12],[18+i*9.96,y+.379,-.68],m.leaves);
    }
    for(const x of [76.65,80.93,85.21,89.49,93.77]) {
      panel(g,north,[.43,5.12,.54],[x,grade+2.56,1.274],m.ivory);
    }
  }
  // Laminate and ventilating slots of the long inland service elevation.
  const l=ring[5][ring[5].length-1], t=ring[6][0];
  const inland=front(l,t), width=length(l,t);
  const countFins=upper?131:43;
  for(let j=0;j<countFins;j++) {
    const s=width*((j+.5)/countFins-.5);
    if (!upper) panel(g,inland,[.114,h,.52],[s,y+h/2,.092],m.hull);
    else wall(g,[planPoint(inland,s-.051,-.028),planPoint(inland,s-.051,.303),
      planPoint(inland,s+.051,.303),planPoint(inland,s+.051,-.028)].reverse(),y,y+h,m.ivory,undefined,false);
  }
}

function spa(k:Waldorf) {
  const {g,m,west,plate,font}=k;
  const y=level(3), top=level(4);
  // The pool is on the third storey. Its glazed volume projects out of
  // the thin guest bar, with a planted roof and a strip skylight above.
  const shape=oblong(west,41,-8.68,54.36,13.03,3.14,6);
  const rim=oblong(west,41,-8.68,55.13,13.73,3.46,6);
  const light=oblong(west,40.43,-7.75,27.32,5.12,.28,3);
  plate(m.ivory,rim,y,.677);
  nose(k,rim,y);
  plate(m.hull,rim,top-.04,.45,[light]);
  wall(g,shape,y,top-.411,m.clear);
  panel(g,west,[51,3.33,.224],[41.3,y+1.659,-12.81],m.marble);
  for(let i=0;i<11;i++) {
    const s=26.32+i*2.846;
    panel(g,west,[.083,3.326,.277],[s,y+1.656,-12.621],m.sill);
    panel(g,west,[.029,1.921,.029],[s,y+1.708,-12.461],m.line);
  }
  for(let i=0;i<29;i++) {
    const s=17.34+i*1.695;
    panel(g,west,[.073,3.296,.115],[s,y+1.648,-2.147],m.sill);
    if(i%2===0) panel(g,west,[.105,.12,9.58],[s,top-.533,-7.15],m.line);
  }
  for(let j=0;j<22;j++) panel(g,west,[.125,.17,5.31],[27.1+j*1.27,top-.2,-7.75],m.ivory);
  const canopy = new THREE.PlaneGeometry(27.25,5.08).rotateX(-Math.PI/2);
  const a=west(0,0),b=west(1,0);
  g.add(canopy.rotateY(-Math.atan2(b[2]-a[2],b[0]-a[0])),m.clear,west(40.43,top-.105,-7.75));
  for (const s of [21,60.5]) plate(m.leaves,oblong(west,s,-7.3,11.1,8.1,1.58),top+.115,.163);
  const basin=oblong(west,40.48,-7.37,25,5.5,.2,3);
  const edge=oblong(west,40.48,-7.37,25.82,6.11,.36,3);
  plate(m.water,basin,y+.241,.252);
  plate(m.marble,edge,y+.286,.295,[basin]);
  for(const s of [26.04,54.92]) {
    const sign=s<40?1:-1;
    panel(g,west,[.22,3.33,8.692],[s,y+1.66,-8.38],m.timber);
    panel(g,west,[.26,.084,8.673],[s,y+2.86,-8.38],m.line);
    for(let j=0;j<18;j++) {
      const z=-4.313-j*.469;
      panel(g,west,[.14,2.8,.055],[s+sign*.134,y+1.402,z],m.sill);
    }
    panel(g,west,[.348,.419,7.99],[s+sign*.267,y+.212,-8.26],m.marble);
    panel(g,west,[.368,.022,7.982],[s+sign*.267,y+.368,-8.26],m.line);
  }
  wordmark(g,frame(west,41,y-.249,-1.605),font,'WALDORF ASTORIA',[0,0,0],6.71,.323,m.name,
    {depth:.068,weight:0,curveSegments:2,spacing:.044});
}

function southwest(k:Waldorf) {
  const {west,m,g,plate}=k;
  const base=level(3)-.275, cap=level(4)-.524;
  const wing=oblong(west,110,-27.72,27.04,13.68,2.41);
  k.glass([...wing,wing[0]],base,cap-base,m.service,3,1.58);
  plate(m.ivory,oblong(west,110,-28.12,27.77,13.26,2.56),cap,.47);
  // Twin branches continue through the open terrace. Their last bearing
  // lies 8.8 m behind the cantilevered south extremity at station 135.50.
  for (const s of [109.8,119.3]) {
    const start=west(s,lounge,-13.56), fork=west(s,level(3)-.92,-13.56);
    g.beam(start,fork,.89,m.hull,.89,true);
    for(const dir of [-1,1]) {
      g.beam(fork,west(s+dir*2.11,cap+.071,-14.12),.59,m.ivory,.59,true);
    }
  }
  const trunk=west(125.2,lounge,-20.25), split=west(125.2,level(3)-1.09,-20.25);
  g.beam(trunk,split,1.09,m.hull,1.09,true);
  for(const d of [-15.34,-20.25,-25.24]) {
    g.beam(split,west(126.7,cap+.077,d),.794,m.ivory,.794,true);
  }
}

export function podium(k:Waldorf) {
  const {outline,plate,m,north}=k;
  const lot:Plan=[outline[0],planPoint(north,9,-4.55),planPoint(north,96.45,-4.55),...outline.slice(2)];
  plate(m.slate,lot,grade,grade);
  shell(k,false);
  shell(k,true);
  spa(k);
  southwest(k);
}
