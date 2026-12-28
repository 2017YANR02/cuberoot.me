import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, wordmark, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import { curtain } from './space-shanghai-curtain';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { exteriorFinish } from './space-shanghai-finishes';
import { heritageFinish } from './space-bund-heritage-finish';
import { bedding } from './space-shanghai-garden';
import { plantMaterial } from './space-shanghai-planting';
import type { Vec3 } from './space-state';

export const pi = Math.PI, pair = [-1, 1] as const;
// The two long edges of way/957643179 point 22.3/35.3 and 21.7/34.7.
// In plan x increases towards the annex, z faces the SW corner of Century
// Avenue and the ring road. The opposed entrances share this centre line.
export const heading = Math.atan2(35, 22);
export const grade = .21, foyer = grade + 8 * .15;
export const spring = 14.16, pitch = 4.11, rows = 23;
export const office = spring + (rows - 1) * pitch;
export const cap = spring + rows * pitch, top = grade + 121;
export const ceiling = office + 2.83;
export const south = localFace(0,0,0), north = localFace(0,0,pi);
export const west = localFace(0,0,pi/2), east = localFace(0,0,-pi/2);

export function charteredKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Standard Chartered Tower', [601.55,1731.35], lots, material);
  const { g, finish } = site;
  const batch = (mat: THREE.Material) => new Members(g, mat);
  const m = {
    stone: batch(exteriorFinish(finish('Peach granite',0xd6b8a3,.091,.565,.062),'cladding')),
    rose: batch(heritageFinish(finish('Honed granite',0xa97d6b,.136,.342,.092),'granite')),
    pane: batch(curtain(finish('Smoky paired lights',0x5a788b,.333,.217,.001),'laminate')),
    corner: batch(curtain(finish('Corner fins',0x425d73,.364,.187,.001),'laminate')),
    clear: batch(regentGlass(finish('Vision glass',0xc6dbe2,.194,.127,.001))),
    canopy: batch(architecturalGlass(finish('Laminated canopy',0x7ec8bb,.208,.166,.001))),
    mullion: batch(finish('Gunmetal',0x4c5861,.447,.244,.093)),
    sill: batch(finish('Spandrel frit',0x89989d,.343,.349,.071)),
    vent: batch(exteriorFinish(finish('Recessed air slots',0x465259,.375,.415,.028),'louvre')),
    alloy: batch(finish('Brushed steel',0xc4ced0,.534,.241,.144)),
    satin: batch(exteriorFinish(finish('Ivory enamel',0xefeae1,.255,.38,.226),'aluminium')),
    lamp: batch(finish('Glowing opal',0xfff3da,.064,.312,1.665)),
    amber: batch(finish('Concealed light',0xffbd71,.098,.237,2.04)),
    blue: batch(finish('Cobalt lettering',0x0553a7,.18,.268,.94)),
    lime: batch(finish('Green channel letter',0x70bf36,.123,.257,.88)),
    navy: batch(finish('Azure panels',0x133477,.175,.369,.52)),
    red: batch(finish('Crimson',0xbe403e,.162,.421,.357)),
    ground: batch(exteriorFinish(finish('Plaza paving',0xa69d93,.04,.716,.059),'promenade')),
    marble: batch(exteriorFinish(finish('Pearl marble',0xe4daca,.117,.25,.091),'marble')),
    ink: batch(heritageFinish(finish('Black granite',0x282e34,.16,.296,.131),'granite')),
    paint: batch(finish('Linen white',0xf7f2e9,.029,.55,.213)),
    maple: batch(heritageFinish(finish('Bleached oak',0xd7b798,.067,.471,.171),'wood')),
    walnut: batch(heritageFinish(finish('Walnut blades',0x9a623b,.07,.396,.159),'wood')),
    brass: batch(finish('Champagne trim',0xcfa36a,.394,.309,.193)),
    carpet: batch(exteriorFinish(finish('Carpet tiles',0x938f8a,.015,.925,.143),'terrace')),
    herb: batch(bedding(finish('Boxwood',0x3f6237,.019,.79,.108))),
    fern: batch(finish('Fern fronds',0x648a48,.016,.729,.13)),
    leaves: batch(plantMaterial(finish('Plane trees',0xffffff,.015,.847,.036))),
  };
  for (const b of [m.fern, m.herb, m.red]) b.material.side = THREE.DoubleSide;

  // Emit directly into one batch per material. Face coordinates also cover
  // the angled annex and the tangents of the two different entrance drums.
  function panel(b: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number) {
    const l=x-w/2, r=x+w/2, a=y-h/2, t=y+h/2, back=z-d/2, front=z+d/2;
    const A=f(l,a,back), B=f(r,a,back), C=f(r,a,front), D=f(l,a,front);
    const E=f(l,t,back), F=f(r,t,back), G=f(r,t,front), H=f(l,t,front);
    b.quad(A,E,F,B,0,0,w,h);
    b.quad(C,G,H,D,0,0,w,h);
    b.quad(B,F,G,C,0,0,d,h);
    b.quad(D,H,E,A,0,0,d,h);
    b.quad(E,H,G,F,0,0,d,w);
    b.quad(D,A,B,C,0,0,d,w);
  }
  const box = (b: Members, x: number, y: number, z: number, w: number, h: number, d: number) =>
    panel(b,south,x,y,z,w,h,d);
  function sheet(b: Members, f: Face, x: number, lo: number, z: number, w: number, hi: number,
    u = 0, v = 0, bays = 1, floors = 1) {
    const l=x-w/2, r=x+w/2;
    b.quad(f(r,lo,z),f(r,hi,z),f(l,hi,z),f(l,lo,z),u+bays,v,u,v+floors);
  }
  function slab(b: Members, plan: Plan, lo: number, hi: number, holes: Plan[] = []) {
    g.extrude({ points: plan, holes },lo,hi-lo,b.material);
  }
  function round(b: Members, x: number, z: number, lo: number, hi: number, radius: number, foot = radius, n = 12) {
    g.add(new THREE.CylinderGeometry(radius,foot,hi-lo,n),b.material,[x,(hi+lo)/2,z]);
  }
  // An arc centred on +z, angles increasing towards +x. Leave the radial
  // ends open when the profile meets a wall, door jamb or adjacent moulding.
  function sweep(b: Members, x: number, z: number, profile: Plan, a: number, end: number, count: number) {
    const pt = (angle:number,[r,y]:Point):Vec3 => [x+r*Math.sin(angle),y,z+r*Math.cos(angle)];
    for (let i=0; i<count; i++) {
      const p=a+(end-a)*i/count, q=a+(end-a)*(i+1)/count;
      for (let j=1; j<profile.length; j++) {
        const lo=profile[j-1], hi=profile[j];
        b.quad(pt(q,lo),pt(q,hi),pt(p,hi),pt(p,lo),i+1,0,i,1);
      }
    }
  }
  function arch(b: Members, x: number, z: number, y: number, r: number, w: number,
    h: number, a: number, end: number, n = 16) {
    const lo=y-h/2,hi=y+h/2;
    sweep(b,x,z,[[r-w,lo],[r,lo],[r,hi],[r-w,hi],[r-w,lo]],a,end,n);
  }
  function text(b: Members, f: Face, name: string, at: Vec3, width: number, height: number, depth = .024) {
    wordmark(g,f,font,name,at,width,height,b.material,{ weight:0,spacing:.035,curveSegments:2,depth });
  }
  // Screen-printed lettering on thin enamel panels. The channel letters
  // elsewhere have side walls, but the graphics on these plaques are flush.
  function print(b: Members, f: Face, name: string, at: Vec3, width: number, height: number) {
    const geom=new THREE.ShapeGeometry(font.generateShapes(name,1),3);
    geom.computeBoundingBox();
    const size=geom.boundingBox!.getSize(new THREE.Vector3());
    // Straight runs in some glyphs contain sampled points on one edge.
    // Reject only zero-area caps in the glyph plane before float rotation.
    const idx=geom.getIndex()!, p=geom.getAttribute('position'), keep:number[]=[];
    for (let i=0;i<idx.count;i+=3) {
      const a=idx.getX(i), b=idx.getX(i+1), c=idx.getX(i+2);
      const cross=(p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-(p.getY(b)-p.getY(a))*(p.getX(c)-p.getX(a));
      if (Math.abs(cross)>1e-8) keep.push(a,b,c);
    }
    geom.setIndex(keep);
    geom.center().scale(width/size.x,height/size.y,1);
    const a=f(.01,0), c=f(-.01,0);
    g.add(geom.rotateY(-Math.atan2(a[2]-c[2],a[0]-c[0])),b.material,f(...at));
  }
  function build() {
    for (const b of Object.values(m)) b.flush();
    const group=site.group();
    for (const mesh of group.children as THREE.Mesh[]) mesh.geometry.rotateY(-heading);
    return group;
  }
  return { g,m,panel,box,sheet,slab,round,sweep,arch,text,print,build };
}
export type Kit = ReturnType<typeof charteredKit>;

