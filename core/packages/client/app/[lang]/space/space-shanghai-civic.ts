import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import type { CityGeometry, MaterialFactory } from './space-shanghai-geometry';
import { block, front, length, localFace, onFace, panel, wordmark, type Lot, type Plan, type Point } from './space-shanghai-block';
import { avenueTree, type Crown } from './space-shanghai-avenue';
import { crownUnderstory, tree } from './space-shanghai-planting';
import { avenueLamp, signalHead, type AvenueLamp, type SignalHead } from './space-shanghai-crossings';
import { civicFinishes } from './space-shanghai-civic-materials';
import { picnicTable, planter, riverBed } from './space-shanghai-furnishing';
import { member, railing, spanDeck, stairFlight } from './space-shanghai-walkway';
import { cyclePaint, picketRail } from './space-shanghai-dongchang';
import names from './space-shanghai-inscriptions.json';

// Local metres from each site's XZ anchor and street datum. Plans store
// outlines and member schedules, not sampled triangles. Consecutive decks
// share the same edge stations. See design/space/references/shanghai-landmarks.md.
interface Schedule {
  slabs?: [string,number,number,number[],...number[][]][];
  decks?: [string,number,number[],number[]][];
  beams?: [string,...Vec3,...Vec3,number,number,number?][];
  facades?: [string,...Point,...Point,number,number,number,number,boolean?][];
  rails?: [string,number,number,number[]][];
  flights?: [string,number,number[]][];
  signs?: [string,keyof typeof names,...Vec3,...Point,number,number][];
  trees?: [...Vec3,number,number][];
  crowns?: Crown[];
  signals?: SignalHead[];
  lamps?: AvenueLamp[];
  facets?: [string,number[]][];
}
export type CivicWorks = ReturnType<typeof block> & {
  surface: ReturnType<typeof civicFinishes>; font: Font;
};

function outline(row: number[]) {
  const result: Plan = [];
  for (let j = 0; j < row.length; j+=2) result.push([row[j],row[j+1]]);
  return result;
}

function stations(row: number[]) {
  const result: Vec3[] = [];
  for (let j = 0; j < row.length; j+=3) result.push([row[j],row[j+1],row[j+2]]);
  return result;
}

export function facet(g: CityGeometry, m: THREE.Material, points: Vec3[]) {
  const pos: number[] = [], uv: number[] = [];
  for (let i=1; i < points.length-1; i++) {
    for (const j of [0,i,i+1,i+1,i,0]) {
      const [x,y,z] = points[j];
      pos.push(x,y,z);
      uv.push(x,y);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  g.add(geo,m);
}

function buildSchedule(site: CivicWorks, data: Schedule) {
  const { g, surface, font } = site;
  for (const [index,[m,h,d,edge,...cuts]] of (data.slabs ?? []).entries()) {
    const points = outline(edge);
    g.extrude({points,holes:cuts.map(outline)},h-d,d,surface(m));
    if (m === 'park-grass' || m === 'mixed-flowers' || m === 'flowering-perennials' || m === 'warm-ash') {
      planter(site,m,h,points,index);
    } else if ((m==='evergreen'||m==='red-geranium'||m==='low-shrub')&&points.length===16) {
      riverBed(site,m,h,points,index);
    } else if (m==='teak' && points.length===4 && d===.082) {
      picnicTable(site,h,points,index);
    }
  }
  for (const [m,d,l,r] of data.decks ?? []) {
    const left=stations(l),right=stations(r);
    spanDeck(g,surface(m),left,right,d);
    if(m==='graphite-asphalt')cyclePaint(site,left,right);
  }
  for (const [m,x,y,z,X,Y,Z,w,d,round] of data.beams ?? []) member(g,surface(m),[x,y,z],[X,Y,Z],w,d,!!round);
  const posts = new Set<string>();
  for (const [m,h,p,q] of data.rails ?? []) {
    if (m==='silver-pickets') {
      picketRail(site,stations(q),h);
      continue;
    }
    const glazed = m.includes('glass');
    const metal = surface(glazed ? 'brushed-metal' : m);
    railing(g,metal,stations(q),h,p,glazed ? surface('glass-clear') : undefined, posts);
  }
  for (const [m,d,profile] of data.flights ?? []) stairFlight(g,surface(m),surface('brushed-metal'),d,profile);
  const mullions = new Set<string>();
  for (const [m,x,z,X,Z,b,t,n,w,sharedEnds] of data.facades ?? []) {
    const f = front([X,Z],[x,z]), span = length([x,z],[X,Z]), h = t-b;
    const material = surface(m), glazed = m.includes('glass') || /door|entry/.test(m);
    const fullGlass = material.userData.spaceShaderKey === 'pudong-glass-structural-v1';
    const geo = fullGlass ? new THREE.PlaneGeometry(span,h).translate(0,(t+b)/2,0)
      : new THREE.BoxGeometry(span,h,.075).translate(0,(t+b)/2,-.0375);
    // Metre UVs keep door leaves at the same pitch across variable-width bays.
    const vertices = geo.attributes.position, uv = geo.attributes.uv;
    for (let k=0; k<vertices.count; k++) {
      const u=vertices.getX(k)/span+.5, v=(vertices.getY(k)-b)/h;
      if(m==='pu-glass')uv.setXY(k,u*span,(Math.floor(b/4.3)+v)*4.4);
      else uv.setXY(k,u*n*2.4,v*5.8);
    }
    onFace(g,f,geo,material);
    if (!glazed || m === 'slate-door-frame') continue;
    const frame = surface(/bronze|store/.test(m) ? 'dark-bronze':'charcoal');
    // Split-height doors can borrow the continuous jambs of the two windows.
    for (let j = sharedEnds?1:0; j <= (sharedEnds?n-1:n); j++) {
      const u = (j/n-.5)*span;
      const key = [...f(u,b),t].map(v => v.toFixed(3)).join(',');
      if (mullions.has(key)) continue;
      mullions.add(key);
      panel(g,f,[w,h,.137],[u,(t+b)/2,-.019],frame);
    }
    for (const y of [b+.054,t-.047]) panel(g,f,[span,.096,.14],[0,y,-.018],frame);
    if (h > 3) panel(g,f,[span,.064,.126],[0,b+Math.min(2.72,h*.75),.008],frame);
    if (m.includes('door')) for (const side of [-1,1]) {
      panel(g,f,[.039,.64,.084],[side*.135,b+1.13,.065],surface('satin-stainless'));
    }
  }
  for (const [m,label,x,y,z,nx,nz,w,h] of data.signs ?? []) {
    const f = localFace(x,z,Math.atan2(-nx,nz)), text = names[label];
    if (m.includes('-on-')) panel(g,f,[w+h,h*1.59,.123],[0,y,-.075],surface(m));
    const ink = surface(m.includes('-on-') ? 'white-letters' : m);
    wordmark(g,f,font,text,[0,y,.043],w,h,ink,{ depth: Math.min(.13,h*.09), weight: .003 });
  }
  for (const [x,y,z,h,r] of data.trees ?? []) tree(g,[x,y,z],h,r,surface('bark'),surface('sprays'));
  const leaf=['maple','privet','tallow','bamboo','willow','cedar','camphor','magnolia','ginkgo'];
  for (const row of data.crowns ?? []) {
    avenueTree(g,row,surface(row[8]===3?'bamboo-culm':'bark'),surface(leaf[row[8]]+'-leaves'));
  }
  // Crown-only Pudong river plans carry surveyed trees without slab
  // schedules. Add small seasonal understory islands beneath those rows
  // only. Existing slab plans already own their beds, and the sparse spacing
  // leaves the river walk and its clear approaches untouched.
  const crowns = data.crowns;
  if (!data.slabs?.length && crowns?.length) {
    crownUnderstory(g, crowns, surface, crowns.length % 7);
  }
  for (const lamp of data.lamps ?? []) avenueLamp(site,lamp);
  for (const signal of data.signals ?? []) signalHead(site,signal);
  for (const [m,points] of data.facets ?? []) facet(g,surface(m),stations(points));
}

type SitePlan = { name: string; anchor: number[]; ways: (string|number)[]; walks: number[] };
export function civicSite(key: string, plan: SitePlan, details?: (works: CivicWorks) => void) {
  const { name, anchor, ways, walks } = plan;
  return { key, ways, walks, build(lots: Lot, material: MaterialFactory, font: Font) {
    const base = block(name,[anchor[0],anchor[1]],lots,material);
    const works = { ...base, surface: civicFinishes(base.finish), font };
    buildSchedule(works,plan as Schedule);
    details?.(works);
    return base.group();
  }};
}
