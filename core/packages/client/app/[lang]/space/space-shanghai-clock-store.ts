import * as THREE from 'three';
import type { CivicWorks } from './space-shanghai-civic';
import { front, localFace, panel, planPoint, wall, type Plan } from './space-shanghai-block';
import { member } from './space-shanghai-walkway';

const cx = -2.32, cz = 8.64;
// The concave timber wall wraps around the square. Display cases follow
// the same curve, several metres behind the actual glass, to keep the
// view through the portals moving naturally as the visitor crosses it.
const arcFace = (angle: number, r: number) =>
  localFace(cx-r*Math.cos(angle),cz-r*Math.sin(angle),angle-Math.PI/2);

export function fengheStore(site: CivicWorks) {
  const { g, finish, surface } = site;
  const oak = finish('oak fixtures',0xb17139,.12,.53,.376);
  const cream = finish('sales floor',0xdfc990,.043,.789,.316);
  const warm = finish('shop luminaires',0xffdeb8,.23,.37,1.349);
  const frame = finish('portal bronze',0x7b5a41,.384,.436,.153);
  const colours = [0xb63437,0x389694,0xe69533,0xa08bcc,0x4c68a9,0xe59880].map((c,i) =>
    finish('shelf colour '+i,c,.049,.614,.517));
  const curve = (r: number): Plan => Array.from({length:31},(_,j) =>
    planPoint(arcFace(-.953+j*.06353,r),0));
  const floor: Plan = [...curve(20.99),...curve(27.63).reverse()];
  g.extrude({points:floor},.05,.05,cream);
  g.extrude({points:floor},5.419,.16,cream);
  wall(g,curve(27.57).reverse(),.09,5.493,oak,undefined,false);
  for (let i=-7; i<=7; i++) {
    const f = arcFace(i*.12,27.004);
    panel(g,f,[3.136,4.518,.273],[0,2.353,-.071],oak);
    panel(g,f,[3.136,.225,.532],[0,4.562,.21],warm);
    if (Math.abs(i)===7) panel(g,f,[.152,5.204,6.763],[Math.sign(i)*1.466,2.768,2.806],cream);
    for (let l=0; l<5; l++) {
      const y = .332+l*.821;
      panel(g,f,[3.098,.098,.643],[0,y,.298],cream);
      for (let j=0; j<7; j++) {
        const h = .47 + .087*Math.cos((j+i)*2+l*.86);
        panel(g,f,[.33,h,.369],[(j-3)*.427,y+.048+h/2,.345],colours[(i*17+156+l*2+j)%6]);
      }
    }
    for (let j=0; j<4; j++) {
      const p = f(0,5.365,.652+j*1.574);
      g.add(new THREE.CylinderGeometry(.116,.116,.081,8),warm,p);
    }
  }
  for (const i of [-5,-3,3,5]) {
    const f = arcFace(i*.113,23.571);
    panel(g,f,[3.042,1.058,1.141],[0,.627,0],oak);
    panel(g,f,[3.193,.098,1.32],[0,1.191,0],cream);
    panel(g,f,[2.221,.561,.764],[0,1.47,-.172],cream);
    for (let j=0; j<7; j++) {
      panel(g,f,[.337,.274,.313],[.396*(j-3),1.348,.418],colours[(i+j+6)%6]);
      g.add(new THREE.CylinderGeometry(.126,.147,.33,10),colours[(2*j+2)%6],f(.296*(j-3),1.92,-.114));
    }
  }
  // Three pairs of sliding doors are set back from the metal canopy.
  for (let i=-1; i<=1; i++) {
    const f = arcFace(i*.116,21.164);
    for (const sign of [-1,1]) {
      const u = sign*.615;
      for (const x of [u-.601,u+.601]) panel(g,f,[.026,3.31,.087],[x,1.756,.127],frame);
      panel(g,f,[.023,1.688,.059],[sign*.151,1.537,.236],frame);
    }
    panel(g,f,[2.443,.078,.211],[0,3.408,.151],frame);
  }
  for (let i=-7; i<=7; i++) {
    const f = arcFace(i*.123,20.702);
    panel(g,f,[.28,.049,.115],[0,5.68,.071],surface('warm-linear'));
  }
  const contour = curve(20.741);
  for (let j=1; j<contour.length; j++) {
    const a=contour[j-1],b=contour[j],f = front(a,b);
    panel(g,f,[1.358,.046,.083],[0,9.381,.026],frame);
  }
  cursiveLetters(site);
}

function cursiveLetters({g,finish}: CivicWorks) {
  // Hand-fitted strokes, projected onto the individual timber bays.
  const enamel = finish('red channel letters',0xf2493e,.142,.349,2.167);
  const sides = finish('sign edge',0x813b27,.351,.42,.126);
  const point = (x: number,y: number,depth: number) => arcFace((x-5.141)/20.395,20.382)(0,6.216+y,depth);
  const stroke = (xy: number[], width=.176) => {
    const vertices = [];
    for (let i=0; i<xy.length; i+=2) vertices.push(new THREE.Vector2(xy[i],xy[i+1]));
    const path = new THREE.SplineCurve(vertices);
    const steps = vertices.length*3;
    for (const [z,thick,m] of [[-.069,width+.068,sides],[.051,width,enamel]] as const) {
      const control = path.getPoints(steps).map(q=>new THREE.Vector3(...point(q.x,q.y,z)));
      g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(control),steps,thick*.5,7,false),m);
    }
  };
  stroke([.17,1.98,.057,2.21,.419,2.48,1.342,2.57,2.273,2.393,3.34,1.926,3.937,1.233,
    3.61,.636,2.46,.366,1.274,.531,.567,.936,.922,1.221,1.986,1.299,2.586,1.116,2.471,.94]);
  stroke([1.688,.101,1.592,.946,1.593,1.892],.241);
  stroke([4.214,.36,4.193,1.534],.233);
  stroke([3.918,1.764,4.177,2.166,4.687,2.341,4.615,2.079,4.218,1.84,3.891,2.013],.129);
  stroke([5.731,1.57,4.972,1.56,4.693,1.299,5.436,1.129,5.788,.832,5.546,.429,4.88,.397,4.706,.715,5.224,.691]);
  stroke([6.09,.389,6.037,1.38,6.299,1.452,6.964,.398,7.084,.906,6.912,1.77]);
  stroke([8.25,1.531,7.697,1.669,7.519,1.117,7.382,.46,8.211,.358]);
  stroke([7.44,1.027,8.082,.979],.149);
  stroke([9.539,1.684,8.812,1.051,8.577,.481,9.097,.544,9.84,1.223,9.991,1.41,9.423,.14,8.774,-.512],.201);
  for (let j=0; j<8; j++) member(g,sides,point(.55+1.24*j,.954,-.03),point(.55+1.24*j,.954,-.74),.047);
}
