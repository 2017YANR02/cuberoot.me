import * as THREE from 'three';
import { localFace, onFace, panel, wall, wordmark, type Face, type Plan } from './space-shanghai-block';
import type { CivicWorks } from './space-shanghai-civic';
import { archedBay, masonry } from './space-shanghai-masonry';
import { architecturalGlass } from './space-shanghai-glass';
import { fengheStore } from './space-shanghai-clock-store';
import { member } from './space-shanghai-walkway';

const dialY = 12.37;
const handDepth = 2.036;
const faceAt = (side: number) => localFace(0,0,-side*Math.PI/2);
const handId = /^Fenghe Road square dial ([0-3]) (hour|minute)$/;

// The eight hands are separate Blender meshes. Their vertices retain the
// full face placement and a 09:00 rest pose, also usable offline. Rotate
// about each axle in tower coordinates without accumulating time changes.
export function setFengheHands(obj: THREE.Object3D, time: number) {
  const match = handId.exec(obj.name);
  if (!match) return;
  const minute = match[2] === 'minute', side = Number(match[1]);
  const f = faceAt(side);
  const pivot = new THREE.Vector3(...f(0,dialY,handDepth));
  const axis = new THREE.Vector3(...f(0,0,1));
  const angle = minute ? -(time%60)*Math.PI/30 : -(time-540)*Math.PI/360;
  obj.quaternion.setFromAxisAngle(axis,angle);
  obj.position.copy(pivot).applyQuaternion(obj.quaternion).negate().add(pivot);
}

export function fengheTower(works: CivicWorks) {
  const { g, finish, surface } = works;
  fengheStore(works);
  const limestone = masonry(finish('ivory limestone',0xdfd5c7,.09,.66,.215));
  const copper = finish('copper panels',0x90644e,.54,.32,.298);
  const bronze = finish('bronze grille',0x694022,.46,.432,.086);
  const gold = finish('gilt edging',0xe6bd68,.63,.263,.431);
  const cobalt = finish('enamel roof',0x2b4774,.39,.342,.368);
  const ink = finish('midnight enamel',0x171c27,.22,.37);
  const blue = finish('blue cove',0x719ffd,.23,.291,1.78);
  const bulbs = finish('pearl lamps',0xffefa7,.16,.246,2.046);
  const face = finish('illuminated clock porcelain',0xffe7af,.12,.46,.675);
  const opal = finish('opal windows',0xffc896,.31,.328,.826);
  const glass = architecturalGlass(finish('mechanism glass',0x91adbd,.28,.23,.001));
  const circle = (r: number,h: number,d: number,m: THREE.Material) =>
    g.add(new THREE.CylinderGeometry(r,r,d,64),m,[0,h-d/2,0]);
  const plate = (w: number,h: number,d: number,m: THREE.Material,c=.13) => {
    const points: Plan = [[w,-w+c],[w,w-c],[w-c,w],[-w+c,w],[-w,w-c],[-w,-w+c],[-w+c,-w],[w-c,-w]];
    g.extrude({points},h-d,d,m);
  };
  circle(4.185,.187,.211,surface('pepper-brown-granite'));
  circle(4.04,.24,.055,blue);
  circle(3.967,.415,.177,limestone);
  plate(2.45,.714,.302,copper);
  plate(2.29,3.417,2.716,limestone);
  plate(2.646,3.54,.131,bronze);
  plate(2.724,3.596,.071,blue);
  plate(2.845,3.786,.19,copper,.194);
  plate(2.861,3.843,.062,gold,.213);
  plate(2.391,5.414,1.606,cobalt,.229);
  plate(2.801,5.526,.153,cobalt,.131);
  plate(2.844,5.61,.086,blue,.131);
  plate(1.86,6.32,.216,gold);
  plate(1.726,7.359,1.079,copper);
  plate(1.739,7.437,.091,bronze);
  plate(1.726,11.067,.308,copper);
  plate(1.861,11.195,.137,gold);
  plate(1.736,12.434,1.268,copper);
  plate(1.734,12.375,.107,blue);
  plate(1.733,12.482,.113,bronze);
  for (let k=0; k<56; k++) {
    const a = k*Math.PI/28;
    g.add(new THREE.CylinderGeometry(.047,.05,.021,7),bulbs,[3.73*Math.cos(a),.417,3.73*Math.sin(a)]);
  }
  const kit = { limestone, copper, bronze, gold, cobalt, ink, blue, bulbs, face, opal, glass };
  for (let side=0; side<4; side++) {
    const f = faceAt(side);
    archedBay(g,(u,y,d=0)=>f(u,y,2.451+d),{stone:limestone,glass:opal,frame:ink,trim:copper},
      1.674,.715,2.245,.105,.392,4,4);
    for (const s of [-1,1]) {
      panel(g,f,[.217,2.732,.293],[s*2.031,2.07,2.286],limestone);
      panel(g,f,[.168,.481,.189],[s*1.414,2.649,2.445],blue);
      for (const y of [2.38,2.91]) panel(g,f,[.261,.053,.238],[s*1.414,y,2.453],bronze);
      panel(g,f,[.254,1.706,.212],[s*1.733,4.58,2.457],gold);
    }
    panel(g,f,[1.784,1.416,.071],[0,4.633,2.413],ink);
    for (let j=-2; j<=2; j++) panel(g,f,[.048,1.385,.081],[j*.358,4.646,2.46],gold);
    for (let j=-1; j<=1; j++) panel(g,f,[1.761,.03,.061],[0,4.636+j*.339,2.46],blue);
    const foot = f(-2.85,5.62,2.85), top = f(-1.826,6.197,1.826);
    for (let i=0; i<9; i++) {
      const u = i/4-1;
      member(g,bronze,f(2.851*u,5.633,2.85),f(1.841*u,6.238,1.841),.059,.093);
    }
    member(g,gold,foot,top,.106);
    clockStage(works,f,side,kit);
  }
  // Concave, square copper hood. The horizontal courses contract more
  // quickly near the dials than under the armillary sphere.
  const square = (w: number): Plan => [[-w,-w],[w,-w],[w,w],[-w,w]];
  const hood = [[5.61,2.84],[6.234,1.814],[6.29,1.811],[12.47,1.721],[12.84,1.352],
    [13.28,1.136],[13.74,.944],[14.25,.787],[14.651,.695],[14.938,.683]];
  for (let i=1; i<hood.length; i++) {
    if (i===3) continue;
    const [a,r] = hood[i-1], [b,t] = hood[i];
    wall(g,square(r),a,b,i===1?cobalt:copper,square(t));
    if (i<4) continue;
    for (const u of [-1,1]) for (const v of [-1,1]) {
      member(g,gold,[r*u,a,r*v],[t*u,b,t*v],.062);
    }
  }
  plate(.723,14.994,.084,gold);
  plate(.677,15.19,.21,bronze);
  circle(.815,15.291,.108,gold);
  const centre = new THREE.Vector3(0,16.27,0);
  for (let i=0; i<4; i++) {
    const loop = new THREE.TorusGeometry(1.01,.034,6,36).rotateY(i*Math.PI/4);
    g.add(loop,bronze,centre.toArray());
  }
  for (const [y,r,tilt,m] of [[-.596,.841,0,bronze],[0,1.106,.286,bulbs],[.48,.915,-.091,copper]] as const) {
    g.add(new THREE.TorusGeometry(r,.049,6,40).rotateX(Math.PI/2).rotateZ(tilt),m,[0,16.27+y,0]);
  }
  g.beam([0,15.2,0],[0,17.965,0],.101,gold,.101,true);
  g.add(new THREE.OctahedronGeometry(.214).scale(1,1.59,1),bulbs,[0,17.66,0]);
}

type Kit = Record<'limestone'|'copper'|'bronze'|'gold'|'cobalt'|'ink'|'blue'|'bulbs'|'face'|'opal'|'glass',THREE.Material>;
function clockStage({g,finish,font}: CivicWorks, f: Face, side: number, kit: Kit) {
  const { copper,bronze,gold,cobalt,ink,blue,bulbs,face,opal,glass } = kit;
  // A glass gear bay with three overlapping open wheels and individual teeth.
  panel(g,f,[2.27,3.34,.106],[0,9.101,.91],opal);
  onFace(g,f,new THREE.PlaneGeometry(2.151,3.38).translate(0,9.104,1.622),glass);
  for (const [u,y,r,n] of [[-.265,8.268,.618,16],[.422,9.014,.382,11],[-.047,9.91,.572,15]]) {
    const z = 1.268 + .132*u;
    onFace(g,f,new THREE.TorusGeometry(r,.055,5,28).translate(u,y,z),bronze);
    for (let j=0; j<n; j++) {
      const a = j*Math.PI*2/n;
      const at = (l: number) => f(u+l*Math.sin(a),y+l*Math.cos(a),z);
      g.beam(at(r-.015),at(r+.108),.081,gold);
      if (j%3===0) g.beam(at(0),at(r),.045,bronze);
    }
  }
  for (let i=-2; i<=2; i++) panel(g,f,[.026,3.37,.042],[i*.433,9.11,1.67],bronze);
  for (const s of [-1,1]) {
    panel(g,f,[.637,4.508,.482],[s*1.386,8.544,1.482],copper);
    panel(g,f,[.152,4.448,.106],[s*1.299,8.546,1.751],gold);
    for (let j=0; j<17; j++) panel(g,f,[.656,.051,.168],[s*1.396,6.491+j*.251,1.726],bronze);
    for (let j=0; j<22; j++) panel(g,f,[.041,.071,.066],[s*1.136,6.474+j*.197,1.798],bulbs);
    panel(g,f,[.536,.363,.56],[s*1.421,10.754,1.553],bronze);
    panel(g,f,[.482,.105,.473],[s*1.437,10.859,1.677],blue);
  }
  for (const [r,y,z,m] of [[1.346,dialY,1.669,copper],[1.241,dialY,1.754,cobalt],[1.062,dialY,1.83,gold],[.975,dialY,1.901,face]] as const) {
    onFace(g,f,new THREE.CylinderGeometry(r,r,.104,48).rotateX(Math.PI/2).translate(0,y,z),m);
  }
  onFace(g,f,new THREE.TorusGeometry(1.131,.029,5,48).translate(0,dialY,1.832),blue);
  for (const s of [-1,1]) {
    panel(g,f,[.692,.083,.15],[s*1.538,12.334,1.815],blue);
    panel(g,f,[.667,.128,.254],[s*1.568,12.431,1.772],gold);
  }
  for (let tick=0; tick<60; tick++) {
    const a = tick*Math.PI/30;
    const at = (r: number) => f(r*Math.sin(a),dialY+r*Math.cos(a),1.967);
    g.beam(at(tick%5===0?.837:.892),at(.938),tick%5===0?.026:.014,ink);
    if (tick%5===0) {
      const n = String(tick===0?12:tick/5);
      wordmark(g,f,font,n,[.713*Math.sin(a),dialY+.713*Math.cos(a),1.963],.113*n.length,.159,ink,
        {depth:.017,weight:0,spacing:.057});
    }
  }
  for (const minute of [false,true]) {
    const m = finish('dial '+side+(minute?' minute':' hour'),0x1c1818,.17,.292);
    const z = handDepth+(minute?.021:-.021);
    const at = (r: number) => f(minute?0:-r,dialY+(minute?r:0),z);
    g.beam(at(-.195),at(minute?.824:.501),minute?.049:.083,m);
  }
  onFace(g,f,new THREE.CylinderGeometry(.079,.079,.148,14).rotateX(Math.PI/2).translate(0,dialY,handDepth),bronze);
}
