import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, onFace, type Face, type Lot } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import { regentFinish } from './space-bund-regent-interiors-finish';
import type { Vec3 } from './space-state';

export const grade = .21, lobby = 1.81, gallery = 6.61, terrace = 21.71, dining = 32.31;
export const roof = 39.71;
export const sides = [-1, 1] as const;
// Local east runs along the Shibo Avenue elevation. The site transform is
// translation only, including the glass and roof lights above the atrium.
export function expoKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Shanghai Expo Center', [-1390.45, 7211.55], lots, material);
  const { g, finish } = site;
  const [, sw, se] = site.outline(301872135);
  const heading = Math.atan2(se[1] - sw[1], se[0] - sw[0]);
  const batch = (m: THREE.Material) => new Members(g, m);
  const m = {
    stone: batch(exteriorFinish(finish('Honed granite', 0xadaba6, .076, .63, .126), 'cladding')),
    floor: batch(regentFinish(finish('Pale marble', 0xd9d3c8, .087, .39, .242), 'calacatta')),
    court: batch(exteriorFinish(finish('Paved approach', 0xadaba5, .05, .72, .09), 'terrace')),
    lining: batch(exteriorFinish(finish('Soffit panels', 0xc8c7bf, .28, .45, .143), 'aluminium')),
    silver: batch(finish('Silver anodising', 0xc1c6c4, .51, .33, .159)),
    metal: batch(finish('Graphite aluminium', 0x42464a, .42, .38, .085)),
    recess: batch(finish('Shadow gaps', 0x202528, .12, .54, .046)),
    mesh: batch(exteriorFinish(finish('Woven metal', 0x9d9d99, .41, .41, .125), 'bronze')),
    louvre: batch(exteriorFinish(finish('Service louvres', 0x565a5b, .34, .56, .06), 'louvre')),
    folded: batch(curtain(finish('Folding curtain', 0x748793, .36, .206, .001), 'crease')),
    windows: batch(curtain(finish('Exhibition windows', 0x627584, .31, .22, .001), 'laminate')),
    glass: batch(regentGlass(finish('River glazing', 0xaac6cb, .21, .148, .001))),
    clear: batch(architecturalGlass(finish('Light wells', 0x7fa2ad, .27, .164, .001))),
    oak: batch(regentFinish(finish('Honey oak', 0xbb8357, .045, .46, .28), 'walnut')),
    walnut: batch(regentFinish(finish('Smoked walnut', 0x754230, .055, .41, .27), 'walnut')),
    felt: batch(regentFinish(finish('Auditorium carpet', 0x754043, .019, .89, .18), 'rug')),
    garnet: batch(regentFinish(finish('Seat upholstery', 0xb52a32, .012, .76, .34), 'velvet')),
    red: batch(finish('Curtain folds', 0x861621, .02, .78, .243)),
    shell: batch(finish('Ivory acoustic shell', 0xeee5d5, .065, .59, .296)),
    bronze: batch(finish('Champagne trim', 0xd2ad72, .54, .31, .41)),
    white: batch(finish('Opal light', 0xfff2d9, .047, .29, 1.68)),
    warm: batch(finish('Warm light', 0xffc97c, .052, .27, 2.52)),
    blue: batch(finish('Blue graphic', 0x367b94, .14, .39, .729)),
    leaf: batch(bedding(finish('Fern leaves', 0x395f38, .03, .77, .183))),
    shoots: batch(bedding(finish('Green wall', 0x76914c, .018, .79, .227))),
    pv: batch(finish('Solar cells', 0x50596c, .29, .28, .014)),
    fabric: batch(regentFinish(finish('Linen', 0xddd0b7, .036, .75, .32), 'linen')),
  };
  for (const part of [m.glass, m.clear, m.mesh, m.silver, m.bronze, m.metal, m.recess, m.shell,
    m.white, m.warm, m.garnet, m.red, m.oak, m.walnut, m.fabric, m.leaf, m.shoots, m.blue, m.pv]) {
    part.material.side = THREE.DoubleSide;
  }

  // Most repeated sections have no exposed end faces. Send just their
  // visible sides in one buffer per finish, including all seats and fins.
  function box(part: Members, x: number, y: number, z: number, w: number, h: number, d: number) {
    const l = x - w / 2, r = x + w / 2, b = y - h / 2, t = y + h / 2;
    const n = z - d / 2, s = z + d / 2;
    part.quad([l,b,n], [l,t,n], [r,t,n], [r,b,n]);
    part.quad([r,b,s], [r,t,s], [l,t,s], [l,b,s]);
    part.quad([l,b,s], [l,t,s], [l,t,n], [l,b,n]);
    part.quad([r,b,n], [r,t,n], [r,t,s], [r,b,s]);
    part.quad([l,t,n], [l,t,s], [r,t,s], [r,t,n], l,n,r,s);
    part.quad([r,b,n], [r,b,s], [l,b,s], [l,b,n], r,n,l,s);
  }
  function slab(part: Members, l: number, r: number, n: number, s: number, y: number, depth = .35) {
    box(part, (l+r)/2, y-depth/2, (n+s)/2, r-l-.002, depth, s-n-.002);
  }
  // Each riser meets the upper tread. A 2 mm return inside the next
  // step keeps both contact surfaces contiguous after Float32 rotation
  // into the world frame, including near the 7 km northing.
  function tread(part: Members, l: number, r: number, n: number, s: number, y: number, depth: number) {
    const alongX = r-l < s-n;
    box(part, (l+r)/2, y-depth/2, (n+s)/2, r-l+(alongX?.004:-.002), depth, s-n+(alongX?-.002:.004));
  }
  // Winding faces the viewer. Each UV unit addresses one pane in the
  // existing curtain shaders, even on the short returns of folded bays.
  function pane(part: Members, f: Face, l: number, r: number, b: number, t: number, d = 0,
    cols = 1, rows = 1, u = 0, v = 0) {
    part.quad(f(r,b,d), f(r,t,d), f(l,t,d), f(l,b,d), u+cols-.005,v+.008,u+.005,v+rows-.008);
  }
  function drum(part: Members, x: number, y: number, z: number, r: number, h: number, base = r, seg = 12) {
    g.add(new THREE.CylinderGeometry(r, base, h, seg), part.material, [x, y, z]);
  }
  function sign(part: Members, f: Face, label: string, u: number, y: number, out: number, w: number, h: number) {
    const geo = new THREE.ShapeGeometry(font.generateShapes(label, 1), 2);
    geo.computeBoundingBox();
    const centre = geo.boundingBox!.getCenter(new THREE.Vector3());
    const span = geo.boundingBox!.getSize(new THREE.Vector3());
    geo.translate(-centre.x,-centre.y,0).scale(w/span.x,h/span.y,1);
    // Collinear samples on the flat signs remain collinear after rotation.
    const pos=geo.getAttribute('position'), idx=geo.index!.array, keep:number[]=[];
    for (let i=0;i<idx.length;i+=3) {
      const a=idx[i],b=idx[i+1],c=idx[i+2],x=pos.getX(a),y0=pos.getY(a);
      if (Math.abs((pos.getX(b)-x)*(pos.getY(c)-y0)-(pos.getX(c)-x)*(pos.getY(b)-y0))>5e-7) keep.push(a,b,c);
    }
    geo.setIndex(keep);
    onFace(g,f,geo.translate(u,y,out),part.material);
  }
  function guard(a: Vec3, b: Vec3) {
    const lift = ([x,y,z]:Vec3,h:number):Vec3 => [x,y+h,z];
    m.glass.quad(lift(a,.091),lift(a,1.081),lift(b,1.081),lift(b,.091));
    m.metal.strut(lift(a,.062),lift(b,.062),.119);
    m.silver.strut(lift(a,1.094),lift(b,1.094),.083);
  }
  function group() {
    for (const part of Object.values(m)) part.flush();
    const result = site.group();
    const indoor=[m.floor,m.oak,m.walnut,m.felt,m.garnet,m.fabric].map(p=>p.material);
    for (const child of result.children as THREE.Mesh[]) {
      // The Regent shader reserves UV for ambient and lamp bounce.
      // Its wood, marble and velvet grain are anchored to position.
      const geometry:THREE.BufferGeometry=child.geometry;
      if (indoor.includes(child.material as THREE.Material)) {
        const {position,normal,uv}=geometry.attributes;
        for(let i=0;i<position.count;i++) {
          const up=normal.getY(i), river=Math.max(0,1-Math.abs(position.getZ(i)+47)/11);
          const shade=child.material===m.garnet.material ? 1-uv.getY(i) : 0;
          const ambient=.754+.105*up+.109*river-.42*shade;
          const light=(child.material===m.floor.material ? .106 : .181)+.055*river+.05*up-.126*shade;
          uv.setXY(i,ambient,light);
        }
      }
      geometry.rotateY(-heading);
    }
    return result;
  }
  return {g, m, box, slab, tread, drum, pane, sign, guard, group};
}
export type Expo = ReturnType<typeof expoKit>;
export const south = localFace(0,0,0), north = localFace(0,0,Math.PI);
export const east = localFace(0,0,-Math.PI/2), west = localFace(0,0,Math.PI/2);
