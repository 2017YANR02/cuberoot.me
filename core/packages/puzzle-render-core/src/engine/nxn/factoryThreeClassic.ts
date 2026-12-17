import { ShapeUtils, Vector2, Vector3 } from 'three';
import type { FactoryHardware } from '../turnFeel';
import { faceOutline } from './faceOutline';
import { F } from './factoryThreeCore';
import type { HardwareMold } from './hardwareMold';
import { block, circle, coil, cornerAxis, crossBlade, edgeAxis, facePoles, loft, sheet } from './smartCore';
import { axes, LATCH, type Mold, turn, X, Y, Z } from './speedMold';

// Type A and Type E predate the magnetic mechanisms. Profiles are estimates in
// the 56 mm coordinate system, from the Type A comparison, Maru's Alpha V
// teardown and the contemporary Speedsolving Type E photos and descriptions.
const tau = 2 * Math.PI;
const cupRim = 9.11;
const zero = new Vector2();
type Point = [number, number];

function features({ id, edition }: FactoryHardware) {
  const typeE = id === '333-diansheng-type-e';
  const mini = id === '333-alpha-mini' && edition === '52';
  const cup = id === '333-alpha-i' || id === '333-alpha-ii' || typeE || mini;
  const open = id === '333-alpha-v' || id === '333-alpha-haiyan' || id === '333-alpha-mo-i'
    || id === '333-alpha-mini' || (typeE && edition === '333');
  const rail = id === '333-alpha-ii' ? .79 : id === '333-alpha-iii' ? .52 : id === '333-alpha-mini' ? .44 : 0;
  const memory = id === '333-alpha-haiyan' && edition === 'memory';
  const haiyan = id === '333-alpha-haiyan' && edition === 'original';
  const deep = id === '333-alpha-iii' || id.startsWith('333-alpha-feng-');
  const weight = id === '333-alpha-feng-v';
  return { typeE, cup, open, rail, deep, weight, memory, mini, haiyan, narrow: id === '333-alpha-cc' || typeE };
}

/** Prisms can have a concave silhouette and a small, real bevel. */
function prism(m: Mold, points: Point[], u: Vector3, v: Vector3, n: Vector3,
               lo: number, hi: number, bevel = .12, surface: number = F.shell) {
  const outline = points.map(([x, y]) => new Vector2(x, y));
  if (ShapeUtils.isClockWise(outline)) outline.reverse();
  const normals = outline.map((p, i) => {
    const t = outline[(i + 1) % outline.length].clone().sub(p).normalize();
    return u.clone().multiplyScalar(t.y).addScaledVector(v, -t.x);
  });
  const ends = outline.map((p, i) => {
    const side = normals[i].clone().add(normals[(i - 1 + outline.length) % outline.length]).normalize();
    const point = u.clone().multiplyScalar(p.x).addScaledVector(v, p.y);
    return { point, inset: point.clone().addScaledVector(side, -bevel / Math.max(.42, side.dot(normals[i]))) };
  });
  const face = (z: number, sign: number) => ends.map(({ inset }) =>
    m.vertex(inset.clone().addScaledVector(n, z), n.clone().multiplyScalar(sign), surface, .7));
  const a = face(lo, -1), b = face(hi, 1);
  for (const [i,j,k] of ShapeUtils.triangulateShape(outline, [])) {
    m.triangle(a[i], a[j], a[k]);
    m.triangle(b[i], b[j], b[k]);
  }
  normals.forEach((normal, j) => {
    const pts = [ends[j], ends[(j + 1) % ends.length]];
    function band(z: number, inset: boolean, tilt: number) {
      const norm = normal.clone().addScaledVector(n, tilt).normalize();
      return pts.map(p => m.vertex((inset ? p.inset : p.point).clone().addScaledVector(n, z), norm, surface, .72));
    }
    const strip = (row: number[], next: number[]) => {
      m.triangle(row[0], row[1], next[1]);
      m.triangle(row[0], next[1], next[0]);
    };
    strip(band(lo, true, -1), band(lo + bevel, false, -.48));
    strip(band(lo + bevel, false, 0), band(hi - bevel, false, 0));
    strip(band(hi - bevel, false, .48), band(hi, true, 1));
  });
}

function hub(m: Mold, small: boolean, plainArms: boolean) {
  const r = small ? 2.54 : 2.87;
  for (const axis of facePoles) {
    if (plainArms) {
      // Smooth cylindrical arms, without the gussets on the early Alpha.
      turn(m,axis,F.shaft,[[0,3.18],[3.06,3.18],[3.36,3.1],[8.97,3.1],
        [9.21,3.05],[9.32,2.93],[9.32,1.51],[9.13,1.33],[8.82,1.07],[3.98,1.07],[3.98,0]],36);
      continue;
    }
    // The screw taps directly into the thick plastic arm. The socket wall
    // continues down inside the arm and is visible when the screw is out.
    turn(m, axis, F.shaft, [[0,3.34],[3.45,3.34],[5.07,r],[9.09,r],
      [9.34,r-.18],[9.34,1.23],[9.16,1.02],[4.1,1.02],[4.1,0]], 32);
    const normal = new Vector3(axis.y, axis.z, axis.x);
    const across = normal.clone().cross(axis);
    for (const sign of [-1,1]) {
      const p = axis.clone().multiplyScalar(4.05).addScaledVector(across, sign * 2.87);
      block(m,F.shaft,p,normal,axis,4.68,1.29,.88);
    }
  }
}

function screw(m: Mold, slender: boolean, haiyan: boolean) {
  // The head in Haiyan kit view 4 nearly fills its seat and lies flush.
  // Keep the washer and threaded shank in their original positions.
  const r = haiyan ? 3.04 : slender ? 2.16 : 2.59;
  const zFace = haiyan ? 23.77 : 24.51;
  const faceR = haiyan ? r-.16 : r-.55;
  turn(m,Z,F.driver,[[5.63,0],[5.74,.72],[6.23,.93],[22.81,.93],[22.93,1.23],
    [23.1,1.23],[23.1,r-.12],[23.25,r],[zFace-(haiyan ? .26 : .65),r],
    [zFace-(haiyan ? .08 : .2),r-(haiyan ? .05 : .24)],[zFace,faceR]],36);
  let prev: number[] = [];
  for (let i = 0; i <= 224; i++) {
    const a = tau * i / 16;
    const line = [[.928,-.19],[1.14,-.023],[1.14,.023],[.928,.19]].map(([radius,h]) => {
      const normal = new Vector3(Math.cos(a), Math.sin(a), h*10).normalize();
      return m.vertex(new Vector3(radius*Math.cos(a),radius*Math.sin(a),6.23+i*.025+h), normal, F.driver, .75);
    });
    if (i) m.link(prev,line,[false,false,false,true]);
    prev = line;
  }
  // A cruciform recess cut through the head, with tapered flanks.
  const width = haiyan ? .49 : .33, span = haiyan ? 2.24 : 1.51;
  const cross = Array.from({length:4}, (_,j) => [[-width,span],[width,span],[width,width]]
    .map(([x,y]) => new Vector2(x,y).rotateAround(zero,-j*tau/4))).flat();
  const small = cross.map(p=>p.clone().multiplyScalar(.64));
  const at = (z: number) => (p: Vector2) => new Vector3(p.x,p.y,z);
  const recess=zFace-(haiyan ? .55 : .74);
  sheet(m,F.driver,circle(zero,faceR,36),[cross],at(zFace),Z,.92);
  sheet(m,F.key,small,[],at(recess),Z,.55);
  cross.forEach((p,j)=>{
    const k = (j+1)%cross.length, q=cross[k];
    const n = new Vector3(q.y-p.y,p.x-q.x,.27).normalize();
    const a=m.vertex(at(zFace)(p),n,F.key,.8), b=m.vertex(at(zFace)(q),n,F.key,.8);
    const c=m.vertex(at(recess)(small[j]),n,F.key,.51), d=m.vertex(at(recess)(small[k]),n,F.key,.51);
    m.triangle(a,b,c); m.triangle(b,d,c);
  });
}

/** Four openings and the rectangular ribs seen through a bare Memory
 * centre. Gabriel Fernandes' 2010 photo set shows the yellow spider
 * through these slots, well outside the circular spring cup. */
function memoryWindows(m: Mold) {
  const slots: Vector2[][] = [];
  for (let i = 0; i < 4; i++) {
    const angle = i * tau / 4;
    const slot: Vector2[] = [];
    for (let j = 0; j < 4; j++) {
      const sx = j === 0 || j === 3 ? 1 : -1, sy = j < 2 ? 1 : -1;
      for (let k = 0; k <= 4; k++) {
        const a = (j + k / 4) * tau / 4;
        slot.push(new Vector2(6.39 + .71 * sx + .31 * Math.cos(a),
          2.96 * sy + .31 * Math.sin(a)).rotateAround(zero, angle));
      }
    }
    slots.push(slot);
    const wall = (z: number) => slot.map(p => m.vertex(new Vector3(p.x, p.y, z),
      new Vector3(6.39 * Math.cos(angle) - p.x, 6.39 * Math.sin(angle) - p.y, 0).normalize(),
      F.shell, .58));
    m.link(wall(17.12), wall(18.27));
  }
  return slots;
}

function cupElbow(tangent: number, radius: number, wall: number) {
  const arc: Point[]=[];
  for(const outer of [true,false]) for(let j=0;j<=8;j++){
    const t=(outer ? j : 8-j)*tau/32, r=outer ? radius : radius-wall;
    arc.push([tangent+r*Math.cos(t),tangent+r*Math.sin(t)]);
  }
  return arc;
}

// Cubezz 4221, kit views 2, 4 and 5. The window is about 70 pixels
// wide across a 120-pixel cup. The rear shelf joins the central spring
// pocket to the four corners. Its scallops are estimated from view 4.
function haiyanCenter(m: Mold) {
  turn(m,Z,F.shell,[[9.52,1.35],[9.52,2.63],[9.69,2.8],[14.03,2.8],
    [15.38,3.84],[16.28,4.09],[17.42,4.09],[18.45,3.89],[23.36,3.82],
    [23.65,3.68],[23.72,3.55],[23.72,3.27],[23.57,3.16],[17.13,3.16],
    [17.13,1.36],[9.52,1.35]],40);
  const tangent = 7.32, thickness = 1.1, radius = 1.76;
  const sill: Point[] = [[-tangent,16.63],[-5.66,16.63],[-5.35,16.96],[-5.35,20.02]];
  for (let i=1;i<=7;i++) {
    const a=i*tau/28;
    sill.push([-3.13-2.22*Math.cos(a),20.02+2.22*Math.sin(a)]);
  }
  const side: Point[] = [...sill,...sill.slice().reverse().map(([x,z]):Point=>[-x,z]),
    [tangent,26.69],[-tangent,26.69]];
  const shelf = (z:number, inset:number, inner=false) => Array.from({length:64},(_,j)=>{
    const a=j*tau/64, x=Math.cos(a), y=Math.sin(a);
    const cut=Math.max(0,1-1.66*Math.sin(2*a)**2);
    const r=inner?3.79:8.14/Math.max(Math.abs(x),Math.abs(y)) - cut*1.1 - inset;
    return new Vector3(r*x,r*y,z);
  });
  loft(m,F.shell,[shelf(16.58,0,true),shelf(16.58,.19),shelf(16.74,0),
    shelf(17.42,0),shelf(17.58,.19),shelf(17.58,0,true)],.52);
  for(let i=0;i<4;i++){
    const a=i*tau/4;
    const u=new Vector3(Math.cos(a),Math.sin(a),0), v=new Vector3(-u.y,u.x,0);
    prism(m,side,v,Z,u,tangent+radius-thickness,tangent+radius,.045);
    prism(m,cupElbow(tangent,radius,thickness),u,v,Z,16.63,26.69,.041);
    // The shallow ribs are visible on the exposed back of the upper cup.
    for (const offset of [-5.16,-3.18,-1.12,1.12,3.18,5.16]) {
      const end = Math.abs(offset)>4 ? 7.93 : Math.abs(offset)>2 ? 7.67 : 7.11;
      prism(m,[[end-1.87,16.63],[end-1.67,16.43],[end-.21,16.37],[end,16.55],[end,16.84],[end-1.87,16.84]],
        u,Z,v,offset-.13,offset+.13,.039);
    }
  }
}

function center(m: Mold, hw: FactoryHardware) {
  const { deep, narrow, haiyan, mini } = features(hw);
  if (haiyan) haiyanCenter(m);
  else squareCenter(m,hw);
  const washer = (surface:number, z:number, r:number) =>
    turn(m,Z,surface,[[z,1.18],[z,r-.08],[z+.07,r],[z+.29,r],[z+.35,r-.08],
      [z+.35,1.18],[z+.3,1.13],[z+.05,1.13],[z,1.18]],36);
  washer(F.bottom,17.16,haiyan ? 2.97 : deep ? 3.57 : 3.94);
  washer(F.top,22.75,2.98);
  // The 52 mm Type A uses a conical spring. Taper is estimated to fit
  // between the lower washer and screw head. The 46 mm version is straight.
  coil(m, F.wire, 17.72, 22.54, mini ? 3.22 : 2.44, .201, narrow ? 5.84 : 6.91, mini ? 1.78 : 2.44);
  screw(m,hw.id==='333-alpha-i'||deep,haiyan);
}

function squareCenter(m: Mold, hw: FactoryHardware) {
  const { deep, narrow, memory, open, cup } = features(hw);
  const chamber = deep ? 3.75 : 4.12;
  const post = deep ? 4.42 : 4.93;
  // On the broad T-foot models the skirt flares above the two end
  // contacts. Keep a cylindrical neck up to the end of their travel,
  // with the original full-width shoulder supporting the spring seat.
  const neck = deep ? 3.61 : open && !cup ? 4.02 : post;
  const shoulder: Point[] = neck < post ? [[13.23,neck],[13.68,neck+.08],[15.14,post-.09]] : [];
  turn(m,Z,F.shell,[[9.55,1.43],[9.55,neck-.25],[9.81,neck],...shoulder,[15.4,post],
    [15.76,post+.42],[17,post+.42],[17,chamber],[17.14,1.4],[9.55,1.43]],36);
  // Removable square lid sits over a hollow square cup. The spring pocket
  // opens through a smaller circular hole in its floor.
  turn(m,Z,F.shell,[[15.8,chamber+.99],[15.8,chamber+.34],[16.11,chamber],[18.3,chamber],
    [18.32,chamber+.7]],36);
  const rim = cupRim, wall = narrow ? 1.08 : 1.36, aperture = rim-wall;
  const slots = memory ? memoryWindows(m) : [];
  const cc = hw.id === '333-alpha-cc';
  const radius = cc ? Math.max(wall+.38,faceOutline(3,hw).center) : 0;
  const tangent = rim-radius;
  const arc = cc ? cupElbow(tangent,radius,wall) : [];
  const outline: Vector2[] = [];
  for (let j=0; j<4; j++) {
    // The lower wall and shelf end together at the narrow slot on the CC.
    const side = cc ? [[rim,-1.62],[6.4,-1.54],[6.4,1.54],[rim,1.62],...arc.slice(0,9)] : [[rim,rim]];
    for (const [x,y] of side) outline.push(new Vector2(x,y).rotateAround(zero,j*tau/4));
    if (cc) {
      const u=X.clone().applyAxisAngle(Z,j*tau/4), v=Y.clone().applyAxisAngle(Z,j*tau/4);
      prism(m,arc,u,v,Z,17.12,26.72,.047);
      const throat: Point[]=[[rim,-1.62],[6.4,-1.54],[6.4,1.54],[rim,1.62]];
      const band=(z:number)=>throat.map(([x,y],k)=>m.vertex(u.clone().multiplyScalar(x)
        .addScaledVector(v,y).setZ(z),k===1||k===2 ? u : v.clone().multiplyScalar(-Math.sign(y)),F.shell,.54));
      m.link(band(17.12),band(18.27),[false,false,false,true]);
    }
  }
  for (const side of [-1,1]) {
    const z = side < 0 ? 17.12 : 18.27;
    sheet(m,side > 0 ? F.well : F.shell,outline,[circle(zero,chamber,36), ...slots],p=>new Vector3(p.x,p.y,z),Z.clone().multiplyScalar(side));
    for (const [u,v] of [[X,Y],[Y,X]]) {
      const d = u.clone().multiplyScalar(side);
      const length = cc ? tangent : u===X ? rim : aperture;
      if (cc) {
        prism(m,[[-length,17.12],[-1.62,17.12],[-1.5,21.12],[-1.33,21.3],
          [1.33,21.3],[1.5,21.12],[1.62,17.12],[length,17.12],[length,26.72],[-length,26.72]],
          v,Z,d,aperture,rim,.084);
      } else if (hw.id === '333-alpha-mini') {
        // Cubezz 4160 and 4270 both have four notches. Depth in the
        // 46 mm cup is inferred from the exposed 52 mm centre.
        prism(m,[[-length,17.12],[length,17.12],[length,26.72],[2.13,26.72],
          [2.03,26.54],[2.03,25.31],[1.81,25.12],[-1.81,25.12],
          [-2.03,25.31],[-2.03,26.54],[-2.13,26.72],[-length,26.72]],
          v,Z,d,aperture,rim,.071);
      } else {
        prism(m,[[aperture,17.12],[rim,17.12],[rim,26.72],[aperture+.22,26.72],
          [aperture,26.48]],d,Z,v,-length,length,.09);
      }
      // Each inside corner supports one of the lid tabs.
      const rib = d.multiplyScalar(aperture-.39).addScaledVector(v,side*((cc ? tangent : aperture)-1.05)).setZ(21.85);
      block(m,F.shell,rib,Z,v,2.12,.81,7.14);
    }
  }
}

// The three inner edges are rounded equally. A spherical cut at their
// intersection leaves room for the square tip and its diagonal neck.
function cornerHousing(m: Mold, radius: number, relief: number) {
  const lo = 9.55, hi = 26.755;
  const post = new Vector3().setScalar(lo+radius), crown = new Vector3().setScalar(hi-.42);
  const grid = [lo,lo+radius*.28,lo+radius*.58,lo+radius,12.8,14.1,15.6,17.45,21,
    hi-.42,hi-.21,hi];
  for(const [i,axis] of axes.entries()) for(const level of [lo,hi]) {
    let previous:number[]=[];
    for(const x of grid){
      const row=grid.map(y=>{
        const q=axis.clone().multiplyScalar(level).addScaledVector(axes[(i+1)%3],x)
          .addScaledVector(axes[(i+2)%3],y);
        const contact=q.clone().clamp(post,crown);
        const n=q.sub(contact);
        const scale=axes.map((_,j)=>contact.getComponent(j)===hi-.42?.42:radius);
        const radii=new Vector3(...scale);
        n.divide(radii).normalize();
        contact.add(n.clone().multiply(radii));
        if(contact.length()<relief){
          const blend=Math.min(1,(relief-contact.length())/.7);
          contact.setLength(relief);
          n.lerp(contact.clone().normalize().negate(),blend).normalize();
        }
        return m.vertex(contact,n,F.shell,.74);
      });
      if(previous.length) for(let k=1;k<row.length;k++){
        m.triangle(previous[k-1],previous[k],row[k]);
        m.triangle(previous[k-1],row[k],row[k-1]);
      }
      previous=row;
    }
  }
}

function rail(m: Mold, u: Vector3, v: Vector3, n: Vector3, z: number, width: number) {
  // The arc is concentric with the turn axis. Narrow the contact strip
  // progressively at each end so a misaligned piece can slide over it.
  const points: Point[]=[];
  for (const sign of [-1,1]) for (let j=0;j<=18;j++) {
    const a=tau/8+sign*(j-9)*.038;
    const r=25.16+sign*width*(j===0||j===18?.21:.5);
    points.push([Math.cos(a)*r,Math.sin(a)*r]);
  }
  prism(m,points,u,v,n,z-.04,z+.16,.037,F.shoe);
}

// The Haiyan's loose covers face local +Z. Kit view 2 shows three hollow
// bosses in the corner and two either side of a central rib in the edge.
// The kit contains no fitted weights. Keep the wells blind at the floor.
function haiyanBody(m: Mold, edge: boolean) {
  const y = edge ? 0 : 18.15;
  const h = edge ? 9.08 : 8.6;
  // Round the bottom and the lip independently. A short flat at the end
  // of the chamfer gives the retaining foot a seat in the edge housing.
  const section = (inset:number, z:number, scale=1) => {
    const points: Vector3[] = [];
    for (let i=0;i<4;i++) {
      const dx=i===0 || i===3 ? 1 : -1, dy=i<2 ? 1 : -1;
      for (let j=0;j<=6;j++) {
        const a=tau*(i+j/6)/4, r=Math.max(.29,1.48-inset);
        const x0=(8.6-inset-r)*dx, y0=(h-inset-r)*dy;
        const x=18.15+scale*(x0+r*Math.cos(a)), b=y+scale*(y0+r*Math.sin(a));
        const bevel=edge ? 14.22-x : 22.7-x-b;
        const rise=Math.max(0,bevel)*(edge?1:.74);
        points.push(new Vector3(x,b,z+Math.min(rise,Math.max(0,26.12-z))));
      }
    }
    return points;
  };
  const floor = (inset:number,z:number) => [.26, .46, .6, .75, .9, 1].map(t=>section(inset,z,t));
  loft(m,F.shell,[...floor(.76,9.55), section(.36,9.65), section(.11,9.92),
    section(0,10.28), section(0,19.24), section(0,26.49), section(.17,26.69),
    section(1.17,26.69),section(1.35,26.44),section(1.35,18.92),section(1.35,11.76),
    ...floor(1.64,11.03).reverse()],.66);
  for (const bottom of [true,false]) {
    const z=bottom?9.55:11.03;
    const ring=section(bottom ? .76 : 1.64,z,.26).map(p=>new Vector2(p.x,p.y));
    sheet(m,F.shell,ring,[],p=>new Vector3(p.x,p.y,z),bottom?Z.clone().negate():Z,.66);
  }
  const holes = edge ? [[19.74,-3.41],[19.74,3.41]]
    : [[15.52,20.96],[20.96,20.96],[20.96,15.52]];
  for(const [x,b] of holes) {
    const p=new Vector3(x,b,0);
    turn(m,Z,F.shell,[[10.84,2.29],[11.21,2.29],[11.46,2.04],[14.92,1.99],
      [15.08,1.92],[15.08,1.37],[14.96,1.27],[14.4,1.27]],28,p);
    turn(m,Z,F.well,[[14.4,1.27],[11.31,1.22],[11.16,1.11],[11.16,0]],28,p,.34);
  }
  if (edge) {
    prism(m,[[10.67,14.79],[14.73,10.93],[25.46,10.93],[25.46,26.04],
      [15.77,26.04],[13.17,21.36],[10.67,20.44]],X,Z,Y,-.65,.65,.081);
  }
  // Close both sides of the 45 degree seam. On other stickered models
  // the two mitred faces stay together, so there is no exposed edge.
  for(const axis of edge?[X]:[X,Y]) for(const lid of [false,true]) {
    const along=axis===X?Y:X;
    const normal=Z.clone().sub(axis).normalize().multiplyScalar(lid?-1:1);
    let prev: number[]=[];
    for (const [d,trim] of [[26.3,.68],[26.74,.27],[27.48,.04],[27.855,.03]]) {
      const row=(edge ? [-9.198+trim,9.198-trim] : [9.47+trim,d]).map(x=>
        m.vertex(new Vector3(0,0,d).addScaledVector(axis,d)
          .addScaledVector(along,x).addScaledVector(normal,-.008),normal,lid?LATCH+2:F.shell,.68));
      if(prev.length)m.link(prev,row,[false,true]);
      prev=row;
    }
  }
  // The retaining lips sit just inside the walls and lift with the cover.
  for(const sign of [-1,1]){
    const inside=y+sign*(h-1.89);
    prism(m,[[inside-.38,26.38],[inside-.38,25.23],[inside-.21,24.96],
      [inside+.21,24.96],[inside+.38,25.23],[inside+.38,26.38]],Y,Z,X,
      14.26,22.04,.078,LATCH+2);
  }
}

// Maru's Type A CC photos 3–4 show open triangular cheeks, a pair of
// internal catches at each edge and a narrow rail down the centre. The
// photos omit numbered labels, so the concealed joints are estimates
// shared by the CC family. Do not copy the early sample's yellow core.
function ccBody(m: Mold, edge: boolean) {
  const lo=9.55, hi=26.75, wall=1.05;
  if (edge) {
    const side=9.08;
    const corners: Point[]=[[lo,15.45],[9.71,14.53],[10.46,13.56],[13.56,10.46],
      [14.53,9.71],[15.45,lo],[hi,lo],[hi,hi],[lo,hi]];
    for (const sign of [-1,1]) {
      const n=Y.clone().multiplyScalar(sign);
      prism(m,corners,X,Z,n,side-wall,side,.16);
      // Each recess is open toward the opposite centre. Only the
      // narrow bridge and the four square clip sockets span the gap.
      for (const u of [X,Z]) {
        const v=u===X ? Z : X;
        prism(m,[[3.12,20.2],[3.85,20.2],[3.85,25.73],[5.82,25.73],
          [5.82,23.4],[6.55,23.4],[6.55,26.57],[3.12,26.57]],n,u,v,10.81,12.04,.071);
      }
    }
    prism(m,[[lo,hi-wall],[hi-wall,hi-wall],[hi-wall,lo],[hi,lo],[hi,hi],[lo,hi]],
      X,Z,Y,-side+wall,side-wall,.086);
    prism(m,[[12.34,14.25],[14.25,12.34],[hi-wall,18.14],[hi-wall,hi-wall],[18.14,hi-wall]],
      X,Z,Y,-.58,.58,.08);
    return;
  }
  // One diagonal window in each rubbing face. The three beveled
  // shoulders meet on the body diagonal above the retaining foot.
  const cheek: Point[]=[[lo,hi],[lo,hi-.98],[11.47,24.33],[16.1,19.92],
    [20.72,15.54],[24.28,11.4],[hi-.98,lo],[hi,lo],[hi,hi]];
  const rail: Point[]=[[lo,13.6],[13.6,lo],[hi,lo],[hi,lo+wall],
    [13.91,lo+wall],[lo+wall,13.91],[lo+wall,hi],[lo,hi]];
  axes.forEach((n,i)=>{
    const u=axes[(i+1)%3], v=axes[(i+2)%3];
    prism(m,cheek,u,v,n,lo,lo+wall,.116);
    prism(m,rail,u,v,n,lo+.035,lo+wall+.035,.087);
    prism(m,[[lo,lo],[hi,lo],[hi,hi],[lo,hi]],u,v,n,hi-wall,hi,.098);
    prism(m,[[12.43,23.17],[12.43,25.87],[15.12,25.87],[15.12,23.17],
      [14.49,23.17],[14.49,25.26],[13.06,25.26],[13.06,23.17]],u,v,n,lo+1.19,lo+2.32,.063);
  });
}

// Owner teardown 1bivibi, images 2–3. Looking down the open cheek of
// the 52 mm Mini reveals a single curved diagonal brace. The 46 mm
// sample shows the lid notches but does not establish the same hollow.
function miniCorner(m: Mold) {
  const section = (inset: number) => {
    const corners: Vector2[] = [];
    const r = 1.58 - inset;
    for (let i=0;i<4;i++) {
      const y = i===0 || i===3 ? 25.16 : 11.13;
      const z = i<2 ? 25.16 : 11.13;
      for (let j=0;j<=7;j++) {
        const a = (i+j/7) * tau/4;
        corners.push(new Vector2(y+r*Math.cos(a),z+r*Math.sin(a)));
      }
      // Halfway along each inside wall the lip folds up against the
      // back of the foot. Keep the rest of the wall at the normal height.
      if (i===1 || i===2) for (let j=1;j<=7;j++) {
        const across = 11.13+1.12*(i===1 ? 8-j : j);
        corners.push(i===1 ? new Vector2(y-r,across) : new Vector2(across,z-r));
      }
    }
    return corners;
  };
  const at = (x: number) => (p: Vector2) => new Vector3(x,p.x,p.y);
  const rim = (x: number, inset: number) => section(inset).map(p=>{
    const rise = Math.min(1, Math.max(0, (26.6-p.x-p.y)/3.1));
    return at(x + .74 * rise * Math.max(0, 14.74-x))(p);
  });
  loft(m,F.shell,[rim(25.58,1.27),rim(25.36,1.07),rim(9.79,1.07),rim(9.56,.89),
    rim(9.56,.27),rim(9.84,0),rim(26.71,0)],.73);
  sheet(m,F.shell,section(1.27),[],at(25.58),X.clone().negate(),.51);
  sheet(m,F.shell,section(0),[],at(26.71),X,.74);
  const arc: Point[] = [];
  for (const side of [-1,1]) for (let k=0;k<=18;k++) {
    const a = tau/8+side*(k-9)*.044, r = 27.38+side*.45;
    arc.push([r*Math.cos(a),r*Math.sin(a)]);
  }
  prism(m,arc,Y,Z,X,9.86,25.82,.094);
}

function body(m: Mold, hw: FactoryHardware, edge: boolean) {
  const { open, cup, rail: width, weight, narrow, deep, memory, haiyan, mini } = features(hw);
  if (haiyan) return haiyanBody(m,edge);
  if (hw.id==='333-alpha-cc') return ccBody(m,edge);
  if (mini && !edge) return miniCorner(m);
  const cap = 26.755, side = 9.09, wall = hw.edition === '222' ? 2.1 : narrow || mini ? 1.1 : open ? 1.53 : 2.2;
  if (edge) {
    const cut = deep ? 15.85 : memory ? 15.78 : 14.51;
    // The Memory keeps the Alpha V web but the inward-facing shoulders
    // have been sanded away in a continuous curve.
    const lip: Point[] = memory
      ? [[9.54, cut + 1.5], [9.73, cut + .44], [10.26, cut - .68],
        [cut - .68, 10.26], [cut + .44, 9.73], [cut + 1.5, 9.54]]
      : [[9.54, cut], [cut, 9.54]];
    const rim: Point[] = [...lip, [cap, 9.54], [cap,cap], [9.54,cap]];
    if (open || cup) {
      // An open L with two thin rubbing faces and a central retaining web.
      const inner = cap-wall;
      prism(m,[[9.54,inner],[inner,inner],[inner,9.54],[cap,9.54],[cap,cap],[9.54,cap]],X,Z,Y,-side,side);
      for (const sign of [-1,1]) {
        const hi=sign>0?side:-side+wall;
        prism(m,rim,X,Z,Y,hi-wall,hi,memory ? .46 : .22);
      }
    } else prism(m,rim,X,Z,Y,-side,side,deep?.49:.27);
    if (mini) {
      // A small central web joins the curved rib to the back of the shell.
      const brace: Point[] = [];
      for (const sign of [-1,1]) for (let j=-8;j<=8;j++) {
        brace.push([sign*j, 19.36 - .022*j*j + sign*.38]);
      }
      prism(m,brace,Y,Z,X,13.12,25.78,.087);
      prism(m,[[21.1,13.37],[25.72,13.37],[25.72,25.7],[21.1,25.7]],Z,X,Y,-.39,.39,.084);
    }
    if (width) for(const sign of [-1,1]) rail(m,X,Z,Y.clone().multiplyScalar(sign),side,width);
    if (weight) turn(m,edgeAxis,F.shoe,[[19.7,1.55],[19.7,2.44],[27.1,2.44],
      [27.1,1.14],[19.96,1.14],[19.7,1.55]],20);
    return;
  }
  cornerHousing(m, cup ? .63 : open ? 1.66 : deep ? .91 : .52, cup ? 20.6 : open ? 20.12 : 18.86);
  if (width) axes.forEach((n,i)=>rail(m,axes[(i+1)%3],axes[(i+2)%3],n.clone().negate(),-9.55,width));
  if (weight) for (const [i,n] of axes.entries()) {
    const p = axes[(i+1)%3].clone().add(axes[(i+2)%3]).multiplyScalar(18.96);
    turn(m,n,F.shoe,[[9.35,1.07],[9.35,2.34],[9.56,2.34],[9.56,1.07],[9.35,1.07]],22,p);
  }
}

// Type E No. 222, the first two Alphas and Mini 52 have hollow corner feet.
// The face toward the adjacent edge has a flat (222) or curved (A)
// relief. A solid back carries the short neck to the corner housing.
function cupFoot(m: Mold, typeE: boolean, mini: boolean) {
  const lo = 4.95, hi = typeE ? 13.73 : mini ? 13.43 : 13.15, wall = typeE ? 1.27 : mini ? .95 : 1.1;
  const floor = hi - wall;
  const cut = typeE ? 3.25 : mini ? 5.18 : 4.46;
  const outline: Point[] = [[lo,lo],[hi,lo],[hi,hi-cut]];
  if (!typeE) {
    for (let i = 1; i < 7; i++) {
      const a = tau * i / 28;
      outline.push([hi-cut+cut*Math.cos(a),hi-cut+cut*Math.sin(a)]);
    }
  }
  outline.push([hi-cut,hi],[lo,hi]);
  const [u,v,n] = mini ? [Y,Z,X] : axes;
  if (mini) {
    // The moulding hole is recessed behind the curved wall of the foot.
    const boundary = outline.map(([x,y])=>new Vector2(x,y));
    const center = new Vector2(9.38,9.38);
    const face = (depth: number) => (p: Vector2) => new Vector3(depth,p.x,p.y);
    sheet(m,F.shoe,boundary,[circle(center,.86,24)],face(floor),n.clone().negate());
    sheet(m,F.shoe,boundary,[],face(hi),n);
    turn(m,n,F.well,[[floor,.86],[floor+.18,.73],[hi-.13,.71],[hi-.09,0]],24,
      new Vector3(0,center.x,center.y),.31);
    const ring = (depth: number) => boundary.map(p=>m.vertex(face(depth)(p),
      new Vector3(0,p.x-center.x,p.y-center.y).normalize(),F.shoe,.74));
    m.link(ring(floor),ring(hi));
  } else prism(m,outline,u,v,n,floor,hi,.11,F.shoe);
  const center = (lo+hi)*.5;
  const thickness = (hi-lo)*.5;
  const rim: Point[] = [...outline,...[...outline].reverse().map(([x,y]): Point =>
    [x-(x-center)*wall/thickness,y-(y-center)*wall/thickness])];
  // Close the last side separately to keep the profile simply connected.
  prism(m,rim,u,v,n,lo,floor,.094,F.shoe);
  prism(m,[[lo,lo],[lo+wall,lo+wall],[lo+wall,floor],[lo,hi]],u,v,n,lo,floor,.09,F.shoe);
  if (mini) {
    // A short boss sits behind the perforated floor and joins the two
    // inside walls, leaving the opening completely unobstructed.
    turn(m,X,F.shell,[[13.28,1.11],[13.85,1.28],[14.68,1.11],[14.76,.88],[14.76,0]],
      24,new Vector3(0,10.53,10.53));
  } else turn(m,cornerAxis,F.shell,[[19.92,0],[19.92,1.02],[20.66,1.26],[21.78,2.32]],8);
}

// No. 333 removes the non-rubbing plastic from each side. In the
// contemporary Type E teardown, each shoulder has a rounded outer
// ridge and a straight diagonal cut back to the shaft. The back faces
// and the three-way junction are inferred from the visible profile.
function paintFoot(m: Mold) {
  const inner = 4.88, outer = 14.45, web = 1.6;
  const cheek: Point[] = [[inner,10.97],[10.97,inner],[outer,inner],[outer,9.11]];
  for (let i = 1; i <= 7; i++) {
    const a = tau * i / 28;
    cheek.push([9.11+5.34*Math.cos(a),9.11+5.34*Math.sin(a)]);
  }
  cheek.push([inner,outer]);
  axes.forEach((n,i) => prism(m,cheek,axes[(i+1)%3],axes[(i+2)%3],n,
    outer-web,outer,.14,F.shoe));
  turn(m,cornerAxis,F.shell,[[20.21,0],[20.21,1.42],[21.24,2.57],[22.63,3.2]],12);
}

function corner(m: Mold, hw: FactoryHardware) {
  const { deep, open, narrow, cup, typeE, haiyan, mini } = features(hw);
  if (cup) return typeE && open ? paintFoot(m) : cupFoot(m,typeE,mini);
  if (haiyan) {
    // A broad scallop faces the central shaft, with two short horns on
    // the shoulder. Its hidden underside follows the same rolling arc.
    const face: Point[] = [[3.92,11.08],[11.08,11.08],[11.08,3.92]];
    const start=Math.asin(3.92/9.24);
    for (let i=0;i<=10;i++){
      const a=start+(Math.PI/2-2*start)*i/10;
      face.push([9.24*Math.cos(a),9.24*Math.sin(a)]);
    }
    prism(m,face,X,Y,Z,4.81,10.78,.19,F.shoe);
    turn(m,cornerAxis,F.shell,[[15.26,1.65],[17.28,1.71],[19.31,1.93]],8);
    return;
  }
  if (!narrow) {
    // The small square on the back of a Type A corner lines up with the
    // main block. It does not share a modern corner's circular magnet cup.
    const lo = open ? 5.44 : 5.18, hi = deep ? 10.78 : 10.29, stem=open?1.82:2.49;
    prism(m,[[lo,lo],[hi,lo],[hi,hi],[lo,hi]],X,Y,Z,lo,hi,.32,F.shoe);
    turn(m,cornerAxis,F.shell,[[15.37,stem],[18.32,stem],[20.7,3.43]],18);
    return;
  }
  // The CC's corner shoe is an open frame. Three short ribs join
  // its arched rim to the triangular post between the side windows.
  for (let i=0;i<3;i++) {
    const u=crossBlade.clone().applyAxisAngle(cornerAxis,i*tau/3);
    const v=cornerAxis.clone().cross(u);
    const rim: Point[]=[];
    for (const outer of [true,false]) for (let j=0;j<=12;j++) {
      const angle=(outer ? j-6 : 6-j)*tau/36;
      const r=4.04-.46*Math.cos(3*angle)-(outer ? 0 : .89);
      rim.push([r*Math.sin(angle),r*Math.cos(angle)]);
    }
    prism(m,rim,u,v,cornerAxis,12.94,14.05,.063,F.shoe);
    prism(m,[[.46,13.37],[3.29,13.37],[3.29,14.02],[1.38,16.44],[.46,16.44]],
      v,cornerAxis,u,-.46,.46,.072,F.shoe);
  }
  turn(m,cornerAxis,F.shell,[[13.06,0],[13.06,.85],[13.21,1.01],[15.44,1.01],
    [16.56,1.48],[18.81,1.48],[19.86,2.48],[20.24,2.48],[20.24,0]],6);
}

// The side-on photographs show a tall, rectangular opening and a
// low bridge between the two ribs. Its closed end sits in the shell,
// rather than perpendicular to the diagonal of a modern foot.
function hollowEdge(m: Mold, hw: FactoryHardware) {
  const { typeE, open, mini } = features(hw);
  const painted = typeE && open;
  const tip = painted ? 6.31 : 6.43, width = painted ? 3.86 : mini ? 3.37 : 4.23;
  const wall = painted ? 1.02 : typeE ? 1.46 : mini ? .92 : 1.12;
  const bottom = painted ? 21.41 : typeE ? 19.23 : 20.86;
  // The two upright cheeks of the opening continue behind the adjacent
  // square cups. Their shoulders clear the corners of the cups as they
  // pass the 45 degree position. Keep the full width of the retaining lip.
  const clearance = cupRim * Math.SQRT2 + .18;
  const flank: Point[] = [[12.39,tip],[14.43,9.29],[15.21,9.56],[16.53,11.86],[16.93,clearance]];
  const root: Point[] = mini
    ? [[25.81,clearance],[25.81,20.41],[clearance,20.41]]
    : [[bottom,clearance],[26.31,22.73],[26.31,26.31],[22.73,26.31],[clearance,bottom]];
  const profile: Point[] = [[tip,tip+.53],[tip+.53,tip],...flank,...root,
    ...[...flank].reverse().map(([x,z]): Point => [z,x])];
  for (const end of [width,-width+wall]) {
    prism(m,profile,X,Z,Y,end-wall,end,.125,F.shoe);
  }
  const threshold: Point[] = [[tip,tip+.53],[tip+.53,tip],[tip+wall,tip],
    [tip+wall,tip+wall],[tip,tip+wall]];
  prism(m,threshold,X,Z,Y,-width+wall,width-wall,.105,F.shoe);
  // A diagonal web closes the back of the slot. The top and bottom
  // remain recessed when viewed from either rubbing face.
  const rib: Point[] = [[tip+wall-.08,tip+wall],[tip+wall,tip+wall-.08],
    [bottom+.32,bottom-.86],[bottom-.86,bottom+.32]];
  prism(m,rib,X,Z,Y,-width+wall,width-wall,.044,F.shoe);
  if (mini) {
    // Two rounded shoulders meet at a shallow notch above the channel.
    const bridge: Point[] = [[-width,20.25],[-3.21,20.91],[-2.51,21.44],[-1.19,21.54],
      [0,21.19],[1.19,21.54],[2.51,21.44],[3.21,20.91],[width,20.25],[2.38,19.94],[-2.38,19.94]];
    prism(m,bridge,Y,Z,X,clearance,25.81,.107,F.shoe);
    return;
  }
  const spine: Point[] = [[clearance,bottom],[bottom,bottom],[bottom,clearance],
    [bottom+wall,clearance+1.76],[bottom+wall,bottom+wall],[clearance+1.76,bottom+wall]];
  prism(m,spine,X,Z,Y,-width+wall,width-wall,.12,F.shoe);
}

function edge(m: Mold, hw: FactoryHardware) {
  const { deep, open, narrow, cup, haiyan }=features(hw);
  if (cup) return hollowEdge(m,hw);
  if (haiyan) {
    const foot: Point[]=[[11.19,-3.46],[11.48,-3.94],[13.25,-3.94],[14.17,-1.63],
      [17.07,-1.63],[17.07,1.63],[14.17,1.63],[13.25,3.94],[11.48,3.94],[11.19,3.46]];
    prism(m,foot,edgeAxis,crossBlade,Y,-2.82,2.82,.21,F.shoe);
    return;
  }
  if (narrow) {
    // The CC web has two cheeks. Their ends join below the shoulder,
    // leaving a slot aligned with the spine between the catches.
    const web: Point[]=[[11.96,-2.37],[12.18,-2.62],[13.27,-2.62],[14.2,-1.53],
      [18.69,-1.53],[19.47,0],[18.69,1.53],[14.2,1.53],[13.27,2.62],[12.18,2.62],[11.96,2.37]];
    for (const end of [-2.41,3.49]) prism(m,web,edgeAxis,crossBlade,Y,end-1.08,end,.126,F.shoe);
    prism(m,[[12.02,-1.66],[13.21,-1.66],[13.21,1.66],[12.02,1.66]],
      edgeAxis,crossBlade,Y,-2.56,2.56,.092,F.shoe);
    prism(m,[[16.39,-.56],[25.7,-.56],[25.7,.56],[16.39,.56]],
      edgeAxis,crossBlade,Y,-2.58,2.58,.068,F.shoe);
    return;
  }
  const tip=deep?10.48:11.07, wing=deep?5.53:4.74;
  const reach=open?35.84:18.65;
  // T-shaped web with a flared lip. Both end contacts are visible on Alpha V.
  const shape: Point[]=[[tip,-wing+.6],[tip+.51,-wing],[tip+2.07,-wing],[tip+3.17,-2.16],
    [reach,-2.16],[reach,2.16],[tip+3.17,2.16],[tip+2.07,wing],[tip+.51,wing],[tip,wing-.6]];
  if(open&&!narrow){
    // The central web in Maru's disassembled Alpha V (photos 2 and 4)
    // has two parallel walls and an open channel between them.
    for(const sign of [-1,1]){
      const hi=sign>0?5.39:-4.19;
      prism(m,shape,edgeAxis,crossBlade,Y,hi-1.2,hi,.12,F.shoe);
    }
    const bridge:Point[]=[[tip, -wing+.6],[tip+.51,-wing],[tip+1.52,-wing],
      [tip+1.52,wing],[tip+.51,wing],[tip,wing-.6]];
    prism(m,bridge,edgeAxis,crossBlade,Y,-4.27,4.27,.12,F.shoe);
  } else prism(m,shape,edgeAxis,crossBlade,Y,-4.65,4.65,.19,F.shoe);
  if(hw.id==='333-alpha-v'||hw.id==='333-alpha-haiyan') for(const sign of [-1,1]){
    const p=edgeAxis.clone().multiplyScalar(tip+.61).addScaledVector(crossBlade,sign*(wing-.65));
    turn(m,edgeAxis,F.shoe,[[-.84,0],[-.84,.51],[-.76,.65],[.3,.65]],16,p);
  }
}

export function classicThree(hw: FactoryHardware): HardwareMold {
  const shell = hw.surface?.frame ?? (hw.surface?.form === 'paint' ? 0xf0eee7 : 0x222123);
  const core = hw.surface?.core ?? shell;
  const {memory,narrow,haiyan,mini} = features(hw);
  return {
    palette: {
      [F.shell]:[shell,'plastic'], [F.shoe]:[shell,'plastic'], [F.shaft]:[core,'plastic'],
      [F.well]:[shell>=0x808080?0xc1bfb9:0x101114,'plastic'],
      [F.driver]:[memory ? 0xbda48d : 0xb8b9b8,'metal'], [F.key]:[0x353738,'metal'], [F.wire]:[0xc2c5c7,'metal'],
      [F.bottom]:[0xb9b9ae,'metal'], [F.top]:[memory ? 0xb7a393 : 0xcbcbc5,'metal'],
    },
    bodySurface:F.shell,padSurface:F.shell,lining:F.shell,
    core(m){hub(m,narrow,haiyan || mini);},
    center(m){center(m,hw);},
    carriage(m,isEdge){body(m,hw,isEdge);},
    cornerFoot(m){corner(m,hw);},
    edgeFoot(m){edge(m,hw);},
    pose(kind,s,spread,gap,move,moveCoil){
      if(kind!=='center')return;
      const t=Math.max(0,(spread-.18)/.82);
      const turns=s.screwTurns??0;
      const rise=-turns*.4;
      const lower=5.68*t+.17*gap,upper=10.26*t+.4*gap+rise;
      move(F.bottom,lower);
      move(F.top,upper);
      moveCoil(F.wire,lower,upper);
      for(const id of [F.driver,F.key])move(id,16.91*t+.68*gap+rise,(turns-5.4*t)*tau);
    },
  };
}
