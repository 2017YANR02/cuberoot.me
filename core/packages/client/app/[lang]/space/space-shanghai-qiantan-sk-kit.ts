import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, length, localFace, onFace, wordmark, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import { curtain } from './space-shanghai-curtain';
import { regentGlass, reflectivePool } from './space-shanghai-glass';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { galleryLight } from './space-shanghai-jinmao-light';
import { outlineLight } from './space-shanghai-outline-light';
import type { Vec3 } from './space-state';

// Local +Z faces Youcheng Road. Construction heights are measured from
// the raised lobby. The adjacent pavement is 0.4 m lower, at world -0.44.
export const grade = -.4;
export const hallY = .61;
export const ground = localFace(0, 0, 0);
export const pair = [-1, 1] as const;
export const pi = Math.PI;
export const podiumTop = 17.45;
export const roof = 274.95 + grade;
export const deck = (i: number) => 19.2 + i * 4.4;
export const furnished = 49; // nominal L60, viewed in the Zone D plan
export const officeY = deck(furnished);
export const doors = [-.2, 10.2];
export const fountain: Point = [5, 48];
export const retail = { west: -50.1, east: 25.55, north: -50.95, south: 25.76 };
export const frontWall = 24.61;
export const eastWall = 24.35;

export function rectPlan(l: number, r: number, n: number, s: number): Plan {
  return [[l,n],[r,n],[r,s],[l,s]];
}

export function skKit(lots: Lot, material: MaterialFactory, font: Font) {
  const [,sw,se] = lots.get('way/730921135')!.points;
  const angle = Math.atan2(se[1] - sw[1], se[0] - sw[0]);
  const half = length(sw,se)/2;
  const centre: Point = [(sw[0]+se[0]+se[1]-sw[1])/2, (sw[1]+se[1]-se[0]+sw[0])/2];
  const site = block('Shanghai SK Tower', centre, lots, material);
  const {g, finish} = site;
  // The 13-bay south wall is the measured baseline. Rectify the other
  // four edges to the symmetrical 45 degree cuts of the published plans.
  const plan: Plan = [[0,-half*1.5],[half,-half*.5],[half,half],[-half,half],[-half,-half*.5]];
  const walls = plan.map((p,i) => {
    const q = plan[(i+1)%5];
    const count = [9,10,13,10,9][i], w = length(p,q);
    return {f:front(p,q), i, count, w, pitch:w/count};
  });
  const batch = (mat: THREE.Material, both = false) => {
    if (both) mat.side = THREE.DoubleSide;
    return new Members(g,mat);
  };
  const lit = (role: string, color: number, strength: number) =>
    batch(galleryLight(finish(role,color,.045,.416,strength)),true);
  const m = {
    snow: batch(exteriorFinish(finish('Folded pearl aluminium',0xe8e8e4,.202,.382,.122),'aluminium'),true),
    reveal: batch(finish('Anodised returns',0x9faeb9,.355,.361,.084),true),
    frame: batch(finish('Graphite gaskets',0x27313a,.323,.314,.066),true),
    steel: batch(finish('Brushed stainless steel',0xaab0b2,.606,.241,.122),true),
    blue: batch(curtain(finish('Office glazing',0x2d4d63,.303,.209,.001),'crease')),
    shop: batch(curtain(finish('Retail glazing',0x355269,.346,.214,.001),'entrance')),
    plant: batch(exteriorFinish(finish('Painted louvres',0x9aa3a6,.372,.447,.055),'louvre'),true),
    clear: batch(regentGlass(finish('Low iron glass',0xacc7cc,.131,.121,.001))),
    trim: batch(outlineLight(finish('Pearl sill wash',0xd6dbff,.044,.371,1.55)),true),
    cherry: lit('Red enamel',0xd80832,.69),
    mango: lit('Orange enamel',0xff7904,.81),
    floor: batch(regentFinish(finish('Statuario porcelain',0xe8e6e1,.042,.208,.412),'calacatta'),true),
    wall: lit('Porcelain lacquer',0xeae9e6,.208),
    light: lit('Ceiling ribbons',0xfff4df,1.36),
    service: lit('Access readers',0x6cddae,.893),
    screen: lit('LED azure',0x0b77d6,.761),
    haze: lit('LED pale sky',0x97d3ec,.789),
    black: batch(finish('Honed black granite',0x27262b,.146,.247,.104),true),
    water: batch(reflectivePool(finish('Cascade and basin',0x37545d,.185,.142,.001)),true),
    plaza: batch(exteriorFinish(finish('Silver grey pavers',0xb9b7ae,.058,.642,.063),'promenade'),true),
    drive: batch(exteriorFinish(finish('Granite drive',0x777772,.065,.597,.05),'court'),true),
    leaves: batch(finish('Camphor and box',0x41603a,.028,.86,.082),true),
    young: batch(finish('Clipped tips',0x819b49,.044,.736,.096),true),
    oak: batch(exteriorFinish(finish('Walnut and bark',0x80523b,.084,.562,.144),'timber'),true),
    fabric: batch(finish('Acoustic felt',0x236672,.038,.726,.17),true),
  };
  m.trim.material.opacity = .7;

  function panel(mat: Members, f: Face, u: number, y: number, out: number, w: number, h: number, d: number) {
    const p = (i:number,j:number,k:number) => f(u+i*w/2,y+j*h/2,out+k*d/2);
    const a=p(-1,-1,-1),b=p(1,-1,-1),c=p(1,-1,1),e=p(-1,-1,1);
    const A=p(-1,1,-1),B=p(1,1,-1),C=p(1,1,1),E=p(-1,1,1);
    mat.quad(a,A,B,b,0,0,w,h); mat.quad(c,C,E,e,0,0,w,h);
    mat.quad(b,B,C,c,0,0,d,h); mat.quad(e,E,A,a,0,0,d,h);
    mat.quad(A,E,C,B,0,0,d,w); mat.quad(e,a,b,c,0,0,d,w);
  }
  const box = (mat: Members, x: number,y: number,z: number,w: number,h: number,d: number) =>
    panel(mat,ground,x,y,z,w,h,d);
  function pane(mat: Members, f: Face, l: number, r: number, lo: number, hi: number, out = 0,
    u = 0, v = 0, end = 1, top = 1) {
    mat.quad(f(r,lo,out),f(r,hi,out),f(l,hi,out),f(l,lo,out),u,v,end,top);
  }
  function slab(mat: Members, points: Plan, top: number, depth: number, holes?: Plan[]) {
    g.extrude({points,holes},top-depth,depth,mat.material);
  }
  // Radius / height section, bottom to top. Also used for the glass drum
  // segments and the three concentric overflow weirs on the south court.
  function turn(mat: Members, [x,y,z]: Vec3, section: Plan, n=20, from=0, to=pi*2) {
    const p = ([r,h]: Point, t: number): Vec3 => [x+r*Math.cos(t),y+h,z+r*Math.sin(t)];
    for (let i=1;i<section.length;i++) {
      const a=section[i-1], b=section[i];
      for (let j=0;j<n;j++) {
        const u=from+(to-from)*j/n, v=from+(to-from)*(j+1)/n;
        if (!a[0]) mat.triangle(p(a,u),p(b,u),p(b,v));
        else if (!b[0]) mat.triangle(p(a,u),p(b,u),p(a,v));
        else mat.quad(p(a,u),p(b,u),p(b,v),p(a,v),u*a[0],a[1],v*a[0],b[1]);
      }
    }
  }
  const disc = (mat: Members, at: Vec3, r: number, h: number, n=14) =>
    turn(mat,at,[[0,0],[r,0],[r,h],[0,h]],n);
  function text(mat: Members, f: Face, label: string, at: Vec3, w: number, h: number, d=.025) {
    wordmark(g,f,font,label,at,w,h,mat.material,{depth:d,weight:0,spacing:.055,curveSegments:2});
  }
  function facePlate(mat: Members, f: Face, path: Plan, out: number, depth = 0) {
    const shape = new THREE.Shape(path.map(([x,y])=>new THREE.Vector2(x,y)));
    const geo = depth ? new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,steps:1}) : new THREE.ShapeGeometry(shape,1);
    onFace(g,f,geo.translate(0,0,out),mat.material);
  }
  // The two folded, overlapping wings are separate pieces. Their silhouette
  // is based on the masthead of the tower's official site, including the gap.
  function badge(f: Face, u: number, y: number, out: number, w: number) {
    const facet = (mat: Members, path: Plan) =>
      facePlate(mat,f,path.map(([x,v]): Point => [u+(x-52)*w/100,y+(42-v)*w/100]),out,w*.021);
    facet(m.mango,[[39,3],[49,6],[56,11],[51,15],[51,20],[55,29],[54,34],[50,38],[43,39]]);
    facet(m.cherry,[[57,12],[62,16],[68,23],[64,31],[58,37],[53,38],[56,33],[56,29],[52,19],[53,15]]);
    facet(m.cherry,[[63,38],[66,29],[70,24],[78,25],[85,27],[94,32],[86,35],[74,35],[70,37],[69,49]]);
    facet(m.mango,[[68,54],[71,46],[71,40],[74,37],[85,37],[95,33],[102,39]]);
    // The S leans in at the ends and the K has a radiused lower stem.
    // Retain the heavy stroke width even on the two small entrance marks.
    facet(m.cherry,[[25.6,48.4],[22.88,54.41],[18,52.92],[14.6,52.74],[12.98,53.55],
      [12.27,55.13],[13.05,56.93],[16.44,58.89],[21.11,61.67],[24.46,64.28],
      [26.52,67.93],[26.99,71.76],[25.97,75.62],[22.86,78.82],[19.32,80.48],
      [14.97,80.89],[9.64,80.42],[3.08,78.08],[5.62,71.68],[11.24,73.82],
      [15.47,74.4],[18.22,73.35],[18.89,70.89],[17.74,68.62],[13.17,65.95],
      [8.3,62.88],[5.67,59.61],[4.97,55.58],[5.89,51.91],[8.28,48.91],
      [11.56,47.08],[15.97,46.46],[20.36,46.91]]);
    facet(m.cherry,[[31,47],[38.81,47],[38.81,60.68],[48.37,48.55],[50.73,47],
      [58.57,47],[46.03,62.77],[58.51,80.03],[49.18,80.03],[38.81,65.94],
      [38.81,74.55],[37.72,77.7],[35.61,79.72],[31,80.58]]);
  }
  function group() {
    for (const part of Object.values(m)) part.flush();
    const result=site.group();
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      const geo=mesh.geometry;
      if (mesh.material === m.floor.material) {
        // Shared stone shader packs ambient occlusion and local lamp return.
        const {position:p, normal:n, uv} = geo.attributes;
        for (let i=0;i<p.count;i++) {
          const x=p.getX(i), z=p.getZ(i), y=p.getY(i);
          const edge = Math.min(1,Math.abs(z-13.5)*.86,Math.abs(Math.abs(x)-13.3)*.86);
          const wallShade = .79+.14*Math.min(1,y*.65);
          const light = .11 + .12*Math.exp(-.047*(z-18.4)**2);
          uv.setXY(i,n.getY(i)>.85 ? .73+.245*edge : wallShade,light);
        }
      }
      geo.rotateY(-angle).translate(0,hallY,0);
      geo.computeBoundingSphere();
    }
    return result;
  }
  return {m,half,plan,walls,box,panel,pane,slab,disc,turn,badge,text,facePlate,group};
}

export type Sk = ReturnType<typeof skKit>;
