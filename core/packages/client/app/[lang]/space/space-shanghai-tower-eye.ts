import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { localFace, wall, type Face } from './space-shanghai-block';
import { railing } from './space-shanghai-walkway';
import sceneData from './space-shanghai-tower-crown.json';
import { eyeMaterial } from './space-shanghai-tower-eye-light';
import { at, circle, tau, up } from './space-shanghai-tower-layout';
import type { TowerKit } from './space-shanghai-tower-kit';
import { Members } from './space-shanghai-tower-members';

const { eye } = sceneData;

function glassEye(k: TowerKit, brass: Members) {
  const { g }=k;
  const glass=new Members(g,eyeMaterial(k.finish('cast amber glass',0xe3ddbc,.173,.312,.002),true));
  // Intersecting sweeps traced from the front and three-quarter views.
  // Each inner leaf ends on the spine of the next, opening the pupil.
  function leaf(f: Face, hand: number, j: number) {
    const scale=1-.124*j, offset=.039-j*.072;
    const shape=new THREE.CatmullRomCurve3([
      [-2.44,0],[-1.593,.201],[-.579,.717],[.657,1.748],[1.431,3.186],
      [1.612,4.584],[1.285,5.831],[.571,6.901],[-.44,7.617],
    ].map(([x,y])=>new THREE.Vector3(hand*x*scale,4.392+(y-4.392)*scale,0)));
    const section: Vec3[][]=[];
    for (let i=0;i<=46;i++) {
      const t=i/46;
      const fraction=j===0?t:.199+t*.742;
      const p=shape.getPointAt(fraction), n=shape.getTangentAt(fraction);
      const width=(.078+.038*Math.sin(t*Math.PI))*(1-.066*j);
      const d=.138+.447*Math.sin(Math.PI*t)**.86*scale;
      const cross: Vec3[]=[];
      for (const [sign,side] of [[1,1],[1,-1],[-1,-1],[-1,1]]) {
        cross.push(f(p.x+sign*n.y*width,583.51+p.y-sign*n.x*width,side*d+offset));
      }
      section.push(cross);
    }
    for (let i=1; i<section.length; i++) {
      const lo=section[i-1],hi=section[i];
      for (let j=0; j<4; j++) {
        const n=(j+1)%4;
        glass.quad(lo[n],hi[n],hi[j],lo[j]);
      }
    }
    const a=section[0], b=section[section.length-1];
    glass.quad(a[3],a[2],a[1],a[0]);
    glass.quad(b[0],b[1],b[2],b[3]);
  }
  const main=localFace(0,0,0);
  for (let i=0; i<6; i++) for (const side of [-1,1]) leaf(main,side,i);
  // A pale translucent pupil recedes behind the crossing leaves.
  g.add(new THREE.SphereGeometry(1,32,18).scale(.542,1.63,.407),k.skylight,[0,587.91,-.056]);
  glass.flush();
  for (let i=0; i<14; i++) {
    const r=1.873+.174*i;
    brass.chain(circle(r,88).map(p=>up(p,583.469-.0027*i)),.068,6,true);
  }
  g.add(new THREE.CylinderGeometry(4.55,4.55,.217,96),brass.material,[0,583.327,0]);
}

function ceiling(k: TowerKit, brass: Members) {
  const { g }=k;
  const baffles=new Members(g,k.finish('radial bronze baffles',0xac8052,.528,.404,.39));
  const dots=new Members(g,k.finish('optical pin lights',0xffedc7,.026,.287,3.83));
  const ribs=eye.ribs;
  // The interior is viewed from below. A warm recess runs behind the
  // battens. Four oval collars interrupt them where the cable groups pass.
  const backing=k.finish('dark bronze recess',0x392c26,.35,.63,.101);
  for (let j=1; j<ribs.length;j++) {
    const [r,y]=ribs[j-1], [q,z]=ribs[j];
    wall(g,circle(r+.085,96).reverse(),y+.08,z+.08,backing,circle(q+.085,96).reverse());
  }
  const slot=(t:number,r:number)=>{
    const a=(t+Math.PI/2)%(Math.PI/2)-Math.PI/4;
    return ((r-5.65)/2.553)**2+(r*Math.sin(a)/1.407)**2;
  };
  const height=(r:number)=>{
    const j=ribs.findIndex(([radius])=>r>=radius);
    if (j<1) return ribs[0][1];
    const [x,y]=ribs[j-1], [x1,y1]=ribs[j];
    return y+(y1-y)*(r-x)/(x1-x);
  };
  for (let i=0; i<240; i++) {
    const angle=i*tau/240, start=i%2 ? 3 : 0;
    for (let j=start+1; j<ribs.length; j++) {
      const [r,y]=ribs[j-1], [q,z]=ribs[j];
      if (slot(angle,(r+q)*.5)<.981) continue;
      const a=at(angle,y,r), b=at(angle,z,q);
      baffles.strut(a,b,.064,4,.134);
      if (i%3===0 && (j+i/3)%2===0) {
        const radius=.53*r+.47*q;
        const top=at(angle,height(radius)-.087,radius-.079);
        g.add(new THREE.SphereGeometry(.059,6,4),dots.material,top);
      }
    }
  }
  for (let i=0; i<4; i++) {
    const mid=Math.PI/4+i*Math.PI/2;
    const collar=Array.from({length:96},(_,j)=>{
      const r=5.65+2.553*Math.cos(tau*j/96), u=1.407*Math.sin(tau*j/96);
      return at(mid+Math.asin(u/r),height(r)-.091,r);
    });
    brass.chain(collar,.134,6,true);
  }
  const arch=k.finish('burnished rear panels',0x705641,.453,.491,.188);
  const wallRing=circle(14.42,96).reverse();
  wall(g,wallRing,578.8,591.762,arch);
  for (let i=0;i<24;i++) {
    const a=i*tau/24;
    k.truss.strut(at(a,578.8,14.319),at(a,586,14.319),.41,10);
    for (const y of [584.12,585.79]) {
      g.add(new THREE.SphereGeometry(.147,10,6),k.seal,at(a+.129,y,14.29));
    }
  }
  dots.flush();
  baffles.flush();
}

export function damperChamber(k: TowerKit) {
  const { g }=k;
  const brass=new Members(g,eyeMaterial(k.finish('hammered gold',0xcca350,.613,.294,.001),false));
  g.extrude({points:circle(17.77)},578.54,.26,k.deck);
  const floor=k.finish('polished chamber floor',0x312c28,.377,.213,.061);
  g.extrude({points:circle(17.5),holes:[circle(5.97)]},583.19,.24,floor);
  const edge=circle(6.18);
  railing(g,k.bronze.material,[...edge,edge[0]].map(p=>up(p,583.43)),1.1,1.174,k.skylight);
  for (let i=0; i<48; i++) {
    const a=i*tau/48;
    k.bronze.strut(at(a,583.438,6.053),at(a,583.438,17.287),.018);
    if (i%6===0) {
      // Leaning perimeter supports behind the continuous viewing path.
      for (const sign of [-1,1]) {
        k.truss.strut(at(a+.048*sign,583.452,14.66),at(a+.314*sign,591.54,12.07),1.044,12);
      }
    }
  }
  const counterweight=k.finish('tuned mass',0x353941,.348,.5,.026);
  g.add(new THREE.CylinderGeometry(4.55,4.55,3.875,96),counterweight,[0,581.4175,0]);
  for (const [a,b] of eye.cables as Vec3[][]) {
    k.truss.strut(a,b,.112,10);
    k.steel.strut(a,[a[0],583.457,a[2]],.213,10);
  }
  glassEye(k,brass);
  ceiling(k,brass);
  brass.flush();
}
