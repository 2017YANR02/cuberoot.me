import * as THREE from 'three';
import { localFace, panel, planPoint, type Face, type Plan } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { cladding, sides, type House } from './space-bund-broadway-wall';

export function plant(h: House, x: number, y: number, z: number, size: number, bloom=false) {
  const {g,lacquer,brass,flower,leaves}=h;
  const pot=(a:number,b:number,r:number,t:number,m:THREE.Material) =>
    g.add(new THREE.CylinderGeometry(a*size,b*size,r*size,12),m,[x,y+t*size,z]);
  pot(.185,.122,.25,.127,lacquer);
  pot(.174,.185,.06,.279,lacquer);
  pot(.176,.177,.017,.307,brass);
  pot(.142,.131,.019,.309,h.reveal);
  // Fold each leaf down its midrib, with longer fronds near the rim.
  for (let i=0;i<21;i++) {
    const angle=2.39996*i+x, u=Math.cos(angle), v=Math.sin(angle);
    const lean=.198+.231*Math.sin(i*9.68+z);
    const tip=.494+.238*Math.sin(i*1.82-x);
    const reach=.361+.121*Math.cos(i*1.698-z);
    const point=(j: number,dir: number): Vec3=>{
      const t=j/6, arch=Math.sin(t*Math.PI);
      const w=(.003+.093*Math.pow(arch,.743))*dir;
      const r=.069+reach*t*(.744+lean);
      const y0=.31+tip*t+(.224+lean*.25)*arch-.044*arch*Math.abs(dir);
      return [x+(r*u-w*v)*size,y+y0*size,z+(r*v+w*u)*size];
    };
    for (let j=0;j<6;j++) {
      for (const d of [-1,0]) h.quads.add(leaves,point(j,d),point(j,d+1),point(j+1,d+1),point(j+1,d));
    }
  }
  if (bloom) for (let i=0;i<4;i++) {
    const a=i*1.37, px=x+size*.13*Math.cos(a), pz=z+size*.125*Math.sin(a);
    const py=y+(.795+.067*Math.sin(i*2))*size;
    g.beam([x,y+.36*size,z],[px,py,pz],.014*size,leaves);
    for (let j=0;j<4;j++) {
      const t=j*1.571+a;
      const bud=new THREE.IcosahedronGeometry(1).scale(.069*size,.036*size,.036*size).rotateZ(t).rotateY(-a);
      g.add(bud,flower,[px+.037*size*Math.cos(t),py+.036*size*Math.sin(t),pz]);
    }
    g.add(new THREE.OctahedronGeometry(.018*size),h.lamp,[px,py,pz]);
  }
}

// Small sepia skyline studies in the three rows of frames. Nothing is
// fetched at runtime, and no photograph or portrait is baked into the asset.
function gallery(h: House, f: Face) {
  const {g,ivory,bronze,print}=h;
  for (let row=0;row<3;row++) for (let i=0;i<8;i++) {
    const x=(i-3.5)*.805, y=2.408+row*.581;
    panel(g,f,[.773,.551,.064],[x,y,.041],bronze);
    cladding(h,f,ivory,x-.354,x+.354,y-.245,y+.245,.077);
    h.quads.add(print,f(x-.266,y-.158,.083),f(x+.266,y-.158,.083),
      f(x+.266,y+.158,.083),f(x-.266,y+.158,.083),8*row+i+.001,.001,.998,.998);
  }
}

function piano(h: House) {
  const {g,lacquer,brass,ivory,bronze}=h;
  const f=localFace(6.55,5.82,.877);
  const floor=1.035;
  const box=(w: number,b: number,d: number,x: number,y: number,z: number,m: THREE.Material) =>
    panel(g,f,[w,b,d],[x,floor+y,z],m);
  const rim: Plan=[[-.773,.076],[.773,.076],[.773,-.544],[.744,-.765],[.657,-.952],
    [.512,-1.063],[.336,-1.152],[.191,-1.291],[.099,-1.557],[.047,-1.811],
    [-.027,-2.036],[-.146,-2.191],[-.306,-2.258],[-.491,-2.253],
    [-.65,-2.174],[-.741,-2.027],[-.773,-1.844]];
  const plan=(k:number) => rim.map(([x,z]) => planPoint(f,x*k,(z+1.03)*k-1.03));
  g.extrude({points:plan(1),holes:[plan(.934)]},floor+.67,.371,lacquer);
  g.extrude({points:plan(.971)},floor+.694,.281,lacquer);
  g.extrude({points:plan(1.008)},floor+.661,.029,lacquer);
  g.extrude({points:plan(.934)},floor+.973,.017,brass);
  g.extrude({points:plan(.868)},floor+.988,.007,h.wood);
  for (const [x,z] of [[-.661,-.021],[.661,-.021],[-.46,-2.055]]) {
    g.add(new THREE.CylinderGeometry(.066,.038,.594,10),lacquer,f(x,floor+.385,z));
    g.add(new THREE.CylinderGeometry(.062,.056,.077,10),brass,f(x,floor+.091,z));
    g.add(new THREE.CylinderGeometry(.053,.053,.055,10).rotateX(Math.PI/2),bronze,f(x,floor+.055,z));
  }
  for (let j=0;j<25;j++) {
    const x=-.677+j*.0535;
    const end=x<-.05 ? -1.986 : -1.168+.67*x;
    const u=x*.76-.136;
    g.beam(f(x,floor+1.013,-.227),f(u,floor+1.013,end),.006,brass);
    box(.016,.041,.039,u,1.001,end,bronze);
    box(.014,.037,.024,x,1.006,-.227,bronze);
  }
  for (const x of [-.601,-.164,.455]) {
    g.beam(f(x,floor+1.016,-.207),f(x*.79-.142,floor+1.031,x>.1?-1.067:-2.011),.035,brass);
  }
  // The lid rotates about the long straight rim. Its prop and the small
  // folded section above the keyboard remain independent of the soundboard.
  const lid=new THREE.ExtrudeGeometry(shanghaiShape({points:rim}),{bevelEnabled:false,depth:.044});
  lid.rotateX(-Math.PI/2).translate(.773,0,0).rotateZ(.514).translate(-.773,0,0).rotateY(-.877);
  g.add(lid,lacquer,f(0,floor+1.048));
  g.beam(f(.54,floor+.983,-.991),f(.353,floor+1.688,-.762),.027,lacquer);
  for (const z of [-.211,-.841,-1.641]) {
    box(.063,.071,.179,-.747,1.022,z,brass);
    g.beam(f(-.778,floor+1.044,z-.094),f(-.778,floor+1.044,z+.094),.028,brass,.028,true);
  }
  box(1.438,.039,.069,0,1.01,-.238,bronze);
  box(1.416,.009,.037,0,1.033,-.235,brass);
  box(1.54,.023,.036,0,.956,.082,brass);
  box(.202,.035,.016,0,.867,.081,brass);
  g.add(new THREE.CylinderGeometry(.028,.028,.022,12).rotateX(Math.PI/2),brass,f(0,floor+.866,.088));
  box(1.548,.071,.366,0,.666,.182,lacquer);
  for (const s of sides) {
    box(.151,.191,.343,s*.701,.734,.185,lacquer);
    box(.063,.468,.058,s*.109,.403,-.239,lacquer);
  }
  box(.326,.069,.15,0,.137,-.235,lacquer);
  for (let i=-1;i<=1;i++) box(.042,.027,.157,i*.069,.143,-.081,brass);
  box(1.252,.044,.281,0,.693,.194,lacquer);
  for (let i=0;i<52;i++) {
    const x=(i-25.5)*.02365;
    box(.0228,.022,.238,x,.725,.205,ivory);
    if (![1,4].includes(i%7) && i<51) box(.0126,.036,.139,x+.01183,.751,.152,lacquer);
  }
  box(.67,.084,.371,0,.461,.778,lacquer);
  box(.618,.059,.345,0,.524,.778,lacquer);
  for (let i=-2;i<=2;i++) for (const d of sides) {
    g.add(new THREE.CylinderGeometry(.013,.014,.014,8),bronze,f(i*.119,floor+.556,.778+d*.075));
  }
  for (const x of [-.27,.27]) for (const z of [.652,.901]) box(.053,.421,.054,x,.212,z,lacquer);
}

export function pianoGallery(h: House) {
  h.g.box([7.073,3.99,.198],[7.21,3.002,2.324],h.ivory);
  h.g.box([7.08,.125,.237],[7.21,1.083,2.354],h.bronze);
  gallery(h,localFace(7.21,2.432,0));
  piano(h);
  for (const [x,z,size] of [[5.27,3.62,1.08],[5.11,4.41,.82],[7.44,6.91,.873],
    [8.23,6.358,1.137],[9.01,4.46,1.67],[9.54,3.844,1.193]]) plant(h,x,1.035,z,size);
}
