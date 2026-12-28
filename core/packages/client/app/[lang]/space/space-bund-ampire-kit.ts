import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  block, localFace, onFace, panel, ribbon, type Face, type Point, type Plan,
} from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';

export type Opening = {
  x: number; sill: number; w: number; h: number; rise?: number; depth?: number;
};
type Lamp = [x: number, y: number, left: number, right: number, focus?: number];
export type Mat = THREE.Material;
export type Ampire = ReturnType<typeof ampireKit>;
export const east = localFace(0, 0, 0);
export const ends = [-1, 1];
export const sequence = (n: number) => Array.from({ length: n }, (_, i) => i);
export const opening = (x: number, sill: number, w: number, h: number, rise = 0, depth = .265): Opening =>
  ({ x, sill, w, h, rise, depth });
export const basement = (x: number) => opening(x,-.031,.558,.401,.279,.071);

// Circular segment specified by the actual sill-to-crown opening. Sampling
// the same arc for the hole, arched reveal and mouldings keeps them concentric.
function head(o: Opening) {
  const half = o.w / 2, rise = o.rise ?? 0;
  const r = (half * half + rise * rise) / (2 * rise);
  const a = Math.atan2(half, r - rise), cy = o.sill + o.h - r;
  const point = (t: number, offset: number): Point =>
    [o.x + (r + offset) * Math.sin(t * a), cy + (r + offset) * Math.cos(t * a)];
  return { point, a, r };
}

export function ampireKit({ g, finish }: ReturnType<typeof block>, font: Font) {
  const brick = heritageFinish(finish('pressed red brick', 0xb87157, .015, .86, .071), 'brick');
  const russet = heritageFinish(finish('terracotta quoins', 0xaa6046, .012, .87, .055), 'brick');
  const clay = heritageFinish(finish('cut arches', 0xb97654, .011, .79, .073), 'trim');
  const fired = heritageFinish(finish('red brick voussoirs', 0x994d36, .012, .82, .048), 'trim');
  const stone = heritageFinish(finish('stucco spandrels', 0xb1a18c, .03, .84, .074), 'trim');
  const cream = heritageFinish(finish('limestone arrises', 0xcaba9f, .025, .74, .083), 'trim');
  const grey = heritageFinish(finish('stone lintels', 0x887764, .04, .8, .063), 'granite');
  const shade = heritageFinish(finish('carved shadows', 0x624c3e, .042, .78, .044), 'trim');
  const step = heritageFinish(finish('granite steps', 0x978e83, .025, .81, .061), 'granite');
  const paving = heritageFinish(finish('terrace pavers', 0x9b9287, .02, .89, .036), 'paving');
  const slate = heritageFinish(finish('weathered roof', 0x61534a, .05, .84, .038), 'slate');
  const brass = heritageFinish(finish('brass plates', 0xc29856, .49, .41, .135), 'bronze');
  const plaque = heritageFinish(finish('brushed plaque', 0xb8ae91, .49, .45, .308), 'bronze');
  const copper = heritageFinish(finish('chased copper', 0x704f46, .41, .51, .136), 'bronze');
  const dark = heritageFinish(finish('rainwater goods', 0x373233, .36, .51, .04), 'bronze');
  const timber = finish('mahogany sashes', 0x492e26, .14, .53, .061);
  const wood = heritageFinish(finish('raised door panels', 0x653b31, .17, .48, .1), 'wood');
  const ink = finish('cast lettering', 0x211d1c, .22, .51, .045);
  const warm = heritageFinish(finish('lit rooms', 0x624e40, .115, .42, .53), 'window');
  const blue = heritageFinish(finish('cool glazing', 0x35444c, .12, .31, .045), 'window');
  const amber = heritageFinish(finish('afternoon glass', 0x655040, .105, .41, .225), 'window');
  const shop = heritageFinish(finish('exhibition windows', 0x241f1c, .093, .36, .36), 'display');
  const canvas = finish('black awnings', 0x1b1b21, .012, .875, .042);
  const white = finish('ivory print', 0xf3e7d7, .017, .673, .364);
  const red = finish('crimson pennants', 0x97132b, .026, .78, .221);
  const printInk = finish('pennant ink', 0x5d1121, .018, .84, .086);
  for (const cloth of [white,red,printInk]) cloth.side=THREE.DoubleSide;
  const light = finish('wall lights', 0xffce8f, .023, .34, 2.55);
  const leaf = finish('terrace foliage', 0x45512f, .01, .93, .039);
  const sprout = finish('new growth', 0x65743f, .01, .93, .044);
  const m = { brick, russet, clay, fired, stone, cream, grey, shade, step, paving, slate, brass, plaque, copper, dark,
    timber, wood, ink, warm, blue, amber, shop, canvas, white, red, printInk, light, leaf, sprout };

  function box(f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) {
    panel(g, f, [w, h, d], [x, y, z], mat);
  }
  // Heritage sconces use metres measured from the lamp, offset by 256.
  // Set this only on the illuminated face, never on the side returns.
  function illuminated(f: Face, geo: THREE.BufferGeometry, x: number, y: number, focus = 1) {
    const {position:p,normal,uv}=geo.attributes;
    for (let i=0; i<p.count; i++) {
      // Narrow pilasters use a tighter horizontal beam than open walls.
      if (normal.getZ(i)>.99) uv.setXY(i,256+(p.getX(i)-x)*focus,256+p.getY(i)-y);
    }
    onFace(g,f,geo,brick);
  }
  function plane(f: Face, x: number, y: number, z: number, w: number, h: number, mat: Mat) {
    onFace(g, f, new THREE.PlaneGeometry(w, h).translate(x, y, z), mat);
  }
  const path = (pts: Plan) => pts.map(([x,y]) => new THREE.Vector2(x,y));
  function relief(f: Face, pts: Plan, z: number, d: number, mat: Mat) {
    const shape = new THREE.Shape(path(pts));
    const geo = d > 0
      ? new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false })
      : new THREE.ShapeGeometry(shape);
    onFace(g, f, geo.translate(0, 0, z), mat);
  }
  // Each aperture cuts the wall right through. The lining faces the opening,
  // so jambs and soffits are visible from either direction along the street.
  function wall(f: Face, outline: Plan, holes: Opening[], mat = brick, lamps: Lamp[] = []) {
    const face = new THREE.Shape(path(outline));
    for (const o of holes) {
      const { x, sill, w, h, rise = 0, depth = .265 } = o;
      const pts: Plan = [[x-w/2, sill], [x+w/2, sill]];
      if (rise) {
        const { point } = head(o);
        const n = rise > w * .26 ? 28 : 12;
        for (let i=0; i<=n; i++) pts.push(point(1-2*i/n, 0));
      } else pts.push([x+w/2, sill+h], [x-w/2, sill+h]);
      face.holes.push(new THREE.Path(path(pts)));
      const loop = [...pts, pts[0]];
      ribbon(g, loop.map(([u,y]) => f(u,y,-depth)), loop.map(([u,y]) => f(u,y)), mat);
    }
    // Each narrow strip replaces the corresponding masonry triangles in
    // the wall. The lamp cones do not need a transparent layer or a light.
    for (const [x,y,a,b,focus] of lamps) {
      const lo=-.038, hi=y+1.312;
      face.holes.push(new THREE.Path(path([[a,lo],[a,hi],[b,hi],[b,lo]])));
      illuminated(f,new THREE.PlaneGeometry(b-a,hi-lo).translate((a+b)/2,(lo+hi)/2,0),x,y,focus);
    }
    onFace(g, f, new THREE.ShapeGeometry(face), mat);
  }
  // A brick arch has staggered joints. A continuous projecting archivolt
  // uses the same centre of curvature as the radial brick courses.
  function arch(f: Face, o: Opening, inner: number, outer: number, z: number, d: number, mat: Mat, count = 0) {
    const { point, r, a } = head(o);
    if (count) {
      const joint = Math.min(.26 / count, .004 / (r * a));
      for (const i of sequence(count)) {
        const s = 2*i/count-1+joint, t = 2*(i+1)/count-1-joint;
        const clayTone = mat === clay && i % 5 === 1 ? fired : mat;
        relief(f, [point(s, inner), point(s, outer), point(t, outer), point(t, inner)], z, d, clayTone);
      }
    } else {
      const n = a > .65 ? 28 : 12;
      const run = sequence(n+1);
      relief(f, [...run.map(i => point(1-2*i/n, inner)), ...run.map(i => point(2*i/n-1, outer))], z, d, mat);
    }
  }
  function sash(f: Face, o: Opening, glass: Mat | null, panes = 2, bars = 1, fanlight = false) {
    const { x, sill, w, h, rise = 0, depth = .265 } = o;
    const spring = sill + h - rise, z = -depth + .018;
    const transom = fanlight ? spring : spring - Math.min(h * .235, .51);
    // The furnished rooms supply their own transparent glass.
    if (glass) plane(f, x, sill+h/2, -depth-.012, w+.036, h+.038, glass);
    for (const s of ends) box(f, x+s*(w/2-.033), (sill+spring)/2, z, .074, spring-sill, .093, timber);
    box(f, x, sill+.038, z+.021, w-.097, .079, .078, timber);
    if (rise) arch(f, o, -.071, .008, -depth-.024, .086, timber);
    else box(f, x, sill+h-.032, z+.011, w-.097, .073, .073, timber);
    box(f, x, transom, z+.021, w-.093, .101, .092, timber);
    const radius = rise ? head(o).r : 0;
    const topAt = (u: number) => !rise ? spring-.032
      : sill+h-radius+Math.sqrt(radius*radius-u*u)-.031;
    for (let i=1; i<panes; i++) {
      const u = w*(i/panes-.5);
      const top = fanlight ? transom : topAt(u);
      box(f, x+u, (sill+top)/2, z+.014, i*2===panes ? .079 : .052, top-sill, .072, timber);
    }
    for (const i of sequence(bars)) {
      const y = sill + (transom-sill)*(i+1)/(bars+1);
      box(f, x, y, z+.01, w-.095, .033, .051, timber);
    }
    if (fanlight) {
      const r = w / 2;
      arch(f, opening(x, spring-.05, .48, .29, .24), -.041, .006, z, .053, timber);
      for (const t of [-.78, 0, .78]) {
        const end = (v: number) => f(x+v*Math.sin(t), spring+v*Math.cos(t), z+.029);
        g.beam(end(.234), end(r-.046), .039, timber);
      }
    } else if (panes === 2) {
      for (const s of ends) {
        const top=topAt(s*w/4);
        box(f, x+s*w/4, (top+transom)/2, z+.003, .032, top-transom, .051, timber);
      }
      box(f, x, (spring+transom)/2, z-.001, w-.105, .03, .051, timber);
    }
  }
  function pipe(f: Face, u: number, lo: number, hi: number, z = .13) {
    g.beam(f(u,lo,z), f(u,hi,z), .104, dark, .104, true);
    for (let y=lo+.48; y<hi-.2; y+=2.38) {
      box(f, u,y,z-.071,.168,.051,.147,dark);
      g.add(new THREE.CylinderGeometry(.066,.065,.062,10),dark,f(u,y,z));
    }
    g.add(new THREE.CylinderGeometry(.116,.056,.26,12),dark,f(u,hi,z));
    g.beam(f(u,lo+.035,z),f(u,lo-.128,.018),.108,dark,.108,true);
  }
  function lamp(f: Face, x: number, y: number, z: number) {
    box(f,x,y,z+.036,.088,.17,.084,dark);
    g.add(new THREE.CylinderGeometry(.078,.078,.28,14), dark, f(x,y,z+.12));
    for (const s of ends)
      g.add(new THREE.CylinderGeometry(.063,.063,.019,14), light, f(x,y+s*.143,z+.12));
  }
  // Only the front cap of a printed mark is meshed. This keeps the tiny
  // lettering on the metal plaque and awning hems legible at street level.
  function print(f: Face, text: string, x: number, y: number, z: number, w: number, h: number, mat: Mat) {
    const geo = new THREE.ShapeGeometry(font.generateShapes(text, 1), 1);
    geo.computeBoundingBox();
    const b = geo.boundingBox!, size = b.getSize(new THREE.Vector3());
    geo.translate(-(b.min.x+b.max.x)/2, -(b.min.y+b.max.y)/2, 0);
    geo.scale(w/size.x, h/size.y, 1);
    // At plaque scale, a few quadratic samples become collinear at float
    // precision. Omit those slivers before the exporter's 10 µm weld.
    const p=geo.getAttribute('position'), indices=geo.getIndex()!.array, valid:number[]=[];
    for (let i=0; i<indices.length; i+=3) {
      const a=indices[i], b=indices[i+1], c=indices[i+2];
      const area=(p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))
        -(p.getX(c)-p.getX(a))*(p.getY(b)-p.getY(a));
      if (Math.abs(area)>3e-9) valid.push(a,b,c);
    }
    geo.setIndex(valid);
    onFace(g, f, geo.translate(x,y,z), mat);
  }
  // These little areaways have been bricked in. The infill is still set
  // back from the curved headers and the short jambs reach street level.
  function blindArch(f: Face, x = 0) {
    const vent = basement(x);
    plane(f,x,.175,-.07,.591,.464,russet);
    arch(f,vent,-.013,.021,.003,.041,fired);
    arch(f,vent,.021,.112,.002,.045,clay,13);
    for (const s of ends) {
      box(f,x+s*.281,.039,.016,.036,.141,.054,fired);
      box(f,x+s*.344,.039,.015,.094,.136,.065,clay);
    }
  }
  function awning(f: Face, x: number, w: number, top: number, run = .808) {
    const drop = .62, hem = top-drop;
    const sheet = new THREE.BoxGeometry(w, .041, Math.hypot(run, drop))
      .rotateX(Math.atan2(drop, run)).translate(x, top-drop/2, run/2+.046);
    onFace(g, f, sheet, canvas);
    box(f, x, hem-.085, run+.05, w+.013, .203, .045, canvas);
    box(f, x, top+.021, .027, w+.09, .071, .112, dark);
    for (const s of ends) {
      const u=x+s*(w/2-.025);
      box(f,u,hem-.239,.022,.062,.457,.065,dark);
      g.beam(f(u,hem-.091,.031),f(u,hem-.091,run+.036),.023,dark);
      g.beam(f(u,hem-.422,.036),f(u,hem-.091,run*.73),.019,dark);
      g.add(new THREE.SphereGeometry(.032,7,5),dark,f(u,hem-.091,run*.73));
      g.beam(f(u,top+.013,.037),f(u,hem+.016,run+.042),.015,dark);
    }
    print(f,'ROCKBUND',x,hem-.082,run+.079,Math.min(.579,w*.46),.092,white);
  }
  return { g, m, font, box, illuminated, plane, relief, wall, arch, sash, pipe, lamp, print, blindArch, awning };
}
