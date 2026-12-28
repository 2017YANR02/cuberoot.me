import * as THREE from 'three';
import { localFace, panel, type Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { divisions, sides, type Mat, type Works } from './space-shanghai-bund-zhapu-bridge-kit';

// Bell-shaped bronze street lamps on the stone posts along North
// Suzhou Road. The deck itself has no row of poles across the skyline.
export function lantern({g,m,light}:Works,at:Vec3) {
  const [x,y,z]=at;
  const p=(h:number):Vec3=>[x,y+h,z];
  const shaft=[
    [.119,0],[.132,.067],[.108,.097],[.099,.298],[.084,.336],[.108,.383],
    [.065,.431],[.066,.645],[.079,.698],[.052,.723],[.043,1.794],
    [.081,1.834],[.071,1.883],[.141,1.964],[.162,2.007],
  ];
  const turn=(row:number[][])=>g.add(new THREE.LatheGeometry(row.map(([r,h])=>new THREE.Vector2(r,h)),8),m.iron,at);
  turn(shaft);
  g.add(new THREE.CylinderGeometry(.237,.149,.432,6),m.lamp,p(2.222));
  for(const a of divisions(0,Math.PI*5/3,5)) {
    const point=(r:number,h:number):Vec3=>[x+r*Math.sin(a),y+h,z+r*Math.cos(a)];
    g.beam(point(.151,1.996),point(.239,2.451),.018,m.iron);
  }
  g.add(new THREE.CylinderGeometry(.263,.257,.046,6),m.iron,p(2.456));
  g.add(new THREE.CylinderGeometry(.059,.271,.128,6),m.iron,p(2.54));
  g.add(new THREE.CylinderGeometry(.037,.084,.085,8),m.iron,p(2.637));
  g.add(new THREE.SphereGeometry(.054,8,4),m.bronze,p(2.695));
  light.lamp([x,.21,z],5.87,.654);
}

export function rescue({g,m,light}:Works,f:Face,u:number,angle:number,orange:Mat,white:Mat) {
  const at=f(u,.781,-.397);
  for(let i=0;i<8;i++) {
    const arc=i%2===0?.176:.324;
    const start=Math.floor(i/2)*.5+(i%2===0?0:.176);
    g.add(new THREE.TorusGeometry(.282,.066,6,6,arc*Math.PI).rotateZ(start*Math.PI)
      .rotateY(-angle),i%2===0?white:orange,at);
  }
  g.add(new THREE.TorusGeometry(.368,.011,4,36).rotateY(-angle),white,at);
  for(const sign of sides) {
    panel(g,f,[.063,.529,.037],[u+sign*.234,.699,-.311],m.iron);
    panel(g,f,[.057,.052,.189],[u+sign*.237,.525,-.377],m.steel);
    panel(g,f,[.044,.063,.346],[u+sign*.234,.829,-.163],m.iron);
  }
  light.shade(at,.761,.738);
}

// Seats face the water. The wooden slats sit in two separate cast end
// frames, with daylight showing through the seat and backrest.
export function seat({g,m,light}:Works,at:Vec3,angle:number,wood:Mat) {
  const [x,y,z]=at,flat=localFace(x,z,angle);
  const f:Face=(u,h,d)=>flat(u,y+h,d);
  for (const side of sides) {
    const u=.739*side;
    for (const v of [-.189,.186]) {
      g.beam(f(u,.026,v),f(u,.412,v*.71),.048,m.iron,.076);
      panel(g,f,[.124,.046,.142],[u,.022,v],m.iron);
    }
    g.beam(f(u,.408,-.275),f(u,.408,.275),.066,m.iron,.067);
    g.beam(f(u,.417,-.196),f(u,.917,-.339),.039,m.iron,.05);
    g.beam(f(u,.702,-.218),f(u,.702,.179),.048,m.iron,.054);
    g.beam(f(u,.702,.179),f(u,.452,.179),.046,m.iron,.05);
    panel(g,f,[.076,.031,.399],[u,.735,-.022],wood);
    for(let i=0;i<4;i++)panel(g,f,[.022,.022,.012],[u,.564+i*.1,-.178-.029*i],m.bronze);
  }
  for(let i=0;i<6;i++) panel(g,f,[1.824,.042,.081],[0,.456,-.234+i*.092],wood);
  for(let i=0;i<4;i++)panel(g,f,[1.824,.086,.043],[0,.564+i*.1,-.202-.029*i],wood);
  light.shade(at,1.51,.837,angle,.773);
}
