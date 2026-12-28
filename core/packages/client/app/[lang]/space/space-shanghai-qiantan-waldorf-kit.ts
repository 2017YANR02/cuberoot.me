import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, between, length, localFace, onFace, planPoint, ribbon, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import { curtain } from './space-shanghai-curtain';
import { regentGlass, reflectivePool } from './space-shanghai-glass';
import { exteriorFinish } from './space-shanghai-finishes';
import { logoLight } from './space-shanghai-super-cladding';
import { regentFinish } from './space-bund-regent-interiors-finish';

export const grade = .21;
export const lounge = grade + 5.7;
// The contractor gives +53.75 for the roof and 5 m clear storey pitch
// at Fu Cheng. Divide the remaining height over the ten repeated decks.
export const level = (floor: number) => grade + 11.6 + (floor - 3) * 3.715;
export const guest = { floor: 8, centre: 34, pitch: 6, reveal: 2.45 };
export const riverSetback = 12.4;
export const door = 36;
export const both = [-1, 1] as const;
export const pi = Math.PI;

type Material = THREE.Material;
export function frame(f: Face, x: number, y: number, z: number, angle = 0): Face {
  const c = Math.cos(angle), s = Math.sin(angle);
  return (u, h, d = 0) => f(x + c * u - s * d, y + h, z + s * u + c * d);
}
export const points = (f: Face, coords: Plan): Plan => coords.map(([x, z]) => planPoint(f, x, z));
export const run = (n: number, at: (t: number) => Point): Plan => Array.from({ length: n+1 }, (_, i) => at(i/n));

// Tangencies are in metres along the edges. Keeping the six corner runs
// separate lets the glazing turn continuously and skip a real door opening.
export function cornersOf(plan: Plan, trims: number[], steps = 5) {
  return plan.map((p, i) => {
    const a = plan[(i + plan.length - 1) % plan.length], b = plan[(i+1) % plan.length];
    const distance = Math.min(trims[i], length(a,p)*.48, length(p,b)*.48);
    if (distance < .001) return [p];
    const q = between(p,a,distance/length(a,p)), r = between(p,b,distance/length(b,p));
    const centre: Point = [q[0]+r[0]-p[0],q[1]+r[1]-p[1]];
    return run(steps, t => {
      const c = Math.cos(pi*.5*t), s = Math.sin(pi*.5*t);
      return [centre[0]+c*(q[0]-centre[0])+s*(r[0]-centre[0]),
        centre[1]+c*(q[1]-centre[1])+s*(r[1]-centre[1])];
    });
  });
}

export function oblong(f: Face, x: number, z: number, width: number, depth: number, r: number, steps = 4): Plan {
  const u = width*.5, v = depth*.5;
  return cornersOf(points(f, [[x-u,z-v],[x+u,z-v],[x+u,z+v],[x-u,z+v]]), [r,r,r,r], steps).flat();
}

export function waldorfSite(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Waldorf Astoria Shanghai Qiantan', [-2831.43,10351.48], lots, material);
  const { g, finish } = site;
  const outline = site.outline(1064509399);
  // Project the north wing on Linyao Road and the river wing on Qianyao
  // Road. A chamfer on the mapped corner separates the two survey lines.
  const [a,b,c,,,,,,i] = outline;
  const x = (c[0]-b[0])/length(c,b), z = (c[1]-b[1])/length(c,b);
  const u = (i[0]-a[0])/length(i,a), v = (i[1]-a[1])/length(i,a);
  const sine = x*v-z*u, cosine = x*u+z*v;
  const t = ((b[0]-a[0])*v-(b[1]-a[1])*u)/sine;
  const pivot: Point = [b[0]-t*x,b[1]-t*z];
  // North: x eastwards, z inland. West: x southwards, z towards the water.
  const north = localFace(...pivot, Math.atan2(z,x)), west = localFace(...pivot, Math.atan2(v,u));
  const elbow = (n: number, w: number) => planPoint(north, (w + cosine*n)/sine, n);

  const quiet = (role: Parameters<typeof regentFinish>[1], name: string, colour: number, glow: number, rough = .62) =>
    regentFinish(finish(name, colour, .025, rough, glow), role);
  const m = {
    hull: exteriorFinish(finish('Porcelain white aluminium',0xebe9e3,.21,.42,.117),'aluminium'),
    ivory: finish('Curved pearl reveals',0xf4eee4,.09,.39,.162),
    sill: finish('Champagne drip',0xc4ab8c,.45,.31,.108),
    bronze: finish('Dark bronze',0x362c27,.34,.37,.082),
    gold: finish('Brushed gold',0xd1a15c,.63,.25,.31),
    slate: exteriorFinish(finish('Fan pavers',0x655e55,.045,.68,.058),'court'),
    oak: exteriorFinish(finish('Oiled boards',0x987354,.02,.61,.131),'timber'),
    plant: exteriorFinish(finish('Mechanical screens',0xb6b6af,.36,.48,.049),'louvre'),
    windows: curtain(finish('Suite curtains',0x384747,.27,.31,.001),'room'),
    service: curtain(finish('Rear bays',0x38474d,.31,.29,.001),'guestbay'),
    lobby: curtain(finish('Restaurant windows',0x645346,.25,.29,.001),'entrance'),
    clear: regentGlass(finish('Clear rail and sliding glass',0xb3c6c4,.18,.17,.001)),
    water: reflectivePool(finish('Swimming pool',0x469393,.17,.24,.001)),
    name: logoLight(finish('Monograms',0x382923,.44,.36,.002)),
    line: finish('Concealed light',0xffd69a,.035,.36,1.67),
    opal: quiet('shade','Alabaster lanterns',0xffdfa5,.86,.43),
    plaster: quiet('solid','Plaster and lacquer',0xf8ecdc,.4,.47),
    marble: quiet('calacatta','Ivory marble',0xf6efe5,.39,.32),
    timber: quiet('walnut','Pearwood veneer',0xb3815a,.31,.49),
    mirror: quiet('mirror','Smoked mirror',0x425b5b,.125,.132),
    silk: quiet('bed','Cotton satin',0xfdf9ee,.43,.77),
    linen: quiet('cloth','Oatmeal linen',0xe2ceb1,.37,.83),
    jade: quiet('velvet','Jade upholstery',0x246456,.28,.58),
    amber: quiet('velvet','Golden ochre',0xe8ac57,.36,.77),
    rug: quiet('rug','Moss carpet',0x738048,.31,.89),
    rose: quiet('rings','Rosewood carpet',0xa7695e,.33,.79),
    leaves: bedding(finish('Evergreen',0x3b6337,0,.92,.092)),
    lime: bedding(finish('New growth',0x79924d,0,.87,.116)),
  };

  const plate = (mat: Material, ring: Plan, y: number, thickness: number, holes?: Plan[]) =>
    g.extrude({ points:ring, holes }, y-thickness, thickness, mat);
  function sheet(f: Face, m: Material, left: number, right: number, lo: number, hi: number, d: number) {
    onFace(g,f,new THREE.PlaneGeometry(right-left,hi-lo).translate((left+right)/2,(hi+lo)/2,d),m);
  }
  function glass(ring: Plan, y: number, h: number, mat: Material, row: number, width: number, first = 0) {
    const lo = ring.map<Vec3>(([x,z])=>[x,y,z]), hi = ring.map<Vec3>(([x,z])=>[x,y+h,z]);
    ribbon(g,lo,hi,mat,(u,v)=>[first+u/width,row+v]);
  }
  // Open runs give both the handrail and the laminated clear panel the
  // same curved corners. No opaque wall or thick boxed glass behind it.
  function guard(ring: Plan, y: number, h = 1.1, posts = 0) {
    const at = (dy:number) => ring.map<Vec3>(([x,z])=>[x,y+dy,z]);
    ribbon(g,at(posts?.028:-.007),at(h-.022),m.clear);
    if (!posts) {
      ribbon(g,at(h-.025),at(h+.022),m.sill);
      return;
    }
    for (let j=1; j<ring.length; j++) {
      const [x,z]=ring[j-1], [a,b]=ring[j];
      g.beam([x,y+h,z],[a,y+h,b],.048,m.sill);
      const count = Math.max(1,Math.ceil(length([x,z],[a,b])/posts));
      for (let t=0; t<count; t++) {
        const [u,v] = between([x,z],[a,b],t/count);
        g.beam([u,y,v],[u,y+h,v],.033,m.bronze);
      }
    }
  }
  const group = () => {
    const result = site.group();
    // The shared interior shader projects the weave and marble in metres.
    // UVs carry diffuse visibility and warm bounce from nearby lanterns.
    const lamps: THREE.Vector3[] = [];
    const objects = result.children as THREE.Mesh<THREE.BufferGeometry,Material>[];
    const shade = objects.find(o => o.material===m.opal);
    if (shade) {
      const pos = shade.geometry.getAttribute('position');
      const seen = new Set<string>();
      for (let j=0;j<pos.count;j+=3) {
        const p = new THREE.Vector3().fromBufferAttribute(pos,j);
        const id = p.toArray().map(v=>Math.round(v*2)).join('/');
        if (!seen.has(id)) { lamps.push(p); seen.add(id); }
      }
    }
    for (const mesh of objects) {
      if (!mesh.material.userData.spaceShaderKey?.startsWith('bund-regent-') || mesh.material===m.clear) continue;
      const { uv, position, normal } = mesh.geometry.attributes;
      const p = new THREE.Vector3();
      for (let j=0;j<position.count;j++) {
        p.fromBufferAttribute(position,j);
        let light = .063;
        for (const lamp of lamps) {
          if (Math.abs(lamp.y-p.y)>2.7) continue;
          const d = p.distanceToSquared(lamp);
          if (d < 7.3) light = Math.max(light,.058+.075/(.16+d));
        }
        uv.setXY(j,.88+.095*normal.getY(j),light);
      }
    }
    return result;
  };
  return { g, group, outline, m, font, north, west, elbow, glass, guard, plate, sheet };
}

export type Waldorf = ReturnType<typeof waldorfSite>;
