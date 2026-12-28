import * as THREE from 'three';
import type { Vec3 } from './space-state';
import {
  localFace, onFace, panel, planPoint, ribbon, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { both, ul, type Sky } from './space-shanghai-magnolia-high-kit';
import { cake, flowers, latte, planter } from './space-shanghai-magnolia-high-service';

function chair(k: Sky, f: Face, base: number, mat: THREE.Material, swivel: boolean) {
  const { g, m, pad, rod } = k;
  pad(f,[.241,.226],base+.397,.078,mat,3.8,14);
  const shell = new THREE.BoxGeometry(.518,.384,.044,8,2,1);
  // Vary the rake and width independently. The two ends turn forward to
  // form armrests while the centre curves back to meet the shoulder blades.
  onFace(g,(u,y,d=0) => {
    const s = u/.259, t = y/.384+.5, end = s**4;
    return f(u*(.93+.08*t) - d*.78*s**3, base+.41+t*(.436-.204*end),
      -.216+.101*s*s+.197*end-.083*t + d*(1-.637*end));
  },shell,mat);
  if (swivel) {
    const [x,z] = planPoint(f,0);
    rod(x,z,base,base+.028,.218,mat,16);
    rod(x,z,base+.027,base+.419,.075,mat,12,.052);
    rod(x,z,base+.363,base+.403,.092,m.brass,12,.146);
  } else {
    for (const s of both) for (const t of both) {
      g.beam(f(s*.202,base,t*.191), f(s*.143,base+.418,t*.135), .028, m.joint);
    }
  }
}

function table(k: Sky, x: number, z: number, heading: number, count: number,
  main: 'latte' | 'cake' | 'flowers' | 'plain', swivel = false, base = .002) {
  const { m, rod } = k;
  const r = count > 2 ? .418 : .364;
  const f = localFace(x,z,heading);
  rod(x,z,base,base+.029,.228,m.joint,16,.218);
  rod(x,z,base+.024,base+.714,.053,swivel?m.brass:m.joint,12,.041);
  rod(x,z,base+.679,base+.725,.086,m.frame,12,.188);
  rod(x,z,base+.708,base+.746,r,main==='flowers'?m.joint:m.porcelain,24);
  for (let i=0;i<count;i++) {
    const a = heading + i * (Math.PI*2/count);
    const reach = r+.275;
    const seat = localFace(x+reach*Math.cos(a),z+reach*Math.sin(a),a+Math.PI/2+.117*(i%2?1:-1));
    chair(k,seat,base,swivel?i%2?m.coral:m.peacock:i%2?m.grey:m.joint,swivel);
  }
  const y = base+.747;
  if (main==='flowers') flowers(k,f(.112,y,-.098));
  if (main==='latte') latte(k,f(-.121,y,.061));
  if (main==='cake') {
    latte(k,f(-.053,y,-.048),true);
    cake(k,f(.161,y,-.044),true,true);
    flowers(k,f(.067,y,.183),true);
  }
}

function lookout(k: Sky) {
  const { g, m, rod, pad } = k;
  const base=.024, x=21.817, z=21.729;
  // The white back of the crescent settee is visible from the bar. Its
  // opening and the coffee table face the rounded glass return.
  function wedge(a: number, b: number, inner: number, outer: number, n: number): Plan {
    const curve = (r: number) => Array.from({length:n+1},(_,i): Point => {
      const t = a+(b-a)*i/n;
      return [x+r*Math.cos(t),z+r*Math.sin(t)];
    });
    return [...curve(inner),...curve(outer).reverse()];
  }
  const a = 2.24, span = 3.473;
  g.extrude({points:wedge(a,a+span,1.19,1.69,24)},base,.19,m.joint);
  g.extrude({points:wedge(a,a+span,1.103,1.775,24)},base+.152,.174,m.plaster);
  for (let j=0;j<7;j++) {
    const start=a+j*span/7+.003, end=a+(j+1)*span/7-.003;
    const mat=j===0||j===5?m.peacock:j===6?m.grey:m.plaster;
    g.extrude({points:wedge(start,end,1.088,1.564,5)},base+.323,.145,mat);
    g.extrude({points:wedge(start,end,1.556,1.792,5)},base+.278,.658,mat);
    g.extrude({points:wedge(start,end,1.533,1.77,5)},base+.914,.048,mat);
  }
  const tx=x+.64, tz=z+.737;
  rod(tx,tz,base+.093,base+.13,.337,m.peacock,24);
  rod(tx,tz,base+.432,base+.482,.455,m.joint,28);
  for (const side of both) for (const d of both) {
    g.beam([tx+.286*side,base,tz+.286*d],[tx+.194*side,base+.443,tz+.194*d],.023,m.joint);
  }
  latte(k,[tx-.134,base+.483,tz-.091]);
  cake(k,[tx+.079,base+.483,tz+.103],true,true);
  pad(localFace(23.573,21.691,.38),[.363,.338],base,.402,m.cream,4.3,16);
  planter(k,20.114,23.872,.94,base);
  planter(k,23.757,20.541,.89,base);
}

// Original miniatures for the gallery frames. The three small sepia prints
// share a waterline. Larger mats carry an alternating set of flower studies.
function picture({ g, m }: Sky, f: Face, u: number, y: number, depth: number, w: number, h: number, n: number) {
  panel(g,f,[w,h,.051],[u,y,depth],m.brass);
  panel(g,f,[w-.036,h-.036,.021],[u,y,depth+.033],m.porcelain);
  const ink = n%2 ? m.coffee : m.frame;
  const paper = h < .5 ? m.cream : n%2 ? m.column : m.tawny;
  panel(g,f,[w*.752,h*.62,.011],[u,y,depth+.048],paper);
  const art: Face = (x,v,d=0) => f(u+w*x,y+h*v,depth+.056+d);
  function stripe(a: Point, b: Point, du: number, dv: number, d: number, mat: THREE.Material) {
    ribbon(g,[art(a[0]+du,a[1]+dv,d),art(b[0]+du,b[1]+dv,d)],
      [art(a[0]-du,a[1]-dv,d),art(b[0]-du,b[1]-dv,d)],mat);
  }
  if (h < .5) {
    const x = -.174 + (n % 3)*.147;
    onFace(g,f,new THREE.CircleGeometry(h*.082,14).translate(u+w*.183,y+h*.139,depth+.057),m.porcelain);
    const top: Vec3[]=[], bottom: Vec3[]=[];
    for (let i=0;i<=14;i++) {
      const a=-.366+i*.052;
      top.push(art(a,-.058+.027*Math.sin(i*.55+n)+.012*Math.sin(i*2.37),.002));
      bottom.push(art(a,-.096,.002));
    }
    ribbon(g,top,bottom,m.grey);
    for (let i=0;i<3;i++) {
      const z = -.157-.052*i;
      stripe([-.339,z],[.334-.057*i,z],0,.005,.003,ink);
    }
    ribbon(g,[art(x-.127,-.071,.005),art(x+.161,-.058,.005)],
      [art(x-.069,-.132,.005),art(x+.106,-.132,.005)],ink);
    // The tops and feet of the two sails are deliberately separate to
    // keep their taper resolved after the 320 m tower's export rounding.
    ribbon(g,[art(x-.014,.231,.006),art(x-.003,.23,.006)],
      [art(x-.105,-.054,.006),art(x-.003,-.054,.006)],ink);
    ribbon(g,[art(x+.014,.163,.006),art(x+.022,.169,.006)],
      [art(x+.014,-.033,.006),art(x+.125,-.034,.006)],n%2?m.coral:ink);
    return;
  }
  const a = (n%2?1:-1), d = n%3;
  for (let i=0;i<2;i++) {
    const x = i===0?-.116*a:.186*a, v=i===0?.057:.09-.06*d;
    const stem: Point = [x,v-.042];
    const start: Point = [.044*a,-.292];
    stripe(start,stem,-.006,0,.002,ink);
    for (let j=-2;j<=2;j++) {
      const theta = j*.65+.26*a;
      const tip: Point = [x+.102*Math.sin(theta),v+.158*Math.cos(theta)];
      const mid: Point = [x+.059*Math.sin(theta),v+.072*Math.cos(theta)];
      const c = .023*Math.cos(theta), b = .037*Math.sin(theta), z=.004+.0005*(j+2);
      const points = [art(x-.003,v-.038,z),art(mid[0]-c,mid[1]+b,z),art(tip[0]-.003,tip[1],z)];
      const other = [art(x+.003,v-.038,z),art(mid[0]+c,mid[1]-b,z),art(tip[0]+.003,tip[1],z)];
      ribbon(g,points,other,i===0?m.porcelain:n%2?m.coral:m.cream);
    }
  }
}

function screens(k: Sky) {
  const { g, m } = k;
  for (const [x,z,a] of [[1.277,19.481,Math.PI/2],[10.031,19.608,-1.183]]) {
    const f=localFace(x,z,a);
    panel(g,f,[3.631,.322,.696],[0,.162,0],m.plaster);
    panel(g,f,[3.432,.704,.21],[.054,1.524,0],m.plaster);
    for (const s of both) panel(g,f,[.347,.898,.211],[s*1.539,.753,0],m.plaster);
    // Pleated returns on one jamb follow the same steps as the cafe side.
    for (let j=0;j<4;j++) {
      panel(g,f,[.158,1.77-j*.139,.248+j*.11],[-1.535-j*.113,.899-j*.069,0],m.plaster);
    }
    for (let j=0;j<3;j++) picture(k,f,.122+(j-1)*.9,1.512,.137,.687,.434,j+(x>2?3:0));
    const back: Face = (u,y,d=0) => f(-u,y,-d);
    picture(k,back,-.719,1.535,.134,.815,.55,5);
    picture(k,back,.509,1.535,.134,.903,.581,4);
    panel(g,f,[2.853,.089,.36],[.162,.647,.228],m.tawny);
    panel(g,f,[3.061,.085,.49],[.089,.337,-.138],m.column);
  }
  const bench = localFace(.672,19.614,Math.PI/2);
  panel(g,bench,[2.941,.246,.541],[0,.194,0],m.joint);
  for (const j of [-1,0,1]) {
    panel(g,bench,[.947,.144,.608],[j*.972,.367,0],j===0?m.frame:m.grey);
  }
  for (const j of both) {
    const z=19.613+.568*j;
    g.box([.608,.036,.827],[-.014,.691,z],m.floor);
    for (const side of both) for (const s of both) {
      g.beam([-.014+s*.245,.007,z+side*.316],[-.014+s*.216,.683,z+side*.299],.019,m.silver);
    }
    chair(k,localFace(-.78,z,-Math.PI/2),.003,m.plaster,false);
  }

  // Tiered red print rack in the aisle, with individual folded catalogues.
  const stand=localFace(4.251,17.692,.071);
  for (const s of both) {
    panel(g,stand,[.077,1.167,.571],[s*.757,.599,0],m.coral);
    for (let j=0;j<3;j++) {
      const p=.313+.338*j, d=s*(.354-.077*j);
      panel(g,stand,[1.546,.045,.25],[0,p,d],m.coral);
      panel(g,stand,[1.435,.103,.022],[0,p+.054,d+s*.11],m.coral);
      for (let i=0;i<4;i++) {
        const mat=[m.porcelain,m.blue,m.tawny,m.cream][(i+j)%4];
        onFace(g,stand,new THREE.BoxGeometry(.229,.261,.026).rotateX(-.415*s)
          .translate((i-1.5)*.333,p+.153,d-.018*s),mat);
      }
    }
  }
}

function galleryFurniture(k: Sky) {
  const { g, m, pad } = k;
  for (const [x,z,a] of [[-7.521,-17.914,0],[8.671,-17.743,0],[-18.973,10.912,Math.PI/2],
    [19.672,-9.513,Math.PI/2]]) {
    const f=localFace(x,z,a);
    panel(g,f,[2.79,.227,.457],[0,.134,0],m.frame);
    pad(f,[1.476,.335],.247,.164,m.grey,6);
    planter(k,x+1.941*Math.cos(a),z+1.941*Math.sin(a),.92,.008);
  }
  for (const s of both) {
    const f=localFace(s*12.168,0,-s*Math.PI/2);
    for (const y of [0,ul]) for (let i=-1;i<=1;i++) {
      picture(k,f,i*2.415,y+1.601,.043,1.373,1.054,i+3+(y>0?1:0));
    }
    for (const x of [-8.008,7.922]) {
      const bench=localFace(x,s*13.006,0);
      panel(g,bench,[2.707,.265,.444],[0,ul+.167,0],m.joint);
      pad(bench,[1.412,.296],ul+.288,.163,m.grey,6);
    }
  }
  for (const x of [-12.941,12.941]) for (const z of [-11.161,11.161]) planter(k,x,z,.807,ul);
}

export function windowSeats(k: Sky) {
  lookout(k);
  screens(k);
  galleryFurniture(k);
  table(k,-7.318,22.815,.097,2,'flowers');
  table(k,-7.571,19.627,.393,3,'plain');
  table(k,-3.718,19.301,-.13,2,'latte');
  table(k,-.823,22.621,.039,2,'plain');
  table(k,1.869,22.871,-.163,2,'flowers');
  table(k,3.997,19.15,.018,2,'plain');
  table(k,5.867,20.163,.072,3,'latte');
  table(k,8.378,19.263,-.21,2,'flowers');
  table(k,12.205,20.905,.106,3,'plain');
  table(k,7.759,23.05,.017,2,'cake',true);
  table(k,12.817,23.437,.077,2,'flowers',true);
  table(k,23.72,12.96,Math.PI/2,2,'latte',true);
  table(k,23.127,7.78,Math.PI/2,2,'flowers');
  table(k,19.611,7.863,.195,3,'plain');
  for (const [x,z] of [[-9.455,20.053],[-2.495,22.714],[3.94,21.073],[9.528,22.455],
    [11.52,17.933],[14.343,23.748],[22.953,11.413],[20.536,11.996]]) {
    planter(k,x,z,.883);
  }
}
