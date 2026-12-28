import * as THREE from 'three';
import { ribbon } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { flat, pi, room, sequence, type Dining, type M } from './space-shanghai-bund05-kit';

function cornice(k:Dining) {
  const {g,m,box,disc,lamp}=k;
  // Swept ceiling section. The inside and outside radii are offset by
  // the same amount at every step so the straight rails meet tangentially.
  const ring=(inset:number,y:number):Vec3[]=>{
    const r=.338-inset;
    const path:Vec3[]=[];
    for (const i of sequence(4)) {
      const cx=i===0 || i===3 ? 1.524 : -2.43;
      const cz=i<2 ? 5.672 : .804;
      for (const j of sequence(9)) {
        const a=pi*.5*(i+j/8);
        path.push([cx+r*Math.cos(a),y,cz+r*Math.sin(a)]);
      }
    }
    return [...path,path[0]];
  };
  const section:[number,number,M][]=[
    [0,2.68,m.plaster],[0,2.701,m.plaster],[.033,2.701,m.plaster],
    [.055,2.719,m.plaster],[.055,2.749,m.glow],[.093,2.749,m.opal],
    [.119,2.788,m.plaster],[.131,2.799,m.plaster],[.147,2.799,m.drape],
    [.162,2.814,m.plaster],[.176,2.816,m.plaster],[.18,2.833,m.brass],
    [.202,2.842,m.plaster],[.226,2.856,m.plaster],[.242,2.879,m.plaster],
    [.257,2.881,m.plaster],[.257,2.895,m.drape],
  ];
  const lines=section.map(([s,h])=>ring(s,h));
  for (let i=1;i<lines.length;i++) ribbon(g,lines[i],lines[i-1],section[i][2]);
  const plan=(pts:Vec3[])=>pts.slice(0,-1).map(([x,,z])=>new THREE.Vector2(x,z));
  const frame=new THREE.Shape([[-3.124,-.061],[2.019,-.061],[2.019,6.25],[-3.124,6.25]]
    .map(([x,z])=>new THREE.Vector2(x,z)));
  frame.holes.push(new THREE.Path(plan(lines[0])));
  g.add(new THREE.ShapeGeometry(frame).rotateX(pi/2),m.plaster,[0,2.68,0]);
  const crown=new THREE.Shape(plan(lines[lines.length-1]));
  g.add(new THREE.ShapeGeometry(crown).rotateX(pi/2),m.plaster,[0,2.895,0]);

  box(flat,m.marble,[2.563,2.758,3.12],[1.088,.149,6.27]);
  box(flat,m.brass,[2.03,2.681,3.13],[.018,.022,6.254]);
  for (const z of [.756,2.324,3.89,5.46]) {
    disc(m.black,[2.42,2.673,z],.061,.023,16,.069);
    disc(m.opal,[2.42,2.66,z],.042,.007,16);
    lamp([2.42,2.565,z],.181);
  }
  for (const z of [1.25,2.995,4.882]) {
    lamp([-2.513,2.62,z],.152);
    lamp([1.546,2.626,z],.124);
  }
}

// Nested discs, opaque metal joints, luminous lower lips. The wires run
// back to one shallow rose above the circular table.
function pendant(k:Dining) {
  const {m,g,disc,turn,lamp}=k;
  const {tableX:x,tableZ:z}=room;
  disc(m.black,[x,2.874,z],.569,.047,48);
  disc(m.brass,[x,2.851,z],.573,.009,48);
  disc(m.walnut,[x,2.842,z],.562,.017,48);
  for (const i of sequence(7)) {
    const a=pi/6+i*pi/3, r=i===6 ? 0 : .484;
    const u=x+r*Math.sin(a), v=z+r*Math.cos(a);
    const h=i===6 ? 2.232 : (i%2 ? 2.336 : 2.45);
    const low=h-.166;
    g.beam([u,h+.055,v],[u,2.847,v],.011,m.black,.011,true);
    disc(m.brass,[u,2.79,v],.032,.1,10);
    disc(m.black,[u,h+.065,v],.041,.117,12);
    for (const [y,scale] of [[h,1],[h-.127,.943]]) {
      const profile:[number,number][]=[[.043,-.025],[.123,-.027],[.181,-.013],
        [.19,.002],[.176,.021],[.119,.037],[.046,.04]];
      turn(m.opal,[u,y,v],profile.map(([q,b])=>[q*scale,b]),24);
      disc(m.brass,[u,y-.026,v],.077,.015,18,.099);
      disc(m.glow,[u,y-.035,v],.069,.006,18);
      disc(m.brass,[u,y-.064,v],.035,.067,14,.043);
    }
    disc(m.black,[u,low-.031,v],.028,.065,12,.036);
    disc(m.glow,[u,low-.064,v],.018,.006,12);
    lamp([u,low-.102,v],.156);
  }
}

export function ceiling(k:Dining) {
  cornice(k);
  pendant(k);
}
