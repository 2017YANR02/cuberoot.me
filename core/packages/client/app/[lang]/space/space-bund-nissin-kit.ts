import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, counterclockwise, front, onFace, panel, planPoint, ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentGlass } from './space-shanghai-glass';
import { plantMaterial } from './space-shanghai-planting';
import type { Vec3 } from './space-state';

export const grade = .21, belt = 10.81, eaves = 23.94, deck = 27.16;
export const hands = [-1, 1];
export const steps = (n: number) => Array.from({ length: n }, (_, i) => i);
export const at = (face: Face, x: number, z = 0): Face => (u, y, out = 0) => face(x + u, y, out + z);
export const across = (f: Face, a: Point, b: Point) => front(planPoint(f, ...b), planPoint(f, ...a));
export const rect = (x: number, w: number, bottom: number, top: number): Plan =>
  [[x-w/2,bottom], [x+w/2,bottom], [x+w/2,top], [x-w/2,top]];

// The crown uses the same radius as the cut through the stone and the ends
// of its muntins. The squat lights in the gables are segments of a circle.
export function aperture(w: number, low: number, high: number, rise = 0) {
  if (!rise) return { path: rect(0,w,low,high), y: (_x: number) => high, half: (_y: number) => w/2 };
  const r = (w*w/4 + rise*rise)/(2*rise), centre = high-r;
  const start = Math.asin(Math.min(1,w/2/r)), n = rise < w*.32 ? 12 : 24;
  const path: Plan = [[-w/2,low], [w/2,low]];
  for (const k of steps(n+1)) {
    const a = start*(1-2*k/n);
    path.push([r*Math.sin(a),centre+r*Math.cos(a)]);
  }
  return {
    path,
    y: (x: number) => centre + Math.sqrt(Math.max(0,r*r-x*x)),
    half: (y: number) => y <= high-rise ? w/2 : Math.sqrt(Math.max(0,r*r-(y-centre)**2)),
  };
}

type Mat = THREE.Material;
export type Nissin = ReturnType<typeof nissinKit>;

export function nissinKit({ g, finish }: ReturnType<typeof block>, font: Font) {
  const sky = heritageFinish(finish('river reflections',0x474e51,.113,.318,.052),'window');
  const dark = heritageFinish(finish('deep reveals and roof ballast',0x696458,.035,.828,.046),'granite');
  const m = {
    granite: heritageFinish(finish('pale cut granite',0xb6b4ab,.024,.85,.061),'granite'),
    courses: heritageFinish(finish('coursed granite',0xb6b4ab,.024,.85,.061),'ashlar'),
    pale: heritageFinish(finish('copings and voussoirs',0xc8c2b5,.026,.771,.098),'trim'),
    shaft: heritageFinish(finish('polished stone shafts',0xd1cdc4,.063,.66,.089),'column'),
    base: heritageFinish(finish('rose granite base',0x937f70,.033,.786,.039),'granite'),
    jamb: dark,
    court: heritageFinish(finish('courtyard render',0xa39e91,.024,.88,.019),'granite'),
    iron: finish('black ironwork and sashes',0x252427,.378,.413,.041),
    red: finish('vermilion enamel and mat',0xb51f29,.032,.716,.072),
    bronze: heritageFinish(finish('dark bronze joinery',0x5e453c,.42,.472,.061),'bronze'),
    copper: heritageFinish(finish('bronze plaques',0xaa7046,.563,.394,.086),'bronze'),
    gold: finish('gilt bank lettering',0xf3c379,.556,.311,.672),
    light: finish('filament lights',0xffdc9f,.049,.38,2.4),
    zinc: finish('zinc and service fittings',0x787672,.483,.46,.031),
    roof: dark,
    clear: regentGlass(finish('clear terrace and canopy glass',0x91a6a9,.114,.18,.017)),
    glass: [
      sky,
      heritageFinish(finish('deep reflections',0x252b32,.118,.314,.017),'window'),
      sky,
      heritageFinish(finish('warm rooms',0x544438,.109,.414,.429),'window'),
      heritageFinish(finish('dining room glazing',0x433c36,.168,.315,.471),'display'),
    ],
    deck: heritageFinish(finish('river deck',0x7a6555,.045,.69,.047),'deck'),
    wood: heritageFinish(finish('terrace cane',0xb08360,.039,.699,.092),'wood'),
    linen: finish('parasol linen',0xe9c69b,.018,.788,.137),
    leaves: plantMaterial(finish('terrace foliage',0x70964d,.031,.9,.046)),
  };

  function box(f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) {
    panel(g,f,[w,h,d],[x,y,z],mat);
  }
  function profile(path: Plan, holes: Plan[]) {
    const points = (p: Plan) => p.map(([x,y]) => new THREE.Vector2(x,y));
    const shape = new THREE.Shape(points(path));
    shape.holes = holes.map(p => new THREE.Path(points(p)));
    return shape;
  }
  function relief(f: Face, path: Plan, back: number, depth: number, mat: Mat, holes: Plan[] = []) {
    const geo = new THREE.ExtrudeGeometry(profile(path,holes),{depth,bevelEnabled:false});
    onFace(g,f,geo.translate(0,0,back),mat);
  }
  function sheet(f: Face, path: Plan, out: number, mat: Mat, holes: Plan[] = []) {
    onFace(g,f,new THREE.ShapeGeometry(profile(path,holes)).translate(0,0,out),mat);
  }
  function reveal(f: Face, path: Plan, back: number, out: number, mat: Mat) {
    const ring = counterclockwise(path);
    const edge = (z: number) => [...ring,ring[0]].map(([x,y]) => f(x,y,z));
    ribbon(g,edge(back),edge(out),mat);
  }
  function lathe(p: Vec3, profile: Plan, mat: Mat, n = 12) {
    g.add(new THREE.LatheGeometry(profile.map(([r,y]) => new THREE.Vector2(r,y)),n),mat,p);
  }
  function round(p: Vec3, radius: number, h: number, mat: Mat, n = 12, upper = radius) {
    g.add(new THREE.CylinderGeometry(upper,radius,h,n),mat,p);
  }
  function bar(a: Vec3, b: Vec3, w: number, mat: Mat = m.iron) {
    const v = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(v);
    const radius = w*.612;
    const rod = new THREE.CylinderGeometry(radius,radius,d.length(),w>.04 ? 4 : 3,1,true);
    const centre = v.addScaledVector(d,.5).toArray();
    g.add(rod,mat,centre,new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));
  }

  // Open-ended channels bed into the reveals. Omit the concealed rear and
  // end faces of the flat steel strips on the many-light industrial windows.
  function strip(f: Face, x: number, y: number, z: number, w: number, h: number, depth: number, mat: Mat) {
    const vertical = h > w;
    const half = vertical ? w/2 : h/2, end = vertical ? h/2 : w/2;
    const profile: Plan = [[-half,0],[-half,depth],[half,depth],[half,0]];
    const edge = (v: number) => profile.map(([u,s]) =>
      vertical ? f(x+u,y+v,z+s) : f(x+v,y-u,z+s));
    ribbon(g,edge(end),edge(-end),mat);
  }

  function window(f: Face, w: number, low: number, high: number, z: number, mat: Mat,
    cols = 4, rows = 5, rise = 0, frame = m.iron) {
    const {path,y,half} = aperture(w,low,high,rise);
    if (rise) sheet(f,path,z,mat);
    else onFace(g,f,new THREE.PlaneGeometry(w,high-low).translate(0,(low+high)/2,z),mat);
    const seam = w < 1.1 ? .025 : .036;
    for (let i=1; i<cols; i++) {
      const x = w*(i/cols-.5), top = y(x);
      strip(f,x,(low+top)/2,z-.004,i === cols/2 ? seam*1.57 : seam,top-low,.047,frame);
    }
    for (let i=1; i<rows; i++) {
      // The upper two lights form the hopper above the taller casement.
      const cut = rows===5 ? [.214,.429,.643,.826][i-1] : rows===4 ? i*.264 : i/rows;
      const v = low+(high-low)*cut;
      strip(f,0,v,z-.006,2*half(v),i === (rows===5 ? 3 : rows-1) ? seam*1.87 : seam,.039,frame);
    }
    if (!rise) sheet(f,path,z+.051,frame,[rect(0,w-.111,low+.052,high-.052)]);
    return path;
  }
  // Flat enamel and inset inscriptions use only their front faces. The two
  // large brass wordmarks have solid sides visible from the oblique street.
  function letters(f: Face, text: string, [x,y,z]: Vec3, w: number, h: number, mat: Mat, depth = 0) {
    const shapes = font.generateShapes(text,1);
    const geo = depth === 0 ? new THREE.ShapeGeometry(shapes,2) :
      new THREE.ExtrudeGeometry(shapes,{depth,curveSegments:3,bevelEnabled:false});
    geo.computeBoundingBox();
    const centre = geo.boundingBox!.getCenter(new THREE.Vector3()), size = geo.boundingBox!.getSize(new THREE.Vector3());
    geo.translate(-centre.x,-centre.y,0).scale(w/size.x,h/size.y,1).translate(x,y,z);
    // At plaque scale, exact straight strokes sampled along a Bézier can
    // collapse into a line after the final rotation to float32 city metres.
    const p = geo.getAttribute('position');
    for (let i=0;i<p.count;i++) p.setXYZ(i,...f(p.getX(i),p.getY(i),p.getZ(i)));
    const point = (i: number) => new THREE.Vector3().fromBufferAttribute(p,i);
    const keep: number[] = [];
    for (let j=0;j<(geo.index?.count ?? p.count);j+=3) {
      const ids = [j,j+1,j+2].map(i => geo.index?.getX(i) ?? i);
      const [a,b,c] = ids.map(point);
      if (b.sub(a).cross(c.sub(a)).lengthSq() > 1e-18) keep.push(...ids);
    }
    geo.setIndex(keep);
    geo.computeVertexNormals();
    g.add(geo,mat);
  }

  return {g, finish, m, box, relief, sheet, reveal, lathe, round, bar, strip, window, letters};
}
