import * as THREE from 'three';
import { front, type Face } from './space-shanghai-block';
import { east, exhibit, north, pi, signs, sphereX, sphereZ, west, type Kit } from './space-shanghai-info-tower-kit';
import type { Vec3 } from './space-state';

function interior(k: Kit) {
  const { m, g, box, drum, mark } = k;
  const h = 4.23;
  drum(m.white,sphereX,exhibit+h+.049,sphereZ,10.334,.107,48);
  g.add(new THREE.CylinderGeometry(10.291,10.291,h,48,1,true),m.inlay.material,[sphereX,exhibit+h/2,sphereZ]);
  for (let i=0; i<48; i++) {
    const a = pi*i/24;
    const x = sphereX+10.238*Math.cos(a), z = sphereZ+10.238*Math.sin(a);
    box(i%3===0 ? m.lamp : m.spine,x,exhibit+2.1,z,.088,4.12,.08);
    if (i%3===0) drum(m.lamp,sphereX+7.625*Math.cos(a),exhibit+h-.052,sphereZ+7.625*Math.sin(a),.143,.121,8);
  }
  for (const r of [3.82,6.33,9.62]) {
    const geo = new THREE.TorusGeometry(r,.053,5,52).rotateX(pi/2);
    g.add(geo,m.lamp.material,[sphereX,exhibit+h-.094,sphereZ]);
  }
  // The line pattern and logotype follow the group portrait wall.
  box(m.white,sphereX,exhibit+2.061,8.274,10.304,4.132,.232);
  for (let i=0; i<5; i++) {
    const h0 = exhibit+.121+i*.973;
    const row: Vec3[] = [];
    for (let j=0; j<8; j++) {
      const x = -.554+1.443*j + (j%7 ? .251*Math.sin(j*2.6+i) : 0);
      const z = h0 + (i && i<4 ? .174*Math.sin(i+1.33*j) : 0);
      row.push([x,z,8.136]);
      if (i<4) {
        const x1 = -.554+1.443*j + (j%7 ? .251*Math.sin(j*2.6+i+1) : 0);
        const z1 = h0+.973 + (i<3 ? .174*Math.sin(i+1+1.33*j) : 0);
        m.frame.strut([x,z,8.135],[x1,z1,8.135],.021);
        if (j) m.frame.strut(row[j-1],[x1,z1,8.135],.022);
      }
    }
    m.frame.chain(row,.023);
  }
  mark(m.teal,north,'iS',-sphereX-2.04,exhibit+3.126,-8.062,.81,.796);
  mark(m.seam,north,'INFO SPACE',-sphereX+.559,exhibit+3.092,-8.077,3.99,.468);
  box(m.teal,sphereX,exhibit+.19,8.083,10.404,.362,.218);
}

// A small network globe recalls the information pavilion's display of
// long-distance communications. Route arcs are illustrative, not data.
function globe(k: Kit) {
  const { g, m, drum, oval } = k;
  const radius=.9, cx=sphereX, cy=exhibit+1.058+radius, cz=5.827;
  drum(m.steel,cx,exhibit+.053,cz,1.441,.087,28);
  drum(m.white,cx,exhibit+.471,cz,1.334,.791,28,1.083);
  drum(m.teal,cx,exhibit+.838,cz,1.349,.082,28);
  drum(m.ink,cx,exhibit+.899,cz,1.365,.059,28);
  drum(m.cyan,cx,exhibit+.954,cz,.889,.074,28);
  drum(m.steel,cx,exhibit+1.016,cz,.265,.118,12);
  g.add(new THREE.SphereGeometry(radius,24,14),m.violet.material,[cx,cy,cz]);
  const point = (a:number,v:number,r=radius+.008): Vec3 =>
    [cx+r*Math.cos(v)*Math.cos(a),cy+r*Math.sin(v),cz+r*Math.cos(v)*Math.sin(a)];
  for (let i=0; i<10; i++) {
    const a = i*pi/5;
    m.cyan.chain(Array.from({length:15},(_,j)=>point(a,(j-7)*pi/14)),.009);
  }
  for (let i=-2; i<=2; i++) {
    m.cyan.chain(Array.from({length:24},(_,j)=>point(j*pi/12,i*pi/7)),.01,4,true);
  }
  for (let i=0; i<6; i++) {
    const p = point(.267+i*1.047,Math.sin(i*4.1)*.732,radius+.032);
    oval(m.warm,...p,.046,.046,.046,6);
    const route = Array.from({length:11},(_,j)=>point(.267+i*1.047+j*.162,Math.sin(i*4.1)*.732*(1-j/10),radius+.034+.238*Math.sin(j*pi/10)));
    m.warm.chain(route,.014);
  }
  // Normalised glass control surface inlaid in the display surround.
  for (const s of signs) {
    const x=cx+s*1.076;
    k.box(m.seam,x,exhibit+.932,cz,.266,.038,.573);
    k.box(m.cyan,x,exhibit+.958,cz,.219,.02,.511);
  }
}

// The six monitors and their touch controller are to the right of the
// globe on arrival. Their road diagrams are static illustrations.
function monitorWall(k: Kit) {
  const { m, rect, window } = k;
  const f = front([-3.698,3.781],[-.626,8.143]);
  rect(m.seam,f,0,exhibit+1.979,0,5.373,3.969,.186);
  rect(m.cyan,f,0,exhibit+3.46,.119,4.908,.044,.054);
  for (let row=0; row<2; row++) {
    for (let col=0; col<3; col++) {
      const u=(col-1)*1.606, y=exhibit+1.706+row*1.016;
      window(m.ink,f,u-.792,u+.792,y-.498,y+.498,.126);
      window(m.violet,f,u-.762,u+.762,y-.462,y+.462,.142);
      const p = (a:number,v:number) => f(u+a,y+v,.158);
      const q = -.321+.242*col+.097*row;
      m.cyan.quad(p(-.747,q),p(.747,-q),p(.747,-q+.046),p(-.747,q+.046));
      m.lamp.quad(p(q,-.455),p(q+.046,-.455),p(-q+.215,.457),p(-q+.169,.457));
      for (let i=0; i<4; i++) {
        const x = u-.632+.358*i, h = y-.189+.343*((row+i+col)%2);
        window(m.teal,f,x,x+.207,h-.138,h+.081,.149);
      }
      window(m.warm,f,u-.694,u-.43,y+.364,y+.418,.176);
    }
  }
  rect(m.steel,f,0,exhibit+.068,1.09,.88,.126,.55);
  rect(m.white,f,0,exhibit+.591,1.09,.443,.998,.266);
  rect(m.ink,f,0,exhibit+1.118,1.09,.84,.104,.639);
  rect(m.cyan,f,0,exhibit+1.173,1.09,.736,.024,.514);
}

// Flat vector diagrams on the six displays. All strokes are local to
// the display face and share the existing projection finishes.
function signal(k: Kit, face: Face, u: number, y: number, depth: number, scale: number, kind: number) {
  const { m } = k;
  const point = (x:number,h:number,d=0) => face(u+scale*x,y+scale*h,depth+d);
  const stroke = (x:number,h:number,x1:number,h1:number,w:number) => {
    const length = Math.hypot(x1-x,h1-h);
    const a = (h-h1)*w/length, b = (x1-x)*w/length;
    m.cyan.quad(point(x-a,h-b),point(x1-a,h1-b),point(x1+a,h1+b),point(x+a,h+b));
  };
  const dot = (x:number,h:number,r:number) => {
    const p = (i:number) => point(x+r*Math.cos(i*pi/4),h+r*Math.sin(i*pi/4),.008);
    for (let j=0; j<8; j++) m.lamp.triangle(point(x,h,.008),p(j),p(j+1));
  };
  if (kind===0) {
    for (let i=-8; i<=8; i++) {
      const t = .072+(.396+.133*Math.cos(i*2.52))*(1-Math.abs(i)/9);
      stroke(i*.096,-t,i*.096,t,.023);
    }
  } else if (kind===1) {
    for (let i=0; i<7; i++) {
      const a=i*pi*2/7, b=a+4*pi/7;
      const x=.699*Math.cos(a), h=.496*Math.sin(a);
      stroke(x,h,.699*Math.cos(b),.496*Math.sin(b),.012);
      dot(x,h,.052);
    }
  } else {
    for (const s of signs) {
      stroke(-.735,.397*s,.287,.397*s,.024);
      stroke(.287,.397*s,.287,0,.024);
      stroke(.358,.124*s,.721,.361*s,.026);
    }
    stroke(-.735,-.397,-.735,.397,.024);
    stroke(.721,-.361,.721,.361,.024);
    dot(-.273,.028,.176);
  }
}

function conferencing(k: Kit) {
  const { g, m, rect, box, drum, oval } = k;
  // Three side-by-side screens face an oval telepresence table.
  const x = 12.785, z = -1.073;
  box(m.ink,x,exhibit+1.967,z,.336,3.926,6.69);
  for (let i=0; i<3; i++) {
    const c = z + (i-1)*2.167;
    rect(m.frame,west,c,exhibit+2.147,-x+.204,2.143,1.461,.147);
    rect(m.violet,west,c,exhibit+2.147,-x+.284,2.018,1.337,.037);
    signal(k,west,c,exhibit+2.026,-x+.324,.75,i);
    k.mark(m.white,west,['上海','北京','广州'][i],c-.626,exhibit+2.599,-x+.327,.366,.151);
    rect(m.cyan,west,c+.328,exhibit+2.607,-x+.326,.987,.019,.017);
    oval(m.seam,x-.202,exhibit+3.108,c,.137,.116,.116,8);
    oval(m.cyan,x-.323,exhibit+3.108,c,.036,.031,.031,6);
  }
  const tableX=10.367;
  g.add(new THREE.CylinderGeometry(1,1,.116,24).scale(.921,1,2.412),m.white.material,[tableX,exhibit+.78,z]);
  for (const s of signs) {
    drum(m.steel,tableX,exhibit+.36,z+s*1.215,.168,.73,10);
    drum(m.seam,tableX,exhibit+.029,z+s*1.215,.392,.056,12);
  }
  for (let i=0; i<4; i++) {
    const v = z+(i-1.5)*1.113, u = 9.161+.111*(i-1.5)**2;
    k.chair(m.teal,u,exhibit,v,-1,.303);
    box(m.ink,u+.961,exhibit+.873,v,.216,.078,.309);
    m.seam.strut([u+1.024,exhibit+.912,v],[u+.932,exhibit+1.193,v],.027,6);
    oval(m.ink,u+.932,exhibit+1.196,v,.052,.037,.04,6);
  }
}

function terminals(k: Kit) {
  const { m, rect, mark, box, drum } = k;
  const x = -3.77;
  rect(m.white,east,0,exhibit+1.911,x,7.443,3.835,.388);
  mark(m.teal,east,'城市通信',0,exhibit+3.171,x+.249,2.654,.483);
  for (let j=-1; j<=1; j++) {
    const z = 2.471*j;
    rect(m.ink,east,-z,exhibit+1.955,x+.264,2.187,1.255,.115);
    rect(m.teal,east,-z,exhibit+1.953,x+.337,2.102,1.171,.039);
    mark(m.lamp,east,['VOICE','DATA','VIDEO'][1-j],-z-.484,exhibit+2.22,x+.376,.777,.17);
    for (let i = 0; i<3; i++) {
      rect(m.white,east,-z-.497-i*.061,exhibit+1.96-i*.124,x+.373,.741-i*.122,.028,.019);
    }
    signal(k,east,-z+.465,exhibit+1.956,x+.393,.539,1-j);
    const cx=x+1.256;
    drum(m.frame,cx,exhibit+.071,z,.518,.13,12);
    drum(m.white,cx,exhibit+.603,z,.314,.966,12,.399);
    box(m.seam,cx,exhibit+1.117,z,.632,.105,.954);
    box(m.cyan,cx+.023,exhibit+1.177,z,.514,.035,.825);
  }
}

export function infoExhibition(k: Kit) {
  interior(k);
  globe(k);
  monitorWall(k);
  conferencing(k);
  terminals(k);
}
