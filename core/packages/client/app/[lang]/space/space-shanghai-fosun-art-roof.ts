import * as THREE from 'three';
import { front, length, localFace, wall, wordmark, type Plan } from './space-shanghai-block';
import { fillet, inset, level, range, type FosunKit } from './space-shanghai-fosun-art-kit';

const base = level.terrace;
const pavilion: Plan = [[-14.78,-14.79],[12.61,-14.79],[12.61,-5.57],
  [-5.48,-5.57],[-5.48,11.33],[-14.78,11.33]];

// Counter Sky Garden, 300 seven-segment lamps. The grid is aligned to the
// paving and continues through the glazing. A still exposure, not a record
// of the countdown timings chosen by the 300 participants.
// https://www.fosunfoundation.com/zh/counter-sky-garden
function counters({ g,m }: FosunKit) {
  const digits = [0,6,91,79,102,109,125,7,127,111];
  const lights = [m.green,m.blue,m.red,m.white,m.light];
  const segments = [[1,0],[.5,1],[-.5,1],[-1,0],[-.5,-1],[.5,-1],[0,0]];
  for (let j=-8; j<=10; j++) {
    for (let i=-10; i<10; i++) {
      const x = (.5+2*i)*.906, z = (.5+3*j)*.608;
      if (z>.244*x+18.09 || z>28.53-.873*x) continue;
      if (x>-6.1 && x<5.2 && z>-13.4 && z<-8.73) continue;
      if (x>-15.1 && x< -5.9 && z< -4.9) continue;
      if (Math.hypot(x+10.16,z-1.15)<2.25) continue;
      const seed = (i+13)*83+(j+23)*71+(i+17)*(j+11)*43;
      const color = lights[(seed^(seed>>4))%5];
      const mask = digits[1+(seed^(seed>>2))%9];
      g.add(new THREE.PlaneGeometry(.31,.24).rotateX(-Math.PI/2),m.dark,[x,base+.006,z]);
      segments.forEach(([a,b],k) => {
        if (!(mask & (1<<k))) return;
        const strip = new THREE.PlaneGeometry(b ? .092 : .019,b ? .019 : .099).rotateX(-Math.PI/2);
        g.add(strip,color,[x+.112*a,base+.011,z+.061*b]);
      });
    }
  }
}

function fascia({ g,m,font,box }: FosunKit) {
  const face = localFace(-4.795,2.93,-Math.PI/2);
  const h = 27.257;
  box(-4.835,h,2.93,.083,.769,5.957,m.black);
  wordmark(g,face,font,'星艺术中心',[.463,h,0],4.6,.68,m.white,{ depth:.047, weight:0, spacing:.123, curveSegments:2 });
  // The shared sign font lacks the first glyph. Lay out its three connected
  // groups of strokes directly in the same white channel-letter material.
  const path = (points: Plan) => new THREE.Shape(points.map(([a,b]) => new THREE.Vector2((a-50)*.0073,(50-b)*.0073)));
  const crown = path([[21,2],[31,4],[27,11],[93,11],[93,18],[22,18],[13,28],[5,23]]);
  const sun = path([[21,23],[84,23],[84,56],[21,56]]);
  for (const v of [29,42]) sun.holes.push(path([[29,v],[29,v+7],[76,v+7],[76,v]]));
  const foot = path([[32,56],[41,57],[36,62],[83,62],[83,68],[62,83],[95,90],
    [90,98],[51,88],[11,98],[6,90],[42,83],[29,74],[17,82],[9,76],[24,66]]);
  foot.holes.push(path([[37,69],[52,79],[68,69]]));
  const glyph = new THREE.ExtrudeGeometry([crown,sun,foot],{depth:.047,bevelEnabled:false});
  g.add(glyph.rotateY(Math.PI/2),m.white,face(-2.295,h,0));
  const cloud = (t: number) => [7.94+1.74*Math.cos(t),h+.321*Math.sin(3*t+.21),-4.861] as const;
  for (let i=0; i<54; i++) {
    g.beam([...cloud(i*Math.PI/27)],[...cloud((i+1)*Math.PI/27)],.067,m.light);
  }
}

function winterGarden({ g,m,box,glazing }: FosunKit) {
  const head = base+4.21;
  const glass = fillet(pavilion,1.27);
  for (let i=0; i<6; i++) {
    const edge = glass.slice(i*7,(i+1)*7);
    const a = edge[6], b = glass[(i*7+7)%glass.length];
    wall(g,edge,base,head,m.glass,edge,false);
    const span = length(a,b);
    glazing(front(a,b),span,base,head,Math.round(span/1.47),i===2 ? 5.22 : i===3 ? 4.06 : 0,3.36);
    for (const [x,z] of [edge[2],edge[4]]) box(x,base+2.1,z,.111,4.2,.111,m.black);
  }
  const border = (d: number) => fillet(inset(pavilion,-d),1.27+d);
  g.extrude({points:border(.565)},head,level.roof-head,m.black);
  for (const y of [head+.032,head+.466,head+.901]) {
    g.extrude({points:border(.69)},y,.348,m.dark);
  }
  // Slatted ceiling, continuous with the interior jambs at the corner.
  for (const i of range(38)) {
    const x = -14.03+i*.704;
    const d = x< -5.95 ? 24.86 : 8.01;
    box(x,head-.054,-14.17+d/2,.129,.108,d,i%6 ? m.seat : m.light);
  }
  // Open landing inside the pavilion. A clear balustrade surrounds the
  // stair on three sides, with the visitor exit at the head of the stairs.
  const parapet: Plan = [[-3.62,-9.04],[4.85,-9.04],[4.85,-12.96],[-5.65,-12.96],[-5.65,-9.04]];
  wall(g,parapet,base,base+1.06,m.glass,parapet,false);
  for (let i=1; i<parapet.length; i++) {
    const [x,z] = parapet[i-1], [a,b] = parapet[i];
    g.beam([x,base+1.06,z],[a,base+1.06,b],.071,m.gold);
    box(x,base+.53,z,.064,1.06,.064,m.dark);
  }
}

// The new glass pavilion encloses part of the original light installation.
// https://www.kokaistudios.com/portfolio/cloud-bistro.html
// https://www.fosunfoundation.com/zh/cloud-bistro
function roundBar({ g,m,post,box }: FosunKit) {
  const x = -10.16, z = 1.15;
  post(x,base+.53,z,2.09,1.06,m.ivory,28);
  post(x,base+.081,z,2.13,.154,m.gold,28);
  post(x,base+1.023,z,2.129,.069,m.light,28);
  post(x,base+1.108,z,2.234,.098,m.walnut,28);
  const crown = range(6).map(j => ({ r: 2.37+.56*Math.sin(j*.739), y: base+2.61+.203*j }));
  for (const {r,y} of crown) {
    g.add(new THREE.CylinderGeometry(r,r,.059,32,1,true),m.gold,[x,y,z]);
    g.add(new THREE.RingGeometry(r-.058,r,32).rotateX(Math.PI/2),m.light,[x,y-.029,z]);
  }
  for (let i=0; i<4; i++) {
    const t = (i+.5)*Math.PI/2, a = Math.cos(t), b = Math.sin(t);
    crown.forEach(({r,y},j) => {
      const next = crown[j+1] ?? { r, y: base+4.206 };
      g.beam([x+a*r,y,z+b*r],[x+a*next.r,next.y,z+b*next.r],.025,j<5 ? m.gold : m.dark);
    });
  }
  for (let i=0; i<12; i++) {
    const t = i*Math.PI/6, a = Math.cos(t), b = Math.sin(t);
    box(x+a*2.088,base+.573,z+b*2.088,.043,.87,.043,m.gold);
    const height = .163+.094*Math.sin(i*4.62)**2;
    post(x+a*1.34,base+1.157+height/2,z+b*1.34,.057,height,i%2 ? m.teal : m.walnut,7);
    post(x+a*1.34,base+1.197+height,z+b*1.34,.024,.098,m.gold,6);
    if (i>0 && i<10) {
      const h = x+a*2.78, k = z+b*2.78;
      post(h,base+.753,k,.246,.106,m.seat);
      post(h,base+.355,k,.037,.71,m.gold,7);
      post(h,base+.026,k,.221,.052,m.dark,9);
    }
  }
  // A ceramic centrepiece with fine stems below the brass canopy.
  g.add(new THREE.CylinderGeometry(.162,.258,.343,15),m.teal,[x,base+1.328,z]);
  for (let i=0; i<11; i++) {
    const t = i*2.4, r = .197+.376*Math.cos(i*.88)**2;
    const a = x+r*Math.cos(t), b = z+r*Math.sin(t), y = base+2.28-r*.83;
    g.beam([x,base+1.43,z],[a,y,b],.014,m.coupler);
    const leaves = new THREE.OctahedronGeometry(1).scale(.089,.227,.05).rotateZ(-.69).rotateY(-t);
    g.add(leaves,i%3 ? m.teal : m.cinnabar,[a,y,b]);
  }
}

function dining({ g,box,post,m }: FosunKit) {
  box(3.42,base+.76,-7.436,11.68,.081,1.094,m.walnut);
  for (const x of [-1.76,1.73,5.121,8.52]) box(x,base+.36,-7.436,.157,.72,.823,m.dark);
  for (let i=0; i<9; i++) {
    const x = -1.645+i*1.278;
    for (const side of [-1,1]) {
      const z = -7.436+side*.923;
      box(x,base+.459,z,.5,.096,.465,m.seat);
      box(x,base+.652,z+side*.216,.49,.411,.081,m.dark);
      for (const support of [-1,1]) box(x+support*.19,base+.207,z,.061,.415,.365,m.black);
      g.add(new THREE.CircleGeometry(.153,12).rotateX(-Math.PI/2),m.ivory,[x,base+.806,-7.436+side*.341]);
    }
    box(x,base+3.26,-7.436,.02,1.87,.02,m.dark);
    post(x,base+2.296,-7.436,.073,.235,m.light,7);
  }
  for (const [x,z] of [[-2.248,-1.93],[-2.248,7.59],[9.14,-2.737]]) {
    post(x,base+.45,z,.498,.068,m.walnut,12);
    post(x,base+.219,z,.078,.438,m.dark,7);
    for (const side of [-1,1]) {
      const u = x+side*1.018;
      const yaw = side===1 ? 0 : Math.PI;
      const baseRing = new THREE.CylinderGeometry(.407,.321,.366,14,1,true);
      const back = new THREE.CylinderGeometry(.494,.401,.527,10,1,true,yaw,Math.PI);
      const cap = new THREE.CylinderGeometry(.493,.494,.048,10,1,true,yaw,Math.PI);
      g.add(baseRing,m.cane,[u,base+.183,z]);
      g.add(back,m.cane,[u,base+.605,z]);
      g.add(cap,m.coupler,[u,base+.889,z]);
      post(u,base+.429,z,.403,.143,m.seat,14);
    }
  }
}

export function cloudBistro(site: FosunKit) {
  counters(site);
  winterGarden(site);
  fascia(site);
  roundBar(site);
  dining(site);
}
