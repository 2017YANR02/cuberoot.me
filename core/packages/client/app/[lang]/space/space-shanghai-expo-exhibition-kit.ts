import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import { block, localFace, type Face, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { regentGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';

// Height datums in the pavilion frame. The public lobby, H1 and H2
// share one level. The bridge deck meets H3 at +12.00.
export const ground = .21, bridge = ground + 12;
export const ridge = ground + 26.3, valley = ground + 23.3;
// Coordinates are [station along the atrium, half clear width].
// Both the door reveals and the steel support line use this schedule.
export const portalHead = ground + 5.45;
export const westDoors = [[-45,7.53],[0,7.53],[45,7.53]] as const;
export const eastDoors = [[-58.5,4.3],[-27,7.64],[27,7.64],[58.5,4.3]] as const;
export const sides = [-1, 1] as const;
export const ends = (sign: number, x: number, z: number) =>
  localFace(x, z, sign > 0 ? 0 : Math.PI);
export const flanks = (sign: number, x: number, z: number) =>
  localFace(x, z, -sign * Math.PI / 2);

export function exhibitionKit(lots: Lot, material: MaterialFactory, font: Font, name = 'Shanghai World Expo Exhibition Hall') {
  const site = block(name, [-1296, 7669.75], lots, material);
  // Both 288 m eaves define the heading. Keep the structural grid square,
  // despite small differences in the lengths of the four mapped edges.
  const [nw, ne, se, sw] = site.outline(301743511);
  const yaw = Math.atan2(ne[1] - nw[1] + se[1] - sw[1], ne[0] - nw[0] + se[0] - sw[0]);
  const { g, finish } = site;
  const batch = (mat: THREE.Material) => {
    mat.side = THREE.DoubleSide;
    return new Members(g, mat);
  };
  const m = {
    apron: batch(exteriorFinish(finish('Court pavers', 0xb6b4af, .05, .71, .084), 'terrace')),
    concrete: batch(exteriorFinish(finish('Hall concrete', 0x948f87, .09, .57, .148), 'tarmac')),
    terrazzo: batch(exteriorFinish(finish('Polished granite', 0xc1bfba, .12, .29, .225), 'terrace')),
    basalt: batch(exteriorFinish(finish('Square inlays', 0x777878, .1, .34, .142), 'tarmac')),
    ice: batch(finish('Porcelain enamel', 0xe9e8e1, .09, .44, .248)),
    ivory: batch(exteriorFinish(finish('Atrium lining', 0xede5ce, .17, .5, .271), 'aluminium')),
    steel: batch(finish('Tubular steel', 0xb9c0c2, .42, .37, .155)),
    sheet: batch(exteriorFinish(finish('Embossed screen', 0xbab8af, .52, .38, .112), 'aluminium')),
    soffit: batch(exteriorFinish(finish('Folded soffits', 0x878b8f, .35, .45, .095), 'aluminium')),
    dark: batch(finish('Black cladding', 0x262c30, .24, .47, .073)),
    graphite: batch(finish('Graphite framing', 0x465057, .35, .4, .085)),
    louvre: batch(exteriorFinish(finish('Roll shutters', 0x706f69, .32, .49, .096), 'louvre')),
    pv: batch(exteriorFinish(finish('Photovoltaics', 0x515f73, .39, .27, .021), 'map')),
    glass: batch(regentGlass(finish('Low iron glass', 0x97b4bc, .22, .14, .012))),
    blue: batch(finish('North frit', 0x506878, .46, .24, .501)),
    pearl: batch(finish('South frit', 0x798993, .39, .24, .578)),
    lamp: batch(finish('Opal diffuser', 0xfff3db, .08, .28, 1.68)),
    skylight: batch(finish('Light baffles', 0xf1f5ee, .14, .3, .565)),
    gilt: batch(finish('Channel letters', 0xe9bd69, .47, .33, .848)),
    azure: batch(finish('Expo blue', 0x295592, .18, .4, .463)),
    jade: batch(finish('Wayfinding green', 0x79ac49, .15, .46, .461)),
    ribbon: batch(finish('Safety tape', 0xb22432, .03, .54, .19)),
    wood: batch(exteriorFinish(finish('Cafe oak', 0x9b6544, .061, .45, .209), 'timber')),
    fern: batch(bedding(finish('Green wall', 0x507342, .02, .76, .11))),
    hedge: batch(bedding(finish('Fresh shoots', 0x83994b, .02, .75, .178))),
  };

  // Horizontal faces wind upward. In particular the walking index reads
  // the geometric normal, even for sheets with a two-sided material.
  function floor(part: Members, l: number, r: number, n: number, s: number, y = ground) {
    part.quad([l,y,n], [l,y,s], [r,y,s], [r,y,n], l,n,r,s);
  }
  function vertical(part: Members, f: Face, l: number, r: number, b: number, t: number, d = 0) {
    part.quad(f(r,b,d), f(r,t,d), f(l,t,d), f(l,b,d), r,b,l,t);
  }
  function box(part: Members, l: number, r: number, n: number, s: number, b: number, t: number) {
    floor(part, l,r,n,s,t);
    part.quad([l,b,n], [r,b,n], [r,b,s], [l,b,s]);
    part.quad([l,b,n], [l,t,n], [r,t,n], [r,b,n]);
    part.quad([r,b,s], [r,t,s], [l,t,s], [l,b,s]);
    part.quad([l,b,s], [l,t,s], [l,t,n], [l,b,n]);
    part.quad([r,b,n], [r,t,n], [r,t,s], [r,b,s]);
  }
  function post(part: Members, x: number, z: number, b: number, t: number, width: number, count = 4) {
    part.strut([x,b,z], [x,t,z], width, count);
  }

  // Printed lettering on the glass and black casings uses only the
  // shared typeface. Eliminate collinear cap samples before transforming.
  function label(part: Members, f: Face, text: string, u: number, y: number, d: number, w: number, h: number) {
    const geo = new THREE.ShapeGeometry(font.generateShapes(text, 1), 2);
    geo.computeBoundingBox();
    const mid = geo.boundingBox!.getCenter(new THREE.Vector3());
    const span = geo.boundingBox!.getSize(new THREE.Vector3());
    const p = geo.getAttribute('position'), idx = geo.index!.array;
    const point = (i: number): Vec3 => f(u + w * (p.getX(i)-mid.x)/span.x, y + h * (p.getY(i)-mid.y)/span.y, d);
    for (let j = 0; j < idx.length; j += 3) {
      const a = idx[j], b = idx[j+1], c = idx[j+2];
      const cross = (p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a)) - (p.getY(b)-p.getY(a))*(p.getX(c)-p.getX(a));
      if (Math.abs(cross) * w * h > .000001 * span.x * span.y)
        part.triangle(point(a), point(b), point(c));
    }
    geo.dispose();
  }

  function group() {
    for (const part of Object.values(m)) part.flush();
    const result = site.group();
    for (const child of result.children as THREE.Mesh[]) child.geometry.rotateY(-yaw);
    return result;
  }
  return { m, box, post, floor, vertical, label, group };
}

export type Pavilion = ReturnType<typeof exhibitionKit>;
