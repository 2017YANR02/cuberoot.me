import * as THREE from 'three';
import { ribbon, type Plan, type Point } from './space-shanghai-block';
import { axisPitch, directions, signSill, type Kit } from './space-bund-yokohama-kit';

// The smaller masks sit between the two stone consoles under each oriel.
// The capitals use a shorter helmeted head in the space between the scrolls.
export function mask(k: Kit, x: number, y: number, z: number, helmet: boolean) {
  const { m, bar, bead, carve, ring, wire } = k;
  const q = helmet ? .836 : 1;
  const point = (u: number,v: number): Point => [x+u*q,y+v*q];
  const relief = (path: Plan, depth: number, h: number) =>
    carve(path.map(([u,v])=>point(u,v)),z+depth,h,m.carved);
  // A continuous stone surface keeps the carved bridge of the nose and
  // the recessed eyes readable at a grazing angle under the balcony.
  const n=22, rows=20;
  const sculpt=new THREE.PlaneGeometry(.416*q,.46*q,n,rows);
  const position=sculpt.getAttribute('position');
  for(let i=0;i<=rows;i++) for(let j=0;j<=n;j++) {
    const v=1-2*i/rows, a=Math.PI*(j/n-.5);
    const taper=1-.46*Math.pow(Math.min(v,0),4)-.06*v*v;
    const u=taper*Math.sin(a);
    const oval=(cx:number,cy:number,rx:number,ry:number) =>
      Math.exp(-(((Math.abs(u)-cx)/rx)**2+((v-cy)/ry)**2));
    const brow=.034*oval(.374,.358,.31,.125)-.017*oval(.365,.214,.25,.094);
    const cheek=.026*oval(.48,-.053,.316,.234);
    const nose=.049*oval(0,.105,.148,.338)+.064*oval(0,-.143,.168,.14)+.031*oval(.156,-.186,.099,.113);
    const lips=.018*oval(.033,-.472,.245,.079)+.014*oval(.117,-.362,.144,.064);
    const chin=.023*oval(0,-.733,.392,.148);
    const r=.143*(1-.23*v*v-.6*v**10)+brow+cheek+nose+lips+chin;
    position.setXYZ(i*(n+1)+j,.207*u*q,.232*v*q,-.014+r*Math.cos(a));
  }
  sculpt.computeVertexNormals();
  k.pointGeo(sculpt,x,y,z,m.carved);
  for (const s of directions) {
    wire([point(s*.039,.041),point(s*.072,.033),point(s*.094,.034),point(s*.117,.051)],
      z+.094,.009,.039,m.ash);
    wire([point(s*.034,.045),point(s*.061,.062),point(s*.092,.065),point(s*.119,.052)],
      z+.091,.012,.039,m.rough);
    bead(x+s*.192*q,y-.017*q,z+.001,.031,.086,.041,m.carved,8);
    bar([x+s*.204*q,y+.178*q,z+.024],[x+s*.215*q,y-.172*q,z+.024],.039,m.rough);
  }
  wire([point(-.052,-.106),point(-.019,-.093),point(0,-.097),point(.019,-.093),point(.052,-.106)],
    z+.122,.012,.032,m.ash);
  wire([point(-.048,-.11),point(-.024,-.116),point(0,-.118),point(.024,-.116),point(.048,-.11)],
    z+.121,.013,.03,m.rough);
  relief([[-.228,.145],[-.239,.251],[.239,.251],[.228,.145]],.03,.089);
  if (helmet) {
    relief([[-.32,.184],[-.391,.249],[-.302,.284],[-.372,.358],[-.247,.357],[-.289,.431],
      [-.103,.394],[0,.469],[.103,.394],[.289,.431],[.247,.357],[.372,.358],[.302,.284],
      [.391,.249],[.32,.184],[0,.219]],.021,.099);
    for (const s of directions) for(let i=0;i<3;i++)
      bar([x+.13*s,y+.184+.04*i,z+.117],[x+.267*s,y+.204+.046*i,z+.117],.027,m.rough);
    ring(x,y-.183,z+.03,.21,.147,.034,.053,m.carved,16);
    ring(x,y+.235,z+.111,.058,.077,.021,.035,m.rough,10);
  } else {
    relief([[-.229,.249],[-.274,.416],[-.13,.508],[.13,.508],[.274,.416],[.229,.249]],-.015,.121);
    for (let i=-3;i<=3;i++) {
      bar([x+i*.059,y+.203,z+.122],[x+i*.074,y+.485-.023*Math.abs(i),z+.12],.029,m.rough);
      bar([x+i*.065,y+.144,z+.121],[x+i*.069,y+.2,z+.121],.035,m.rough);
    }
    ring(x,y+.346,z+.125,.073,.068,.022,.036,m.rough,10);
    bead(x,y+.351,z+.133,.053,.052,.048,m.carved,8);
    for(let i=-2;i<=2;i++) {
      const a = x+i*.076;
      carve([[a-.038,y-.225],[a,y-.35+Math.abs(i)*.02],[a+.038,y-.225]],z+.035,.045,m.carved);
    }
    for (const lo of [-.244,-.203]) wire([point(-.218,lo+.09),point(-.163,lo+.029),
      point(-.088,lo),point(0,lo-.009),point(.088,lo),point(.163,lo+.029),point(.218,lo+.09)],
      z+.075,.021,.029,m.rough);
    for (let i=-5;i<=5;i++) {
      const dy=Math.pow(i/5,2)*.046;
      bar([x+i*.031,y-.241+dy,z+.097],[x+i*.03,y-.21+dy,z+.097],.022,m.carved);
    }
  }
}

// A meander cut around the curved collar, not a billboard on its face.
function keyBand(k: Kit, x: number, z: number) {
  const count = 24;
  const band: Plan = [[-.5,.27],[.36,.27],[.36,-.31],[-.249,-.31],[-.249,.037],[.158,.037]];
  for (let i=0;i<count;i++) {
    const p = (u: number, v: number) => {
      const a = (u+i)*Math.PI*2/count;
      return k.face(x+.854*Math.sin(a),10.604+.205*v,z+.854*Math.cos(a));
    };
    const edge=(sign:number)=>band.map(([u,v],j)=>{
      const du = j===0 || j===5 ? 0 : j<=2 ? .048 : -.048;
      const dv = j===2 || j===3 ? -.054 : .054;
      return p(u+sign*du,v+sign*dv);
    });
    ribbon(k.g,edge(1),edge(-1),k.m.ash);
  }
}

function volute(k: Kit, x: number, y: number, s: number) {
  const { m, medal, carve, bead } = k;
  medal(x,y,-.656,.384,.384,1.919,m.shaft,22);
  medal(x,y,.325,.379,.379,.097,m.carved,22);
  const spiral = (w: number) => Array.from({length:37},(_,i):Point => {
    const a = i/36, t = a*3.68*Math.PI+.412*Math.PI;
    const r = .345-.296*a+w;
    return [x+s*Math.cos(t)*r,y+Math.sin(t)*r];
  });
  carve([...spiral(.019),...spiral(-.019).reverse()],.363,.034,m.ash);
  bead(x,y,.387,.073,.073,.04,m.carved,10);
  // Banded bolster with two sprays of low relief. Form the leaves on
  // the curved underside, which is visible from the pavement.
  medal(x,y,-.655,.403,.403,.387,m.rough,22);
  const leaf: Plan = [[-.068,.152],[-.096,.402],[-.062,.504],[-.036,.732],[0,.827],
    [.036,.732],[.062,.504],[.096,.402],[.068,.152]];
  for (const end of directions) {
    medal(x,y,-.655+.168*end,.426,.426,.079,m.carved,22);
    for (let i=-2;i<=2;i++) {
      const path = new THREE.Shape(leaf.map(([u,v])=>new THREE.Vector2(u,end*v)));
      const relief = new THREE.ExtrudeGeometry(path,{depth:.047,bevelEnabled:false});
      const p = relief.getAttribute('position');
      for (let j=0;j<p.count;j++) {
        const angle = .548*i+p.getX(j)/.39;
        const r = .372+p.getZ(j);
        p.setXYZ(j,r*Math.sin(angle),-r*Math.cos(angle),p.getY(j));
      }
      relief.computeVertexNormals();
      k.pointGeo(relief,x,y,-.655,m.carved);
    }
  }
}

function column(k: Kit, x: number) {
  const { m, lathe, box, span, bar } = k;
  const z = -.695;
  // Lower torus, scotia, two fillets and the fret at the foot of the shaft.
  span(x,2.192,8.763,10.028,-1.844,.349,m.rough);
  lathe(x,z,[[1.028,9.993],[1.038,10.109],[.986,10.148],[.938,10.152],[.916,10.193],
    [.918,10.236],[.959,10.275],[.958,10.311],[.878,10.358],[.87,10.448],[.891,10.471],
    [.884,10.505],[.841,10.517],[.841,10.691],[.864,10.698],[.866,10.737],[.814,10.765]],m.carved,32);
  keyBand(k,x,z);
  // Each drum follows the same entasis. The narrow recessed bedding
  // joints have a darker backing and leave the shaft normals smooth.
  const joints: Plan = [];
  const radius = (t: number) => .821-.138*t+.019*Math.sin(Math.PI*t);
  for (let i=0;i<=16;i++) {
    const t=i/16, y=10.738+13.149*t;
    joints.push([radius(t)-.011,y]);
    if (i<16) lathe(x,z,[[radius(t),y+.009],[radius(t+1/16),y+13.149/16-.009]],m.shaft,36);
  }
  lathe(x,z,joints,m.ash,36);
  lathe(x,z,[[.681,23.852],[.75,23.89],[.757,23.947],[.726,23.967],[.732,24.349],
    [.769,24.397],[.831,24.444],[.892,24.511],[.902,24.751]],m.carved,32);
  for (let i=0;i<22;i++) {
    const a = i*Math.PI/11;
    bar([x+.729*Math.sin(a),23.949,z+.729*Math.cos(a)],
      [x+.763*Math.sin(a),24.39,z+.763*Math.cos(a)],.053,m.rough);
  }
  span(x,2.049,24.592,25.106,-1.673,.279,m.shaft);
  span(x,2.273,25.087,25.219,-1.726,.31,m.carved);
  span(x,2.375,25.211,signSill+.02,-1.803,.357,m.rough);
  for (const s of directions) volute(k,x+s*.759,24.828,s);
  box(x,24.611,.166,.454,.492,.266,m.rough);
  mask(k,x,24.642,.288,true);
}

export function portico(k: Kit) {
  const { m, span, box, bar } = k;
  span(0,15.678,7.844,8.557,-2.17,.386,m.rough);
  span(0,15.825,8.526,8.667,-2.182,.494,m.carved);
  span(0,15.732,8.657,8.904,-2.167,.381,m.rough);
  span(0,15.386,8.877,9.034,-.211,.314,m.carved);
  span(0,15.469,9.712,9.841,-.193,.321,m.carved);
  for (const s of directions) {
    column(k,s*axisPitch/2);
    span(s*7.147,1.181,9.019,9.759,-.069,.277,m.rough);
    box(s*7.159,9.378,.277,.609,.381,.062,m.carved);
  }
  for (const i of [-1,0,1]) {
    const x = i*axisPitch;
    for (const j of [-1,0,1]) {
      const u = x+j*.941;
      for (const s of directions) bar([u-.405,9.361+s*.346,.13],[u+.405,9.361-s*.346,.13],.139,m.carved);
    }
    for (const j of [-1,1]) box(x+j*.47,9.381,.114,.131,.738,.266,m.rough);
    box(x,8.904,.384,2.978,.045,.04,m.light);
    // Rectangular coffers in the soffit just above the volutes.
    box(x,25.34,-.913,2.907,.112,1.721,m.ash);
    box(x,25.281,-.919,2.644,.076,1.496,m.rough);
  }
}
