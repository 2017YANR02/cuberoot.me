import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, between, front, length, panel, removeCollinearCaps, ribbon,
  type Face, type Lot, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { heritageFinish } from './space-bund-heritage-finish';
import { newsFinish } from './space-bund-news-finish';

export const both = [-1, 1];
export const span = (n: number) => Array.from({length: n}, (_, i) => i);
export const shift = (f: Face, x: number, z = 0): Face => (u, y, d = 0) => f(u + x, y, d + z);
export const arc = (x: number, y: number, r: number, rise = r, n = 14): Plan =>
  span(n + 1).map(i => [x - r * Math.cos(i * Math.PI / n), y + rise * Math.sin(i * Math.PI / n)]);
export type NewsKit = ReturnType<typeof newsKit>;
type Mat = THREE.Material;

export function newsKit(lots: Lot, material: MaterialFactory, font: Font) {
  const id = 1196704497;
  const path = lots.get('way/' + id)!.points;
  const anchor = between(path[2], path[3], .5);
  const { g, finish, group, outline } = block('North China Daily News', anchor, lots, material);
  g.group.position.y = -.44;
  const [nw, sw, se, ne] = outline(id);
  const east = front(ne, se);
  const half = length(ne, se) / 2;
  // Keep the full skew quadrilateral. The north wall is 2.54 m longer than
  // the south wall and the west end is displaced nearly 5 m to the south.
  const ends = [
    { face: front(se, sw), width: length(se, sw), end: 1 },
    { face: front(nw, ne), width: length(ne, nw), end: -1 },
    { face: front(sw, nw), width: length(sw, nw), end: 0 },
  ];
  const m = {
    wall: newsFinish(finish('limestone dressing', 0xe0dace, .027, .84, .039), 'coursed'),
    dark: newsFinish(finish('gallery grey stone', 0x948a7d, .028, .85, .033), 'coursed'),
    block: newsFinish(finish('pitched granite', 0xb5a999, .02, .93, .023), 'granite'),
    sandstone: newsFinish(finish('honed granite', 0xbeb29e, .026, .86, .034), 'dressed'),
    trim: newsFinish(finish('mouldings', 0xcebfaa, .043, .78, .036), 'dressed'),
    edge: newsFinish(finish('chamfers', 0xd7cdbb, .037, .79, .036), 'dressed'),
    cove: newsFinish(finish('undersides', 0x685e53, .045, .85, .03), 'dressed'),
    statue: newsFinish(finish('Atlas carving', 0xb7aa97, .03, .84, .029), 'cartouche'),
    marble: newsFinish(finish('marble tablets', 0xe8decb, .037, .758, .026), 'cartouche'),
    curtain: newsFinish(finish('folded curtains', 0xbfb4a1, .026, .689, .06), 'linen'),
    gold: newsFinish(finish('chased brass', 0xd0a352, .49, .349, .143), 'bronze'),
    metal: heritageFinish(finish('blackened bronze', 0x302e28, .42, .388, .025), 'bronze'),
    iron: heritageFinish(finish('wrought iron', 0x46423b, .56, .456, .021), 'bronze'),
    glazing: [
      heritageFinish(finish('sky panes', 0x798e92, .179, .264, .048), 'window'),
      heritageFinish(finish('drift blue panes', 0x47595d, .21, .309, .025), 'window'),
      heritageFinish(finish('window sheers', 0x99adad, .135, .361, .124), 'window'),
      heritageFinish(finish('lit offices', 0x7e9290, .128, .367, .424), 'window'),
    ],
    recess: finish('deep reveals', 0x302d28, .073, .852, .029),
    copper: finish('aged copper', 0x75634e, .517, .416, .089),
    red: finish('terracotta lettering', 0xa4212f, .31, .39, .476),
    neon: finish('red enamel', 0xe42c3b, .137, .29, 1.724),
    bulb: finish('floodlight glass', 0xf9dcad, .144, .37, 2.15),
    deck: heritageFinish(finish('roof pavers', 0x8f887a, .055, .91, .033), 'paving'),
  };

  // Depth is to the finished face throughout. This makes a reveal shared
  // by glass, masonry and joinery independent of each piece's thickness.
  const box = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) =>
    panel(g, f, [w, h, d], [x, y, z - d / 2], mat);
  const flat = (f: Face, x: number, y: number, z: number, w: number, h: number, mat: Mat) =>
    place(f, new THREE.PlaneGeometry(w, h).translate(x, y, z), mat);
  const rod = (f: Face, a: Vec3, b: Vec3, w: number, mat: Mat, d = w) =>
    g.beam(f(...a), f(...b), w, mat, d);
  function place(f: Face, geo: THREE.BufferGeometry, mat: Mat) {
    const origin = new THREE.Vector3(...f(0,0));
    const axis = (v: Vec3) => new THREE.Vector3(...f(...v)).sub(origin);
    const basis = new THREE.Matrix4().makeBasis(axis([1,0,0]),axis([0,1,0]),axis([0,0,1]));
    g.add(geo.applyMatrix4(basis.setPosition(origin)),mat);
  }
  function oval(f: Face, x: number, y: number, z: number, a: number, b: number, c: number,
    mat: Mat, angle = 0, segments = 7, rings = 4) {
    place(f, new THREE.SphereGeometry(1, segments, rings).scale(a,b,c).rotateZ(angle).translate(x,y,z), mat);
  }
  function profile(f: Face, x: number, z: number, ring: Plan, mat: Mat, count = 14) {
    const points = ring.map(([r,y]) => new THREE.Vector2(r,y));
    place(f, new THREE.LatheGeometry(points,count).translate(x,0,z), mat);
  }
  function shape(f: Face, points: Plan, depth: number, z: number, mat: Mat) {
    const path = new THREE.Shape(points.map(([a,b])=>new THREE.Vector2(a,b)));
    if (!depth) {
      place(f,new THREE.ShapeGeometry(path).translate(0,0,z),mat);
      return;
    }
    const geo = new THREE.ExtrudeGeometry(path,{ depth, bevelEnabled: false, steps: 1 });
    removeCollinearCaps(geo);
    place(f,geo.translate(0,0,z-depth),mat);
  }
  function cut(f: Face, x: number, y: number, z: number, w: number, h: number, depth: number, mat: Mat) {
    const points: Plan = [[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2],[x-w/2,y-h/2]];
    ribbon(g,points.map(([a,b])=>f(a,b,z-depth)),points.map(([a,b])=>f(a,b,z)),mat);
  }
  function sill(f: Face, x: number, y: number, z: number, w: number, h: number, projection: number, mat: Mat) {
    box(f,x,y-h/2,z+projection,w,h,projection+.067,mat);
  }

  // An orthographic plate for the incised Latin captions and small door
  // numbers. The raised Chinese lettering has a separate real return depth.
  function type(f: Face, text: string, x: number, y: number, z: number, w: number, h: number, mat: Mat, depth = 0) {
    // Some straight runs in the sign font are encoded as quadratic
    // curves. Coalesce their collinear samples before triangulation.
    const clean = (points: THREE.Vector2[]) => {
      if (points[0].equals(points[points.length-1])) points.pop();
      const p = points.filter((b,i)=>{
        const a=points[(i+points.length-1)%points.length], c=points[(i+1)%points.length];
        return Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)) > .000018*a.distanceTo(c);
      });
      return p;
    };
    const outlines = font.generateShapes(text,1).map(s=>{
      const sampled=s.extractPoints(3);
      const outline=new THREE.Shape(clean(sampled.shape));
      outline.holes=sampled.holes.map(p=>new THREE.Path(clean(p)));
      return outline;
    });
    const geo = depth ? new THREE.ExtrudeGeometry(outlines,{ depth, bevelEnabled:false, curveSegments:3 })
      : new THREE.ShapeGeometry(outlines,3);
    if (geo instanceof THREE.ExtrudeGeometry) removeCollinearCaps(geo);
    geo.computeBoundingBox();
    const bounds = geo.boundingBox!, centre = bounds.getCenter(new THREE.Vector3());
    geo.translate(-centre.x,-centre.y,0);
    geo.scale(w/(bounds.max.x-bounds.min.x),h/(bounds.max.y-bounds.min.y),1);
    place(f,geo.translate(x,y,z),mat);
  }
  function floor(points: Plan, y: number, thickness: number, mat: Mat) {
    g.extrude({points},y-thickness,thickness,mat);
  }
  function rail(f: Face, x: number, bottom: number, z: number, w: number, h: number, scroll = false) {
    box(f,x,bottom+h,z,w+.028,.052,.064,m.iron);
    box(f,x,bottom+.079,z-.01,w,.042,.043,m.metal);
    const n = Math.round(w/.147);
    for(let j=0;j<=n;j++){
      if(scroll && Math.abs(j/n-.5)*w<.277) continue;
      const thick = j===0 || j===n;
      box(f,x+w*(j/n-.5),bottom+h*.52,z-.012,thick?.047:.024,h*.997,thick?.049:.024,m.metal);
    }
    if(!scroll) return;
    // Four interlaced leaves with independent front/back tangents.
    for(const side of both) for(const dir of both) {
      const leaf=(radius:number)=>span(13).map(i=>{
        const a=i*Math.PI/6*side*dir;
        return f(x+side*(.122+radius*(Math.cos(a)+.406*Math.sin(a))),
          bottom+h*.53+dir*(.124+.906*radius*Math.sin(a)),z-.006+.008*side);
      });
      ribbon(g,leaf(.128),leaf(.158),m.iron);
    }
    for(const side of both) {
      box(f,x+side*.316,bottom+h*.53,z-.017,.021,h*.806,.026,m.iron);
      box(f,x+side*.254,bottom+h*.53,z-.021,.025,h*.762,.016,m.iron);
    }
  }
  return {g,group,finish,m,east,half,ends,box,flat,rod,place,oval,profile,shape,cut,sill,type,floor,rail};
}

// Rounded flutes are a continuous surface. The arrises taper with the
// entasis while the square abacus and the turned neck stay separate.
export function doric(k: NewsKit, f: Face, x: number, z: number, bottom: number,
  top: number, r: number, n: number) {
  const {m,g,box,profile}=k;
  const lo=bottom+.58*r,hi=top-1.01*r;
  const ring = (level: number, radius: number) => span(3*n+1).map(i=>{
    const angle=i*2*Math.PI/(3*n);
    const size=radius*(i%3===0?1:.946);
    return f(x+size*Math.sin(angle),level,z+size*Math.cos(angle));
  });
  const lower=ring(lo,r), belly=ring(lo+(hi-lo)*.32,r*.959), upper=ring(hi,r*.814);
  ribbon(g,belly,lower,m.trim);
  ribbon(g,upper,belly,m.trim);
  box(f,x,bottom+.089*r,z+r*1.21,2.423*r,.178*r,2.421*r,m.trim);
  profile(f,x,z,[[1.172*r,bottom+.132*r],[1.198*r,bottom+.243*r],[1.174*r,bottom+.372*r],
    [1.045*r,bottom+.423*r],[1.048*r,lo],[.913*r,lo+.022*r]],m.sandstone,20);
  profile(f,x,z,[[.746*r,hi-.043*r],[.893*r,hi],[.891*r,hi+.083*r],[.826*r,hi+.15*r],
    [.825*r,hi+.435*r],[.934*r,hi+.493*r],[1.102*r,hi+.675*r],[1.138*r,hi+.835*r]],m.trim,20);
  box(f,x,top-.119*r,z+r*1.217,2.428*r,.238*r,2.428*r,m.edge);
}

export function uplight(k: NewsKit,f: Face,x:number,y:number,z:number,size:number) {
  const {box,m}=k;
  box(f,x,y+size*.16,z+size*.07,size*.71,size*.32,size*.74,m.iron);
  box(f,x,y+size*.467,z+size*.26,size*1.01,size*.412,size*.931,m.metal);
  box(f,x,y+size*.675,z+size*.165,size*.831,size*.051,size*.744,m.bulb);
}
