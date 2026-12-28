import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, wordmark, type Face, type Lot, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { plantMaterial } from './space-shanghai-planting';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { Members } from './space-shanghai-tower-members';
import { lift } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';

export type Finish = THREE.Material;
export const sides = [-1, 1];
export const yard = .21, hall = .29, crossing = 4.73, quay = 2.05, float = .91;
export const gate = 10.24, east = 44.31, north = -12.96, south = 13.14;
export const fronts = [-29.8, .51, 29.84];
export const entrance = fronts[1];
export const exhibit = -34.75;

// Several channel letters are absent from the shared subset. Their runs are
// measured in a ten-unit sign square, drawn top to bottom on the shop drawing.
const channels: Record<string, number[][]> = {
  留: [
    [4.04,.47,1.39,1.03,1.38,4.46,4.09,3.49],[3.07,2.21,4.45,4.02],
    [4.73,1.03,9.22,1.03,8.91,4.24,7.42,4.23],[6.44,1.13,6.18,2.94,5.78,3.89,4.64,4.98],
    [1.75,9.96,1.75,5.52,8.31,5.52,8.31,9.96],[5.02,5.54,5.02,9.33],
    [1.82,7.48,8.23,7.48],[1.79,9.41,8.23,9.41],
  ],
  勤: [
    [.15,1.43,5.59,1.43],[1.44,.24,1.44,2.59,4.22,2.59,4.22,.24],
    [.81,3.68,4.94,3.68,4.94,5.26,.81,5.26,.81,3.49],[2.89,3.67,2.89,8.86],
    [.61,6.47,5.15,6.47],[.73,7.61,4.88,7.61],[.15,9.27,5.11,8.82],
    [5.72,3.26,9.51,3.26,9.22,9.27,7.94,9.34],
    [7.07,.23,6.89,4.52,6.61,6.82,5.95,8.7,4.99,9.87],
  ],
  俭: [
    [2.85,.27,1.46,3.12,.21,4.61],[1.84,2.99,1.84,9.92],
    [6.18,.16,4.89,2.12,3.09,3.73],[6.13,.63,7.79,2.39,9.92,3.42],
    [4.68,3.96,8.04,3.96],[3.59,5.43,4.53,7.92],[5.65,5.08,6.38,7.56],
    [8.98,5.13,8.16,7.68,7.33,9.28],[3.06,9.39,9.93,9.39],
  ],
  秦: [
    [1,1.4,9,1.4],[1.45,2.8,8.55,2.8],[.4,4.18,9.6,4.18],
    [4.7,.11,4.24,2.79,3.41,4.31,2.13,5.68,.24,6.82],
    [6.69,4.23,7.92,5.62,9.8,6.66],[6.76,5.23,5.38,5.56,3.33,5.82],
    [2.14,6.94,7.93,6.94],[5.05,5.61,5.05,9.93],
    [4.6,7.03,3.41,8.22,1.48,9.31],[5.48,6.99,6.98,8.26,8.73,9.22],
  ],
  皇: [
    [4.85,.14,4.23,1.37],[1.64,1.3,8.36,1.3,8.36,4.69,1.64,4.69,1.64,.98],
    [1.7,2.99,8.31,2.99],[.92,6.01,9.08,6.01],[1.58,7.68,8.42,7.68],
    [4.99,6.04,4.99,9.48],[.33,9.46,9.67,9.46],
  ],
  票: [
    [.45,.67,9.55,.67],[1.11,2.16,8.89,2.16,8.89,4.22,1.11,4.22,1.11,1.82],
    [3.63,.79,3.63,4.19],[6.37,.79,6.37,4.19],[1.24,5.49,8.76,5.49],
    [.31,6.89,9.69,6.89],[5.01,6.82,5.01,9.42,3.61,9.39],
    [2.91,7.59,.88,9.26],[7.04,7.63,9.21,9.18],
  ],
  初: [
    [1.3,.23,2.49,1.7],[.16,2.62,3.9,2.62,2.65,4.76,.23,7.04],
    [2.41,4.94,2.41,9.8],[4.66,4.51,3.46,5.97],[2.51,5.5,4.53,7.08],
    [4.4,1.38,9.34,1.38,9.04,8.33,8.66,9.31,6.92,9.26],
    [6.34,1.48,6.13,5.28,5.35,7.78,3.89,9.57],
  ],
};

export function pierKit(lots: Lot, material: MaterialFactory, font: Font) {
  const origin: Point = [1424.4,175.8];
  const site = block('Qinhuangdao Road Cruise Terminal',origin,lots,material);
  const {g,finish} = site;
  const ring = site.outline(307126048);
  // Long south wall between the two warehouses. The return through its
  // third node is the axis of the elevated passenger bridge.
  const bearing = Math.atan2(ring[2][1]-ring[0][1],ring[2][0]-ring[0][0]);
  const m = {
    frame: finish('Ironwork',0x26363b,.42,.445,.118),
    black: finish('Cast iron and rubber',0x171e24,.24,.62,.079),
    silver: finish('Brushed handrails',0xabb8bc,.55,.295,.178),
    roof: exteriorFinish(finish('Folded aluminium',0xb6bdbb,.282,.462,.082),'aluminium'),
    spandrel: finish('Smoked backpaint',0x324a55,.26,.23,.132),
    glass: architecturalGlass(finish('Skylights',0x7399a4,.173,.145,.041)),
    clear: regentGlass(finish('Window glass',0xb6d7d8,.09,.128,.02)),
    stone: exteriorFinish(finish('Bush hammered aprons',0xb5afa1,.046,.8,.136),'court'),
    floor: exteriorFinish(finish('Grey limestone',0x8c877d,.077,.433,.239),'square'),
    plaster: finish('Ivory lining',0xe6ddca,.037,.654,.313),
    ash: finish('Ash baffles',0xb78a58,.055,.587,.241),
    oak: exteriorFinish(finish('Oak boards',0x976645,.052,.617,.189),'timber'),
    walnut: finish('Dark woodwork',0x5d3828,.086,.429,.17),
    paper: finish('Enamel and paper',0xf3ede1,.12,.48,.294),
    brass: finish('Gilt steel',0xe3ae4d,.435,.313,.57),
    amber: finish('Safety yellow',0xf3b83c,.115,.47,.432),
    warm: galleryLight(finish('Warm light',0xffdfaa,.06,.377,1.68)),
    opal: galleryLight(finish('Strip lighting',0xf2fbff,.071,.32,1.33)),
    neon: galleryLight(finish('Exhibit script',0xff3020,.043,.449,1.06)),
    vermilion: finish('Lifebuoys',0xe94825,.043,.565,.332),
    oxblood: finish('Red enamel',0xa4332e,.1,.489,.245),
    blue: finish('River blue',0x24517b,.142,.47,.239),
    aqua: finish('River map',0x72aab9,.121,.46,.295),
    green: bedding(finish('Clipped hedges',0x427044,.02,.869,.108)),
    leaves: plantMaterial(finish('Canopies',0xe7efcd,.015,.827,.029)),
    bloom: bedding(finish('Window box flowers',0xdc5780,.053,.698,.243)),
  };

  const runs = new Map<Finish,Members>();
  function parts(mat: Finish) {
    let batch = runs.get(mat);
    if (!batch) { batch = new Members(g,mat); runs.set(mat,batch); }
    return batch;
  }
  function box(mat: Finish, x: number, y: number, z: number, w: number, h: number, d: number) {
    g.box([w,h,d],[x,y,z],mat);
  }
  function rod(mat: Finish, a: Vec3, b: Vec3, w: number, h = w, count = 4) {
    parts(mat).strut(a,b,w,count,h);
  }
  function post(mat: Finish, x: number, z: number, low: number, high: number, r: number, top = r, n = 8) {
    g.add(new THREE.CylinderGeometry(top,r,high-low,n),mat,[x,(low+high)/2,z]);
  }
  function pane(mat: Finish, a: Point, b: Point, low: number, high: number) {
    const [x,z] = a, [u,v] = b;
    parts(mat).quad([x,low,z],[x,high,z],[u,high,v],[u,low,v],0,low,Math.hypot(x-u,z-v),high);
  }
  // Printed graphics share the real alphabet but have no extrusion along
  // their hidden backs. Only the freestanding gilt roof lettering has returns.
  function print(f: Face, mat: Finish, text: string, at: Vec3, width: number, height: number, depth=0) {
    if (depth) {
      wordmark(g,f,font,text,at,width,height,mat,{depth,weight:0,curveSegments:2});
      return;
    }
    const shapes=font.generateShapes(text,1).map(shape=>{
      // Collapse repeated and near-straight points at print scale before
      // triangulation, especially the counters on the small screen labels.
      const contour=(path:THREE.Path) => {
        const ring=path.getPoints(2);
        const tolerance=Math.min(.012,.00079/height);
        for (let j=ring.length-1;j>=0 && ring.length>3;j--) {
          const p=ring[j], a=ring[(j+ring.length-1)%ring.length], b=ring[(j+1)%ring.length];
          const error=Math.abs((p.x-a.x)*(b.y-a.y)-(p.y-a.y)*(b.x-a.x));
          if (error<tolerance*a.distanceTo(b)) ring.splice(j,1);
        }
        return ring;
      };
      const outline=new THREE.Shape(contour(shape));
      outline.holes=shape.holes.map(path=>new THREE.Path(contour(path)));
      return outline;
    });
    const geo = new THREE.ShapeGeometry(shapes,2);
    geo.computeBoundingBox();
    const size = geo.boundingBox!.getSize(new THREE.Vector3());
    const [x,,z] = f(0,0), [a,,b] = f(1,0);
    geo.center().scale(width/size.x,height/size.y,1);
    // Earcut may join non-adjacent, exactly collinear stroke ends. Exclude
    // their invisible caps before rotating the sign into float32 city space.
    const ix=geo.index!.array, p=geo.getAttribute('position'), triangles:number[]=[];
    for (let j=0;j<ix.length;j+=3) {
      const a=ix[j], b=ix[j+1], c=ix[j+2];
      const area=(p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-(p.getY(b)-p.getY(a))*(p.getX(c)-p.getX(a));
      if (Math.abs(area)>1e-7) triangles.push(a,b,c);
    }
    geo.setIndex(triangles);
    g.add(geo.rotateY(-Math.atan2(b-z,a-x)),mat,f(...at));
  }
  function signLetter(face: Face, mat: Finish, text: string, at: Vec3, w: number, h: number, depth: number) {
    const [x,y,z] = at;
    const [a,,b]=face(1,0), [u,,v]=face(0,0);
    const yaw=-Math.atan2(b-v,a-u);
    channels[text].forEach((run,i) => {
      for (let j=2;j<run.length;j+=2) {
        const dx = (run[j]-run[j-2])*w/10, dy = (run[j-1]-run[j+1])*h/10;
        const pos = face(x+(run[j-2]-5)*w/10+dx/2,y+(5-run[j-1])*h/10+dy/2,z+depth/2+i*.00078);
        const geo = new THREE.BoxGeometry(Math.hypot(dx,dy)+h*.042,h*.082,depth);
        g.add(geo.rotateZ(Math.atan2(dy,dx)).rotateY(yaw),mat,pos);
      }
    });
  }
  function rail(a: Vec3, b: Vec3, mat=m.silver, h=1.09, pitch=2.12, glazed=false, last=true) {
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/pitch);
    rod(mat,lift(a,h),lift(b,h),.067,.065);
    rod(mat,lift(a,.144),lift(b,.144),.045);
    if (glazed) parts(m.clear).quad(lift(a,.167),lift(a,h-.03),lift(b,h-.03),lift(b,.167));
    else for (const p of [.402,.696]) rod(mat,lift(a,p*h),lift(b,p*h),.031);
    for (let j=0;j<n+Number(last);j++) {
      const p: Vec3 = [a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n,a[2]+(b[2]-a[2])*j/n];
      rod(mat,p,lift(p,h-.011),.059);
    }
  }
  function ringBuoy(x: number, y: number, z: number, yaw=0) {
    const face = localFace(x,z,yaw);
    g.add(new THREE.TorusGeometry(.304,.061,5,18).rotateY(-yaw),m.vermilion,face(0,y));
    for (const sign of sides) {
      for (const shift of [0,Math.PI/2]) {
        const theta = Math.PI/4+shift+sign*Math.PI/2;
        const band = new THREE.TorusGeometry(.304,.066,5,2,.278);
        g.add(band.rotateZ(theta-.139).rotateY(-yaw),m.paper,face(0,y));
      }
    }
  }
  function group() {
    for (const batch of runs.values()) batch.flush();
    const root=site.group();
    for (const mesh of root.children as THREE.Mesh[]) mesh.geometry.rotateY(-bearing);
    return root;
  }
  return {g,m,box,parts,rod,post,pane,print,signLetter,rail,ringBuoy,group};
}

export type Pier = ReturnType<typeof pierKit>;
