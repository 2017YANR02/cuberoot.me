import * as THREE from 'three';
import { block, place } from '../cybercab/interior-forms';
import { bead, finish, samples, skin } from '../cybercab/shell-surface';
import { box, ring, rod } from '../vessels/kit';
import type { RoadKit, XYZ } from './kit';
import { buildShell } from './t-hood-shell';
import { buildLamps } from './t-hood-lamps';
import { hoodHinges } from './t-hood-hinge';

const sides=[-1,1] as const;
const tau=2*Math.PI;
type XY=[number,number];

function plate(outline:XY[],depth:number,edge:number,holes:XY[][]=[]) {
  const points=(list:XY[])=>list.map(([x,y])=>new THREE.Vector2(x,y));
  const shape=new THREE.Shape(points(outline));
  for(const hole of holes) shape.holes.push(new THREE.Path(points(hole)));
  const geo=new THREE.ExtrudeGeometry(shape,{depth:depth-2*edge,bevelEnabled:!!edge,
    bevelSize:edge,bevelThickness:edge,bevelSegments:2});
  return geo.translate(0,0,edge-depth/2);
}

// Eight removable suitcase weights on a two-rail carrier, without a front PTO.
// See the 6R 185 price book, "Weights and ballasting", front base code 8951.
function ballast(k:RoadKit) {
  const group=k.part('weights'), {paint,black,alloy,ride}=k;
  block(group,paint,[0,.635,-2.195],[.777,.243,.145],ride?0:.018);
  block(group,paint,[0,.691,-2.285],[.763,.07,.079],ride?0:.012);
  const casting=plate([
    [-2.229,.734],[-2.229,.829],[-2.273,.865],[-2.516,.865],[-2.594,.817],
    [-2.669,.663],[-2.669,.493],[-2.575,.433],[-2.36,.433],[-2.305,.498],
    [-2.305,.548],[-2.27,.568],[-2.27,.639],[-2.337,.639],[-2.337,.734],
  ],.073,ride?0:.006,[[[-2.315,.764],[-2.506,.764],[-2.535,.781],[-2.508,.828],[-2.315,.828]]]);
  casting.rotateY(-Math.PI/2);
  for(const s of sides) {
    for(let i=0;i<4;i++) place(group,paint,casting,[s*(.067+.077*i),0,0]);
    const x=s*.302;
    for(const y of [.59,.7]) rod(group,alloy,[x,y,-2.13],[x,y,-2.094],.021,6);
    // Clamp on each end of the tie bar.
    rod(group,black,[s*.335,.568,-2.481],[s*.347,.568,-2.481],.044,ride?10:24);
    rod(group,alloy,[s*.345,.568,-2.481],[s*.361,.568,-2.481],.026,6);
    if(!ride) {
      const face=.341*s;
      bead(group,paint,[[face,.627,-2.306],[face,.637,-2.417],[face,.688,-2.546],
        [face,.682,-2.598],[face,.535,-2.625],[face,.487,-2.57],[face,.486,-2.383]],.009,9);
      for(const y of [.548,.71]) rod(group,black,[s*.389,y,-2.198],[s*.393,y,-2.198],.022,16);
    }
  }
  rod(group,alloy,[-.354,.568,-2.481],[.354,.568,-2.481],.018,ride?8:16);
  rod(group,black,[0,.488,-2.241],[0,.799,-2.241],.021,ride?8:20);
  ring(group,alloy,[0,.819,-2.241],.025,.005,[0,0,0],ride?8:18);
}

function exhaust(k:RoadKit,steel:THREE.Material) {
  const group=k.part('exhaust'), {ride,black,alloy}=k;
  const x=.775,z=-.365,n=ride?14:40;
  const at=(y:number):XYZ=>[x,y,z];
  // The turbo's exit is on the right side of the six-cylinder block.
  const feed:XYZ[]=[[.44,1.23,-.534],[.548,1.23,-.534],[.602,1.211,-.526],
    [.635,1.159,-.49],[.639,1.143,-.424],[.682,1.138,-.37],[x,1.138,z]];
  bead(group,steel,feed,.045,ride?8:18);
  if(!ride) {
    for(const a of [.45,.558]) rod(group,alloy,[a,1.23,-.534],[a+.014,1.23,-.534],.051,24);
    for(let i=0;i<9;i++) {
      const b=.465+i*.01;
      rod(group,black,[b,1.23,-.534],[b+.004,1.23,-.534],.049,18);
    }
  }
  const turn=(mat:THREE.Material,section:XY[])=>place(group,mat,
    new THREE.LatheGeometry(section.map(([r,y])=>new THREE.Vector2(r,y)),n),[x,0,z]);
  const shell:XY[]=[[0,.73],[.081,.73],[.093,.761],[.094,.924],[.144,1.089],
    [.147,1.568],[.138,1.608],[.083,1.655],[.075,1.691],[0,1.691]];
  turn(black,shell);
  for(const [y,r] of [[.921,.098],[1.113,.149],[1.56,.149],[1.678,.079]])
    turn(steel,[[r-.005,y-.009],[r+.003,y-.008],[r+.003,y+.008],[r-.005,y+.009]]);
  for(const y of [.903,1.153]) {
    box(group,black,[.662,y,-.259],[.212,.068,.071]);
    if(!ride) rod(group,alloy,[.783,y,-.265],[.79,y,-.265],.011,6);
  }
  if(!ride) {
    for(const side of [-1,1]) {
      const seam:XYZ[]=shell.slice(1,-1).map(([r,y])=>[x,y,z+r*side]);
      bead(group,steel,seam,.006,8);
      for(const y of [1.106,1.56]) {
        block(group,steel,[x,y,z+side*.151],[.048,.024,.012],.003);
        for(const d of [-.014,.014]) rod(group,alloy,[x+d,y,z+side*.155],[x+d,y,z+side*.16],.005,6);
      }
    }
    const hose:XYZ[]=[[.537,.817,-.274],[.681,.849,-.253],[.683,1.006,-.245],
      [.665,1.24,-.245],[.661,1.5,-.253],[.685,1.616,-.29]];
    bead(group,k.rubber,hose,.009,8);
  }

  // Open, forward-swept and mitred pipe. The two walls share the same
  // cross sections and a rolled lip so the outlet reads from above too.
  const profile:XY[]=[[1.63,0],[2.761,0],[2.815,-.007],[2.859,-.022],[2.896,-.053],
    [2.919,-.088],[2.943,-.148]];
  const circle=samples(0,tau,n);
  const sweep=(i:number,r:number):XYZ[]=>{
    const [y,dz]=profile[i];
    const a=i===0?0:[0,0,.19,.46,.81,1.103,1.242][i];
    return circle.map(t=>[x+r*Math.cos(t),y+r*Math.sin(t)*Math.sin(a),z+dz+r*Math.sin(t)*Math.cos(a)]);
  };
  skin(group,black,profile.map((_,i)=>sweep(i,.064)),[1,0,0]);
  skin(group,k.rubber,[3,4,5,6].map(i=>sweep(i,.056)),[-1,0,0]);
  skin(group,steel,[sweep(6,.064),sweep(6,.056)],[0,1,-1]);
  turn(steel,[[.062,2.664],[.071,2.668],[.071,2.691],[.062,2.695]]);
  rod(group,black,at(2.68),[.778,2.685,.018],.017,ride?6:14);
  if(!ride) {
    turn(steel,[[.064,1.716],[.069,1.718],[.069,1.751],[.064,1.753]]);
    for(const y of [1.734,2.68]) rod(group,alloy,[x+.065,y,z],[x+.084,y,z],.009,6);
  }
}

function steps(k:RoadKit,steel:THREE.Material) {
  const group=k.part('steps'), {ride,paint,alloy}=k;
  // The stringers slope toward the sill. Leave room for the rear arch and
  // the front wheel's swept volume with the steering at either stop.
  const rail=plate([[.885,.395],[1.073,.395],[.944,1.162],[.864,1.216],
    [.702,1.211],[.704,1.161],[.814,1.096],[.833,.739]],.019,ride?0:.004,
    [[ [.898,.78],[.962,.78],[.932,.91],[.879,.91] ],
     [ [.928,.506],[1.011,.506],[.986,.623],[.911,.623] ]]);
  for(const s of sides) {
    for(const z of [-.061,.351]) {
      const side=place(group,paint,rail,[0,0,z]);
      if(s<0) side.rotation.y=Math.PI;
      for(const x of [.75,.826]) {
        rod(group,steel,[s*x,1.158,z],[s*x,1.235,z],.015,ride?6:12);
        if(!ride) rod(group,alloy,[s*x,1.148,z],[s*x,1.16,z],.017,6);
      }
    }
    for(let i=0;i<3;i++) {
      const x=.975-i*.051, y=.434+i*.273;
      for(const edge of sides) {
        block(group,paint,[s*(x+edge*.094),y,.145],[.019,.052,.399],ride?0:.003);
        if(!ride) {
          for(const z of [-.07,.361]) rod(group,alloy,[s*(x+.047*edge),y,z-.006],
            [s*(x+.047*edge),y,z+.006],.009,6);
          for(const z of samples(-.039,.329,16))
            box(group,steel,[s*(x+.094*edge),y+.029,z],[.014,.009,.012],[.34,0,0]);
        }
      }
      for(const z of samples(-.038,.328,ride?5:10)) box(group,paint,[s*x,y+.007,z],[.184,.029,.013]);
      if(!ride) {
        for(const dx of [-.04,.04]) box(group,steel,[s*(x+dx),y+.009,.145],[.011,.018,.382]);
      }
    }
    const railAt:XYZ[]=[[s*.819,1.034,-.068],[s*.882,1.066,-.085],[s*.91,1.093,-.106],
      [s*.912,1.159,-.12],[s*.89,1.299,-.134],[s*.859,1.334,-.135],[s*.808,1.337,-.139]];
    bead(group,k.black,railAt,.015,ride?6:12);
    if(!ride) {
      for(const point of [railAt[0],railAt.at(-1)!]) {
        const [x,y,z]=point;
        rod(group,steel,[x,y,z],[x+s*.027,y,z],.026,12);
      }
    }
  }
}

function tanks(k:RoadKit,steel:THREE.Material) {
  const group=k.part('tanks'), {ride,black,rubber}=k;
  const blue=finish(0x0960bd,.031,.49);
  // Moulded saddle tanks and a separate short DEF reservoir. All fill
  // points are on the left, at the front of the access steps.
  const reservoir=plate([[-.388,.549],[-.226,.448],[.222,.448],[.31,.534],
    [.319,1.095],[.271,1.147],[-.184,1.147],[-.388,.986]],.329,ride?0:.026);
  reservoir.rotateY(-Math.PI/2);
  for(const s of sides) {
    place(group,rubber,reservoir,[s*.569,0,0]);
    for(const z of [-.189,.208]) {
      box(group,black,[s*.74,.802,z],[.021,.638,.036]);
      box(group,black,[s*.548,.432,z],[.375,.027,.039]);
      if(!ride) {
        block(group,steel,[s*.758,.584,z],[.023,.071,.048],.003);
        rod(group,k.alloy,[s*.769,.584,z],[s*.78,.584,z],.012,6);
      }
    }
    if(!ride) {
      for(const y of [.657,.712,.767,.981,1.036])
        block(group,rubber,[s*.736,y,0],[.014,.018,.312],.004);
      bead(group,black,[[s*.617,.466,-.174],[s*.611,.408,-.185],
        [s*.456,.392,-.292],[s*.413,.437,-.422],[s*.42,.70,-.53]],.013,9);
    }
  }
  const neck=plate([[-.626,.647],[-.868,.647],[-.936,.871],[-.921,1.043],[-.842,1.266],
    [-.801,1.282],[-.64,1.282],[-.612,1.23]],.314,ride?0:.019);
  place(group,rubber,neck,[0,0,-.308]);
  block(group,black,[-.843,.651,-.244],[.224,.413,.275],ride?.008:.04);
  // Tool case ahead of the raised diesel neck.
  block(group,black,[-.741,1.337,-.415],[.237,.128,.213],ride?.006:.017);
  block(group,rubber,[-.741,1.41,-.415],[.244,.038,.219],ride?0:.009);
  block(group,steel,[-.866,1.368,-.438],[.016,.088,.033],ride?0:.003);
  if(!ride) {
    rod(group,k.alloy,[-.881,1.348,-.438],[-.867,1.348,-.438],.007,6);
    for(const z of [-.487,-.338]) rod(group,steel,[-.621,1.394,z-.021],[-.621,1.394,z+.021],.01,12);
    for(const y of [.548,.592]) block(group,rubber,[-.958,y,-.238],[.012,.017,.183],.003);
    bead(group,rubber,[[-.914,.843,-.221],[-.949,.804,-.192],[-.968,.742,-.155],
      [-.974,.719,-.197],[-.963,.756,-.232],[-.944,.804,-.245]],.004,8);
  }
  const filler=(x:number,y:number,z:number,r:number,angle:number,mat:THREE.Material)=>{
    const a=Math.sin(angle),b=Math.cos(angle);
    const at=(d:number):XYZ=>[x-a*d,y+b*d,z];
    rod(group,rubber,at(-.133),at(0),r*.76,ride?10:24);
    rod(group,steel,at(-.02),at(.002),r*.91,ride?10:24);
    rod(group,mat,at(0),at(.039),r,ride?12:32);
    if(!ride) {
      for(const theta of samples(0,tau,20).slice(1)) {
        const off=(d:number):XYZ=>{
          const [u,v,w]=at(d);
          return [u+b*r*Math.cos(theta),v+a*r*Math.cos(theta),w+r*Math.sin(theta)];
        };
        rod(group,mat,off(.007),off(.034),.004,5);
      }
      const [u,v,w]=at(.041);
      box(group,mat,[u,v,w],[.013,.018,1.51*r],[0,0,angle]);
    }
  };
  filler(-.825,1.399,-.234,.058,.088,k.paint);
  filler(-.949,.824,-.223,.052,.986,blue);
}

export function build(k:RoadKit):void {
  const steel=finish(0x42484b,.59,.44);
  const {bonnet,grille,lamps}=hoodHinges(k,steel);
  buildShell(k,bonnet,grille);
  buildLamps(k,lamps,grille);
  ballast(k);
  tanks(k,steel);
  steps(k,steel);
  exhaust(k,steel);
}
