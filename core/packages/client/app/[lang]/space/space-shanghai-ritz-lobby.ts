import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, length, type Lot, type Point } from './space-shanghai-block';
import { bakeInterior } from './space-bund-regent-interiors-light';
import type { MaterialFactory } from './space-shanghai-geometry';
import { auraNorthwest, auraWest, head, hotelLevel, sill } from './space-shanghai-ritz-lobby-apertures';
import { both, edge, hallHeight, loungeHeight, pi, ritzKit, threshold, type Ritz } from './space-shanghai-ritz-lobby-kit';
import { columnLine, lobbyColumns, reception } from './space-shanghai-ritz-lobby-reception';
import { aura } from './space-shanghai-ritz-lobby-aura';

// Shanghai IFC South, level 52. The building's upper chamfers move at
// different rates. Sample the same edges and storeys as the old curtain.
// Photos: 2024 hotel presentation pp. 37, 57–58, auraloungeshanghai.com.
export function ritzLobby(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Ritz-Carlton Pudong Sky Lobby', [-239.7, 1634.3], lots, material);
  const rim = site.outline(164968674);
  const pivot = rim[5], south = between(rim[6], pivot, .13);
  const y0 = hotelLevel(auraWest.row), y1 = hotelLevel(auraWest.row + 1);
  const rise = .18, floor = y0 + rise;
  const angle = Math.atan2(pivot[1] - south[1], pivot[0] - south[0]);
  const diagonal = Math.atan2(rim[4][1] - pivot[1], rim[4][0] - pivot[0]) - angle;
  const mitre = Math.tan(diagonal/2);
  const at = (y: number) => (y-10)/(237.12-10);
  const west = (y: number) => length(south, pivot) * (1 - .213*at(y));
  const cut = (y: number) => length(rim[4], pivot) * (1 - .533*(1-at(y))) *
    (auraNorthwest.end - auraNorthwest.start) / auraNorthwest.bays;
  if (Math.hypot(...pivot) > .001 || Math.abs(west(y0)-23.4225) > .005 ||
      Math.abs(cut(y0)-5.8314) > .006) throw new Error('Check Ritz-Carlton west chamfer');

  // Bake in the lobby band of the shared interior shader. The group itself
  // is translated to the tower. It has no rotation, extra nodes or lights.
  const bakeFloor = 5.1;
  site.g.group.position.y += floor - bakeFloor;
  const k = ritzKit(site, font);
  const c = Math.cos(angle), s = Math.sin(angle);
  const x0 = edge.bend;
  k.place(-x0*c, bakeFloor, -x0*s, angle, () => {
    const low = y0 + sill, high = y1 - head;
    k.strip(k.m.glass, auraWest.bays, (t, top) => {
      const y = top ? high : low;
      return [x0 - (1-t)*west(y), y-floor, 0];
    });
    k.place(x0, 0, 0, diagonal, () => {
      k.strip(k.m.glass, auraNorthwest.end - auraNorthwest.start, (t, top) => {
        const y = top ? high : low;
        return [t*cut(y), y-floor, 0];
      });
      windowFrame(k, 0, cut(floor+1.65), auraNorthwest.end-auraNorthwest.start, mitre, false);
    });
    // Leave the end jambs behind the moving outside corners at their
    // narrowest (upper) edge, even at the ends of the brass trims.
    windowFrame(k, x0-west(y1)+.038, x0, auraWest.bays, mitre, true, x0-west(floor+1.65));
    envelope(k);
    reception(k);
    aura(k);
  });
  // Diffuse return from the lit columns and lamp shades. The only data
  // crossing into Blender are the two baked lighting channels, never lights.
  function bounce(x: number, y: number, z: number, power: number) {
    k.sources.push({ x: (x-x0)*c-z*s, y: y+bakeFloor, z: (x-x0)*s+z*c, power });
  }
  for (const x of lobbyColumns) {
    for (let j = 0; j < 8; j++) {
      const a = j*pi/4;
      bounce(x+.754*Math.cos(a), .856, columnLine+.754*Math.sin(a), .076);
    }
  }
  for (const x of [-3.48,-1.46,.56]) bounce(x, 1.936, 15.58, .34);
  for (const x of [-5.882,-.093,5.764,11.36]) bounce(x, 1.943, .781, .237);
  for (const [x, z] of [[5.646,16.963],[6.371,9.118],[-2.33,9.041]]) {
    bounce(x, 1.851, z, .479);
  }
  const group = site.group();
  bakeInterior(group, k.sources);
  // Transmitted light through the onyx comes from within the slab. Keep
  // surface contact and downlight response without treating an illuminated
  // stone lining as a solid wall in the shared baked lighting channels.
  for (const mesh of group.children as THREE.Mesh[]) {
    if (mesh.material !== k.m.jade) continue;
    const uv = mesh.geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, .76+.24*uv.getX(i), .34+.56*uv.getY(i));
  }
  return group;
}

function windowFrame(k: Ritz, start: number, end: number, count: number, mitre: number, main: boolean, line = start) {
  const { box, m } = k;
  const span = end-start, mid = (start+end)/2;
  // The west wall turns towards the Pearl. Cut the projecting sections
  // on the same bisector so each pair meets without overlapping end caps.
  const run = edge.north-edge.bend, returnLength = Math.hypot(run, edge.corner);
  const station = (u: number, depth: number) => {
    // Only taper the end bays. Keep the other joints on the mullions
    // and take the deep cornice all the way into the north wall.
    const first = Math.max(0, 1-u*count), last = Math.max(0, 1-(1-u)*count);
    const extension = Math.max(0, returnLength + depth*edge.corner/run + .012 - end);
    return line + (end-line)*u + (start-line)*first +
      (main ? -last*depth*mitre : first*depth*mitre + last*extension);
  };
  function rail(mat: THREE.Material, section: Point[]) {
    for (let j = 1; j < section.length; j++) {
      k.strip(mat, count, (u, top) => {
        const [depth, y] = section[top ? j : j-1];
        return [station(u, depth), y, depth];
      });
    }
  }

  box(m.wenge, mid, .192, .094, span, .384, .175, .67);
  box(m.piano, mid, .394, .127, span, .044, .246);
  rail(m.gold, [[.245,.398],[.256,.403],[.256,.411],[.249,.416]]);
  rail(m.bronze, [[.086,.631],[.116,.631],[.125,.638],[.125,.648],[.116,.655],[.086,.655],[.086,.631]]);
  box(m.wenge, mid, 3.605, .132, span, .45, .249);
  // AURA night view (hotel presentation p. 57). The lit pelmet has
  // vertical folds between dark dividers. Pitch and reveals are estimates.
  rail(m.gold, [[.24,3.38],[.324,3.375],[.339,3.39],[.339,3.408],[.313,3.418]]);
  rail(m.piano, [[.313,3.418],[.313,3.448],[.269,3.463],[.255,3.463]]);
  const folds = 10*count;
  k.strip(m.glow, 4*folds, (u, top) => {
    const depth = .277-.013*Math.cos(2*pi*folds*u);
    return [station(u, depth), top ? 3.627 : 3.452, depth];
  });
  rail(m.bronze, [[.255,3.625],[.304,3.625],[.327,3.642],[.327,3.661],[.255,3.661]]);
  for (let i = 0; i <= count; i++) {
    const x = !i ? start : line + (end-line)*i/count - (main && i === count ? .031 : 0);
    if (!i && !main) continue;
    // Recess the nickel face between the bronze shoulders. The low rail
    // beds into the face instead of hovering in front of the mullions.
    k.slab(m.bronze, [
      [x-.0295,.004],[x+.0295,.004],[x+.0295,.085],[x+.023,.1],
      [x+.018,.1],[x+.018,.076],[x-.018,.076],[x-.018,.1],[x-.023,.1],[x-.0295,.085],
    ], .412, 2.973);
    k.slab(m.silver, [
      [x-.016,.075],[x+.016,.075],[x+.016,.091],[x+.011,.095],[x-.011,.095],[x-.016,.091],
    ], .414, 2.969);
    if (i && i < count && i%4) {
      k.slab(m.bronze, [[x-.022,.255],[x+.022,.255],[x+.014,.309],[x-.014,.309]], 3.457, .17);
    }
    if (i%4 || i === 0 || i === count) continue;
    box(m.wenge, x, 1.904, .303, .474, 3.808, .493, .49);
    for (const y of [.16, 1.23, 2.36, 3.32]) box(m.gold, x, y, .308, .489, .026, .507);
    for (const side of both) {
      // Pulled drapery returns sit behind the pier, clear of the views.
      const cx = x + side*.322;
      k.strip(m.maple, 18, (t, top) => [
        cx + (t-.5)*(top ? .205 : .257), top ? 3.396 : .417,
        .266 + .047*Math.cos(8*pi*t) + (top ? 0 : .019),
      ]);
      box(m.gold, x + side*.202, 1.859, .553, .015, 3.34, .018);
    }
  }
}

function envelope(k: Ritz) {
  const { box, m, add } = k;
  const { south, north, rear, bend, corner } = edge;
  const w = north-south, center = (north+south)/2;
  const hall = rear-threshold, mid = (threshold+rear)/2;
  // A smooth pale arrival hall meets the darker lounge at the same level.
  // The sloping end of the northwest return stays inside the curtain.
  function skin(a: number, b: number, taper: number, up: boolean) {
    const grid = new THREE.PlaneGeometry(b-a, threshold, Math.ceil((b-a)/.52), 17);
    grid.rotateX(up ? -pi/2 : pi/2);
    const p = grid.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)+(a+b)/2, t = .5 + p.getZ(i)/threshold;
      p.setXYZ(i, x, up ? 0 : loungeHeight, threshold*t+(1-t)*(.017+taper*(x-a)/(b-a)));
    }
    add(up ? m.oak : m.plaster, grid);
  }
  for (const up of [false, true]) {
    skin(south, bend, 0, up);
    skin(bend, north, corner, up);
    const plane = new THREE.PlaneGeometry(w, hall, 59, 21).rotateX(up ? -pi/2 : pi/2);
    add(up ? m.shell : m.plaster, plane, center, up ? 0 : hallHeight, mid);
  }
  k.slab(m.wenge, [[south,.012],[bend,.012],[north,corner+.012],[north,rear],[south,rear]], -.17, .16);
  // Only the second shuttle car is open. Carry its clear door all the
  // way through the core wall, with a flush landing and a walkable cab.
  for (const [a, b] of [[south,12.53],[14.19,north]]) {
    box(m.maple, (a+b)/2, hallHeight/2, rear+.056, b-a, hallHeight, .112, .75);
  }
  box(m.wenge, 13.36, (hallHeight+2.61)/2, rear+.056, 1.66, hallHeight-2.61, .112);
  for (const [x, sign, from] of [[south, -1, .014], [north, 1, corner+.095]]) {
    box(m.wenge, x+sign*.044, loungeHeight/2, (threshold+from)/2,
      .088, loungeHeight, threshold-from, .63);
    box(m.maple, x+sign*.044, hallHeight/2, mid, .088, hallHeight, hall, .65);
    box(m.shell, x-sign*.017, .113, mid, .036, .226, hall);
  }
  box(m.wenge, center, (hallHeight+3.2)/2, threshold, w, hallHeight-3.2, .382, .65);
  box(m.bronze, center, 3.229, threshold, w, .087, .436);
  box(m.gold, center, .003, threshold, w, .006, .069);
}
