import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentGlass } from './space-shanghai-glass';
import {
  between, block, corners, front, length, panel, planPoint,
  type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

type Mat = THREE.Material;
export type Ywca = ReturnType<typeof ywcaKit>;
export const signs = [-1, 1] as const;

// The north end of the street wall meets the Hami Building. Local +x
// runs north along its sill, +z faces Yuanmingyuan Road. Only the vertices
// are transformed, so the exported group retains its world-space anchor.
export function ywcaKit(lots: Lot, material: MaterialFactory, font: Font) {
  const way = 11636772;
  const [a,b] = lots.get('way/' + way)!.points;
  const {g, outline, finish, group} = block('Rockbund YWCA', between(a,b,.5), lots, material);
  g.group.position.y = -.44;
  const lot = outline(way);
  const street = front(lot[0], lot[1]);
  const [dx,,dz] = street(1,0);
  const plan: Plan = lot.map(([x,z]) => [x*dx + z*dz, z*dx - x*dz]);
  // A 2 cm party-wall joint on the surveyed northern boundary.
  for (const i of [0,7,8]) plan[i][0] -= .02;
  const at = ([x,z]: Point) => planPoint(street,x,z);
  const side = (a: Point,b: Point) => front(at(a),at(b));
  const plane = (x: number, z: number, heading = 0): Face => {
    const c = Math.cos(heading), s = Math.sin(heading);
    return (u,y,v=0) => street(x+u*c-v*s,y,z+u*s+v*c);
  };
  const solid = (pts: Plan, bottom: number, top: number, m: Mat) =>
    g.extrude({points:corners(pts).map(at)},bottom,top-bottom,m);

  const m = {
    brick: heritageFinish(finish('rose brown brick',0xb68475,.012,.87,.047),'brick'),
    stone: heritageFinish(finish('cast stone',0xbeb6a9,.03,.87,.044),'granite'),
    shade: heritageFinish(finish('carving recesses',0x827969,.02,.91,.026),'granite'),
    relief: heritageFinish(finish('frets and cloud heads',0xd2c6b5,.03,.75,.06),'trim'),
    base: heritageFinish(finish('granite plinth',0x978e83,.028,.87,.036),'granite'),
    ashlar: heritageFinish(finish('vestibule facing',0xc4a988,.04,.83,.089),'ashlar'),
    frame: heritageFinish(finish('steel casements',0x2b3033,.4,.46,.033),'bronze'),
    pipe: heritageFinish(finish('rainwater goods',0x515151,.53,.43,.041),'bronze'),
    bronze: heritageFinish(finish('bronze lettering',0x645746,.45,.42,.086),'bronze'),
    brass: heritageFinish(finish('door fittings',0xd4a863,.38,.33,.36),'bronze'),
    wood: heritageFinish(finish('hardwood joinery',0x694534,.063,.51,.095),'wood'),
    glass: [
      heritageFinish(finish('north light',0x35445a,.14,.32,.031),'window'),
      heritageFinish(finish('shaded offices',0x253441,.13,.37,.019),'window'),
      heritageFinish(finish('warm offices',0x59534b,.11,.4,.47),'window'),
      heritageFinish(finish('reflected sky',0x4d6071,.14,.33,.066),'window'),
    ],
    display: heritageFinish(finish('shop lights',0x463934,.1,.43,.397),'display'),
    clear: regentGlass(finish('shop plate glass',0x9aaeb3,.065,.169,.001)),
    lamp: finish('porcelain lamps',0xffdaad,.019,.35,2.06),
    canvas: finish('awning cloth',0x28262b,.03,.86,.068),
    ivory: finish('printed letters',0xfff1d9,.04,.68,.51),
    roof: heritageFinish(finish('flat roof',0x635d55,.06,.91,.025),'paving'),
    tile: heritageFinish(finish('glazed tiles',0x5c807d,.25,.32,.064),'bronze'),
    leaf: finish('planter foliage',0x48652d,.02,.82,.075),
    shoot: finish('new leaves',0x859347,.018,.76,.063),
    red: finish('inlaid terracotta',0x743c31,.035,.63,.13),
  };
  m.leaf.side = m.shoot.side = THREE.DoubleSide;

  // A box is positioned at its outer face. Narrow reliefs omit the ends
  // embedded in the jambs, and the unseen face against the plaster.
  const box = (f: Face,x: number,y: number,z: number,w: number,h: number,d: number,mat: Mat) =>
    panel(g,f,[w,h,d],[x,y,z-d/2],mat);
  const sheets = new Map<Mat,{position: number[]; uv: number[]}>();
  function quad(mat: Mat, a: Vec3,b: Vec3,c: Vec3,d: Vec3, uv?: number[]) {
    let batch = sheets.get(mat);
    if (!batch) {
      batch = {position:[],uv:[]};
      sheets.set(mat,batch);
    }
    batch.position.push(...a,...b,...c,...a,...c,...d);
    if (uv) {
      const [s,t,u,v] = uv;
      batch.uv.push(s,t,u,t,u,v,s,t,u,v,s,v);
    } else batch.uv.push(0,0,1,0,1,1,0,0,1,1,0,1);
  }
  function strip(f: Face,x: number,y: number,z: number,w: number,h: number,d: number,mat: Mat) {
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2;
    const lb=f(l,b,z),rb=f(r,b,z),rt=f(r,t,z),lt=f(l,t,z);
    quad(mat,lb,rb,rt,lt,mat===m.wood ? [l,b,r,t] : undefined);
    if (!d) return;
    if (w>h) {
      quad(mat,lt,rt,f(r,t,z-d),f(l,t,z-d));
      quad(mat,rb,lb,f(l,b,z-d),f(r,b,z-d));
    } else {
      quad(mat,lb,lt,f(l,t,z-d),f(l,b,z-d));
      quad(mat,rt,rb,f(r,b,z-d),f(r,t,z-d));
    }
  }

  // Sweep a bevelled band in the elevation plane. A shared mitre at each
  // corner keeps the interlocking stone pattern intact in raking light.
  function fillet(f: Face, points: Plan, z: number, w: number, d: number, mat: Mat, closed=false) {
    const n=points.length;
    const normal = (i: number): Point => {
      const a=points[(i+n)%n], b=points[(i+1)%n], l=length(a,b);
      return [(a[1]-b[1])/l,(b[0]-a[0])/l];
    };
    const path=points.map(([x,y],i)=>{
      const a=normal(!i&&!closed ? 0 : i-1), b=normal(i===n-1&&!closed ? i-1 : i);
      const t=.5*w/(1+a[0]*b[0]+a[1]*b[1]);
      const dx=t*(a[0]+b[0]), dy=t*(a[1]+b[1]);
      const k=d ? .77 : 1;
      return [f(x-dx,y-dy,z), f(x-k*dx,y-k*dy,z+d), f(x+k*dx,y+k*dy,z+d), f(x+dx,y+dy,z)];
    });
    for (let i=0;i<(closed?n:n-1);i++) {
      const a=path[i], b=path[(i+1)%n];
      for (const j of d ? [0,1,2] : [1]) {
        const bevel=j!==1 && (mat===m.relief || mat===m.stone);
        quad(bevel ? m.shade : mat,a[j],b[j],b[j+1],a[j+1]);
      }
    }
    if (!closed && d) {
      const a=path[0], b=path[n-1];
      quad(mat,a[0],a[1],a[2],a[3]);
      quad(mat,b[3],b[2],b[1],b[0]);
    }
  }

  // Painted awning type and the worn cornerstone need only a single
  // surface. The entrance plaque and brass numerals use cast letters.
  function paint(f: Face,text: string,x: number,y: number,z: number,w: number,h: number,mat: Mat,slant=0) {
    const geo=new THREE.ShapeGeometry(font.generateShapes(text,1),h<.067?1:2);
    geo.computeBoundingBox();
    const {min,max}=geo.boundingBox!;
    const p=geo.getAttribute('position');
    for (let i=0;i<p.count;i++) {
      const u=w*((p.getX(i)-min.x)/(max.x-min.x)-.5);
      const v=h*((p.getY(i)-min.y)/(max.y-min.y)-.5);
      p.setXYZ(i,...f(x+u+v*slant,y+v,z));
    }
    geo.computeVertexNormals();
    g.add(geo,mat);
  }
  const result = () => {
    for (const [mat,{position,uv}] of sheets) {
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.computeVertexNormals();
      g.add(geo,mat);
    }
    return group();
  };
  return {g, finish, font, street, plan, plane, side, solid, m, box, quad, strip, fillet, paint, result};
}
