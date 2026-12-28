import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, localFace, planPoint, wordmark, type Face, type Lot, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const pi = Math.PI, signs = [-1, 1] as const;
export const heading = 70.5 * pi / 180;
export const grade = .21, lobby = grade + 7 * .145, podium = 26.65;
export const pitch = 3.49, office = podium + 20 * pitch, roof = podium + 22 * pitch;
export const street = localFace(0, 0, 0);
export const elevations = [street, localFace(0, 0, pi/2), localFace(0, 0, pi), localFace(0, 0, -pi/2)];

// 379 Pudong South Road. In this frame +Z faces the avenue and +X
// runs towards Yinzhou Street. Each of the four elevations bows outward
// between the broad corner pylons, as in the office letting plan.
const end = 15.2, bulge = 18.65 - end, radius = (end * end + bulge * bulge) / (2 * bulge);
export const arc = (u: number) => 18.65 - radius + Math.sqrt(radius * radius - u * u);
export const divisions = [-end, -13.5, -11.7, -9.72, -7.74, -5.88, -4.02, -2.01, 0, 2.01, 4.02, 5.88, 7.74, 9.72, 11.7, 13.5, end];
export const path = (a: number, b: number) => [a, ...divisions.filter(x => x > a && x < b), b];
export const towerPlan: Plan = elevations.flatMap(f => divisions.slice(1).reverse().map(x => planPoint(f, x, arc(x))));
export const tangent = (f: Face, x: number, setback = 0): Face => {
  const d = arc(x) - setback;
  const angle = Math.asin(-x / radius);
  return (u,y,z = 0) => f(x + u*Math.cos(angle) - z*Math.sin(angle), y, d + u*Math.sin(angle) + z*Math.cos(angle));
};

export function studio(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Jin Sui Mansion', [673.75, 1346.65], lots, material);
  const {g, finish} = site;
  const mat = (m: THREE.Material) => new Members(g, m);
  const m = {
    blue: mat(curtain(finish('Turquoise centre lights',0x3587a7,.245,.176,.001),'crease')),
    sky: mat(curtain(finish('Insulated bays',0x305673,.234,.195,.001),'laminate')),
    trade: mat(curtain(finish('Bank glazing',0x355569,.268,.194,.001),'entrance')),
    clear: mat(regentGlass(finish('Vision glass',0xb5d9db,.145,.106,.001))),
    pearl: mat(exteriorFinish(finish('Porcelain metal panels',0xe1e1d9,.331,.338,.114),'aluminium')),
    pale: mat(exteriorFinish(finish('Limestone liners',0xcac6bc,.05,.653,.113),'cladding')),
    stone: mat(heritageFinish(finish('Flamed granite',0x857f79,.076,.518,.141),'granite')),
    floor: mat(heritageFinish(finish('Polished granite',0xe3ddce,.146,.166,.365),'granite')),
    jade: mat(heritageFinish(finish('Verde marble',0x20433b,.177,.144,.236),'granite')),
    white: mat(galleryLight(finish('Warm porcelain',0xf6f3e9,.054,.54,.317))),
    steel: mat(galleryLight(finish('Satin nickel',0xabb6bc,.524,.257,.195))),
    dark: mat(finish('Bronze weathering',0x364247,.435,.311,.106)),
    louver: mat(exteriorFinish(finish('Louvred grilles',0x566469,.409,.48,.051),'louvre')),
    plaza: mat(exteriorFinish(finish('Flagstone court',0xb2a99f,.062,.641,.102),'court')),
    ash: mat(heritageFinish(finish('Oak',0xcaa575,.071,.426,.289),'wood')),
    walnut: mat(heritageFinish(finish('Walnut',0x774931,.088,.475,.25),'wood')),
    ink: mat(galleryLight(finish('Ink leather',0x262a2c,.085,.499,.293))),
    grey: mat(galleryLight(finish('Wool',0x76878f,.042,.871,.289))),
    brass: mat(heritageFinish(finish('Gilt bronze',0xd0a45a,.41,.271,.457),'bronze')),
    bronze: mat(heritageFinish(finish('Patinated casting',0x615e4a,.47,.418,.263),'bronze')),
    teal: mat(finish('Mineral blue',0x126b74,.209,.261,.46)),
    red: mat(finish('Cinnabar',0xb53d2e,.112,.368,.49)),
    leaf: mat(finish('Camellia',0x325a36,.018,.731,.205)),
    lime: mat(finish('New shoots',0x839b3e,.029,.698,.182)),
    crown: mat(plantMaterial(finish('Camphor sprays',0xc6d3a7,.016,.853,.011))),
    strip: mat(galleryLight(finish('Warm light strips',0xffdfaa,.047,.313,1.536))),
    lamp: mat(galleryLight(finish('Porcelain diffusers',0xfff8ed,.04,.338,1.265))),
    exit: mat(finish('Aviation marker',0xff442e,.1,.278,2.03)),
  };
  for (const member of [m.leaf,m.lime,m.red,m.teal,m.brass,m.steel]) member.material.side = THREE.DoubleSide;

  // Leave faces separate for hard normals and use one batch per finish.
  function box(mat: Members, x: number, y: number, z: number, w: number, h: number, d: number, f: Face = street) {
    const a = x-w/2, b = x+w/2, u = y-h/2, v = y+h/2, p = z-d/2, q = z+d/2;
    const a0 = f(a,u,p), a1 = f(a,v,p), b0 = f(b,u,p), b1 = f(b,v,p);
    const c0 = f(b,u,q), c1 = f(b,v,q), d0 = f(a,u,q), d1 = f(a,v,q);
    mat.quad(a0,a1,b1,b0,0,0,w,h);
    mat.quad(b0,b1,c1,c0,0,0,d,h);
    mat.quad(c0,c1,d1,d0,0,0,w,h);
    mat.quad(d0,d1,a1,a0,0,0,d,h);
    mat.quad(a1,d1,c1,b1,0,0,w,d);
    mat.quad(d0,a0,b0,c0,0,0,w,d);
  }
  function slab(mat: Members, points: Plan, lo: number, hi: number) {
    g.extrude({points},lo,hi-lo,mat.material);
  }
  function cylinder(mat: Members, x: number, y: number, z: number, r: number, h: number, foot = r, n = 16) {
    g.add(new THREE.CylinderGeometry(r,foot,h,n),mat.material,[x,y,z]);
  }
  function ring(mat: Members, x: number, y: number, z: number, r: number, width: number, count = 24, down = false) {
    g.add(new THREE.RingGeometry(r-width,r,count).rotateX(down ? pi/2 : -pi/2),mat.material,[x,y,z]);
  }
  function mark(mat: Members, f: Face, text: string, p: Vec3, width: number, h: number, depth = .026) {
    wordmark(g,f,font,text,p,width,h,mat.material,{weight:0,depth,spacing:.075,curveSegments:2});
  }
  function light(x: number, y: number, z: number, r = .075) {
    cylinder(m.dark,x,y-.021,z,r+.022,.049,r+.018,10);
    cylinder(m.lamp,x,y-.045,z,r,.014,r,10);
  }
  function complete() {
    for (const part of Object.values(m)) part.flush();
    const group = site.group();
    for (const mesh of group.children as THREE.Mesh[]) mesh.geometry.rotateY(-heading);
    return group;
  }
  return {m, g, box, slab, cylinder, ring, mark, light, complete};
}
export type Kit = ReturnType<typeof studio>;
