import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, onFace, ribbon, wordmark, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { exteriorFinish } from './space-shanghai-finishes';
import { curtain } from './space-shanghai-curtain';
import { regentGlass } from './space-shanghai-glass';
import { logoLight } from './space-shanghai-super-cladding';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export const pi = Math.PI;
export const sides = [-1, 1] as const;
export const floor = .21;
export const lobby = floor + 22.8;
export const tower = floor + 33.5;
export const pitch = 4.6;
export const bedroom = tower + 8 * pitch;
export const parapet = tower + 14 * pitch;
export const crown = floor + 105.7;
export const seam = 51;
export const back = 21.42;
// The whole-site L1 plan places the western bronze doors 40 px behind
// the L5 edge on a 570 px wide, 155 m long plan. Register the L1 detail
// separately so the lift bank sits below the same shaft on L5 and L15.
export const setback = 10.88;
export const entryX = setback - 8.18;
export const entryZ = -1.0;
export const lodging = { left: 23.2, right: 29, near: .72, deep: 8.72 };
export const count = (n: number) => Array.from({ length: n }, (_, i) => i);
type Mat = THREE.Material;
export type Artyzen = ReturnType<typeof newBundHotel>;
export type Frame = ReturnType<Artyzen['frame']>;

export function arc(x: number, z: number, r: number, a: number, b: number, steps: number): Plan {
  return count(steps+1).map(i => {
    const t = (a + (b-a)*i/steps) * pi/180;
    return [x+r*Math.cos(t), z+r*Math.sin(t)];
  });
}

// The long north edge of the hotel wing, not the theatre's oblique axis,
// controls the grid of both the podium and the bedrooms above. Metre values
// below come from the scales on Neri&Hu's L1, L5 and typical floor plans.
export function newBundHotel(lots: Lot, material: MaterialFactory, font: Font, name = 'Artyzen New Bund 31 Shanghai') {
  const site = block(name, [-1837.9,11263.1], lots, material);
  const { g, finish } = site;
  const ring = site.outline(1203106016);
  const [ox, oz] = ring[10], [ex, ez] = ring[11];
  const heading = Math.atan2(ez-oz,ex-ox);
  const lining = (role: Parameters<typeof regentFinish>[1], name: string, color: number, glow: number, rough = .61) =>
    regentFinish(finish(name,color,.028,rough,glow),role);
  const m = {
    bay: curtain(finish('Guest glass',0x597f99,.24,.20,.001),'guestbay'),
    lobby: curtain(finish('Podium glass',0x587183,.23,.205,.001),'entrance'),
    core: curtain(finish('Opaque lift zones',0x30495e,.245,.22,.001),'laminate'),
    clear: regentGlass(finish('Low iron windows',0xacc8cc,.12,.135,.001)),
    iron: finish('Blue black steel',0x26313c,.37,.31,.11),
    trim: exteriorFinish(finish('Curtainwall rails',0x768893,.40,.37,.114),'aluminium'),
    screen: exteriorFinish(finish('Roof ventilation',0x4a5559,.34,.43,.05),'louvre'),
    granite: exteriorFinish(finish('Granite setts',0x999994,.023,.68,.098),'square'),
    shrub: bedding(finish('Evergreen',0x53744c,.019,.78,.12)),
    sign: logoLight(finish('Channel letters',0xe9e4da,.29,.26,.001)),
    white: lining('solid','Fluted ivory render',0xeee7d8,.34),
    stone: lining('soot','Carved warm limestone',0xa59680,.41,.43),
    walnut: lining('walnut','Smoked walnut',0x714531,.34,.41),
    brass: finish('Honey brass',0xc59867,.56,.31,.31),
    bronze: finish('Burnished bronze',0x85614c,.42,.35,.248),
    shadow: finish('Patinated returns',0x392d2b,.24,.42,.18),
    navy: lining('velvet','Indigo velvet',0x334667,.38),
    linen: lining('linen','Flax upholstery',0xe4d1b9,.39),
    amber: finish('Concealed linear light',0xffc384,.035,.31,1.28),
    opal: lining('shade','Opal lantern',0xffdfa9,.97,.41),
    oak: lining('oak','Pale oak',0xc18a59,.45,.44),
    pink: lining('solid','Garden rose wall',0xd9988a,.36),
    silk: lining('bed','Washed sateen',0xfffcf6,.62,.69),
    carpet: lining('cloth','Wool carpet',0x7793ab,.37,.79),
    slate: lining('soot','Grey bathroom stone',0x676660,.35,.46),
    mirror: finish('Smoky mirror',0x95a0a3,.73,.158,.29),
    green: lining('velvet','Dark olive',0x49533c,.349),
    teal: lining('cloth','Muted jade',0x73847d,.38),
  };

  function frame(x = 0, y = 0, z = 0, turn = 0) {
    const axis = localFace(x,z,turn);
    const p: Face = (u,h,v) => axis(u,h+y,v);
    const at = (u: number, h: number, v: number, angle = 0) => frame(...p(u,h,v), turn+angle);
    const add = (mat: Mat, geo: THREE.BufferGeometry, u=0, h=0, v=0) => {
      if (turn) geo.rotateY(-turn);
      g.add(geo,mat,p(u,h,v));
    };
    function box(mat: Mat, u: number, h: number, v: number, w: number, height: number, d: number, radius=0) {
      const geo = radius ? new RoundedBoxGeometry(w,height,d,1,radius) : new THREE.BoxGeometry(w,height,d);
      add(mat,geo,u,h,v);
    }
    function fill(mat: Mat, left: number, right: number, bottom: number, top: number, near: number, far: number) {
      box(mat,(left+right)/2,(top+bottom)/2,(near+far)/2,right-left,top-bottom,far-near);
    }
    function disc(mat: Mat, u: number, h: number, v: number, r: number, height: number, bottom = r, segments=16) {
      add(mat,new THREE.CylinderGeometry(r,bottom,height,segments),u,h,v);
    }
    function egg(mat: Mat, u: number, h: number, v: number, rx: number, ry: number, rz: number, segments=12) {
      add(mat,new THREE.SphereGeometry(1,segments,Math.max(4,Math.floor(segments/2))).scale(rx,ry,rz),u,h,v);
    }
    function slab(mat: Mat, plan: Plan, lo: number, hi: number, holes: Plan[] = []) {
      const map = ([a,b]: Point): Point => { const [u,,v] = p(a,0,b); return [u,v]; };
      g.extrude({points:plan.map(map),holes:holes.map(hole=>hole.map(map))},lo+y,hi-lo,mat);
    }
    function band(mat: Mat, inner: number, outer: number, lo: number, hi: number, a: number, b: number, n = 16) {
      if (b-a===360) {
        slab(mat,arc(0,0,outer,a,b,n).slice(0,-1),lo,hi,[arc(0,0,inner,b,a,n).slice(0,-1)]);
      } else slab(mat, [...arc(0,0,outer,a,b,n), ...arc(0,0,inner,b,a,n)],lo,hi);
    }
    function rod(mat: Mat, a: Vec3, b: Vec3, width: number, depth=width, round=false) {
      g.beam(p(...a),p(...b),width,mat,depth,round);
    }
    function pipe(mat: Mat, line: Vec3[], r: number, steps = line.length*2, around = 6) {
      const curve = new THREE.CatmullRomCurve3(line.map(q=>new THREE.Vector3(...q)));
      add(mat,new THREE.TubeGeometry(curve,steps,r,around));
    }
    // The curtain shader takes one UV unit per pane and occupied floor.
    function pane(mat: Mat, a: number, b: number, lo: number, hi: number, out = 0, cols = 1, rows = 1, start = 0, level = 0) {
      const geo = new THREE.PlaneGeometry(b-a,hi-lo);
      const uv=geo.getAttribute('uv');
      for (let i=0;i<uv.count;i++) uv.setXY(i,start+uv.getX(i)*cols,level+uv.getY(i)*rows);
      add(mat,geo,(a+b)/2,(lo+hi)/2,out);
    }
    function sign(text: string, pos: Vec3, width: number, height: number, mat=m.sign, depth=.065) {
      if (text==='ARTYZEN') {
        // Straight cut channel letters. In particular the short entrance
        // sign uses the same counters as the large illuminated roof sign.
        let i=0;
        for (const letter of channelLetters) {
          const path = (plan:Plan) => plan.map(([u,v])=>new THREE.Vector2(u*width/8.1,v*height));
          const face = new THREE.Shape(path(letter.outer));
          if (letter.inner) face.holes.push(new THREE.Path(path(letter.inner)));
          const part = new THREE.ExtrudeGeometry(face,{depth,bevelEnabled:false});
          add(mat,part,pos[0]+(1.2*i-4.05)*width/8.1,pos[1]-height*.5,pos[2]);
          i++;
        }
      } else wordmark(g,p,font,text,pos,width,height,mat,{depth,weight:0,curveSegments:3,spacing:.096});
    }
    function relief(mat: Mat, outline: Plan, deep: number, along: number, h: number, out: number) {
      const shape = new THREE.Shape(outline.map(([u,v]) => new THREE.Vector2(u,v)));
      onFace(g,p,new THREE.ExtrudeGeometry(shape,{depth:deep,bevelEnabled:false}).translate(along,h,out),mat);
    }
    function strip(mat: Mat, a: Vec3[], b: Vec3[]) {
      ribbon(g,a.map(v=>p(...v)),b.map(v=>p(...v)),mat);
    }
    return { p, at, add, box, fill, disc, egg, slab, band, rod, pipe, pane, sign, relief, strip };
  }

  function group() {
    const result = site.group();
    for (const child of result.children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
      const geo = child.geometry;
      const { position, uv, normal } = geo.attributes;
      const key = child.material.userData.spaceShaderKey as string | undefined;
      if (key?.startsWith('bund-regent-') && child.material !== m.clear) {
        for (let i=0;i<position.count;i++) {
          const h = position.getY(i), x = position.getX(i), z = position.getZ(i), up = normal.getY(i);
          const level = h>bedroom-.46 ? bedroom : h>lobby-.4 ? lobby : floor;
          const contact = Math.min(1,Math.max(0,(h-level)*4.7));
          const window = level===bedroom ? Math.max(0,(4-z)/4) : level===lobby ? Math.max(0,(7-z)/7) :
            Math.max(0,1-Math.hypot(x-21.5-entryX,z-16.2-entryZ)/5.4);
          uv.setXY(i,.715+.128*up+.125*contact,.063+.117*contact+.105*Math.max(0,up)+.097*window);
        }
      }
      geo.rotateY(-heading).translate(ox,0,oz);
    }
    return result;
  }
  return { g, m, frame, group, finish };
}


// Only the rounded bowl requires intermediate points. Leaving collinear
// font samples out of the small caps avoids slivers after vertex welding.
const channelLetters: { outer: Plan; inner?: Plan }[] = [
  {
    outer:[[0,0],[.352,1],[.548,1],[.9,0],[.693,0],[.628,.202],[.272,.202],[.207,0]],
    inner:[[.335,.393],[.45,.74],[.565,.393]],
  },
  {
    outer:[[.03,0],[.03,1],[.527,1],[.676,.977],[.792,.907],[.855,.783],[.856,.609],[.791,.481],[.643,.39],[.899,0],[.658,0],[.436,.349],[.238,.349],[.238,0]],
    inner:[[.238,.538],[.51,.538],[.597,.563],[.644,.632],[.644,.72],[.588,.793],[.511,.812],[.238,.812]],
  },
  { outer:[[.01,1],[.89,1],[.89,.805],[.554,.805],[.554,0],[.346,0],[.346,.805],[.01,.805]] },
  { outer:[[0,1],[.238,1],[.451,.593],[.662,1],[.9,1],[.555,.363],[.555,0],[.345,0],[.345,.363]] },
  { outer:[[.024,1],[.869,1],[.869,.828],[.321,.194],[.881,.194],[.881,0],[.017,0],[.017,.174],[.567,.805],[.024,.805]] },
  { outer:[[.073,1],[.85,1],[.85,.814],[.285,.814],[.285,.605],[.796,.605],[.796,.416],[.285,.416],[.285,.188],[.86,.188],[.86,0],[.073,0]] },
  { outer:[[.012,0],[.012,1],[.219,1],[.677,.363],[.677,1],[.888,1],[.888,0],[.689,0],[.219,.65],[.219,0]] },
];
