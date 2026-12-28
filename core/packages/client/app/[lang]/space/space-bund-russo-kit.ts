import * as THREE from 'three';
import { onFace, panel, ribbon, type Face, type Plan } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import type { CityGeometry } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

type Mat = THREE.Material;
type Finish = (role: string, color: number, metal?: number, rough?: number, light?: number) => Mat;

export const russoGold = { color: 0xefbe64, metalness: .79, roughness: .31 };
export const both = [-1, 1];
export const steps = (count: number) => Array.from({ length: count }, (_, i) => i);
export const offset = (f: Face, x: number, y = 0, z = 0): Face => (u, h, out = 0) => f(u + x, h + y, out + z);
export const rect = (x: number, bottom: number, width: number, top: number): Plan =>
  [[x-width/2, bottom], [x-width/2, top], [x+width/2, top], [x+width/2, bottom]];
export const arc = (x: number, spring: number, r: number, rise = r, n = 16, start = 0, end = Math.PI): Plan =>
  steps(n + 1).map(i => {
    const a = start + (end - start) * i / n;
    return [x - r * Math.cos(a), spring + rise * Math.sin(a)];
  });

export function bankKit(g: CityGeometry, finish: Finish) {
  // The central stone pavilion and end bays are distinct materials. In
  // particular the little cream rectangles on the wings are glazed tiles.
  const m = {
    rust: heritageFinish(finish('Suzhou granite', 0xae9e8d, .024, .86, .052), 'granite'),
    block: heritageFinish(finish('granite returns', 0xa39484, .022, .91, .041), 'granite'),
    stone: heritageFinish(finish('pale marble', 0xbca993, .028, .77, .064), 'granite'),
    ivory: heritageFinish(finish('glazed brick', 0xdcd5bf, .062, .53, .064), 'brick'),
    ashlar: heritageFinish(finish('banking hall masonry', 0xae9780, .027, .87, .057), 'ashlar'),
    trim: heritageFinish(finish('moulded architraves', 0xd3c5ae, .031, .73, .072), 'trim'),
    relief: heritageFinish(finish('carved spandrels', 0xe0d1b9, .04, .67, .073), 'trim'),
    shaft: heritageFinish(finish('Ionic and Tuscan shafts', 0xd6c6ae, .019, .69, .055), 'column'),
    inset: heritageFinish(finish('rebated stone', 0x837261, .025, .87, .036), 'granite'),
    joint: finish('deep shadow', 0x4f4338, .03, .9, .037),
    iron: heritageFinish(finish('wrought iron', 0x282a2e, .49, .48, .033), 'bronze'),
    graphite: heritageFinish(finish('cast leaves', 0x675a4d, .45, .43, .074), 'bronze'),
    frame: heritageFinish(finish('anodised sashes', 0x37393a, .54, .41, .035), 'bronze'),
    bronze: heritageFinish(finish('door brass', 0xb39a63, .58, .37, .15), 'bronze'),
    gilding: heritageFinish(finish('gilded letters', russoGold.color, russoGold.metalness, russoGold.roughness, .084), 'bronze'),
    dark: heritageFinish(finish('shaded glazing', 0x21303a, .19, .29, .021), 'window'),
    blue: heritageFinish(finish('sky glass', 0x4d6572, .21, .27, .047), 'window'),
    drape: heritageFinish(finish('drawn sheers', 0x707978, .11, .43, .083), 'window'),
    lit: heritageFinish(finish('warm glass', 0x746e63, .14, .36, .36), 'window'),
    screen: heritageFinish(finish('figured door glass', 0x574c3a, .13, .49, .215), 'window'),
    linen: finish('gathered linen', 0xa8b6bb, .078, .63, .047),
    coping: heritageFinish(finish('uplighted parapet', 0xd6bf9d, .021, .717, .138), 'trim'),
    roof: finish('folded zinc', 0x7e8995, .39, .63, .056),
    seam: finish('lead rolls', 0x53606c, .45, .53, .052),
    glow: finish('grazing lamps', 0xffdf9c, .087, .37, 2.7),
  };
  const box = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) =>
    panel(g, f, [w, h, d], [x, y, z], mat);
  const flat = (f: Face, x: number, y: number, z: number, w: number, h: number, mat: Mat) =>
    onFace(g, f, new THREE.PlaneGeometry(w, h).translate(x, y, z), mat);
  const vectors = (p: Plan) => p.map(([x, y]) => new THREE.Vector2(x, y));
  const skin = (f: Face, p: Plan, z: number, mat: Mat, holes: Plan[] = []) => {
    const shape = new THREE.Shape(vectors(p));
    shape.holes = holes.map(hole => new THREE.Path(vectors(hole)));
    onFace(g, f, new THREE.ShapeGeometry(shape).translate(0, 0, z), mat);
  };
  const solid = (f: Face, p: Plan, z: number, d: number, mat: Mat) => {
    const shape = new THREE.Shape(vectors(p));
    onFace(g, f, new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }).translate(0, 0, z), mat);
  };
  // Clockwise profiles in the elevation. The outer and inner rims can
  // change depth independently, giving a real splayed reveal at a window.
  const edge = (f: Face, outer: Plan, front: number, inner: Plan, rear: number, mat: Mat) =>
    ribbon(g, outer.map(([x, y]) => f(x, y, front)), inner.map(([x, y]) => f(x, y, rear)), mat);
  const reveal = (f: Face, shape: Plan, z: number, back: number, mat: Mat) => {
    const closed = [...shape, shape[0]];
    edge(f, closed, z, closed, back, mat);
  };
  // Shallow ridged bands for metal tracery, eyebrows, flutes and the
  // interlaced stone circles. The longitudinal ridge catches raking light.
  const rib = (f: Face, path: Plan, z: number, w: number, mat: Mat, rise = .44 * w) => {
    const l: Plan = [], r: Plan = [];
    const last=path.length-1;
    const closed=Math.hypot(path[0][0]-path[last][0],path[0][1]-path[last][1])<1e-5;
    path.forEach(([x,y],i) => {
      const a = path[i===0 ? closed ? last-1 : 0 : i-1];
      const b = path[i===last ? closed ? 1 : last : i+1];
      const dx = b[0]-a[0], dy = b[1]-a[1], k = w*.5 / Math.hypot(dx,dy);
      l.push([x-dy*k,y+dx*k]); r.push([x+dy*k,y-dx*k]);
    });
    edge(f,l,z,path,z+rise,mat);
    edge(f,path,z+rise,r,z,mat);
  };
  const turned = (f: Face, x: number, z: number, profile: Plan, mat: Mat, segments = 16) => {
    const geo=new THREE.LatheGeometry(vectors(profile),segments);
    // Uplight falloff follows the real shaft height, including through
    // the very closely spaced rings at the base and neck.
    const lo=profile[0][1], span=profile[profile.length-1][1]-lo;
    const {position,uv}=geo.attributes;
    for(let i=0;i<uv.count;i++)uv.setY(i,(position.getY(i)-lo)/span);
    g.add(geo,mat,f(x,0,z));
  };
  // Join neighbouring spout runs at the angle bisector, so bent pipes
  // have a continuous skin without a stack of overlapping cylinder caps.
  const pipe = (points: Vec3[], diameter: number, mat: Mat) => {
    const path=points.map(p=>new THREE.Vector3(...p));
    const ends=path.length-1, n=8;
    const geo=new THREE.PlaneGeometry(1,1,n,ends);
    const normal=new THREE.Vector3(1,0,0);
    path.forEach((p,j)=>{
      const next=path[Math.min(ends,j+1)].clone().sub(p).normalize();
      const prev=p.clone().sub(path[Math.max(0,j-1)]).normalize();
      const tangent=prev.add(next).normalize();
      normal.addScaledVector(tangent,-normal.dot(tangent)).normalize();
      const side=normal.clone().cross(tangent);
      for(let i=0;i<=n;i++){
        const angle=i*2*Math.PI/n;
        const q=p.clone().addScaledVector(normal,.5*diameter*Math.cos(angle))
          .addScaledVector(side,.5*diameter*Math.sin(angle));
        geo.attributes.position.setXYZ(j*(n+1)+i,q.x,q.y,q.z);
      }
    });
    const index=geo.index!;
    for(let i=0;i<index.count;i++){
      const j=index.getX(i);
      if(j%(n+1)===n)index.setX(i,j-n);
    }
    geo.computeVertexNormals();
    g.add(geo,mat);
  };
  const band = (f: Face, x: number, w: number, profile: Plan, mat: Mat) =>
    ribbon(g, profile.map(([y,z])=>f(x-w/2,y,z)), profile.map(([y,z])=>f(x+w/2,y,z)), mat);
  const cornice = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) => {
    const profile: Plan = [[y,z], [y,z+d*.48], [y+h*.32,z+d*.61], [y+h*.52,z+d*.86],
      [y+h*.68,z+d*.86], [y+h*.7,z+d], [y+h,z+d], [y+h,z]];
    band(f,x,w,profile,mat);
    // The ends of a short cornice are visible from the street.
    const end = (sign: number): Face => (u,v,out=0) => f(x+sign*(w/2+out),v,-u*sign);
    for (const sign of both) skin(end(sign),profile.map(([v,u])=>[-u*sign,v]),0,mat);
  };
  return { g, m, box, flat, skin, solid, edge, reveal, rib, turned, pipe, cornice };
}
export type BankKit = ReturnType<typeof bankKit>;
