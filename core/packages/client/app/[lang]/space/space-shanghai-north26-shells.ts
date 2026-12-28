import { Group, ShapeUtils, Vector2 } from 'three';
import { block, counterclockwise, front, length, scaled, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { amberShellLight } from './space-shanghai-north26-amber-light';
import { rafflesSlab, rafflesTiers } from './space-shanghai-north26-raffles';
import { rafflesShellLight } from './space-shanghai-north26-raffles-light';
import { sdicShellLight } from './space-shanghai-north26-sdic-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The eight Blender towers sit behind separately streamed signs, office
// windows and balcony returns. In the procedural catalogue these lots still
// have only their original 12 m Footprints mesh. Continue that mesh from
// its roof, keeping all of the ground-floor geometry and material intact.
// Profiles, floor pitches and centroids follow design/space/scripts/
// hongkou_towers.py and the authored/hongkou nodes in shanghai.glb.
// Survey triples give the first map vertex and signed footprint area in m².
// The three river block heights are estimates. See references/hongkou-river.md.
const profiles = [
  { name: 'SDIC', id: 'way/499430059', count: 9, centre: [1042.030151,70.75882], survey: [1011.5,82.1,-2024.11] },
  { name: 'Pujiang', id: 'way/442978951', count: 21, centre: [630.168152,18.541765], survey: [603.5,36.1,-1960.855] },
  { name: 'RafflesWest', id: 'relation/19215204', count: 9, centre: [297.752075,-114.481773], survey: [258.1,-111.9,-2290.035] },
  { name: 'RafflesEast', id: 'way/730914401', count: 10, centre: [437.049927,-138.276688], survey: [398.5,-135.2,2364.57] },
  { name: 'Amber', id: 'way/656626158', count: 17, centre: [722.259583,154.025467], survey: [704,143.7,1324.02] },
  { name: 'Ruifeng', id: 'way/307911305', count: 36, centre: [1157.800293,64.498497], survey: [1136.1,35.5,4115.565] },
  { name: 'River148', id: 'way/1322937148', count: 12, centre: [956.176636,128.049545], survey: [934.5,132.7,2209.66] },
  { name: 'River157', id: 'way/656626157', count: 19, centre: [415.955017,165.480011], survey: [417,147.1,2670.865] },
] as const;

type Profile = typeof profiles[number];
type Shell = ShanghaiSite & { onlyMissingLot: string; maxDistance: number };
const at = ([x, z]: Point, y: number): Vec3 => [x, y, z];

// Working in the local frame keeps the signed-area centroid close to
// zero. A remapped OSM parcel can retain the same id and vertex count.
function matchesSurvey(plan: Plan, signedArea: number) {
  let area = 0, x = 0, z = 0;
  for (let i=0; i<plan.length; i++) {
    const [a,b] = plan[i], [c,d] = plan[(i+1)%plan.length];
    const cross = a*d - b*c;
    area += cross;
    x += (a+c)*cross;
    z += (b+d)*cross;
  }
  return Math.abs(area/2-signedArea) < .001 && Math.hypot(x,z) < Math.abs(area)*3*.002;
}

// Reuse the original non-emitting HK_G_* finishes. The independent
// office panes already select which bays are occupied after dark.
const glass = {
  Indigo: [0x2f3d4f, .38, .34],
  Ink: [0x1f2b38, .36, .34],
  Harbour: [0x415362, .34, .28],
  Smoke: [0x565553, .34, .27],
} as const;
type Glazing = keyof typeof glass;

function makeShell({ name, id, count, centre, survey }: Profile): Shell {
  return {
    key: 'hongkouShell' + name, ways: [], requires: [id], onlyMissingLot: id,
    // These are skyline surfaces. Do not cull them while their windows
    // are still in view, including at wide FOV on the far bank.
    maxDistance: 30_000,
    build(lots, material, _font, _roads, _map, source) {
      const lot = lots.get(id);
      if (source !== 'bootstrap' || !lot || lot.height !== 12 || lot.minHeight !== 0 ||
        !('heightSource' in lot) || lot.heightSource !== 'fallback' || lot.holes?.length ||
        lot.kind !== 'building' || lot.points.length !== count + 1 ||
        lot.points[0][0] !== survey[0] || lot.points[0][1] !== survey[1] ||
        length(lot.points[0], lot.points[count]) > .001) return new Group();
      const original: Plan = lot.points.slice(0, count).map(([x,z]) => [x-centre[0],z-centre[1]]);
      if (!matchesSurvey(original, survey[2])) return new Group();

      const site = block('Hongkou ' + name, [...centre], lots, material);
      const { g, finish } = site;
      const plan = counterclockwise(original);
      const panes = new Map<Glazing, Members>();
      const steel = new Members(g, finish('Roof and soffits', 0x676f74, .53, .34));

      function glazing(type: Glazing) {
        const cached = panes.get(type);
        if (cached) return cached;
        const [color, metal, rough] = glass[type];
        const batch = new Members(g, finish(type + ' glass', color, metal, rough));
        panes.set(type, batch);
        return batch;
      }
      function walls(ring: Plan, from: number, to: number, type: Glazing | 'Steel') {
        const batch = type === 'Steel' ? steel : glazing(type);
        for (let i = 0; i < ring.length; i++) {
          const a = ring[i], b = ring[(i+1) % ring.length];
          const f = front(a, b), half = length(a,b)/2;
          batch.quad(f(-half,to), f(-half,from), f(half,from), f(half,to));
        }
      }
      function roof(ring: Plan, y: number) {
        const contour = ring.map(([x,z]) => new Vector2(x,z));
        for (const [a,b,c] of ShapeUtils.triangulateShape(contour, [])) {
          steel.triangle(at(ring[a],y), at(ring[c],y), at(ring[b],y));
        }
      }
      // Only expose the annulus at a sky lobby. Avoid two overlapping
      // horizontal plates and keep the normal down on projecting floors.
      function step(lower: Plan, upper: Plan, y: number) {
        for (let i = 0; i < lower.length; i++) {
          const j = (i+1) % lower.length;
          steel.quad(at(lower[i],y), at(upper[i],y), at(upper[j],y), at(lower[j],y));
        }
      }

      switch (name) {
        case 'RafflesWest':
        case 'RafflesEast': {
          walls(plan, 12, 27, 'Ink');
          let previous = plan;
          for (const [index, [start, end, swell]] of rafflesTiers.entries()) {
            const ring = scaled(plan, swell), bottom = rafflesSlab(start), top = rafflesSlab(end);
            step(previous, ring, bottom);
            walls(ring, bottom, top, index % 2 ? 'Harbour' : 'Indigo');
            previous = ring;
          }
          walls(plan, 239.5, 263, 'Ink');
          roof(plan, 263);
          rafflesShellLight(site, id, original, steel);
          break;
        }
        case 'SDIC':
          walls(plan, 12, 188, 'Indigo');
          roof(plan, 188);
          sdicShellLight(site, id, steel);
          break;
        case 'Pujiang':
          walls(plan, 12, 163.2, 'Indigo');
          walls(plan, 163.2, 180, 'Ink');
          roof(plan, 180);
          break;
        case 'Amber':
          walls(plan, 12, 124.85, 'Smoke');
          walls(plan, 124.85, 130, 'Ink');
          roof(plan, 130);
          amberShellLight(site, original, steel);
          break;
        case 'Ruifeng': {
          // The Blender plan keeps vertex zero and reverses the remaining
          // points. Its ring[9:24] selects survey vertices 27 through 13.
          const arc = counterclockwise(original.slice(13, 28));
          walls(plan, 12, 23.8, 'Smoke');
          roof(plan, 23.8);
          walls(arc, 23.8, 27.4, 'Steel');
          walls(arc, 27.4, 96.07, 'Harbour');
          walls(arc, 96.07, 99.6, 'Ink');
          roof(arc, 99.6);
          break;
        }
        case 'River148':
        case 'River157': {
          const top = name === 'River148' ? 56 : 54;
          walls(plan, 12, top, 'Indigo');
          roof(plan, top);
          sdicShellLight(site, id, steel);
          break;
        }
      }
      for (const batch of panes.values()) batch.flush();
      steel.flush();
      return site.group();
    },
  };
}

export const hongkouShells = profiles.map(makeShell);
