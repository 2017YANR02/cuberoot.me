import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  between, block, front, length, localFace, onFace, panel, planPoint, ribbon,
  type Face, type Lot, type Plan,
} from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

export type House = ReturnType<typeof fenghuaKit>;
export type Mat = THREE.Material;
export const pair = [-1, 1] as const;
export const series = (n: number) => Array.from({length:n}, (_,i) => i);
export const pavement = .21, floor = .66, upper = 6.22, terrace = 25.64;
export const galleryLength = 40;
export const linkDepth = 2.25;
export const rect = (x: number, w: number, lo: number, hi: number): Plan =>
  [[x-w/2,lo],[x+w/2,lo],[x+w/2,hi],[x-w/2,hi]];
export function arc(x: number, y: number, r: number, rise = r, n = 12, start = 0, end = Math.PI): Plan {
  return series(n + 1).map(i => {
    const a = start + i * (end - start) / n;
    return [x + r * Math.cos(a), y + rise * Math.sin(a)];
  });
}
export function light(x: number, r: number, sill: number, spring: number, rise = r, n = 12): Plan {
  return rise > 0 ? [[x-r,sill], [x+r,sill], ...arc(x,spring,r,rise,n)] : rect(x,2*r,sill,spring);
}
export const shift = (f: Face, dx: number, dz = 0): Face => (x,y,z=0) => f(x+dx,y,z+dz);
export const turn = (f: Face, side: number, x: number, z: number): Face =>
  (u,y,d=0) => f(x + side*d, y, z - side*u);
export const reverse = (f: Face, z = 0): Face => (x,y,d=0) => f(-x,y,z-d);
export const horizontal = (f: Face): Face => (x,depth,y=0) => f(x,y,-depth);

export function fenghuaKit(lots: Lot, material: MaterialFactory, font: Font, way: number) {
  const lot = lots.get('way/' + way);
  if (!lot || way !== 495105937) throw Error('Expected the east house of Bund 22 on way/495105937');
  const [a,b] = lot.points;
  // Survey order is SE, NE, NW, SW. The long side is the back of the 1906
  // building. The short east edge parallels the southbound carriageway.
  if (a[0] <= b[0] || a[1] <= b[1] || Math.abs(length(a,b)-30.92)>.12)
    throw Error('Review the Zhongshan East 2nd Road elevation of Bund 22');
  const site = block('Fenghua Building Bund 22', between(a,b,.5), lots, material);
  const {g,finish} = site;
  const [se,ne,nw,sw] = site.outline(way);
  const east = front(ne,se);
  const half = length(se,ne)/2;
  // The warehouse spine follows the back wall, rotated about 14 degrees
  // from the street frontage. Project the door centre onto that wall.
  const axis = localFace(0,0,Math.atan2(nw[1]-sw[1],nw[0]-sw[0]));
  const [u,,v] = axis(1,0);
  const start = sw[0]*v - sw[1]*u;
  const court = shift(axis,0,-start);
  const northWidth = nw[0]*u + nw[1]*v;
  const southWidth = -sw[0]*u - sw[1]*v;
  const flare = (northWidth - ne[0]*u - ne[1]*v) / (ne[1]*u - ne[0]*v + start);
  // Scale the west wings and their clipped return against the known
  // frontage in the annotated aerial, not the length of the inner gallery.
  // https://wenhui.whb.cn/third/baidu/202003/16/333697.html
  const rearN = planPoint(court,northWidth + 46.65*flare,-46.65);
  const clipped = planPoint(court,19.15,-51.38);
  const rearS = planPoint(court,-southWidth,-45.62);
  const wings: Plan = [sw,nw,rearN,clipped,rearS];
  const gallery = shift(court,0,-linkDepth);
  const plan: Plan = [se,ne,nw,sw];
  const m = {
    brick: heritageFinish(finish('hand finished red brick',0xad4b32,.014,.87,.087),'brick'),
    fired: heritageFinish(finish('projecting brick courses',0xbb5b3d,.017,.81,.081),'brick'),
    shade: heritageFinish(finish('dark arch reveals',0x803b2b,.02,.82,.048),'brick'),
    stone: heritageFinish(finish('rose granite',0xab856b,.04,.63,.084),'granite'),
    trim: heritageFinish(finish('limestone imposts',0xd0b896,.032,.75,.119),'trim'),
    iron: finish('wrought iron',0x27252a,.42,.44,.073),
    bronze: heritageFinish(finish('bronze frames',0x49352b,.37,.47,.098),'bronze'),
    brass: heritageFinish(finish('brass fittings',0xd1a45c,.55,.32,.33),'bronze'),
    sky: heritageFinish(finish('shaded sash glass',0x293942,.17,.27,.049),'window'),
    warm: heritageFinish(finish('warm sash glass',0x5b4941,.13,.31,.42),'window'),
    glass: regentGlass(finish('clear glazing',0x82a2af,.142,.14,.001)),
    marble: heritageFinish(finish('polished marble',0xe8d7bf,.062,.34,.41),'granite'),
    cream: heritageFinish(finish('warm carved stone',0xd5b48c,.029,.54,.317),'column'),
    white: heritageFinish(finish('shell plaster',0xf2e9d8,.048,.66,.434),'trim'),
    ink: finish('black marble inlay',0x3b2c2a,.1,.41,.215),
    lamp: finish('amber lamps',0xffdc92,.047,.31,2.27),
    timber: heritageFinish(finish('walnut',0x704533,.065,.46,.18),'wood'),
    slate: heritageFinish(finish('lead and roof vents',0x575354,.25,.52,.041),'slate'),
    paving: heritageFinish(finish('terrace paving',0xa3998a,.032,.76,.081),'paving'),
    blue: finish('ultramarine',0x345785,.021,.72,.451),
    azure: finish('turquoise',0x69b5cc,.027,.63,.478),
    green: finish('deep viridian',0x205151,.018,.78,.31),
    leaf: finish('olive green',0x727635,.018,.82,.34),
    ochre: finish('burnt ochre',0xd99b44,.016,.68,.427),
  };
  // The narrow, freestanding bars and cresting are seen from both sides.
  m.iron.side = THREE.DoubleSide;
  m.leaf.side = m.green.side = THREE.DoubleSide;
  const box = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) =>
    panel(g,f,[w,h,d],[x,y,z],mat);
  const pane = (f: Face, x: number, y: number, z: number, w: number, h: number, mat: Mat) =>
    onFace(g,f,new THREE.PlaneGeometry(w,h).translate(x,y,z),mat);
  const post = (f: Face, x: number, base: number, z: number, r: number, h: number, mat: Mat, top = r, n = 10) =>
    g.add(new THREE.CylinderGeometry(top,r,h,n),mat,f(x,base+h/2,z));
  const beam = (f: Face, a: Vec3, b: Vec3, w: number, mat: Mat, d = w) =>
    g.beam(f(...a),f(...b),w,mat,d);
  const path = (p: Plan) => p.map(([x,y])=>new THREE.Vector2(x,y));
  // Small glyph caps and long runs of collinear stones can be exactly
  // straight before rotation and nearly straight afterwards. Triangulate
  // and discard those zero-area caps while coordinates are still planar.
  function face(f: Face, mesh: THREE.ShapeGeometry, z: number, mat: Mat, invert = false) {
    const p = mesh.getAttribute('position'), ix = mesh.getIndex()!.array, indices: number[] = [];
    for (let i=0; i<ix.length; i+=3) {
      const a=ix[i], b=ix[i+1], c=ix[i+2];
      const area=(p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-(p.getX(c)-p.getX(a))*(p.getY(b)-p.getY(a));
      if (Math.abs(area)>1e-8) indices.push(a,invert?c:b,invert?b:c);
    }
    mesh.setIndex(indices);
    onFace(g,f,mesh.translate(0,0,z),mat);
  }
  function skin(f: Face, p: Plan, z: number, mat: Mat, holes: Plan[] = [], invert = false) {
    const shape = new THREE.Shape(path(p));
    for (const hole of holes) shape.holes.push(new THREE.Path(path(hole)));
    face(f,new THREE.ShapeGeometry(shape),z,mat,invert);
  }
  function print(f: Face, label: string, x: number, y: number, z: number, w: number, h: number, mat: Mat) {
    const geo = new THREE.ShapeGeometry(font.generateShapes(label,1),2);
    geo.computeBoundingBox();
    const b = geo.boundingBox!, size = b.getSize(new THREE.Vector3());
    geo.translate(-(b.min.x+b.max.x)/2,-(b.min.y+b.max.y)/2,0).scale(w/size.x,h/size.y,1);
    face(shift(f,x),geo.translate(0,y,0),z,mat);
  }
  function jamb(f: Face, opening: Plan, outside: number, inside: number, mat: Mat) {
    const loop = [...opening,opening[0]];
    ribbon(g,loop.map(([x,y])=>f(x,y,inside)),loop.map(([x,y])=>f(x,y,outside)),mat);
  }
  function strip(f: Face, p: Plan, z: number, w: number, mat: Mat, depth = 0) {
    const line = (side: number) => p.map(([x,y],i) => {
      const [a,b]=p[Math.max(i-1,0)], [c,d]=p[Math.min(i+1,p.length-1)];
      const k=side*w*.5/Math.hypot(c-a,d-b);
      return f(x+(b-d)*k,y+(c-a)*k,z);
    });
    const left=line(1), right=line(-1);
    if (!depth) return ribbon(g,left,right,mat);
    const ridge=p.map(([x,y])=>f(x,y,z+depth));
    ribbon(g,left,ridge,mat);
    ribbon(g,ridge,right,mat);
  }
  // A radial relief has one projecting edge. The planar web of each fan
  // stays independent of the rolled edge and recessed masonry behind it.
  function band(f: Face, inner: Plan, outer: Plan, z: number, mat: Mat, d = 0) {
    const edge = (p: Plan, h: number) => p.map(([x,y])=>f(x,y,h));
    ribbon(g,edge(inner,z),edge(outer,z),mat);
    if (d>0) {
      ribbon(g,edge(inner,z-d),edge(inner,z),mat);
      ribbon(g,edge(outer,z),edge(outer,z-d),mat);
    }
  }
  return {site,g,m,east,axis,court,gallery,half,start,plan,wings,northWidth,southWidth,flare,
    box,pane,post,beam,skin,jamb,strip,band,print};
}
