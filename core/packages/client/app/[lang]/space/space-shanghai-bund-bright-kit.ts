import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import {
  between, block, front, length, localFace, onFace, panel, planPoint, wall, wordmark,
  type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { outlineLight } from './space-shanghai-outline-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const pair = [-1, 1] as const;
export const pi = Math.PI;
export const pavement = .21, hall = .81;
export const base = 27.87, pitch = 3.12, rows = 22;
export const shoulder = base + rows * pitch + .83, lantern = pavement + 110.45;
export const floor = (i: number) => base + i * pitch + (i >= 13 ? .83 : 0);
export const officeRow = 16, office = floor(officeRow);
export const centre: Point = [10.74, -1.33];
export const xDoor = 8.15;

// The plan is aligned with Jinling Road. The short, folded bay between the two
// signed elevations appears above the north-east corner of the banking hall.
const half: Plan = [
  [2.23, -15.34], [24.27, -15.34], [24.27, -13.91], [27.85, -13.91],
  [30.43, -10.47], [28.65, -7.21], [29.96, -6.51],
];
export const shaft: Plan = [...half, ...half.map(([x,z]): Point => [2*centre[0]-x, 2*centre[1]-z])];
export const east = front(shaft[6], shaft[7]);

type Patch = [face: Face, left: number, right: number, back: number, front: number];

export function brightKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Guangming Finance Mansion', [-1073, 2163], lots, material);
  const { g, finish } = site;
  const way = site.outline(1156865543);
  const bearing = Math.atan2(way[1][1] - way[0][1], way[1][0] - way[0][0]);
  const c = Math.cos(bearing), s = Math.sin(bearing);
  const [sw,se,point,nw,returnWest] = way.map(([x,z]): Point => [c*x+s*z, c*z-s*x]);
  // The map closes the acute point. In the photographs a short flat return
  // and a corbelled glass oriel cut off the tip of this triangle.
  const northEnd = between(point, nw, 6.93 / length(point,nw));
  const bend = between(point, se, 6.93 / length(point,se));
  const podium: Plan = [nw, northEnd, bend, se, sw, returnWest];
  const door = localFace(xDoor, se[1], 0);
  const bank = front(bend, se);
  const batch = (m: THREE.Material) => new Members(g,m);
  const lit = (title: string, color: number, gain: number) => {
    const mat = finish(title, color, .046, .5, gain);
    galleryLight(mat);
    return batch(mat);
  };
  const m = {
    limestone: batch(heritageFinish(finish('Jinling limestone', 0xd9c9b3, .046, .593, .095), 'ashlar')),
    facing: batch(exteriorFinish(finish('Sandstone piers', 0xc2ab8d, .065, .602, .129), 'cladding')),
    trim: batch(heritageFinish(finish('Cut stone mouldings', 0xe9decb, .073, .54, .134), 'trim')),
    sill: batch(finish('Fluted spandrel panels', 0xc6c3be, .257, .471, .152)),
    shadow: batch(finish('Reveals and undercuts', 0x74645b, .093, .608, .104)),
    court: batch(heritageFinish(finish('Entrance paving', 0xb7aba0, .054, .723, .081), 'paving')),
    window: batch(curtain(finish('Individual windows', 0x3c515f, .283, .186, .001), 'laminate')),
    blue: batch(curtain(finish('Glazed lookout', 0x5c7b8c, .36, .217, .001), 'crease')),
    clear: batch(regentGlass(finish('Public rooms glazing', 0xaac7d0, .117, .173, .001))),
    bronze: batch(heritageFinish(finish('Dark bronze frames', 0x473d35, .489, .352, .123), 'bronze')),
    silver: batch(finish('Stainless steel', 0xabadae, .53, .263, .144)),
    gold: batch(heritageFinish(finish('Champagne brass', 0xe1b87d, .472, .332, .414), 'bronze')),
    white: lit('Ceiling plaster', 0xf1ebdf, .323),
    lamp: lit('Opal downlights', 0xffebbf, 1.93),
    spire: batch(finish('Crown alloy', 0xafa191, .467, .318, .263)),
    wash: batch(outlineLight(finish('Expo blue light', 0x007aff, .035, .42, 2.31))),
    ice: batch(outlineLight(finish('Blue white arch light', 0xb5e7ff, .034, .38, 2.23))),
    signs: batch(finish('Channel letters', 0x302a27, .164, .305, 1.39)),
    vermilion: batch(finish('Bank seal', 0xc2202c, .174, .354, .975)),
    marble: batch(regentFinish(finish('Honey marble', 0xf5dcaf, .067, .312, .323), 'rose')),
    wood: batch(heritageFinish(finish('Joinery', 0x96583c, .097, .43, .296), 'wood')),
    ink: batch(finish('Office graphite', 0x29292b, .125, .532, .237)),
    leather: batch(regentFinish(finish('Rose desk screens', 0xcf725a, .041, .647, .303), 'cloth')),
    fabric: batch(regentFinish(finish('Carpet weave', 0x647a8a, .029, .937, .24), 'rug')),
    linen: batch(regentFinish(finish('Light oak and linen', 0xf1dfc2, .078, .597, .321), 'oak')),
    leaves: batch(finish('Lobby foliage', 0x496637, .045, .577, .288)),
    glassBlue: batch(finish('Enamel blue', 0x196597, .165, .356, .57)),
    cove: lit('Backlit coves', 0xffda96, .94),
  };
  m.wash.material.opacity = .774;
  m.ice.material.opacity = .818;
  for (const p of [m.facing, m.sill, m.trim, m.limestone, m.leaves, m.spire, m.bronze,
    m.shadow, m.gold, m.marble, m.ice, m.white, m.cove, m.silver, m.fabric, m.leather]) p.material.side = THREE.DoubleSide;

  function box(mat: Members, x: number, y: number, z: number, w: number, h: number, d: number) {
    g.box([w,h,d], [x,y,z], mat.material);
  }
  function rect(mat: Members, f: Face, u: number, y: number, out: number, w: number, h: number, depth: number) {
    panel(g, f, [w,h,depth], [u,y,out], mat.material);
  }
  function drum(mat: Members, at: Vec3, r: number, h: number, bottom = r, n = 12) {
    g.add(new THREE.CylinderGeometry(r,bottom,h,n), mat.material, at);
  }
  function shape(mat: Members, ring: Plan, y: number, height: number) {
    g.extrude({points:ring},y,height,mat.material);
  }
  function sign(mat: Members, f: Face, label: string, at: Vec3, w: number, h: number, depth = .035) {
    wordmark(g,f,font,label,at,w,h,mat.material,{weight:0,depth,curveSegments:2,spacing:.065});
  }
  function print(mat: Members, f: Face, label: string, at: Vec3, w: number, h: number) {
    // Printed plaques use the cap only. Save channel sides for raised letters.
    const geo = new THREE.ShapeGeometry(font.generateShapes(label,1),2);
    geo.computeBoundingBox();
    const size = geo.boundingBox!.getSize(new THREE.Vector3());
    geo.center().scale(w/size.x,h/size.y,1).translate(...at);
    onFace(g,f,geo,mat.material);
  }
  function disc(mat: Members, f: Face, at: Vec3, r: number, depth: number, segments = 20) {
    onFace(g,f,new THREE.CylinderGeometry(r,r,depth,segments).rotateX(pi/2).translate(...at),mat.material);
  }
  function pane(mat: Members, f: Face, left: number, right: number, lo: number, hi: number, out: number,
    col = 0, row = 0, width = 1, height = 1) {
    mat.quad(f(right,lo,out),f(right,hi,out),f(left,hi,out),f(left,lo,out),
      col,row,col+width,row+height);
  }
  // Only the furnished parts of the floor need a fine grid for interpolating
  // chair, desk and plant contact. Punch each patch out of the large cap.
  function slab(mat: Members, points: Plan, level: number, thickness: number, patches: Patch[]) {
    const holes: Plan[] = [];
    for (const [f,l,r,b,t] of patches) {
      holes.push([planPoint(f,l,b),planPoint(f,r,b),planPoint(f,r,t),planPoint(f,l,t)]);
      const nx=Math.ceil((r-l)/.608), nz=Math.ceil((t-b)/.608);
      const v=(i:number,j:number)=>f(l+(r-l)*i/nx,level,b+(t-b)*j/nz);
      for (let i=0;i<nx;i++) for (let j=0;j<nz;j++)
        mat.quad(v(i,j),v(i,j+1),v(i+1,j+1),v(i+1,j));
    }
    wall(g,points,level-thickness,level,mat.material);
    const plate=(y:number,gaps:Plan[])=>{
      const geo=new THREE.ShapeGeometry(shanghaiShape({points,holes:gaps})).rotateX(-pi/2);
      g.add(geo,mat.material,[0,y,0]);
    };
    plate(level,holes);
    plate(level-thickness,[]);
  }
  const feet: [x:number, y:number, z:number, radius:number][] = [];
  function foot([x,y,z]:Vec3, radius:number) {
    feet.push([x,y,z,radius]);
  }
  function roomLight(geo: THREE.BufferGeometry) {
    // The shared Regent finish decodes visibility and diffuse lamp return
    // from UV. Work in the same unrotated coordinates as the furniture.
    const {position:p,normal,uv}=geo.attributes;
    for (let i=0;i<p.count;i++) {
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i), ny=normal.getY(i);
      const high=y>office-1, h=y-(high?office:hall);
      const floorShade=Math.max(0,1-3.97*Math.abs(h));
      let shade=0;
      if (floorShade && ny>.97) for (const [u,v,w,r] of feet) {
        if (Math.abs(y-v)>.25) continue;
        const radius=((x-u)**2+(z-w)**2)/(r*r);
        if (radius<5) shade=Math.max(shade,.61*Math.exp(-radius));
      }
      const window=high?Math.abs(.8732*(x-24.605)+.4873*(z-3.085)):Math.abs(z-12.991);
      const edge=1-Math.min(1,window/5.5);
      const beam=high?Math.min(1,Math.max(0,(x-4)/9)):1/(1+.184*(x-xDoor)**2);
      const ambient=.872+.083*ny+.054*edge-floorShade*(shade+.242*(1-Math.abs(ny)));
      const bounce=(.114+.129*edge+.084*beam+.064*Math.max(0,ny))*(1-shade);
      uv.setXY(i,ambient,bounce);
    }
  }
  function group() {
    for (const member of Object.values(m)) member.flush();
    const group = site.group();
    const rooms=new Set([m.marble,m.linen,m.fabric,m.leather].map(q=>q.material));
    for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      if (rooms.has(mesh.material)) roomLight(mesh.geometry);
      mesh.geometry.rotateY(-bearing);
    }
    return group;
  }
  return { g, m, group, podium, door, bank, box, rect, drum, disc, pane, shape, sign, print, slab, foot };
}
export type Bright = ReturnType<typeof brightKit>;
