import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, localFace, onFace, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { outlineLight } from './space-shanghai-outline-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const pi = Math.PI, both = [-1, 1] as const;
export const court = .21, hall = 1.225, second = 5.83, office = 12.71, plinth = 16.15;
export const rear = 15.736, lifts = 22.463;
export const moduleY = 3.4, highEaves = plinth + 16 * moduleY, lowEaves = plinth + 14 * moduleY;
export const west = -32.16, east = 40.06, north = -17.04, south = 24.32;
export const towerW = 7.23, towerE = 29.79, towerS = 20.44, towerN = north;
export const wingN = -2.33, wingS = 17.19, wingE = 2;
export const lantern: Point = [8.62, 1.68];
export const lanternR = 9.65;
export const entrance = localFace(-.125, -9.685, pi*.75);
export const inside = (u: number, y: number, d: number) => entrance(u, hall+y, -d);

export function linjiangKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Linjiang Huayuan Building', [337, 4257], lots, material);
  const { g, finish } = site;
  const way = site.outline(474384479);
  // The long Li Chuan Matou Street kerb gives the axes. The open notch in
  // the north-west is the arrival court, not a second building footprint.
  const bearing = Math.atan2(way[4][1]-way[5][1], way[4][0]-way[5][0]);
  const part = (m: THREE.Material) => new Members(g, m);
  const lit = (role: string, tint: number, gain: number) => {
    const surface = finish(role, tint, .04, .53, gain);
    galleryLight(surface);
    return part(surface);
  };
  const m = {
    shell: part(exteriorFinish(finish('Rose granite panels', 0xd2c1b4, .06, .607, .105), 'cladding')),
    blocks: part(heritageFinish(finish('Split face plinth', 0xb6aa9e, .047, .689, .087), 'ashlar')),
    grey: part(finish('Setbacks and window sills', 0x827f7a, .16, .614, .082)),
    frame: part(finish('Charcoal frames', 0x353f44, .475, .352, .085)),
    steel: part(finish('Stainless channels', 0xb0b7b7, .64, .272, .183)),
    window: part(curtain(finish('Office window strips', 0x53636a, .342, .21, .001), 'laminate')),
    blue: part(curtain(finish('Blue glass drum', 0x7f9caa, .366, .184, .001), 'crease')),
    clear: part(regentGlass(finish('Clear public windows', 0xc9e1e2, .093, .159, .001))),
    bronze: part(heritageFinish(finish('Bronze door drums', 0xa97658, .411, .361, .242), 'bronze')),
    lamp: lit('Opal lamps', 0xffedcd, 1.97),
    plaster: lit('Chalk ceilings', 0xedeae2, .379),
    marble: part(regentFinish(finish('Ivory marble', 0xebddca, .055, .317, .348), 'calacatta')),
    vein: part(regentFinish(finish('Espresso stone inlay', 0x705444, .081, .301, .274), 'rose')),
    cedar: part(heritageFinish(finish('Carved rosewood', 0x995034, .12, .462, .331), 'wood')),
    oak: part(regentFinish(finish('Maple desks', 0xd4b28d, .057, .494, .304), 'oak')),
    leaf: part(finish('Cycads and palms', 0x49723b, .038, .634, .245)),
    jade: part(finish('Sea green enamel', 0x129284, .124, .324, .348)),
    sign: part(finish('Porcelain blue notices', 0x146fa4, .142, .32, .442)),
    tile: part(heritageFinish(finish('Grey courtyard setts', 0xb5b0aa, .052, .751, .07), 'paving')),
    carpet: part(regentFinish(finish('Slate carpet', 0x627681, .03, .907, .275), 'rug')),
    black: part(finish('Dark seats and equipment', 0x292c2b, .083, .513, .196)),
    smoke: part(architecturalGlass(finish('Tinted desk screens', 0x668999, .13, .282, .001))),
    rust: part(finish('Oxide red intarsia', 0xb16550, .067, .339, .283)),
    amber: part(outlineLight(finish('Lantern and canopy glow', 0xffd9a1, .06, .459, 1.56))),
  };
  for (const b of [m.shell, m.blocks, m.grey, m.frame, m.steel, m.bronze, m.plaster, m.marble, m.vein,
    m.cedar, m.leaf, m.black, m.oak, m.lamp, m.rust, m.amber]) b.material.side = THREE.DoubleSide;
  m.amber.material.opacity = .68;
  m.smoke.material.opacity = .48;

  const box = (b: Members, x: number, y: number, z: number, w: number, h: number, d: number) =>
    g.box([w,h,d], [x,y,z], b.material);
  const rect = (b: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number) =>
    panel(g, f, [w,h,d], [x,y,z], b.material);
  const slab = (b: Members, points: Plan, y: number, h: number) =>
    g.extrude({ points }, y, h, b.material);
  const round = (b: Members, p: Vec3, radius: number, h: number, foot = radius, count = 12) =>
    g.add(new THREE.CylinderGeometry(radius,foot,h,count),b.material,p);
  const pane = (b: Members, f: Face, l: number, r: number, bottom: number, top: number, z: number,
    col = 0, row = 0, cols = 1, rows = 1) => {
    b.quad(f(r,bottom,z), f(r,top,z), f(l,top,z), f(l,bottom,z), col+cols,row,col,row+rows);
  };
  const print = (b: Members, f: Face, text: string, p: Vec3, w: number, h: number) => {
    const face = new THREE.ShapeGeometry(font.generateShapes(text,1),2);
    face.computeBoundingBox();
    const extents = face.boundingBox!.getSize(new THREE.Vector3());
    face.center().scale(w/extents.x,h/extents.y,1).translate(...p);
    onFace(g,f,face,b.material);
  };
  // Add diffuse occlusion in the existing room UV channels, without
  // transparent shadow decals or extra light passes. Furniture registers
  // its footprint in the same axes used to position it. The ground-floor
  // coordinates follow the chamfered entrance, 4F uses the street axes.
  type Footprint = { u:number; v:number; a:number; b:number; fade:number; opacity:number };
  const floors = { ground: [] as Footprint[], upper: [] as Footprint[] };
  const footprint = (level: keyof typeof floors, u:number, v:number, width:number, depth:number,
    fade=.52, opacity=.39) => floors[level].push({ u, v, a:width/2, b:depth/2, fade, opacity });
  function exposure(x:number, z:number, upper:boolean) {
    const u = upper ? x : (z+9.685-x-.125)*Math.SQRT1_2;
    const v = upper ? z : (z+9.685+x+.125)*Math.SQRT1_2;
    let occlusion = 0;
    for (const p of upper ? floors.upper : floors.ground) {
      const du=Math.max(0,Math.abs(u-p.u)-p.a);
      if (du>=p.fade) continue;
      const dv=Math.max(0,Math.abs(v-p.v)-p.b);
      if (dv>=p.fade) continue;
      const t=Math.min(1,Math.sqrt(du*du+dv*dv)/p.fade);
      occlusion+=p.opacity*(1-t*t*(3-2*t));
    }
    return Math.max(.31,1-occlusion);
  }
  // Walls receive more daylight close to the two actual glazed faces.
  const lighting = (geo: THREE.BufferGeometry) => {
    const { position: p, normal: n, uv } = geo.attributes;
    for (let i=0; i<p.count; i++) {
      const x=p.getX(i), z=p.getZ(i), y=p.getY(i), ny=n.getY(i);
      const upper = y > office-.6;
      const reach = upper ? Math.min(east-x,z-north) : ((x+.125)+(z+9.685))*Math.SQRT1_2;
      const daylight = Math.max(0,1-Math.max(0,reach)/7) * (upper && x<26.94 && z > -11.566 ? .48 : 1);
      const rise=Math.abs(y-(upper ? office : hall));
      const contact = Math.max(0,1-rise/.31)*(1-Math.abs(ny));
      const gain=ny>.9 && rise<.026 ? exposure(x,z,upper) : 1;
      uv.setXY(i,(.842+.081*ny+.071*daylight-.231*contact)*gain,(.125+.124*daylight+.058*Math.max(0,ny))*gain);
    }
  };
  function group() {
    const interiors = new Set([m.marble,m.vein,m.oak,m.carpet].map(b => b.material));
    for (const b of Object.values(m)) b.flush();
    const group = site.group();
    for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      if (interiors.has(mesh.material)) lighting(mesh.geometry);
      // The exporter requires a translation-only group. Keep the actual
      // survey rotation on the local meshes, including transparent panes.
      mesh.geometry.rotateY(-bearing);
      mesh.geometry.computeBoundingSphere();
    }
    return group;
  }
  return { m, g, box, rect, slab, round, pane, print, footprint, group };
}
export type Kit = ReturnType<typeof linjiangKit>;
