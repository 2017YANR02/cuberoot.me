import * as THREE from 'three';
import { ribbon } from './space-shanghai-block';
import { RIGHT, type CourtFrame, type Courtyard } from './space-shanghai-bund-shuyin-kit';
import type { Vec3 } from './space-state';

function ivy(f:CourtFrame,w:number,top:number,maxDrop:number,seed:number) {
  const {at,g,m}=f;
  const up:Vec3[]=[],down:Vec3[]=[];
  const count=Math.ceil(w/.244);
  for(let i=0;i<=count;i++) {
    const x=w*(i/count-.5), phase=i*.722+seed;
    const spread=.5+.21*Math.sin(phase*.3)+.173*Math.cos(phase*.186)+.113*Math.cos(phase*3.83);
    const y=top-maxDrop*(.094+spread*.906);
    const d=.112+.042*Math.cos(phase*2.489);
    up.push(at(x,top+.135*Math.sin(phase*.507),d+.023));
    down.push(at(x,y,d));
    for(let j=0;j<3;j++) {
      const size=.097+.082*Math.abs(Math.sin(phase+j*3.5));
      const cy=y+(.534+.413*Math.sin(phase*.31+j*4.769))*(top-y);
      const cx=x+.187*Math.cos(phase+j);
      const l=j?cy:y;
      ribbon(g,[at(cx-size,l+.061,.177),at(cx+.057,l-size*1.323,.219)],
        [at(cx,l+size,.243),at(cx+size,l,.186)],(i+j)%4?m.leaf:m.tip);
    }
  }
  ribbon(g,up,down,m.leaf);
}

function loquat(f:CourtFrame,h:number,r:number) {
  const {beam,m,add,at,g}=f;
  const crotch:Vec3=[-.158,h*.375,.192];
  beam(m.frame,[0,.221,0],crotch,r*.222,r*.197,true);
  for(let j=0;j<7;j++) {
    const a=j*2.398;
    const c=Math.cos(a),s=Math.sin(a);
    const level=h*(.72+(j%4)*.074);
    const fork:Vec3=[r*.575*c,level*.806,r*.563*s];
    const tip:Vec3=[r*.914*c,level,r*.824*s];
    beam(m.strip,crotch,fork,r*.084,r*.09,true);
    beam(m.frame,fork,tip,r*.056,r*.047);
    // A downward twig and two rosettes at the lower canopy make the
    // elongated, drooping loquat leaves visible from the galleries.
    const twig:Vec3=[.894*r*c,level-.177*h,.857*r*s];
    beam(m.frame,fork,twig,.031,.028);
    for(const t of [.68,1]){
      const x=fork[0]*(1-t)+twig[0]*t,y=fork[1]*(1-t)+twig[1]*t,z=fork[2]*(1-t)+twig[2]*t;
      for(let i=0;i<8;i++) {
        const angle=a+t*3.121+2.396*i;
        const u=Math.cos(angle),v=Math.sin(angle),n=Math.sin(i*3.79+t*4);
        const len=.293+.057*n,drop=.151+.113*Math.cos(i*1.378+j);
        const point=(d:number,rise:number,w:number)=>at(x+len*d*u-v*w,y+rise,z+len*d*v+u*w);
        ribbon(g,[point(0,0,-.008),point(.513,.037-drop*.18,-.048),point(1,-drop,-.006)],
          [point(.005,.001,.008),point(.565,.051-drop*.183,.054),point(.984,-drop,.007)],
          (i+j)%3?m.leaf:m.tip);
      }
    }
    for(let i=0;i<3;i++) {
      const dist=r*(.315+i*.304);
      const foliage=new THREE.IcosahedronGeometry(1).scale(r*.47,r*(.311+i*.007),r*.453)
        .rotateX(.136*Math.cos(a)).rotateY(.4+j);
      add(i===1?m.tip:m.leaf,foliage,dist*c,level-h*(.184-i*.089),dist*s);
    }
  }
}

function fronds(f:CourtFrame,height:number){
  const {m,g,at}=f;
  f.cylinder(m.strip,0,0,.206,.384,.094,.16,8);
  for(let j=0;j<24;j++){
    const a=j*2.399,c=Math.cos(a),s=Math.sin(a), r=height*(.381+.025*j);
    const point=(d:number,y:number,u:number)=>at(c*d-s*u,.346+y,s*d+c*u);
    const y=height*(1-j*.032);
    ribbon(g,[point(0,0,.015),point(.493*r,.781*y,-.096),point(r,y*.566,.012)],
      [point(.041,0,-.017),point(.611*r,.8*y,.137),point(.988*r,.552*y,-.023)],j%3?m.leaf:m.tip);
  }
}

function jar(f:CourtFrame){
  const {m,cylinder,add}=f;
  cylinder(m.strip,0,0,.214,.623,.307,.455,12);
  cylinder(m.strip,0,0,.619,.834,.455,.398,12);
  add(m.wood,new THREE.TorusGeometry(.397,.024,5,14).rotateX(RIGHT),0,.834,0);
  cylinder(m.lake,0,0,.829,.84,.377,.377,12);
}

export function gardenPlanting(k:Courtyard) {
  const {frame,m}=k;
  ivy(frame(.078,17.01,RIGHT),33.02,11.879,10.893,51);
  ivy(frame(26.541,17.024,-RIGHT),32.992,11.966,11.117,32);
  ivy(frame(13.216,.11,Math.PI),25.371,11.922,6.901,83);
  ivy(frame(13.214,33.816),25.511,11.973,5.498,44);
  ivy(frame(-6.128,37.498,-.083),6.731,3.762,1.603,15);
  ivy(frame(26.54,29.412,-RIGHT),4.111,3.178,2.532,6);
  // Follow the skew inner face of the east boundary behind the boat hall.
  const [,b,c]=k.footprint;
  const poolWall=frame((b[0]+c[0])/2,(b[1]+c[1])/2,Math.atan2(c[1]-b[1],c[0]-b[0]));
  ivy(poolWall.sub(0,.362),17.776,4.405,3.137,41);

  loquat(frame(15.829,12.569),9.33,2.66);
  loquat(frame(9.274,28.338),7.762,2.37);
  loquat(frame(34.572,33.312),7.949,2.378);
  loquat(frame(-4.149,47.726),5.963,2.025);
  loquat(frame(-5.712,39.531),5.769,1.977);
  jar(frame(17.599,10.717));
  jar(frame(8.071,26.577));
  jar(frame(-8.6,46.718));
  for(const [x,z,r] of [[9.261,12.989,1.054],[8.347,28.033,.874],[8.948,29.363,.527],
    [16.94,13.272,1.079],[15.293,11.83,.74],[35.279,8.173,.637],[35.981,32.51,.936],[-5.864,39.493,1.245]]) {
    fronds(frame(x,z),r);
  }
  for(let i=0;i<14;i++) {
    const z=18.911+.838*Math.cos(i*2.59)+.114*i;
    const x=35.374+1.208*Math.sin(i*3.85);
    const stone=new THREE.DodecahedronGeometry(1).scale(.468,.441+.578*Math.cos(i)**2,.376).rotateZ(.213*i);
    frame().add(i%4?m.dark:m.sill,stone,x,.515+.558*Math.cos(i)**2,z);
  }
}
