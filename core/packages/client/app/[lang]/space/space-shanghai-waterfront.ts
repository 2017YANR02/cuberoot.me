import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { citigroupBase } from './space-shanghai-citigroup-base';
import { auroraBase } from './space-shanghai-aurora-base';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import {
  belt, between, block, counterclockwise, front, length, lettering, onFace, panel, scaled, sides, wall,
  type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import inscriptions from './space-shanghai-inscriptions.json';
import { landingPad } from './space-shanghai-roofs';
import { curtain } from './space-shanghai-curtain';

export function aurora(lots: Lot, material: MaterialFactory, font: Font, roads: ShanghaiRoad[]) {
  const { g, outline, finish, group } = block('Aurora Plaza', [-365.25, 1875.75], lots, material);
  const glass = curtain(finish('river glazing', 0xf4c679, .5, .19, .001), 'aurora');
  const bronze = curtain(finish('recessed wings', 0xe4bd78, .5, .21, .001), 'bronze');
  const fascia = curtain(finish('crown panels', 0xf3d694, .46, .29, .001), 'fascia');
  const windows = curtain(finish('lobby', 0x56747a, .39, .19, .001), 'foyer');
  const shadow = finish('shadow gaps', 0x292f33, .29, .53);
  const champagne = finish('champagne metal', 0xf3d694, .28, .36, .12);
  const silver = finish('silver flashing', 0xe7e2ce, .54, .34, .055);
  const glow = finish('wall grazers', 0xffcf7a, .21, .35, 1.2);
  const red = finish('channel letters', 0xef2132, .15, .36, 1.5);
  const deck = finish('roof service deck', 0x797567, .1, .79);

  // Fit through the two corners and the centre of the OSM arc. Keep the
  // two serrated service wings separate below the triangular roof.
  const cx = 15.60435, cz = 3.73979, radius = 39.66, mid = 3.2685;
  const span = 1.461 * radius, half = span / 2;
  const curve: Face = (s, y, out = 0) => {
    const angle = mid - s / radius;
    return [cx + Math.cos(angle) * (radius + out), y, cz + Math.sin(angle) * (radius + out)];
  };
  function arc(out = 0, a = half, b = -half): Plan {
    const count = Math.ceil((a - b) / 1.46);
    return Array.from({ length: count + 1 }, (_, i) => {
      const [x, , z] = curve(a + (b - a) * i / count, 0, out);
      return [x, z];
    });
  }
  function strip(y: number, h: number, out: number, m: THREE.Material, a = half, b = -half) {
    wall(g, arc(out, a, b), y - h / 2, y + h / 2, m, undefined, false);
  }
  const river = arc(), apex = outline(520990200)[2];
  const returns: Plan = [river[river.length - 1], apex, river[0]];
  const roof = [...river, apex];
  wall(g, river, 11.6, 142.8, glass, undefined, false, -half);
  wall(g, returns, 11.6, 156, bronze, undefined, false);
  // Shallow projecting bands give the gold facade a readable silhouette
  // along the sides. The finer extrusions are resolved in the glass shader.
  for (let floor = 1; floor < 32; floor++) {
    const y = 11.6 + floor * 4.1;
    strip(y, .19, .096, silver);
    strip(y - .16, .095, .066, shadow);
  }
  for (const u of [-half, half]) {
    panel(g, curve, [.55, 131.2, .38], [u, 77.2, .06], champagne);
    panel(g, curve, [.14, 131.2, .06], [u, 77.2, .28], glow);
  }
  // Looking up from Huayuanshiqiao Road, the two converging rear edges
  // read as a triangular cap even with a level roof. Fit the two projecting
  // wings in three steps to the photographed service bands below the apex.
  for (const id of [520990198, 520990199]) {
    const raw = outline(id);
    const p = id === 520990198 ? raw : [raw[0], ...raw.slice(1).reverse()];
    // Extend each staggered reveal onto the party wall of the main wedge.
    function cut(i: number) {
      const [x,z] = p[i], dx = p[i+1][0] - x, dz = p[i+1][1] - z;
      const t = ((x-p[0][0])*dz - (z-p[0][1])*dx) /
        ((p[1][0]-p[0][0])*dz - (p[1][1]-p[0][1])*dx);
      return between(p[0], p[1], t);
    }
    const midLine = cut(3), outerLine = cut(5);
    const stages = [
      { top: 159.8, edge: [p[5], p[6], p[7], p[8], p[0]], cap: [outerLine, ...p.slice(5), p[0]] },
      { top: 148.55, edge: [p[3], p[4], p[5]], cap: [midLine, p[3], p[4], p[5], outerLine] },
      { top: 137.3, edge: [p[1], p[2], p[3]], cap: [p[1], p[2], p[3], midLine] },
    ];
    for (const { edge, top, cap } of stages) {
      const facing = (plan: Plan) => id === 520990198 ? plan : plan.slice().reverse();
      const line = facing(edge);
      wall(g, line, 11.6, top - .48, bronze, undefined, false);
      if (top > 140) {
        // Only the exposed part of the wall above the lower terrace.
        wall(g, facing([cap[0], cap[1]]), top - 11.25, top - .48, bronze, undefined, false);
      }
      g.extrude({ points: cap }, top - .54, .39, deck);
      belt(g, cap, top - .16, .32, .46, silver);
      for (let i = 0; i < line.length - 1; i++) {
        const face = front(line[i], line[i+1]);
        const w = length(line[i], line[i+1]);
        for (let n = 0; n <= 39; n++) {
          const y = 13.55 + n * 3.75;
          if (y >= top - .4) break;
          panel(g, face, [w, .19, .28], [0, y, .06], silver);
          if (n === 5 || n === 31 && top < 150) {
            panel(g, face, [w, 1.71, .28], [0, y - .98, .09], shadow);
            const bays = Math.ceil(w / 1.39);
            for (let j = 0; j < bays; j++) panel(g, face, [.095, 1.71, .15], [(j/bays - .5)*w, y - .97, .28], champagne);
          }
        }
        const count = Math.round(w / 2.89);
        for (let k = 0; k < count; k++) {
          const edge = k === 0;
          panel(g, face, [edge ? .33 : .086, top - 11.6, .29], [(k/count - .5)*w, (top + 11.6)/2, .07], edge ? silver : champagne);
        }
        panel(g, face, [w, .124, .52], [0, top - .77, .079], glow);
      }
    }
  }

  // Three bands below the fascia, interrupted by a recessed centre bay.
  // The paired posts and the intermediate crossbeam stand clear of its glass.
  strip(149.4, 13.32, -1.55, windows, 11.6, -11.6);
  for (const sign of [-1, 1]) {
    const a = sign > 0 ? half : -11.5, b = sign > 0 ? 11.5 : -half;
    strip(149.4, 13.2, 0, shadow, a, b);
    for (let j = 0; j < 3; j++) {
      const y = 142.8 + j * 4.4;
      strip(y + 2.5, 3.4, .06, windows, a, b);
      strip(y + .36, .83, .28, champagne, a, b);
      strip(y + .73, .11, .31, glow, a, b);
    }
    for (let j = 0; j < 12; j++) {
      const u = sign * (12.3 + j * 1.45);
      panel(g, curve, [.095, 13.18, .22], [u, 149.4, .14], silver);
    }
    panel(g, curve, [.66, 13.2, 2.2], [sign * 11.5, 149.4, -.82], champagne);
    panel(g, curve, [.81, 13.2, 1.88], [sign * 3.78, 149.4, -.61], champagne);
    panel(g, curve, [.16, 13.2, .06], [sign * 3.78, 149.4, .36], glow);
  }
  const sill = [...arc(.31, 11.5, -11.5), ...arc(-1.65, 11.5, -11.5).reverse()];
  g.extrude({ points: sill }, 148.97, .84, champagne);
  g.extrude({ points: roof }, 142.6, .26, champagne);
  g.extrude({ points: roof }, 155.94, .2, shadow);
  strip(156, .46, .34, champagne);
  strip(167.8, 23.58, .07, fascia);
  wall(g, returns, 156, 179.8, fascia, undefined, false);
  for (const y of [156.34, 179.39]) strip(y, .27, .27, glow);
  lettering(g, curve, font, inscriptions.aurora, [0, 168.1, .26], 34.2, 14.26, red, .46);
  g.extrude({ points: roof }, 179.55, .16, deck);
  belt(g, roof, 179.84, .32, .46, silver);
  // OSM way 1231452470 on the roof of the central wedge.
  landingPad(g, [-3.8574, -.7753], 179.8, 7.9272, .1269, finish('helipad', 0x697875, .08, .69, .042), silver, glow);
  // Keep the service louvres clear of the circular landing pad.
  for (let i = -2; i <= 2; i++) {
    g.box([4.8, .19, 3.05], [-16.44, 179.805, 2 + i * 4.42], shadow);
    for (let j = -3; j <= 3; j++) g.box([4.8, .06, .16], [-16.44, 179.94, 2 + i * 4.42 + .42 * j], deck);
  }

  auroraBase(g, counterclockwise(outline(164970992)), curve, finish, font, roads, { silver, champagne, red, glow, shadow });
  return group();
}

// The two rooftop inscriptions occupy different elevations. These channel
// letters follow the southwest-facing parapet in the river photographs.
function citiLetters(g: CityGeometry, face: Face, ink: THREE.Material, red: THREE.Material) {
  const piece = (path: THREE.Shape, m: THREE.Material) => {
    const geo = new THREE.ExtrudeGeometry(path, { depth: .31, bevelEnabled: false, curveSegments: 12 });
    onFace(g, face, geo.translate(11.3, 170, 1.62), m);
  };
  const c = new THREE.Shape();
  c.absarc(-4.17, -.87, 3.46, .7, Math.PI * 2 - .7, false);
  c.absarc(-4.17, -.87, 2.07, Math.PI * 2 - .7, .7, true);
  c.closePath(); piece(c, ink);
  for (const u of [-.35, 6.6]) panel(g, face, [1.43, 6.55, .31], [11.3 + u, 169.1, 1.78], ink);
  const t = new THREE.Shape();
  t.moveTo(2.13, 3.64); t.lineTo(3.56, 4.48); t.lineTo(3.56, 2.38); t.lineTo(5.39, 2.38);
  t.lineTo(5.39, 1.1); t.lineTo(3.56, 1.1); t.lineTo(3.56, -1.84);
  t.quadraticCurveTo(3.56, -3.54, 5.4, -2.52); t.lineTo(5.2, -3.96);
  t.quadraticCurveTo(2.12, -5.03, 2.13, -1.91); t.lineTo(2.13, 1.1);
  t.lineTo(.93, 1.1); t.lineTo(.93, 2.38); t.lineTo(2.13, 2.38);
  t.closePath(); piece(t, ink);
  const arc = new THREE.Shape();
  arc.moveTo(-1.9, 3.11); arc.quadraticCurveTo(3, 9.38, 8.03, 3.11);
  arc.lineTo(6.17, 3.11); arc.quadraticCurveTo(3, 6.44, -.02, 3.11);
  arc.closePath(); piece(arc, red);
}

export function citigroup(lots: Lot, material: MaterialFactory, font: Font) {
  const { g, outline, finish, group } = block('Citigroup Tower', [-307.95, 1958], lots, material);
  const blue = curtain(finish('office glazing', 0x7595a5, .38, .23, .001), 'blue');
  const media = curtain(finish('southwest screen', 0x72919b, .38, .23, .001), 'citi');
  const glass = curtain(finish('lobby', 0x617f83, .35, .21, .001), 'foyer');
  const top = curtain(finish('crown glazing', 0x70959d, .34, .2, .001), 'screen');
  const trim = finish('slab edge', 0x495357, .38, .41, .021);
  const shadow = finish('louvre shadow', 0x1c2c35, .34, .4);
  const steel = finish('metal fins', 0xc6ced0, .52, .34, .058);
  const anodised = finish('crown structure', 0x879b9f, .52, .31, .07);
  const stone = finish('podium stone', 0xb1a99c, .08, .77, .057);
  const glow = finish('entrance lighting', 0xffdbab, .18, .34, 1.25);
  const letters = finish('white letters', 0xffffff, .08, .34, .93);
  const red = finish('red arch', 0xff1a39, .19, .31, 1.02);
  const ring = counterclockwise(outline(446935273));
  const base = counterclockwise(outline(164970991));
  const pitch = 139.6 / 34, sill = 18.4, crown = sill + 139.6;
  const corner = between(ring[0], ring[1], .07);
  // The part facing Aurora Plaza has an inset near its northern corner.
  const cut = between(ring[0], ring[3], .215);
  const notch: Point = [cut[0] + corner[0] - ring[0][0], cut[1] + corner[1] - ring[0][1]];
  const office = [corner, ring[1], ring[2], ring[3], cut, notch];
  sides(office, (a, b, i, width) => {
    const face = front(a, b), southwest = i === 2;
    wall(g, [a, b], sill, crown, southwest ? media : i === 4 ? shadow : blue, undefined, false, -width / 2);
    const bays = southwest ? 12 : i === 1 ? 11 : 0;
    for (let j = 0; j < 34; j++) {
      const y = sill + pitch * j;
      panel(g, face, [width, .43, .82], [0, y, .18], trim);
      panel(g, face, [width, .096, .91], [0, y + .2, .21], steel);
      if (j === 8 || j === 22) {
        for (let k = 0; k < 5; k++) panel(g, face, [width, .094, .23], [0, y + .53 + k * .21, .09], shadow);
      }
      // The southwest facade carries bright vertical blades individually
      // bracketed to each floor slab. They stop short of the next spandrel.
      for (let k = 0; bays > 0 && k <= bays; k++) {
        const x = (k / bays - .5) * (width - .48);
        panel(g, face, [.27, pitch - .76, .95], [x, y + pitch * .51, .44], steel);
        panel(g, face, [.12, pitch - .74, .08], [x, y + pitch * .51, .96], anodised);
      }
    }
    if (i === 3) {
      for (const u of [-width / 2, width / 2]) panel(g, face, [.33, 139.6, .78], [u, sill + 69.8, .33], steel);
    }
  });
  for (let k = 0; k < 5; k++) {
    const [x, z] = between(cut, ring[0], k / 4);
    g.box([.21, 139.6, .27], [x, sill + 69.8, z], trim);
  }
  for (let j = 0; j < 34; j++) {
    const y = sill + pitch * j;
    g.extrude({ points: [ring[0], corner, notch, cut] }, y - .14, .32, trim);
  }

  // Deep fin screen around the club, overhanging the north return.
  const upper = scaled(ring, .95);
  wall(g, upper, crown, 178.1, top);
  g.extrude({ points: scaled(ring, 1.04) }, crown - .15, .51, shadow);
  g.extrude({ points: upper }, 178.05, .27, trim);
  sides(ring, (a, b, i, width) => {
    const face = front(a, b);
    const n = i % 2 ? 23 : 26;
    for (let j = 0; j <= n; j++) {
      const x = (j / n - .5) * width;
      panel(g, face, [.24, 21.81, .94], [x, 168.91, .49], anodised);
      panel(g, face, [.079, 20.65, .11], [x, 169.44, 1.01], steel);
      for (const y of [159.8, 167.95, 176.7]) panel(g, face, [.18, .19, 2.08], [x, y, -.44], trim);
    }
    for (const y of [158.3, 162.15, 166.25, 170.34, 174.5, 179.85]) {
      panel(g, face, [width, .29, .4], [0, y, .44], trim);
    }
    if (i === 3) lettering(g, face, font, inscriptions.citi, [3.4, 170.54, 1.52], 26.12, 6.28, letters, .38);
    if (i === 0 || i === 2) citiLetters(g, face, letters, red);
  });
  for (let j = 0; j < 6; j++) {
    const face = front(ring[2], ring[3]);
    const x = j % 3 * 9 - 9, out = -19 - 10 * Math.floor(j / 3);
    panel(g, face, [7.1, 1.08, 6.1], [x, 178.86, out], shadow);
    for (let k = 0; k < 10; k++) panel(g, face, [7.1, .21, .28], [x, 179.49, out + k * .61 - 2.74], anodised);
  }
  citigroupBase(g, ring, base, finish, font, { glass, trim, shadow, steel, anodised, stone, glow, letters, red }, citiLetters);
  return group();
}
