import * as THREE from 'three';
import { between, block, counterclockwise, front, length, offsetPoint, onFace, panel, planPoint, wall,
  type Face, type Plan } from './space-shanghai-block';
import { Members } from './space-shanghai-tower-members';
import { heritageFinish } from './space-bund-heritage-finish';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// 611106088 is the 24-storey eastern section of the joined 72 m slab in
// Hong Kong Beautiful Garden (OSM 1193997109). The west party wall follows
// 611106085. Only this section's original 22 corners are replaced.
// https://www.openstreetmap.org/way/611106088
// https://img7.jiwu.com/xiaoqupic/11/1389/1389007.jpg  garden and lower belt
// https://img7.jiwu.com/xiaoqupic/11/1389/1389021.jpg  twin crests, bay stacks
// https://img7.jiwu.com/xiaoqupic/11/1463/1463236.jpg  service facade
// Reconstruct the bay rhythm from estate photographs. The penthouse notch,
// roof pergola, window spacing and occupied flats are estimates.
type Site = ReturnType<typeof block>;
const floor = (i:number) => .226+2.858*i;
const signs = [-1,1] as const;

function palette({g,finish}:Site) {
  const surface = (name:string, colour:number, glow:number) =>
    new Members(g,finish(name,colour,.034,.74,glow));
  const pane = (name:string, colour:number, glow:number) =>
    new Members(g,heritageFinish(finish(name,colour,.265,.279,glow),'window'));
  const m = {
    coral: surface('coral base',0xbe796a,.03),
    pink: surface('rose render',0xd3a497,.045),
    blue: surface('blue grey belt',0x526e79,.033),
    stone: surface('cream crown',0xe6dbca,.105),
    lip: surface('pale ledges',0xf5eadb,.093),
    recess: surface('loggia shadows',0x413b3d,.018),
    metal: new Members(g,finish('aluminium frames',0x7b7672,.44,.37,.029)),
    dark: pane('green glass',0x375760,.02),
    lamp: pane('apartment curtains',0x706968,1.73),
    cool: new Members(g,finish('cool apartments',0x82999e,.24,.31,.89)),
  };
  return m;
}
type Paint = ReturnType<typeof palette>;

function windows(site:Site, m:Paint, faces:Face[]) {
  const {g} = site;
  const tile = (k:number) => k<5 ? m.coral : k<8 || k>=18 && k<21 ? m.blue : k>=21 ? m.stone : m.pink;
  // A whole room shares the same curtain colour, including angled glass.
  function glass(id:number,k:number) {
    const noise = Math.sin(59.037*(id+3)+4.035*k+1.724*id*k)*15635.17;
    const room = noise-Math.floor(noise);
    return room<.56 ? m.dark : room<.878 ? m.lamp : m.cool;
  }
  const sheet = (mat:Members,f:Face,l:number,r:number,a:number,b:number,d:number) =>
    mat.quad(f(l,b,d),f(l,a,d),f(r,a,d),f(r,b,d),0,1,1,0);
  const belt = (mat:Members,f:Face,line:Plan,y:number,h:number) => {
    for (let i=1; i<line.length; i++) {
      const [x,a] = line[i-1], [u,b] = line[i];
      mat.quad(f(x,y+h,a),f(x,y,a),f(u,y,b),f(u,y+h,b),0,1,1,0);
    }
  };
  // Fold the frame back into each pane. A single face tangent to the
  // glass can disappear when coalesced with the surrounding city mesh.
  function mullion(f:Face,x:number,y:number,h:number,d:number) {
    belt(m.metal,f,[[x-.045,d-.038],[x-.045,d+.054],[x+.045,d+.054],[x+.045,d-.038]],y,h);
  }
  // Jamb returns expose depth even where a single pane is subpixel from
  // the river. Window planes end in the reveals rather than in open air.
  function light(f:Face,x:number,y:number,w:number,h:number,mat:Members,depth=.146) {
    const a = x-w/2, b = x+w/2;
    belt(m.recess,f,[[a,-.035],[a,depth]],y,h);
    belt(m.recess,f,[[b,depth],[b,-.035]],y,h);
    sheet(mat,f,a,b,y,y+h,depth);
    m.recess.quad(f(b,y,-.026),f(b,y,depth),f(a,y,depth),f(a,y,-.026));
    m.stone.quad(f(a,y+h,-.026),f(a,y+h,depth),f(b,y+h,depth),f(b,y+h,-.026));
    if (w>2.5) mullion(f,x,y,h,depth);
  }
  function oriel(f:Face,x:number,k:number,w:number,id:number) {
    const y = floor(k)+.631, a = x-w/2, b = x+w/2;
    const mat = glass(id,k), depth = .728;
    const outline:Plan = [[a,-.035],[a,depth],[b,depth],[b,-.035]];
    belt(mat,f,outline,y,2.013);
    panel(g,f,[w+.238,.194,.929],[x,y-.068,.368],m.lip.material);
    m.stone.quad(f(a,y+2.013,-.036),f(a,y+2.013,depth),f(b,y+2.013,depth),f(b,y+2.013,-.036));
    mullion(f,x,y,2.013,depth);
  }

  function loggia(f:Face,x:number,w:number,k:number,id:number) {
    const y = floor(k), a = x-w/2, b = x+w/2;
    const outer:Plan = [[a,-.061],[a,.925],[a+.87,1.557],[b-.87,1.557],[b,.925],[b,-.061]];
    const inner:Plan = [[a+.117,-.053],[a+.117,.858],[a+.94,1.431],[b-.94,1.431],[b-.117,.858],[b-.117,-.053]];
    g.extrude({points:outer.map(([u,d])=>planPoint(f,u,d))},y,.218,m.lip.material);
    const open = (id*3+k*5+k*k)%17<6;
    const mat = glass(id,k);
    if (open) {
      // The top edge and inside face are visible from above the court.
      const back:Plan = [[b-.27,-.053],[b-.27,.773],[b-1,1.294],[a+1,1.294],[a+.27,.773],[a+.27,-.053]];
      g.extrude({points:[...inner,...back].map(([u,d])=>planPoint(f,u,d))},y+.19,.867,tile(k).material);
      light(f,x,y+.219,w-.51,2.46,mat,.064);
      m.metal.chain(inner.map(([u,d])=>f(u,y+1.061,d)),.079);
    } else {
      belt(tile(k),f,inner,y+.19,.867);
      belt(mat,f,inner,y+1.057,1.811);
      mullion(f,x,y+1.05,1.802,1.431);
    }
  }

  for (let k=0; k<24; k++) {
    const y = floor(k);
    const small = (edge:number,x:number,w:number,id:number,h=1.646) =>
      light(faces[edge],x,y+.849,w,h,glass(id,k));
    // South elevation, from the shared west wall towards Yuezhou Road.
    // The recessed central strip terminates two floors below the pergola.
    if (k<22) {
      for (const [x,id] of [[1.776,1],[5.121,2]]) oriel(faces[1],x,k,2.394,id);
      small(1,9.614,4.952,3);
    }
    if (k) {
      loggia(faces[1],14.933,4.898,k,4);
      loggia(faces[7],2.903,5.437,k,11);
      loggia(faces[9],5.767,4.972,k,13);
    } else {
      small(1,14.933,3.518,4);
      small(7,2.903,3.716,11);
      small(9,5.767,3.482,13);
    }
    if (k<22) {
      oriel(faces[1],19.674,k,2.602,5);
      oriel(faces[5],4.281,k,2.651,9);
    }
    if (k) {
      small(3,1.376,1.339,6);
      small(3,6.809,1.388,7);
    }
    small(5,.901,1.171,8);
    small(5,7.218,1.085,10);
    small(9,1.598,1.978,12);
    // Narrow windows, lift lobbies and paired service lights on the
    // return facades. Leave the edge abutting the next building blank.
    oriel(faces[10],1.967,k,2.37,14);
    small(10,6.106,1.181,15);
    small(13,2.941,3.278,16);
    small(14,3.928,1.162,17);
    for (const edge of [15,19]) {
      if (edge===19 && k>=22) continue;
      const seed = edge===15 ? 18 : 24;
      small(edge,1.953,2.236,seed);
      small(edge,5.44,1.302,seed+1);
      oriel(faces[edge],9.113,k,2.708,seed+2);
    }
    small(17,3.016,4.026,21);
    small(17,7.602,1.587,22);
    small(17,12.057,4.046,23);
    if (k<22) {
      small(20,2.711,1.142,27);
      small(21,2.207,1.449,28);
    }
    if (k%3!==1) for (const [index,x] of [[1,3.491],[15,3.876],[19,4.004]]) {
      if (k>=22 && index!==15) continue;
      panel(g,faces[index],[.856,.493,.54],[x,y+.433,.197],m.stone.material);
      panel(g,faces[index],[.619,.359,.092],[x,y+.425,.459],m.metal.material);
    }
  }

  // Cap all three projecting stacks before the taller curved crowns.
  for (const [i,x,w] of [[1,14.933,4.898],[7,2.903,5.437],[9,5.767,4.972]]) {
    const a=x-w/2, b=x+w/2;
    const slab:Plan = [[a,-.088],[a,.97],[a+.869,1.589],[b-.869,1.589],[b,.97],[b,-.088]];
    g.extrude({points:slab.map(([u,d])=>planPoint(faces[i],u,d))},floor(24)-.046,.298,m.stone.material);
  }
  const shaft = faces[3];
  panel(g,shaft,[2.945,61.724,.189],[4.082,33.882,.04],m.recess.material);
  for (const x of [2.643,4.094,5.559]) panel(g,shaft,[.207,62.401,.481],[x,34.025,.118],m.pink.material);
  for (let k=1; k<22; k++) {
    panel(g,shaft,[3.106,.518,.338],[4.084,floor(k)+.405,.093],tile(k).material);
    for (const x of [3.377,4.831]) {
      sheet(glass(x,k),shaft,x-.634,x+.634,floor(k)+.581,floor(k)+2.743,.177);
    }
  }
  for (const [edge,at] of [[1,19.674],[5,4.281]]) {
    for (const s of signs) panel(g,faces[edge],[.172,62.606,.353],[at+s*1.565,31.842,.139],m.stone.material);
  }
}

function crown(site:Site,m:Paint,face:Face,x:number) {
  const {g} = site;
  // A double-height green pane, shallow arched cap and small centre boss.
  const shape = new THREE.Shape();
  shape.moveTo(x-2.062,62.986);
  shape.lineTo(x+2.062,62.986);
  shape.lineTo(x+2.062,71.224);
  shape.lineTo(x+1.61,71.224);
  shape.quadraticCurveTo(x,72.55,x-1.61,71.224);
  shape.lineTo(x-2.062,71.224);
  const arch = new THREE.ExtrudeGeometry(shape,{depth:2.671,bevelEnabled:false,curveSegments:8});
  onFace(g,face,arch.translate(0,0,-1.608),m.stone.material);
  panel(g,face,[2.696,5.934,.314],[x,67.03,.991],m.recess.material);
  for (const s of signs) {
    panel(g,face,[1.206,5.673,.097],[x+s*.638,67.023,1.127],m.dark.material);
  }
  for (const h of [66.948,67.597,68.206]) {
    panel(g,face,[2.658,.091,.178],[x,h,1.162],m.metal.material);
  }
  panel(g,face,[4.224,.238,1.491],[x,63.079,.638],m.lip.material);
  const arc = Array.from({length:11},(_,j)=>{
    const t = j/10;
    return face(x+(t-.5)*3.248,71.262+2.642*t*(1-t),1.062);
  });
  m.lip.chain(arc,.141);
  for (const s of signs) panel(g,face,[.552,.147,.391],[x+s*1.839,71.264,.966],m.lip.material);
  g.add(new THREE.CylinderGeometry(.172,.172,.105,10).rotateX(Math.PI/2)
    .rotateY(-Math.atan2(face(1,0)[2]-face(0,0)[2],face(1,0)[0]-face(0,0)[0])),
    m.metal.material,face(x,70.964,1.076));
}

function rooftop(site:Site, m:Paint, faces:Face[]) {
  const {g} = site, f = faces[1];
  crown(site,m,f,19.674);
  crown(site,m,faces[5],4.281);
  // The cream roof trellis sails over the lowered west terrace. The curve
  // is visible above the two apartment blocks to the south.
  const arc = (x:number) => 70.142-.887*Math.sin((x-.6)*Math.PI/12.8);
  for (const d of [-.834,-5.771]) {
    const pts = Array.from({length:11},(_,j)=>{
      const x = .541+j*1.381;
      return f(x,arc(x),d);
    });
    m.stone.chain(pts,.628,4,false,.547);
    for (const x of [1.098,12.991]) {
      panel(g,f,[.636,arc(x)-62.916,.649],[x,(arc(x)+62.916)/2,d],m.stone.material);
    }
  }
  for (let j=0; j<10; j++) {
    const x = .946+j*1.396;
    panel(g,f,[.273,.328,5.268],[x,arc(x)-.006,-3.302],m.lip.material);
  }
  // Connect the two crowns with the raised cap above the stair slot.
  panel(g,faces[3],[12.034,.361,4.435],[4.171,69.538,-2.123],m.stone.material);
  for (const x of [.65,7.532]) panel(g,faces[3],[.505,.993,3.85],[x,69.074,-2.087],m.stone.material);
  for (const [i,x,y] of [[19,6.504,floor(22)],[15,5.79,floor(24)]]) {
    const back = faces[i];
    panel(g,back,[5.683,2.312,4.613],[x,y+1.107,-3.83],m.stone.material);
    panel(g,back,[5.997,.23,4.965],[x,y+2.262,-3.832],m.lip.material);
    panel(g,back,[3.945,1.09,.126],[x,y+1.304,-1.493],m.recess.material);
    for (let j=0; j<5; j++) panel(g,back,[4.013,.076,.18],[x,y+.853+j*.211,-1.443],m.metal.material);
  }
  const shaft = faces[17], base = floor(24);
  panel(g,shaft,[7.932,1.892,4.024],[7.564,base+.896,-4.447],m.stone.material);
  panel(g,shaft,[8.317,.248,4.371],[7.564,base+1.891,-4.447],m.lip.material);
  for (const s of signs) {
    const d = -4.447+s*2.027;
    panel(g,shaft,[6.827,1.197,.142],[7.564,base+.922,d],m.recess.material);
    for (let j=0; j<5; j++) panel(g,shaft,[6.964,.073,.177],[7.564,base+.48+j*.211,d+.059*s],m.metal.material);
  }
}

// The two accessible roof heights meet at one continuous step. Avoid
// duplicating full horizontal caps where the render changes colour.
function shell(site:Site, m:Paint, p:Plan) {
  const {g} = site;
  const top:Plan = [between(p[1],p[2],.565),...p.slice(2,19)];
  const terrace:Plan = [p[0],p[1],top[0],...p.slice(18)];
  const offset = (points:Plan,d:number) => {
    const ring = [points[points.length-1],...points,points[0]];
    return points.map((_,i)=>offsetPoint(ring,i+1,d));
  };
  // Full surveyed base, extending 78 mm below the city plane.
  g.extrude({points:p},-.43,floor(0)+.43,m.recess.material);
  for (const [a,b,batch] of [[0,5,m.coral],[5,8,m.blue],[8,18,m.pink],
    [18,21,m.blue],[21,22,m.stone],[22,24,m.stone]] as const) {
    const deck = b===22 || b===24;
    wall(g,counterclockwise(a===22 ? top : p),floor(a),floor(b)-(deck ? .183 : 0),batch.material);
  }
  const projecting = offset(p,.216);
  projecting[0] = p[0];
  projecting[1] = p[1];
  for (const k of [5,8,18,21]) g.extrude({points:projecting},floor(k)-.127,.242,m.stone.material);
  for (const [k,slab,rim] of [[22,p,terrace],[24,top,top]] as const) {
    g.extrude({points:slab},floor(k)-.183,.183,m.metal.material);
    g.extrude({points:offset(rim,-.048),holes:[offset(rim,-.382)]},floor(k)-.038,.512,m.stone.material);
  }
}

function entrance(site:Site, m:Paint, f:Face) {
  const {g} = site;
  panel(g,f,[5.282,.48,1.667],[4.113,-.19,.746],m.metal.material);
  panel(g,f,[5.576,.319,.678],[4.113,-.258,1.812],m.stone.material);
  panel(g,f,[5.852,.176,.516],[4.113,-.324,2.38],m.metal.material);
  panel(g,f,[4.219,2.796,.189],[4.11,1.436,.076],m.recess.material);
  for (const s of signs) {
    panel(g,f,[1.797,2.611,.131],[4.11+s*.951,1.423,.161],m.lamp.material);
    panel(g,f,[.286,2.988,.332],[4.11+s*2.184,1.521,1.284],m.stone.material);
  }
  panel(g,f,[4.964,.274,2.254],[4.104,2.978,.954],m.blue.material);
  panel(g,f,[3.822,.063,.352],[4.12,2.823,1.152],m.lamp.material);
}

export const bankL08: ShanghaiSite = {
  key: 'bankL08',
  ways: [611106088],
  build(lots,material) {
    const site = block('Hong Kong Beautiful Garden east slab',[-584,-701],lots,material);
    const p = site.outline(611106088), m = palette(site);
    const faces = p.map((a,i):Face=>{
      const b = p[(i+1)%p.length], f = front(b,a), half = length(a,b)/2;
      return (x,y,d=0)=>f(x-half,y,d);
    });
    shell(site,m,p);
    windows(site,m,faces);
    rooftop(site,m,faces);
    entrance(site,m,faces[3]);
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  },
};
