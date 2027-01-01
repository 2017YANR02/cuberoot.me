import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { Point } from './space-shanghai-block';
import { inside } from './space-shanghai-sightlines';
import { galleryLine } from './space-shanghai-botanic-gallery-plan';
import { northPark, northWaters, parkPaths, shellLots } from './space-shanghai-botanic-north-plan';
import { baiseParkShopOutline } from './space-shanghai-huabin-yuannan-verge-lots';
import { lodgeLots } from './space-shanghai-huabin-botany-lodge-plan';
import { segmentDistance } from './space-xuhui-survey';

// Split along the galleries and canal to stream the canopy in sections.
export const groves = [
  { key: 'huabinBotanicIsland', x0: -6245, x1: -5700, z0: 10938, z1: 11520 },
  { key: 'huabinBotanicMeadow', x0: -5700, x1: -5350, z0: 10938, z1: 11520 },
  { key: 'huabinBotanicEast', x0: -5350, x1: -5060, z0: 10938, z1: 11520 },
  { key: 'huabinBotanicWest', x0: -6245, x1: -5870, z0: 11520, z1: 12135 },
  { key: 'huabinBotanicPond', x0: -5870, x1: -5480, z0: 11520, z1: 11840 },
  { key: 'huabinBotanicSouth', x0: -5870, x1: -5480, z0: 11840, z1: 12135 },
  { key: 'huabinBotanicGlass', x0: -5480, x1: -5060, z0: 11520, z1: 11840 },
];

type Tree = { x: number; z: number; h: number; r: number; turn: number; mix: number };
type Grove = (typeof groves)[number];
type Edge = { a: Point; b: Point; minX: number; minZ: number; maxX: number; maxZ: number; width: number };

// Approximate clearings visible in the April 2025 aerial. Keep the lawn
// open on both sides of the water and the approach to the glasshouse clear.
function clearing(x: number, z: number) {
  if (z < 11520) {
    const u=x+6270,v=z-10910;
    if (u>=786 && u<=830 && v>=538) return true;
    if (u>=638 && u<=800 && v>=564) return true;
    if (u>=878 && u<=1042 && v>=528) return true;
    if ((u>=275 && u<449 && v>=293 && v<335) || (u>=271 && u<333 && v>=333 && v<527)) return true;
    if (u>=275 && u<=393 && v>=534 && v<=598) return true;
    if (u>=322 && u<=452 && v>=331 && v<=557) return true;
    if (u>=593 && u<790 && v>=291 && v<370) return true;
    if (u>=680 && u<=824 && v<262) return true;
    if (u>=719 && u<=846 && v<332) return true;
    return false;
  }
  if (x >= -5484 && x <= -5440 && z >= 11520 && z <= 11713) return true;
  if (x >= -5177 && x <= -5084 && z >= 11588 && z <= 11663) return true;
  if (x >= -5755 && x <= -5654 && z >= 11710 && z <= 11799) return true;
  if (x >= -5668 && x <= -5635 && z >= 11711 && z <= 11760) return true;
  if (x >= -5363 && x <= -5300 && z <= 11527) return true;
  if (x >= -5329 && x <= -5322 && z <= 11537) return true;
  if (x >= -5422 && x <= -5294 && z >= 11550 && z <= 11672) return true;
  if (x > -5370 && x < -5334 && z <= 11750) return true;
  return ((x + 5498) / 86) ** 2 + ((z - 11757) / 23) ** 2 < 1
    || ((x + 5741) / 42) ** 2 + ((z - 11845) / 25) ** 2 < 1
    || ((x + 5667) / 32) ** 2 + ((z - 11984) / 19) ** 2 < 1;
}

export function gardenStand(g: Grove, map: ShanghaiPolygon[], roads: ShanghaiRoad[]) {
  const park = map.find(p => p.id === 'way/47005216' && p.kind === 'green');
  if (!park) throw new Error('Shanghai Botanical Garden boundary missing');
  const edges: Edge[] = [];
  const lots: ShanghaiPolygon[] = [];
  function boundary(points: Point[], width: number) {
    for (let i=1; i<points.length; i++) {
      const a=points[i-1], b=points[i], dx=Math.min(a[0], b[0])-width, ex=Math.max(a[0], b[0])+width;
      if (ex < g.x0 || dx > g.x1) continue;
      const dz=Math.min(a[1],b[1])-width, ez=Math.max(a[1],b[1])+width;
      if (ez < g.z0 || dz > g.z1) continue;
      edges.push({ a,b,minX:dx,minZ:dz,maxX:ex,maxZ:ez,width });
    }
  }
  boundary(park.points, 2.2);
  if (g.key==='huabinBotanicWest') {
    for (const lodge of lodgeLots) {
      lots.push(lodge);
      boundary(lodge.points,5.8);
    }
    // The shops on Baise Road are missing from the base building layer.
    // Reserve their full footprint and the last, unclosed western edge.
    lots.push({id:'baise-park-shops',kind:'building',points:baiseParkShopOutline});
    boundary([...baiseParkShopOutline,baiseParkShopOutline[0]],3.2);
  }
  for (const r of roads) {
    // The eastern carriageway has a cycle lane and paved walk beyond
    // its outer white line. Keep the usual 1.6 m clear behind the walk.
    const parkEdge=g.key==='huabinBotanicWest'&&(r.id===232038588||r.id===232038583);
    boundary(r.points,parkEdge?11.56:r.width/2+1.6);
  }
  const north=g.z0<11520;
  if (north) boundary(galleryLine.map(({p})=>northPark(p)), 5.4);
  if (north) for (const p of parkPaths) boundary(p.points.map(northPark), p.width/2 + 2.2);
  for (const lot of north ? [...map,...shellLots,...northWaters] : map) {
    if (lot.kind === 'green') continue;
    if (lot.points.every(p=>p[0]<g.x0-6) || lot.points.every(p=>p[0]>g.x1+6)
        || lot.points.every(p=>p[1]<g.z0-6) || lot.points.every(p=>p[1]>g.z1+6)) continue;
    lots.push(lot);
    boundary(lot.points, lot.kind === 'building' ? 5.8 : 2.4);
  }

  // A deterministic jittered grid gives both the GLB and the collision
  // pass the exact same trunk positions, independent of mesh tessellation.
  const trees: Tree[]=[];
  for (let i=Math.floor(g.x0/11); i*11<g.x1; i++) for (let j=Math.floor(g.z0/11); j*11<g.z1; j++) {
    let seed=Math.imul(i, 73856093) ^ Math.imul(j, 19349663);
    const spin=() => {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed / 4294967296;
    };
    const x=i*11+2+7*spin(), z=j*11+2+7*spin();
    if (x<g.x0 || x>=g.x1 || z<g.z0 || z>=g.z1 || clearing(x,z) || !inside(park,x,z)) continue;
    const belt=Math.cos(x*.043+z*.026) + Math.sin(z*.076-x*.018);
    // Keep the recently planted north lawn open along the glasshouses.
    const lawn=north && x>-5800 && x<-5325 && z>11174 && z<11440;
    const density=north ? lawn ? .22 : .79 : (z-11520)/52;
    if (spin()>.88+.13*belt || spin() > density) continue;
    if (edges.some(e=>x>=e.minX && x<=e.maxX && z>=e.minZ && z<=e.maxZ
      && segmentDistance(x,z,e.a,e.b)<e.width) || lots.some(p=>inside(p,x,z))) continue;
    const h=(lawn?4.4:9)+spin()*(lawn?3.1:5.6)+belt;
    trees.push({x,z,h,r:(lawn?2.1:4.6)+h*.093+spin(),turn:spin()*Math.PI*2,mix:spin()});
  }
  return trees;
}

export function gardenTrunks(ground: ShanghaiPolygon[], map: ShanghaiPolygon[], roads: ShanghaiRoad[], keys: ReadonlySet<string>) {
  for (const grove of groves) {
    if (!keys.has(grove.key)) continue;
    let n=0;
    for (const {x,z,h} of gardenStand(grove,map,roads)) {
      const d=.18;
      ground.push({id:grove.key+'/'+n++,kind:'building',height:h*.52,
        points:[[x-d,z-d],[x+d,z-d],[x+d,z+d],[x-d,z+d],[x-d,z-d]]});
    }
  }
}
