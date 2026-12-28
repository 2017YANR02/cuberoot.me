import * as THREE from 'three';
import type { Face } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import type { Sprays } from './space-bund-flowerwall-planting';

type Mat = THREE.Material;
export type Ornament = {
  twig: Mat; gold: Mat; pearl: Mat; blush: Mat; steel: Mat; lens: Mat;
};

// Hand-modelled resin magnolias sit on branchwork at both ends of each
// screen. The outer tepals turn back while the inner ones form a cup.
export function magnolias(g: CityGeometry, f: Face, width: number, m: Ornament,
  parts: Sprays, random: () => number) {
  const { triangle }=parts;
  function blossom(x:number,y:number,r:number,tilt:number,bud=false) {
    const c=Math.cos(tilt),s=Math.sin(tilt);
    const point=(u:number,v:number,d:number)=>f(x+r*(c*u-s*v),y+r*(s*u+c*v),.406+r*d);
    const base=point(0,-.142,0);
    const petals=bud?3:7;
    for (let k=0;k<petals;k++) {
      const a=bud?(.5-.117*(k-1))*Math.PI:k*Math.PI*.4+.243+(k>4?.647:0);
      const v=Math.sin(a), u=Math.cos(a), length=(k<5?.926:.701)+.161*random();
      const flare=bud?.173:.351;
      const depth=k<5?.43:.717;
      const lobe=(t:number,w:number,d:number)=>point(
        u*t*length-v*w*flare,v*t*length+u*w*flare+t*.179,depth*d);
      const l=lobe(.464,-.858,.51),r=lobe(.485,.813,.493);
      const mid=lobe(.62,.032,.37);
      const lipL=lobe(.827,-.893,.83), lipR=lobe(.852,.801,.804);
      const topL=lobe(.982,-.418,.98),topR=lobe(1.008,.277,1.);
      parts.tepal(mid,[base,l,lipL,topL,topR,lipR,r],m.blush,m.pearl);
    }
    if (!bud) {
      const tip=point(0,.075,.59);
      const ring=(j:number)=>point(.166*Math.cos(j*.4*Math.PI),.166*Math.sin(j*.4*Math.PI),.327);
      for (let j=0;j<5;j++) {
        const u=ring(j),v=ring((j+1)%5);
        triangle(m.gold,tip,u,v);
        triangle(m.gold,base,v,u);
      }
    }
    return base;
  }

  for (const side of [-1,1]) {
    const along=(x:number)=>side===1?x:width-x;
    const offset=.135*random();
    const branch=(path: [number,number][], lower=false)=>{
      let previous: Vec3 | undefined;
      for (const [k,[u,y]] of path.entries()) {
        const x=along(u), h=y-offset+(random()-.5)*.123;
        const end=f(x,h,.399);
        if (previous) {
          g.beam(previous,end,.047-.004*k,m.twig,.021);
          const up=k%2===0?.226:-.151;
          const r=(lower?.102:.137)+.055*random();
          const tilt=(random()-.5)*1.03;
          const cx=along(u+.135), cy=h+up;
          g.beam(end,blossom(cx,cy,r,tilt,k===path.length-1),.021,m.twig,.018);
          if (!lower && k%2===0) {
            const rise=.119*.142;
            blossom(x+rise*Math.sin(tilt),h+rise*Math.cos(tilt),.119,-tilt);
          }
        }
        previous=end;
      }
    };
    // Start each branch inside the outermost lacquered rib of its post.
    branch([[-.069,2.173],[.392,2.485],[.824,2.498],[1.284,2.337],
      [1.831,2.403],[2.388,2.379],[2.944,2.335]]);
    branch([[-.069,2.066],[.347,1.846],[.749,1.565],[1.198,1.554]],true);
  }
}

// The acrylic covers protect the circular projection rotors. Only the
// clear hemisphere is transparent. The housing, rim and stationary blades sit
// at three separate depths above the foliage.
export function projectors(g: CityGeometry, f: Face, width: number, m: Ornament, phase: number) {
  const count=Math.round(width/2.82);
  for (let i=0;i<count;i++) {
    const u=1.668+(width-3.336)*(i+.5)/count;
    const y=1.686+.305*Math.sin(i*2.813+phase);
    const a=.491+phase*3.586+i*1.823;
    const rim=.234+.018*Math.sin(phase+i*1.814);
    const at=f(u,y,.409), tangent=f(u+.01,y,.409);
    const angle=-Math.atan2(tangent[2]-at[2],tangent[0]-at[0]);
    const q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),angle);
    const dome=new THREE.SphereGeometry(rim,16,3,0,Math.PI*2,0,Math.PI/2);
    g.add(dome.rotateX(Math.PI/2),m.lens,at,q);
    g.add(new THREE.RingGeometry(rim-.006,rim+.008,16).translate(0,0,.002),m.steel,at,q);
    const rotor=new THREE.BoxGeometry(rim*1.83,.021,.009);
    g.add(rotor.rotateZ(a).translate(0,0,.034),m.twig,at,q);
    const boss=new THREE.CylinderGeometry(.028,.037,.194,6);
    g.add(boss.rotateX(Math.PI/2).translate(0,0,-.048),m.steel,at,q);
  }
}
