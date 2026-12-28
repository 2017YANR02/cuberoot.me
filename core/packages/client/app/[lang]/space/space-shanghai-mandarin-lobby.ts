import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, length, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { up } from './space-shanghai-tower-layout';
import { roofPlate, type Lift } from './space-shanghai-loft';
import hotels from './space-shanghai-north-hotels.json';
import { floorY, lobbyStudio, sides, type Lobby } from './space-shanghai-mandarin-lobby-kit';
import { gallery } from './space-shanghai-mandarin-lobby-gallery';
import { reception, riviera } from './space-shanghai-mandarin-lobby-furniture';

const hotel = hotels.mandarin as unknown as { anchor: Point; parts: Lift[] };
const part = (id: string) => hotel.parts.find(p => p.id === id)!;
const lobby = part('hotel-lobby'), eaves = part('hotel-soffit'), vestibule = part('hotel-lobby-spur');
const ceiling = 9.22;
const doorHead = 3.6;

// The existing hotel-entrance-columns run through both floors. Retain them,
// closing only the gap between the actual sill profile and the 124-point
// glass line. The two low end reveals open into a double-height gallery.
function glazedCourt(k: Lobby) {
  const { m, batch } = k;
  const ring = lobby.base, soffit = eaves.base, y = eaves.sill!;
  const inside = batch(m.limestone), frame = batch(m.nickel), seal = batch(m.slate);
  for (let i = 0; i < ring.length; i++) {
    const j = (i+1)%ring.length, a = ring[i], b = ring[j];
    const start = up(a, y[i]), end = up(b, y[j]);
    const cap = up(soffit[i], y[i]), next = up(soffit[j], y[j]);
    inside.quad(cap, next, end, start);
    inside.quad(start, end, up(b, ceiling), up(a, ceiling));
    const open = (i >= 16 && i < 20) || (i >= 41 && i < 45) || (i >= 76 && i < 78);
    const keepPost = i === 16 || i === 41 || i === 76;
    const lo = open ? doorHead : floorY;
    batch(i<37 ? m.court : m.vision).quad(up(a, lo), start, end, up(b, lo));
    if (!open) {
      seal.quad(up(a, .01), up(a, floorY), up(b, floorY), up(b, .01));
      seal.strut(up(a, floorY+.035), up(b, floorY+.035), .162, 4, .07);
      frame.strut(up(a, doorHead), up(b, doorHead), .131, 4, .072);
    }
    frame.strut(up(a, keepPost ? floorY : lo), start, .063, 4, .084);
    seal.strut(start, end, .188, 4, .092);
    if (Math.min(y[i],y[j]) > 5.74) {
      frame.strut(up(a, 5.64), up(b, 5.64), .134, 4, .061);
    }
  }
  // The arrival team fits the door leaves in the north opening and on
  // vestibule edge 8. The other two doors have sliding panels parked open.
  for (const [i, j, width] of [[41,45,3.08], [76,78,2.11]]) {
    const a = ring[i], b = ring[j], h = doorHead-floorY;
    const leaf = k.at(front(a,b)), span = length(a,b);
    leaf.box(m.rosewood, 0, h-.14, -.048, span, .28, .25);
    leaf.box(m.brass, 0, h-.251, .082, span, .024, .015);
    leaf.box(m.amber, 0, h-.278, -.157, span-.25, .021, .027);
    leaf.box(m.brass, 0, .006, 0, span-.31, .012, .184);
    for (const side of sides) {
      const x = side*width/2;
      leaf.box(m.bronze, x, (h-.28)/2, -.016, .082, h-.28, .154);
      leaf.box(m.brass, x-side*.029, (h-.28)/2, -.1, .016, h-.28, .023);
      const w = (span-width)/2;
      leaf.pane(m.vision, x, x+side*w, .07, h-.264, 0);
      leaf.box(m.nickel, x+side*w/2, .08, 0, w, .143, .08);
      if (i === 41) {
        leaf.box(m.brass, x+side*.087, 1.18, -.1, .028, .733, .031);
        for (const y of [.88,1.49]) leaf.rod(m.brass,[x,y,-.05],[x+side*.087,y,-.1],.022);
      }
    }
  }
}

// Keep the narrow fan-shaped perimeter strips as continuous cut stone.
// Full rectangular slabs have real joints, including at the wood threshold.
function paving(k: Lobby) {
  const { m, batch, point } = k;
  const shell = batch(m.slate);
  // Edge 0 of the vestibule slightly overlaps the original lobby polygon.
  // End its paving on the south glazing plane so both fields meet cleanly.
  const outer = vestibule.base.slice() as Plan;
  for (const i of [0,1]) {
    const [u] = k.plan(outer[i]);
    const [x,,z] = point(u, 0, 0);
    outer[i] = [x,z];
  }
  const close = (base: Plan, h: number, mat: typeof m.slate) => {
    roofPlate(batch(mat), { ...lobby, base, y: [.002, h] }, true);
    roofPlate(shell, { ...lobby, base, y: [.002, h] }, false);
  };
  close(lobby.base, floorY-.011, m.pewter);
  close(outer, floorY, m.pewter);
  const tile = (l: number, r: number, start: number, end: number, mat: typeof m.pewter, dy = 0) =>
    batch(mat).quad(point(l,dy,start),point(r,dy,start),point(r,dy,end),point(l,dy,end));
  for (let i = 0; i < 50; i++) {
    const d = i+.064, min = d > 47 ? -9 : d > 42 ? -10 : -11;
    for (let j = min; j < 11; j++) {
      const wood = j < 0 && i < 45;
      tile(j+.003, j+.997, d, d+.993, wood ? m.oak : m.pewter);
    }
  }
  for (const x of [-.012, .109, 9.93, 10.052]) tile(x, x+.046, .07, 49.91, m.brass, .002);
  // A pair of continuous bronze inlays leads from the southern vestibule
  // to the gallery. Their ends remain flush with the diagonal outer door.
  for (const x of [4.05,8.15]) tile(x, x+.032, -10.34, -.02, m.brass, .004);
  for (const d of [-11.1,-10,-8.9,-7.8,-6.7,-5.6,-4.5,-3.4,-2.3,-1.2]) {
    tile(1.12, 10.17, d, d+.01, m.slate, .003);
  }
}

function coves(k: Lobby) {
  const { m, frame, batch } = k;
  const lid = { ...lobby, y: [ceiling, ceiling+.14] };
  roofPlate(batch(m.chalk), lid, false);
  roofPlate(batch(m.rosewood), lid, true);
  const foyer = frame(6.15,-6.4);
  const spurLid = { ...vestibule, y: [4.008,4.03] };
  roofPlate(batch(m.chalk), spurLid, false);
  for (const side of sides) {
    foyer.box(m.bronze, 2.93*side,3.691,0,.092,.062,10.96);
    foyer.box(m.amber, 2.93*side,3.65,0,.045,.024,10.95);
    for (let n=0; n<5; n++) {
      const z = 4.48-2.22*n;
      foyer.disc(m.bronze, side*1.67,3.714,z,.122,.031);
      foyer.disc(m.glow, side*1.67,3.694,z,.069,.016);
    }
  }
  // The dropped lounge ceiling steps up over the gallery, leaving the
  // curving river clerestory and its full-height piers exposed.
  for (const [centre, d, w, length, h] of [
    [-5.4,19.75,10.86,30.2,5.91], [4.87,19.75,9.46,30.2,7.44],
    [-4.85,42.05,10.1,13.86,5.91], [5.5,42.05,10.08,13.86,5.91],
    [4.89,2.19,9.66,4.29,4.12], [-5.42,2.2,10.9,4.32,4.12],
  ]) {
    const f = frame(centre,d);
    f.box(m.chalk,0,h+.128,0,w,.256,length);
    for (const side of sides) {
      const x = side*(w/2-.42);
      f.box(m.bronze,x,h-.035,0,.18,.073,length-.58);
      f.box(m.amber,x,h-.081,0,.083,.024,length-.64);
      f.box(m.bronze,0,h-.035,side*(length/2-.377),w-.99,.071,.104);
      f.box(m.amber,0,h-.08,side*(length/2-.377),w-.98,.024,.049);
      const n=Math.ceil(length/2.54);
      for(let j=0;j<n;j++) {
        const z = length*((j+.5)/n-.5);
        f.disc(m.slate, x*.74, h-.014, z, .097,.031,.097,8);
        f.disc(m.glow, x*.74, h-.035, z, .06,.017,.06,8);
      }
    }
  }
}

// This is an infill of the existing curved hotel tower, not another lot.
// The original model retains all room floors, perimeter columns and canopy.
export function mandarinLobby(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Pudong Mandarin lobby', hotel.anchor, lots, material);
  const studio = lobbyStudio(site, lobby.base);
  glazedCourt(studio);
  paving(studio);
  coves(studio);
  gallery(studio);
  reception(studio);
  riviera(studio, font);
  return studio.finishGroup();
}
