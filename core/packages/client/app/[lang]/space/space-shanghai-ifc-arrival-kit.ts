import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import {
  between, block, localFace, scaled, wordmark, type Face, type Lot, type Plan,
} from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';

export const floor = .21;
export const core = 11.44;
export const origin = localFace(0, 0, 0);
export const pair = [-1, 1] as const;
export const tau = 2 * Math.PI;

// Building axes in metres. Face 6 runs precisely along the +z axis. The
// original tower and both its finished aprons keep their transforms.
export function arrivalKit(lots: Lot, material: MaterialFactory, font: Font) {
  const { g, finish, group, outline } = block('Shanghai Two IFC arrival', [-123.45, 1591.96], lots, material);
  const ring = outline(423304682);
  ring[5] = between(ring[5], ring[6], .141);
  ring[7] = between(ring[7], ring[8], .562);
  const angle = Math.atan2(ring[6][0] - ring[7][0], ring[7][1] - ring[6][1]);
  const cs = Math.cos(angle), sn = Math.sin(angle);
  const base: Plan = ring.map(([x,z]) => [cs*x + sn*z, cs*z - sn*x]);
  const line = (m: THREE.Material) => new Members(g, m);
  const m = {
    // The large folded panels are vein-cut rather than coursed. Use the
    // fine-lengthwise grain in metres, keeping the horizontal beds aligned.
    cream: line(heritageFinish(finish('Vein-cut travertine', 0xe5d2b9, .058, .38, .209), 'wood')),
    stone: line(heritageFinish(finish('Honed limestone', 0xe2d3bf, .075, .376, .178), 'granite')),
    polish: line(finish('Pearl floor slabs', 0xe0d0bd, .19, .191, .305)),
    grain: line(finish('Tawny floor slabs', 0xddcbb6, .182, .191, .29)),
    shadow: line(heritageFinish(finish('Graphite stone', 0x534f4a, .148, .256, .169), 'granite')),
    onyx: line(regentFinish(finish('Honey-veined portal', 0xeab169, .088, .213, .731), 'rose')),
    oak: line(heritageFinish(finish('Coffered cherry', 0xc58050, .079, .332, .28), 'wood')),
    joint: line(heritageFinish(finish('Dark timber reveals', 0x793e28, .078, .489, .191), 'wood')),
    white: line(finish('White soffits', 0xeae6da, .085, .555, .358)),
    nickel: line(finish('Hairline steel', 0xc4c5c1, .605, .209, .181)),
    brass: line(heritageFinish(finish('Rich bronze', 0xab8252, .474, .316, .217), 'bronze')),
    smoke: line(finish('Bronze mirror', 0x665448, .628, .184, .128)),
    black: line(finish('Ink and reveals', 0x192022, .306, .27, .064)),
    glass: line(regentGlass(finish('Low iron glass', 0x9fc5cd, .152, .133, .001))),
    warm: line(finish('Concealed amber', 0xffcd88, .029, .284, 1.11)),
    light: line(finish('Opal lamps', 0xffefd7, .041, .256, 1.46)),
    emerald: line(finish('Call indicator', 0x62cfaf, .063, .312, .737)),
    red: line(finish('Vermilion ribbons', 0xbf2822, .289, .318, .363)),
    orchid: line(finish('Sculpted ivory', 0xf6e9d6, .078, .264, .324)),
    bloom: line(finish('Magenta petals', 0xb44681, .022, .537, .205)),
    foliage: line(finish('Waxy leaves', 0x465e32, .027, .437, .119)),
    mat: line(finish('Graphite ribbed mat', 0x4b4340, .041, .807, .087)),
    leather: line(finish('Cognac upholstery', 0x935638, .043, .528, .147)),
    screen: line(finish('Deep blue display', 0x22455a, .258, .218, .43)),
  };
  for (const a of [m.foliage,m.bloom,m.orchid]) a.material.side = THREE.DoubleSide;

  function sign(f: Face, u: number, y: number, d: number, text: string,
    width: number, height: number, mat: Members, depth = .012) {
    wordmark(g, f, font, text, [u,y,d], width, height, mat.material,
      { depth, weight: 0, spacing: .035, curveSegments: 3 });
  }
  function complete() {
    for (const a of Object.values(m)) {
      a.flush(a === m.onyx ? geometry => {
        // The existing polished-stone shader reads baked ambient and
        // local warm bounce, not texture coordinates, from this channel.
        const uv = geometry.getAttribute('uv'), p = geometry.getAttribute('position');
        for (let j=0; j<uv.count; j++) {
          const lift = Math.min(1, Math.max(0, (p.getY(j) - floor) / 7));
          uv.setXY(j, .93, .254 + .146 * lift);
        }
      } : undefined);
    }
    const site = group();
    for (const mesh of site.children as THREE.Mesh[]) mesh.geometry.rotateY(-angle);
    return site;
  }
  return { g, m, base, glassLine: scaled(base, .933), complete, sign };
}

export type Arrival = ReturnType<typeof arrivalKit>;

export function shift(f: Face, x: number, z: number, theta = 0): Face {
  const c = Math.cos(theta), s = Math.sin(theta);
  return (u,y,d=0) => f(x + u*c - d*s, y, z + u*s + d*c);
}

// The four edges are ordered for a normal pointing out of the face. UVs
// are continuous along each cut of wood, even at a raked panel or corner.
export function sheet(m: Members, f: Face, u: number, y: number, d: number, w: number, h: number) {
  const l=u-w/2, r=u+w/2, b=y-h/2, t=y+h/2;
  m.quad(f(l,t,d), f(l,b,d), f(r,b,d), f(r,t,d), l,t,r,b);
}

export function box(m: Members, f: Face, u: number, y: number, d: number, w: number, h: number, depth: number) {
  const l=u-w/2, r=u+w/2, b=y-h/2, t=y+h/2, a=d-depth/2, c=d+depth/2;
  const lt=f(l,t,c), lb=f(l,b,c), rb=f(r,b,c), rt=f(r,t,c);
  const ilt=f(l,t,a), ilb=f(l,b,a), irb=f(r,b,a), irt=f(r,t,a);
  m.quad(lt,lb,rb,rt,l,t,r,b);
  m.quad(irt,irb,ilb,ilt,r,t,l,b);
  m.quad(rt,rb,irb,irt,c,t,a,b);
  m.quad(ilt,ilb,lb,lt,a,t,c,b);
  m.quad(ilt,lt,rt,irt,l,a,r,c);
  m.quad(lb,ilb,irb,rb,l,c,r,a);
}

// A closed round fitting with an optional taper and no centre singularity.
export function collar(m: Members, f: Face, u: number, y: number, d: number,
  r: number, h: number, n = 12, top = r) {
  const b=y-h/2, t=y+h/2, p=f(u,b,d), q=f(u,t,d);
  let low = f(u+r,b,d), high = f(u+top,t,d);
  for (let j=1;j<=n;j++) {
    const c=Math.cos(j*tau/n), s=Math.sin(j*tau/n);
    const a=f(u+r*c,b,d+r*s), z=f(u+top*c,t,d+top*s);
    m.quad(low,high,z,a);
    m.triangle(p,low,a);
    m.triangle(q,z,high);
    low=a; high=z;
  }
}

export function wave(m: Members, f: Face, outline: THREE.Shape, d: number, depth: number, stops = 8) {
  const loops = outline.getPoints(stops);
  if (loops[0].distanceTo(loops[loops.length-1]) < 1e-6) loops.pop();
  const cut = THREE.ShapeUtils.triangulateShape(loops, []);
  const face = loops.map(p=>f(p.x,p.y,d+depth));
  const back = loops.map(p=>f(p.x,p.y,d));
  for (const [a,b,c] of cut) {
    m.triangle(face[a],face[b],face[c]);
    m.triangle(back[a],back[c],back[b]);
  }
  const clockwise = THREE.ShapeUtils.isClockWise(loops);
  for(let i=0; i<loops.length;i++) {
    const j=(i+1)%loops.length;
    if (clockwise) m.quad(face[j],back[j],back[i],face[i]);
    else m.quad(face[i],back[i],back[j],face[j]);
  }
}
