import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, planPoint, type Point, type Face, type Lot, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { reflectivePool, regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';

// Foster + Heatherwick's site plan, with the river at the top. U runs
// along Zhongshan East No. 2 Road, V towards Renmin Road. The shared
// survey pin is the corner of S2 and both halves of the shopping centre.
const bearing = Math.atan2(36.3, 37.2);
export const sitePlan = localFace(-511.4, 2839.4, bearing);
export const signs = [-1, 1] as const;
export const plaza = .21, threshold = .269;
export const floorPitch = 4.18;
export const level = (storey: number) => 21.16 + (storey - 6) * floorPitch;
export const office = level(23);
export const s1: Point = [57, -28.9];
export const s2: Point = [-25.6, 24.1];

export function bfcSite(lots: Lot, material: MaterialFactory, font: Font, north = false) {
  // Each half can be streamed with just its own lots. Match the second
  // survey pin on N2 to the same axes, without translating the group twice.
  const anchor = north ? lots.get('way/447024802')!.points[2] : lots.get('way/447024809')!.points[3];
  const { g, group, finish } = block(north ? 'BFC North Plaza' : 'BFC Twin Towers', anchor, lots, material);
  const [x,,z] = sitePlan(0,0);
  const grid = localFace(x-anchor[0], z-anchor[1], bearing);
  const frame = (u: number, v: number, angle = 0) => {
    const [x, z] = planPoint(grid, u, v);
    return localFace(x, z, bearing + angle);
  };
  const shape = (points: Plan) => points.map(([u, v]) => planPoint(grid, u, v));
  const slab = (points: Plan, lo: number, hi: number, m: Members, holes: Plan[] = []) =>
    g.extrude({ points: shape(points), holes: holes.map(shape) }, lo, hi - lo, m.material);
  const batch = (mat: Material) => new Members(g, mat);
  const lit = (role: string, color: number, metal: number, rough: number, energy: number) => {
    const m = finish(role, color, metal, rough, energy);
    galleryLight(m);
    return batch(m);
  };
  const m = {
    granite: batch(exteriorFinish(finish('split granite', 0xc6b7a4, .068, .68, .068), 'ashlar')),
    coping: batch(finish('honed stone', 0xdecfba, .107, .51, .127)),
    copper: batch(finish('rose gold steel', 0xc09770, .63, .269, .167)),
    gold: batch(finish('gilt lips', 0xe1bf90, .629, .222, .227)),
    bronze: batch(exteriorFinish(finish('perforated bronze', 0xaa7047, .456, .427, .128), 'bronze')),
    frame: batch(finish('mullion caps', 0x414549, .5, .279, .033)),
    shade: batch(finish('recess lining', 0x242b30, .265, .412, .034)),
    vent: batch(exteriorFinish(finish('vent screens', 0x525c5e, .367, .433, .037), 'louvre')),
    roof: batch(finish('roof ballast', 0x888782, .159, .69, .047)),
    glass: batch(curtain(finish('office facets', 0x88a4b1, .376, .183, .001), 'laminate')),
    blue: batch(curtain(finish('office returns', 0x637e8b, .425, .192, .001), 'bluecap')),
    crown: batch(curtain(finish('sky floor', 0x89a1b1, .357, .194, .427), 'entrance')),
    display: batch(curtain(finish('show windows', 0x535657, .324, .183, .001), 'entrance')),
    clear: batch(regentGlass(finish('low iron glass', 0xabc7c9, .102, .17, .001))),
    led: batch(finish('amber grazers', 0xffad53, .135, .42, 2.36)),
    pearl: lit('opal slots', 0xffebd2, .098, .32, 1.67),
    ivory: lit('ceiling rafts', 0xeee7d7, .06, .45, .378),
    marble: batch(exteriorFinish(finish('travertine', 0xe6dbcc, .14, .255, .22), 'marble')),
    carpet: batch(finish('charcoal wool', 0x484447, .013, .865, .192)),
    leather: batch(finish('dark leather', 0x312b29, .106, .44, .124)),
    timber: batch(exteriorFinish(finish('walnut boards', 0x805438, .11, .41, .154), 'timber')),
    burgundy: batch(finish('red accents', 0xa23c33, .12, .551, .25)),
    paving: batch(exteriorFinish(finish('striped square', 0x97958f, .044, .708, .057), 'court')),
    hedge: batch(bedding(finish('clipped planting', 0x4a6838, .02, .79, .091))),
    leaves: batch(plantMaterial(finish('plane trees', 0xffffff, 0, .81, .013))),
    bark: batch(finish('tree trunks', 0x675641, .045, .79, .038)),
    pool: batch(reflectivePool(finish('water tables', 0x476a74, .341, .164, .021))),
  };
  const build = () => {
    for (const batch of Object.values(m)) batch.flush();
    return group();
  };
  return { g, font, m, grid, frame, slab, build };
}
export type Bfc = ReturnType<typeof bfcSite>;

// Write thin rectangular sections directly into the finish batch. The long
// glazed elevations otherwise allocate thousands of small box geometries.
export function box(f: Face, m: Members, u: number, y: number, d: number,
  width: number, height: number, depth: number) {
  const l = u - width / 2, r = u + width / 2;
  const a = y - height / 2, b = y + height / 2;
  const n = d + depth / 2, s = d - depth / 2;
  const lf = f(l, a, n), rf = f(r, a, n), lb = f(l, a, s), rb = f(r, a, s);
  const tl = f(l, b, n), tr = f(r, b, n), ul = f(l, b, s), ur = f(r, b, s);
  m.quad(rf, tr, tl, lf, 0, 0, width, height);
  m.quad(lb, ul, ur, rb, 0, 0, width, height);
  m.quad(lf, tl, ul, lb, 0, 0, depth, height);
  m.quad(rb, ur, tr, rf, 0, 0, depth, height);
  m.quad(tl, tr, ur, ul, 0, 0, depth, width);
  m.quad(lb, rb, rf, lf, 0, 0, depth, width);
}

// Projecting aluminium covers bonded to a glass or stone substrate have
// three exposed sides. Their ends tuck under the adjacent transoms.
export function cap(f: Face, m: Members, u: number, y: number, d: number,
  width: number, height: number, depth: number) {
  const l = u - width / 2, r = u + width / 2;
  const a = y - height / 2, b = y + height / 2;
  const n = d + depth / 2, s = d - depth / 2;
  const lf = f(l, a, n), rf = f(r, a, n), tl = f(l, b, n), tr = f(r, b, n);
  m.quad(rf, tr, tl, lf, 0, 0, width, height);
  m.quad(lf, tl, f(l,b,s), f(l,a,s), 0, 0, depth, height);
  m.quad(f(r,a,s), f(r,b,s), tr, rf, 0, 0, depth, height);
}

// Chiselled granite courses on the jambs beside the open doors. Four
// shallow facets per cut catch the light as the viewer walks past.
export function stoneCuts(f: Face, m: Members, u: number, d: number, cols: number) {
  const step = .218;
  for (let i=0;i<27;i++) {
    const hi = .827 + i*step;
    for (let j=0;j<cols-(i%2);j++) {
      const x = u+(j-(cols-1-i%2)/2)*step;
      const a=f(x-.108,hi,d), b=f(x,hi-.107,d);
      const c=f(x+.108,hi,d), e=f(x,hi+.107,d);
      const p=f(x+.023,hi-.016,d+.032);
      m.triangle(a,b,p);
      m.triangle(b,c,p);
      m.triangle(c,e,p);
      m.triangle(e,a,p);
    }
  }
}

export function shift(f: Face, u: number, d: number, angle = 0): Face {
  const c = Math.cos(angle), s = Math.sin(angle);
  return (x, y, z = 0) => f(u + c*x - s*z, y, d + s*x + c*z);
}

// The upper and lower rails are recessed between jambs. A diagonal
// chamfer catches the light on the outside lip of each stone surround.
export function lining(f: Face, m: Members, x: number, lo: number, hi: number,
  w: number, d: number, depth: number, bevel = .09) {
  for (const s of signs) {
    const u = x + s*w/2;
    const a = f(u, lo, d), b = f(u, hi, d);
    const c = f(u + s*bevel, hi + bevel, d + depth);
    const e = f(u + s*bevel, lo - bevel, d + depth);
    if (s > 0) m.quad(a, e, c, b);
    else m.quad(e, a, b, c);
  }
  const l = x-w/2, r = x+w/2;
  m.quad(f(l,hi,d), f(r,hi,d), f(r+bevel,hi+bevel,d+depth), f(l-bevel,hi+bevel,d+depth));
  m.quad(f(r,lo,d), f(l,lo,d), f(l-bevel,lo-bevel,d+depth), f(r+bevel,lo-bevel,d+depth));
}
