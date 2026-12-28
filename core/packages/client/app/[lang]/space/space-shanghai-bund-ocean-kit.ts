import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import {
  block, front, length, localFace, panel, planPoint, removeCollinearCaps, wordmark,
  type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { outlineLight } from './space-shanghai-outline-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const pi = Math.PI;
export const rad = pi / 180;
export const signs = [-1, 1] as const;
export const entry = .21, balcony = 4.69, soffit = 8.51;
export const base = 12.57, pitch = 3.21, office = base + 13 * pitch;
export const step = base + 17 * pitch, drumTop = step + 4 * pitch, lantern = 85.39;
export const parapet = entry + 99.65;

// The four bows are tangent to the same oval. Near Taiping Road, a half-round
// projecting glazed shaft interrupts the sweep towards the river. Using these
// same vertices for the floors and curtain avoids triangular gaps at the joins.
export const rx = 15.4, rz = 16.8;
export const edgeX = rx * Math.cos(15 * rad), edgeZ = rz * Math.cos(15 * rad);
export const gapX = rx * Math.sin(15 * rad), gapZ = rz * Math.sin(15 * rad);
export function oval(deg: number, scale = 1): Point {
  return [rx * scale * Math.cos(deg * rad), rz * scale * Math.sin(deg * rad)];
}
export function arc(start: number, end: number, n: number, scale = 1) {
  return Array.from({length:n+1}, (_, i) => oval(start + (end-start)*i/n, scale));
}
export const shaft = front(oval(123.75), oval(146.25));
export const shaftR = length(oval(123.75),oval(146.25))/2;
export function prow(r = shaftR, d = .85) {
  return Array.from({length:13}, (_,i) => planPoint(shaft, r*Math.cos(i*pi/12), d+r*Math.sin(i*pi/12)));
}
export const bends = [
  arc(-15, 15, 6), arc(75, 123.75, 13), arc(146.25, 195, 13), arc(255, 285, 6),
];
// Approx. 956 m² on floors 7–20. The upper cylinder keeps the three
// quadrants that were previously hidden inside the squared corners.
export const plan: Plan = [
  ...bends[0], [edgeX,edgeZ], ...bends[1], ...prow(), ...bends[2], [-edgeX,-edgeZ], ...bends[3], [edgeX,-edgeZ],
];
export const drumArc = arc(146.25,483.75,90);
export const drumPlan: Plan = [...drumArc,...prow()];
export const street = localFace(0, -edgeZ, pi);
export const faces: {face: Face; half: number; gap: number; sides: readonly number[]}[] = [
  {face:street, half:edgeX, gap:gapX, sides:signs},
  {face:localFace(edgeX,0,-pi/2), half:edgeZ, gap:gapZ, sides:signs},
  {face:localFace(0,edgeZ,0), half:edgeX, gap:gapX, sides:[1]},
  {face:localFace(-edgeX,0,pi/2), half:edgeZ, gap:gapZ, sides:[-1]},
];
export function segments(path: Plan, run: (f:Face,w:number,i:number)=>void) {
  for (let i=0; i+1<path.length; i++) run(front(path[i], path[i+1]), length(path[i], path[i+1]), i);
}

export function oceanKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Shanghai Ocean Plaza', [-690.3,501.6], lots, material);
  const {g,finish} = site;
  const [ne,,,nw] = site.outline(446937832);
  const heading = Math.atan2(ne[1]-nw[1], ne[0]-nw[0]);
  const batch = (mat: THREE.Material) => new Members(g,mat);
  const m = {
    rose: batch(exteriorFinish(finish('Rose stone',0xd1ac98,.064,.52,.093),'cladding')),
    plinth: batch(heritageFinish(finish('Red granite',0x986f61,.13,.29,.115),'granite')),
    silver: batch(finish('Silver cladding',0xb8bfc1,.46,.31,.121)),
    sash: batch(finish('Anodised aluminium',0x465767,.53,.266,.127)),
    dark: batch(finish('Graphite',0x263340,.18,.44,.173)),
    cobalt: batch(finish('Blue enamel',0x153678,.18,.31,.229)),
    glass: batch(regentGlass(finish('Clear glass',0xacc9d0,.082,.127,.001))),
    mirror: batch(curtain(finish('Blue reflective glass',0x537c9b,.274,.215,.001),'laminate')),
    windows: batch(curtain(finish('Window pairs',0x698398,.247,.25,.001),'bluecap')),
    fins: batch(finish('Louvre backing',0x476378,.33,.325,.072)),
    stone: batch(exteriorFinish(finish('Ivory marble',0xe0d6bc,.087,.23,.19),'marble')),
    pave: batch(exteriorFinish(finish('Pavement',0xb6b0a8,.06,.73,.106),'court')),
    brass: batch(heritageFinish(finish('Brass trim',0xd1a357,.425,.31,.367),'bronze')),
    walnut: batch(heritageFinish(finish('Walnut',0x865237,.04,.48,.26),'wood')),
    porcelain: batch(regentFinish(finish('Porcelain',0xf4ede0,.031,.54,.284),'solid')),
    carpet: batch(regentFinish(finish('Wool carpet',0x687577,.015,.83,.166),'rug')),
    leather: batch(regentFinish(finish('Teal upholstery',0x28616a,.061,.42,.301),'cloth')),
    saddle: batch(regentFinish(finish('Cognac upholstery',0xc47a4f,.032,.53,.291),'linen')),
    lamp: batch(regentFinish(finish('Warm fixtures',0xffedcd,.079,.339,1.165),'shade')),
    opal: batch(finish('White channel letters',0xd6e8ff,.096,.29,1.49)),
    red: batch(finish('Red enamel',0xc62631,.172,.31,1.09)),
    display: batch(finish('Marine displays',0x266985,.134,.26,.88)),
    leaves: batch(finish('Broadleaf plants',0x35663d,.013,.79,.174)),
    bud: batch(finish('Young leaves',0x729649,.016,.75,.15)),
    wash: batch(outlineLight(finish('Crown light',0x80b6ff,.017,.47,1.126))),
  };
  for (const mat of [m.leaves,m.bud,m.wash,m.silver,m.fins]) mat.material.side = THREE.DoubleSide;
  m.wash.material.opacity = .52;
  function box(mat: Members, x:number,y:number,z:number, w:number,h:number,d:number, yaw=0) {
    if (yaw) g.add(new THREE.BoxGeometry(w,h,d).rotateY(-yaw),mat.material,[x,y,z]);
    else g.box([w,h,d],[x,y,z],mat.material);
  }
  function part(mat: Members, f:Face, x:number,y:number,d:number, w:number,h:number,depth:number) {
    panel(g,f,[w,h,depth],[x,y,d],mat.material);
  }
  function sheet(mat: Members, f:Face, w:number,b:number,t:number, d=0, x=0, u=0, v=0, bays=1, levels=1) {
    mat.quad(f(x+w/2,b,d),f(x+w/2,t,d),f(x-w/2,t,d),f(x-w/2,b,d),u,v,u+bays,v+levels);
  }
  function floor(mat: Members, ring:Plan, y:number, height:number, holes?: Plan[]) {
    if (!holes) return g.extrude({points:ring},y,height,mat.material);
    // The pierced gallery can triangulate three points on the same street
    // frontage. Cull straight caps before rotating the survey frame.
    const geo=new THREE.ExtrudeGeometry(shanghaiShape({points:ring,holes}),{depth:height,bevelEnabled:false});
    removeCollinearCaps(geo);
    g.add(geo.rotateX(-pi/2),mat.material,[0,y,0]);
  }
  function cylinder(mat: Members, x:number,y:number,z:number,r:number,h:number, bottom=r, segments=12) {
    g.add(new THREE.CylinderGeometry(r,bottom,h,segments),mat.material,[x,y,z]);
  }
  function label(mat: Members, f:Face, text:string, at:Vec3,w:number,h:number, depth=.043) {
    wordmark(g,f,font,text,at,w,h,mat.material,{weight:0,spacing:.04,curveSegments:1,depth});
  }
  function plant(x:number,y:number,z:number, size=1) {
    cylinder(m.plinth,x,y+.29*size,z,.302*size,.58*size,.219*size,12);
    cylinder(m.brass,x,y+.535*size,z,.305*size,.039*size,.306*size,12);
    cylinder(m.dark,x,y+.583*size,z,.283*size,.021*size);
    for (let j=0;j<18;j++) {
      const phi = j*2.4+x, reach = .48-.013*j, h = .96+.039*j;
      const at = (s:number, height:number, t=0):Vec3 => [x+size*(s*reach*Math.cos(phi)-t*Math.sin(phi)),
        y+size*height,z+size*(s*reach*Math.sin(phi)+t*Math.cos(phi))];
      const leaf = j%3===1 ? m.bud : m.leaves;
      for (const sign of signs) {
        const a=at(.65,h-.1,sign*.093);
        leaf.triangle(at(.08,.58),a,at(.64,h));
        leaf.triangle(at(.64,h),a,at(1,h-.25+j*.018));
      }
    }
  }
  function group() {
    Object.values(m).forEach(mat=>mat.flush());
    const result = site.group();
    const lined = new Set([m.porcelain,m.carpet,m.leather,m.saddle,m.lamp].map(b=>b.material));
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      const geo=mesh.geometry;
      if (lined.has(mesh.material)) {
        // Interior UV channels store ambient and bounced light. The soffit
        // over the escalators is open to the same lantern as the entry.
        const {position:p,normal,uv}=geo.attributes;
        for (let i=0;i<p.count;i++) {
          const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
          const h=y>office-1 ? office : y>=balcony-.05 ? balcony : entry;
          const edge=Math.max(Math.abs(x)/rx,Math.abs(z)/rz);
          const contact=Math.max(0,1-3.5*Math.abs(y-h))*(1-Math.abs(normal.getY(i)));
          const lamp=h===office ? (Math.abs(x)-7.42)**2+(z+5.38)**2 : x*x+(z+10.188)**2;
          uv.setXY(i,.78+.174*edge-.248*contact,.041+.194/(1+lamp*.31)+.058*Math.max(0,normal.getY(i)));
        }
      }
      geo.rotateY(-heading);
    }
    return result;
  }
  return {g,m,box,part,sheet,floor,cylinder,label,plant,group};
}
export type Ocean = ReturnType<typeof oceanKit>;
