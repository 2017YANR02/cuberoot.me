import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { CityGeometry } from './space-shanghai-geometry';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { Vec3 } from './space-state';
import {
  belt, front, lettering, localFace, onFace, panel, planPoint, ribbon, scaled, sides, wall,
  type Face, type Plan, type Point,
} from './space-shanghai-block';
import { apron as litApron, pavedLot, paving } from './space-shanghai-plaza';
import { plantMaterial, tree } from './space-shanghai-planting';
import { archedBay, masonry } from './space-shanghai-masonry';
import inscriptions from './space-shanghai-inscriptions.json';

type Finish = (name: string, color: number, metal?: number, rough?: number, light?: number) => THREE.Material;
type Metals = { silver: THREE.Material; champagne: THREE.Material; red: THREE.Material; glow: THREE.Material; shadow: THREE.Material };

export function auroraBase(g: CityGeometry, ground: Plan, curve: Face, finish: Finish, font: Font,
  roads: ShanghaiRoad[], metals: Metals) {
  const { silver, champagne, red, glow, shadow } = metals;
  const stone = masonry(finish('ashlar', 0xc49f7f, .055, .79, .18));
  const trim = masonry(finish('travertine', 0xd9ba93, .09, .71, .19));
  const bay = finish('arched glazing', 0x446166, .41, .24, .26);
  const bronze = finish('bronze doors', 0x665543, .51, .34, .08);
  const road = paving(finish, 'dressed granite ramp');
  (road as THREE.MeshStandardMaterial).color.setHex(0x8d827b);
  const bush = finish('clipped hedges', 0x4b6635, .01, .86, .085);
  const bark = finish('tree trunks', 0x665044, .03, .86, .034);
  const leaves = plantMaterial(finish('branch sprays', 0xffffff, 0, .81, .014));
  const tiles = paving(finish);
  // Inside the four surveyed streets. Continue below the ground plane
  // so side views never reveal a floating foundation at the kerb.
  pavedLot(g, [[-78.73,-29.2],[-1.89,-69.61],[42.65,8.8],[46.98,14.36],[44.58,22.4],
    [40.83,26.72],[-8.8,68.1],[-20.1,54.24],[-49.33,19],[-63.48,-1.76]], tiles, -.03, localFace(-32, -1, 1.25));
  const m = { stone, glass: bay, frame: silver, trim };
  const run = (u: number, out: number) => {
    const xz = planPoint(curve, u, out);
    return localFace(...xz, 3.2685 - u / 39.66 - Math.PI / 2);
  };
  const edge = (out: number) => Array.from({ length: 31 }, (_, j) => planPoint(curve, 29 - j * 58 / 30, out));
  const plan = (out: number): Plan => [...edge(out), ...ground.filter(([x]) => x > -9.5)];
  // Continuous drum behind the segmental stone surrounds. A short recessed
  // colonnade and glass rail separate the drum from the golden cylinder.
  g.extrude({ points: plan(3.08) }, 0, .32, trim);
  g.extrude({ points: plan(1.28) }, .32, 9.64, stone);
  g.extrude({ points: plan(2.72) }, 9.86, .32, trim);
  g.extrude({ points: ground }, 11.42, .22, bronze);
  const columns = scaled(ground, .9);
  wall(g, columns, 10.12, 11.43, bay);
  for (let j = -5; j <= 5; j++) {
    const u = j * 5.43;
    g.add(new THREE.CylinderGeometry(.4, .43, 1.36, 12), silver, curve(u, 10.81, -.29));
  }
  const outer = edge(2.22);
  for (let j = 1; j < outer.length; j++) {
    const a = outer[j-1], b = outer[j];
    g.beam([a[0], 10.79, a[1]], [b[0], 10.79, b[1]], .074, silver);
    g.box([.064, .62, .074], [b[0], 10.48, b[1]], bronze);
  }
  for (const y of [3.54, 8.91, 9.81]) {
    const band = [...edge(2.48), ...edge(1.14).reverse()];
    g.extrude({ points: band }, y, .16, y === 8.91 ? bronze : trim);
  }
  // The granite podium below the gold curtain wall follows the river arc.
  // Keep its original four-light windows on the arch axes. The splay and
  // weathered sill are estimates within the existing depth of the stone.
  // https://www.pdzdgjdl.cn/index.html
  const lowerBay = (face: Face) => {
    const half = 1.12, sill = .44, head = 2.92;
    for (const sign of [-1, 1]) {
      const jamb = [[half, -.82], [2.81, -.82], [2.81, .14], [half + .14, .14], [half, -.085]];
      g.extrude({ points: jamb.map(([u, d]) => planPoint(face, sign * u, d)) }, .285, head - .285, stone);
    }
    panel(g, face, [5.62, 3.595 - head, .96], [0, (3.595 + head) / 2, -.34], stone);
    panel(g, face, [2 * half, head - sill, .1], [0, (head + sill) / 2, -.275], bay);
    for (let i = -2; i <= 2; i++)
      panel(g, face, [.08, head - sill, .132], [i * (half - .04) / 2, (head + sill) / 2, -.174], bronze);
    for (const y of [sill + .04, 2.27, head - .04])
      panel(g, face, [2 * half, .08, .14], [0, y, -.166], bronze);
    // Section through the sloping nose, drip and recessed bed. Sweep along
    // the tangent rather than bending the bottom edge of each window.
    const section = new THREE.Shape([
      [.54, .287], [.54, sill], [.09, sill], [-.295, .393],
      [-.295, .352], [-.215, .352], [-.215, .287],
    ].map(([d, y]) => new THREE.Vector2(d, y)));
    onFace(g, face, new THREE.ExtrudeGeometry(section, { depth: 2.72, bevelEnabled: false })
      .rotateY(Math.PI / 2).translate(-1.36, 0, 0), trim);
  };
  for (let j = -5; j <= 5; j++) {
    const u = j * 5.22;
    const face = run(u, 1.91);
    panel(g, face, [5.62, 1.25, .92], [0, 9.39, -.23], stone);
    lowerBay(face);
    for (const sign of [-1, 1]) panel(g, face, [1.42, 5.61, .76], [sign * 2.08, 6.25, -.34], stone);
    archedBay(g, face, m, 2.83, 3.98, 4.73, .34, .42, 5, 6);
    if (j % 2 === 0) {
      const point = (y: number) => curve(u + 2.61, y, 2.21);
      g.add(new THREE.CylinderGeometry(.33, .42, 5.19, 14), trim, point(6.35));
      for (const y of [3.8, 8.81]) g.add(new THREE.CylinderGeometry(.51, .5, .22, 16), champagne, point(y));
    }
  }

  // Narrow bays wrap the stepped returns. The two longer east faces
  // include bronze doors and a projecting stone lintel at street level.
  const returns = ground.filter(([x]) => x > -9.5);
  for (let i = 1; i < returns.length; i++) {
    const a = returns[i-1], b = returns[i], face = front(a, b);
    const span = Math.hypot(b[0]-a[0], b[1]-a[1]);
    const n = Math.max(1, Math.round(span / 4.81));
    for (const y of [3.4, 9.29]) panel(g, face, [span, .21, .65], [0, y, .12], trim);
    for (let j = 0; j < n; j++) {
      const x = ((j + .5) / n - .5) * span;
      const local: Face = (u, y, d = 0) => face(u+x, y, d+.48);
      const w = Math.min(2.9, span/n - .74);
      archedBay(g, local, m, w, 3.98, 4.73, .34, .39, 5, 6);
      panel(g, local, [w*.87, 2.89, .22], [0, 1.83, -.26], bay);
      for (const u of [-.42,0,.42]) panel(g, local, [.087, 2.89, .16], [u*w, 1.83, -.11], bronze);
      if (span > 11 && j === 1) {
        panel(g, local, [w + .94, .22, 2.44], [0, 3.33, .75], bronze);
        panel(g, local, [w + .45, .087, .12], [0, 3.21, 1.66], glow);
        for (const u of [-1,1]) g.beam(local(1.32*u, 3.31, 1.79), local(1.32*u, 4.93, .06), .061, bronze);
      }
    }
  }

  // Museum box on the north side of the site. The upper opal wall, two
  // daylight slots and dark stair block are separate from the masonry base.
  const museum = localFace(-8.75, -46.75, -28 * Math.PI / 180);
  const box = (u: number, v: number): Plan =>
    [[-u, -v], [u, -v], [u, v], [-u, v]].map(([x, z]) => planPoint(museum, x, z));
  const base = box(17, 16);
  const opaque = finish('museum core', 0x483d3a, .23, .63, .016);
  const opal = museumGlazing(finish('museum opal glass', 0xd1dad6, .18, .33, .001));
  const blue = finish('museum blue fins', 0xb2c5d5, .24, .27, .26);
  const milk = finish('museum daylight slots', 0xd3e0de, .32, .2, .6);
  // Keep the outside of each skin. The old rectangular caps ran through
  // all five galleries. Only their exterior margins are exposed to view.
  // In this frame -u faces the river and +v runs towards the tower.
  const shell = (size: Vec3, at: Vec3, paint: THREE.Material, openTop: boolean,
    openBottom: boolean, window?: [number, number, number, number], repeat = false) => {
    const [w, h, d] = size, [u, y, v] = at, left = v - d / 2, right = v + d / 2;
    const back = u + w / 2, front = u - w / 2, low = y - h / 2, high = y + h / 2;
    const geo = new THREE.BoxGeometry(...size).translate(...at);
    const omit = [false, !!window, openTop, openBottom, false, false];
    geo.setIndex(Array.from(geo.index!.array).filter((_, i) => !omit[Math.floor(i / 6)]));
    onFace(g, museum, geo, paint);
    for (const up of [false, true]) {
      if (!(up ? openTop : openBottom)) continue;
      const cap = (a: number, b: number, c: number, e: number) => {
        const part = new THREE.PlaneGeometry(b - a, e - c).rotateX(up ? -Math.PI/2 : Math.PI/2);
        onFace(g, museum, part.translate((a+b)/2, up ? high : low, (c+e)/2), paint);
      };
      if (window && low >= window[2] && high <= window[3]) {
        cap(front, -14.32, left, window[0]);
        cap(front, -14.32, window[1], right);
      } else cap(front, -14.32, left, right);
      cap(6.6, back, left, right);
      cap(-14.32, 6.6, left, -11.32);
      cap(-14.32, 6.6, 11.91, right);
    }
    if (!window) return;
    const [a, b, c, e] = window;
    const fill = (l: number, r: number, sill: number, top: number) => {
      if (top <= sill) return;
      const part = new THREE.PlaneGeometry(r-l, top-sill).rotateY(-Math.PI/2);
      onFace(g, museum, part.translate(front, (sill+top)/2, (l+r)/2), paint);
    };
    fill(left, a, low, high);
    fill(b, right, low, high);
    fill(a, b, low, c);
    if (repeat) {
      fill(a, b, e, c + 4.1);
      fill(a, b, e + 4.1, high);
    } else fill(a, b, e, high);
  };
  const cafe: [number, number, number, number] = [-8.01, 3.69, 17.14, 18.96];
  // The paired river windows serve A Café 5 and the Buddhist sculpture
  // gallery one flight above. Keep five lights on each original bay grid.
  const gallery: typeof cafe = [cafe[0], cafe[1], cafe[2] + 4.1, cafe[3] + 4.1];
  const slot = (y: number) => [cafe,gallery].find(([, ,bottom, top]) => y >= bottom && y <= top);
  shell([34*.968, 10.5, 32*.968], [0,5.25,0], stone, true, false, [12.05,15.16,3.96,7.32]);
  sides(base, (a, b, i, span) => {
    const face = front(a, b);
    const count = i % 2 ? 5 : 6;
    for (let j = 0; j < count; j++) {
      const x = span * ((j + .5) / count - .5), w = span / count;
      const local: Face = (u, y, d) => face(u + x, y, d);
      if (i === 3 && j === 4) {
        // Portal connecting the covered drop-off to the permanent galleries.
        panel(g, local, [w, 3.91, .85], [0, 2.005, -.38], stone);
        panel(g, local, [w, 3.11, .85], [0, 8.875, -.38], stone);
        panel(g, local, [2.45, 3.36, .85], [-1.975, 5.64, -.38], stone);
        panel(g, local, [.84, 3.36, .85], [2.78, 5.64, -.38], stone);
        continue;
      }
      if (j === 0 || j === count - 1 || i === 1) {
        panel(g, local, [w, 10.38, .85], [0, 5.24, -.38], stone);
        continue;
      }
      panel(g, local, [w, 1.36, .94], [0, 9.73, -.4], stone);
      panel(g, local, [w, 3.65, .89], [0, 1.85, -.43], stone);
      for (const sign of [-1, 1]) {
        const side = w / 2 - 1.47;
        panel(g, local, [side, 5.67, .86], [sign * (w - side) / 2, 6.27, -.4], stone);
      }
      archedBay(g, local, m, 2.96, 3.97, 4.78, .34, .39, 5, 6);
      panel(g, local, [2.2, 2.21, .11], [0, 1.62, .073], bay);
    }
  });
  for (const y of [3.38, 9.13, 10.21, 10.55]) belt(g, base, y, .23, y > 10 ? 1.37 : .71, trim);
  shell([29.7, 19.11, 26.86], [.1, 20.17, -1.31], opaque, false, true, cafe, true);
  for (let j = 0; j < 42; j++) {
    const y = 10.73 + j * .442, band: Vec3 = [29.8, .099, 27.11];
    if (y > 25.9) panel(g, museum, band, [0, y, -1.31], bronze);
    else shell(band, [0, y, -1.31], bronze, true, true, slot(y));
  }
  shell([31.2, 22.14, 27.8], [.64, 24.69, 1.77], opal, false, true, cafe, true);
  const opalPlan = [[-15.6, -13.9], [15.6,-13.9], [15.6,13.9], [-15.6,13.9]]
    .map(([u, v]) => planPoint(museum, u + .64, v + 1.77));
  const horizontal = (f: Face, side: number, span: number, y: number, h: number, d: number,
    depth: number, paint: THREE.Material) => {
    if (side !== 3 || !slot(y)) {
      panel(g, f, [span, h, d], [0, y, depth], paint);
      return;
    }
    for (const [a,b] of [[-span/2, cafe[0]-1.77], [cafe[1]-1.77, span/2]])
      panel(g, f, [b-a, h, d], [(a+b)/2, y, depth], paint);
  };
  for (let j = 0; j <= 34; j++)
    sides(opalPlan, (a,b,i,span) => horizontal(front(a,b), i, span, 13.64+.65*j, .047, .082, 0, bronze));
  const face = front(opalPlan[3], opalPlan[0]);
  for (let k = -2; k <= 2; k++) for (const y of [22.15, 18.05]) {
    if (k <= 0) continue; // The clear lights and deep reveals belong to the galleries.
    panel(g, face, [3.84, 1.82, .34], [k * 3.93, y, .17], bronze);
    panel(g, face, [3.76, 1.74, .12], [k * 3.93, y, .32], y > 20 ? bay : milk);
  }
  // A recessed flat roof sits below the opal glass parapet.
  panel(g, museum, [30.48, .21, 27.14], [.64, 35.88, 1.77], opaque);
  for (let j = -2; j <= 2; j++) {
    panel(g, museum, [3.92, .35, 13.4], [.64 + 4.22*j, 36.06, 2.28], milk);
    for (let k = -3; k <= 3; k++) panel(g, museum, [4.07,.129,.14], [.64+4.22*j, 36.28, 2.28+k*1.92], silver);
  }
  belt(g, opalPlan, 36, .52, .74, blue);
  // Fine edge strips on the opal wall.
  sides(opalPlan, (a, b, side, span) => {
    const face = front(a, b);
    for (let i = 0; i < 34; i++) {
      horizontal(face, side, span, 13.69 + .65 * i, .025, .045, .034, blue);
    }
  });

  // Between the two halls the circular canopy shelters an elevated drop-off.
  const entry = localFace(-18.1, -23.64, 1.16);
  // The vestibule and the podium intersect. Stop the left reveal before
  // the permanent gallery and retain the arched transom above the doors.
  panel(g, entry, [9.79, 4.86, 12.68], [.725, 9.97, -7.03], stone);
  panel(g, entry, [1.45, 4.86, 3.415], [-4.895, 9.97, -2.3975], stone);
  panel(g, entry, [11.24, 3.92, 12.68], [0, 1.96, -7.03], stone);
  panel(g, entry, [.19, 3.62, 12.68], [5.525, 5.73, -7.03], stone);
  panel(g, entry, [.19, 3.62, 2.1], [-5.525, 5.73, -1.74], stone);
  panel(g, entry, [6.4, 3.62, .23], [2.42, 5.73, -13.255], stone);
  archedBay(g, entry, m, 9.62, 7.38, 5.44, .38, 1.85, 11, 5);
  for (const i of [-1, 1]) {
    panel(g, entry, [.8, 9.4, 1.33], [i * 5.12, 8.27, -.53], trim);
    panel(g, entry, [1.15, .6, 1.38], [i * 5.12, 12.56, -.5], champagne);
    panel(g, entry, [.19, 3.38, .23], [i*4.894, 5.69, .066], trim);
    if (i < 0) continue;
    panel(g, entry, [3.95, 3.3, .47], [i * 2.01, 5.71, .052], bay);
    for (const u of [.14, 1.98, 3.87]) panel(g, entry, [.094, 3.3, .27], [i * u, 5.7, .24], bronze);
  }
  panel(g, entry, [14.5, 3.91, 7.1], [0, 1.955, 2.08], stone);
  panel(g, entry, [14.5, .19, 7.15], [0, 3.87, 2.08], trim);
  panel(g, entry, [12.8, .4, 4.1], [0, 7.91, 1.36], shadow);
  for (let i = -4; i <= 4; i++) panel(g, entry, [.16, .46, 4.68], [i * 1.42, 7.91, 1.45], silver);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) panel(g, entry, [.15, 4.02, .18], [4.28*side, 5.94, .28 + i*.36], champagne);
    panel(g, entry, [.73, .17, .33], [3.7 * side, 7.48, .37], glow);
  }
  const centre = (y: number) => entry(0, y, 6.15);
  g.add(new THREE.CylinderGeometry(7.29, 7.29, .42, 48), shadow, centre(8.07));
  g.add(new THREE.CylinderGeometry(7.32, 7.32, .091, 48), silver, centre(8.27));
  g.add(new THREE.CylinderGeometry(7.13, 7.13, .052, 48), bronze, centre(7.84));
  g.add(new THREE.TorusGeometry(6.85, .059, 6, 48).rotateX(Math.PI / 2), glow, centre(7.8));
  g.add(new THREE.TorusGeometry(4.03, .044, 6, 48).rotateX(Math.PI / 2), glow, centre(7.8));
  for (let j=0; j<18; j++) {
    const a=j*Math.PI/9;
    g.add(new THREE.CylinderGeometry(.135,.135,.05,8), glow, entry(5.26*Math.cos(a),7.789,6.15+5.26*Math.sin(a)));
  }
  for (let j = 0; j < 6; j++) {
    const theta = Math.PI * (j + .5) / 3;
    const u = 5.65 * Math.cos(theta), d = 6.15 + Math.sin(theta) * 5.65;
    const base = d > 9 ? 0 : 3.78;
    g.add(new THREE.CylinderGeometry(.22, .26, 7.9 - base, 14), bronze, entry(u, (7.9 + base) / 2, d));
    g.add(new THREE.CylinderGeometry(.36, .38, .18, 14), silver, entry(u, 7.75, d));
    g.beam(centre(7.8), entry(u, 7.8, d), .11, bronze);
  }

  const path = roads.find(r => r.id === 964446763)?.points.slice(1, -1);
  if (path?.length) {
    const angles = path.map(([x, z]) => Math.atan2(z - 1854.4, x + 403));
    const centreX = -37.75, centreZ = -21.35;
    const count = path.length;
    const points = (d: number, lift: number, flat = false): Vec3[] => {
      const p = path.map(([x, z], j): Vec3 => {
        // Lower and flatten the mouth of the drive across both halves.
        const t = Math.min(1, Math.max(0, (Math.min(j, count - j) - 1) / 8));
        const ramp = t * t * (3 - 2 * t);
        return [x + 365.25 + d * Math.cos(angles[j]), flat ? lift : .08 + ramp * 3.86 + lift, z - 1875.75 + d * Math.sin(angles[j])];
      });
      return [...p, p[0]];
    };
    const outside = points(2.91, 0), inside = points(-2.91, 0);
    const total = inside.slice(1).reduce((sum, [x,y,z], i) => sum + Math.hypot(x-inside[i][0], y-inside[i][1], z-inside[i][2]), 0);
    ribbon(g, inside, outside, road, (u,v) => [u / total * 9, (v-.5)*1.68]);
    ribbon(g, outside.slice(1, -1), points(2.91, 0, true).slice(1, -1), stone);
    ribbon(g, points(-2.91, 0, true), inside, stone);
    g.add(new THREE.CylinderGeometry(11.98, 12.45, .43, 48), trim, [centreX, .225, centreZ]);
    g.add(new THREE.CylinderGeometry(11.86, 11.89, .16, 48), bush, [centreX, .5, centreZ]);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = 6.28 + 1.85 * Math.sin(i*1.41);
      const x = centreX + r * Math.cos(a), z = centreZ + r * Math.sin(a);
      if (x < centreX + 4) tree(g, [x,.5,z], 2.15 + .46*Math.sin(a), .95, bark, leaves);
    }
    for (let i = 0; i < 21; i++) {
      const a = i * 2.4;
      const r = Math.sqrt((i + .6) / 21) * 9.3;
      g.add(new THREE.IcosahedronGeometry(1, 1).scale(2.61, .57 + .38 * Math.sin(i * 2.3), 2.29),
        bush, [centreX + r * Math.cos(a), .64, centreZ + r * Math.sin(a)]);
    }
    for (const d of [-2.89, 2.89]) {
      const low = points(d, .12), high = points(d, .87);
      for (let j = 0; j < count; j++) {
        if (d > 0 && (j === 0 || j === count - 1)) continue;
        g.beam(low[j], low[j+1], .28, trim);
        if (j % 3 === (d > 0 ? 2 : 1)) {
          const lamp = points(d > 0 ? 2.72 : -2.72, .199)[j];
          g.add(new THREE.CylinderGeometry(.132,.14,.143,8), glow, lamp);
        }
        if (j < 8 || j > 16 || d < 0) {
          g.beam(high[j], high[j+1], .135, trim);
          g.beam(low[j], high[j], .17, trim);
          for (let k = 1; k < 7; k++) {
            const post = (line: Vec3[]): Vec3 => line[j].map((x, axis) => x + k / 7 * (line[j+1][axis] - x)) as Vec3;
            g.beam(post(low), post(high), .069, bronze);
          }
        }
      }
    }
  }
  const nameWall = localFace(-64.61, -21.08, 1.04);
  panel(g, nameWall, [20.6, 2.84, .86], [0, 1.48, 0], trim);
  panel(g, nameWall, [21.4, .28, 6.21], [0, .18, 2.27], trim);
  panel(g, nameWall, [20.96, .2, 5.67], [0, .33, 2.31], bush);
  for (let k = -5; k <= 5; k++) panel(g, nameWall, [.081, .075, .81], [k * 1.78, .46, .88], glow);
  for (const [u, d, h] of [[-8.55,2.94,5.32], [8.2,1.58,4.42], [-6.5,2.96,2.68]]) {
    tree(g, nameWall(u,.4,d), h, h*.33, bark, leaves);
  }
  for (const [x,z,h] of [[-50, 10, 7.89], [-45.55, 16, 5.36], [-42.88, 21.5, 7.45], [-53, -39, 6.53], [-48.23,-43.4, 5.17]]) {
    g.add(new THREE.CylinderGeometry(1.2,1.3,.29,16), trim, [x,.18,z]);
    g.add(new THREE.CylinderGeometry(1.06,1.09,.12,16), bush, [x,.33,z]);
    tree(g, [x,.36,z], h, h*.37, bark, leaves);
  }
  // Low planted ribbons following the bend in Fucheng Road. Leave the
  // break at the side entrance and both ends of the drop-off unobstructed.
  for (const [a,b,depth,trees] of [
    [[-43,22], [-19.9,49.6], 5.13, 6], [[-18.7,51.4],[-10,62.68], 5.04, 3],
    [[-5,59.22], [11.9,45.5], 5.86, 4], [[22.39,36.4],[38.5,22.1], 4.88, 4],
    [[-68.6,-27.82],[-41.3,-42.08], 4.06, 5],
  ] as [Point, Point, number, number][]) {
    const planter = front(a, b), w = Math.hypot(b[0]-a[0], b[1]-a[1]);
    panel(g, planter, [w, .36, depth], [0,.11,0], trim);
    panel(g, planter, [w-.37, .29, depth-.41], [0,.34,0], bush);
    for (let j = 0; j < trees; j++) {
      const x = w*((j+.5)/trees - .5), h = 6.81 + 1.69 * Math.sin(x*1.86);
      tree(g, planter(x,.44,Math.cos(x*2.14)*.65), h, h*.36, bark, leaves);
      g.add(new THREE.IcosahedronGeometry(1, 1).scale(1.87,.65+.19*Math.sin(x),1.06), bush, planter(x,.49,-.83));
    }
    for (let j = -1; j <= 1; j++) panel(g, planter, [.14, .16, .63], [j*w*.362,.48,depth/2], glow);
  }
  // Stone apron to the foot of the two ramps, kept open across the
  // original OSM footpath. The inscription wall is entirely to its north.
  const apron = localFace(-54.88, -7.95, .988);
  litApron(g, apron, road, -3.94, 3.94, -5.91, 8.49, .068, 8.8, 1.32, 5.16);
  for (const u of [-3.78,3.78]) {
    panel(g, apron, [.17,.26,13.26], [u,.135,1.6], trim);
    for (let j = -2; j <= 3; j++) {
      g.add(new THREE.CylinderGeometry(.11,.14,.85,9), bronze, apron(u,.45,j*2.15));
      g.add(new THREE.CylinderGeometry(.115,.125,.123,9), glow, apron(u,.793,j*2.15));
    }
  }
  lettering(g, nameWall, font, inscriptions.auroraPlaza, [0, 1.98, .46], 9.36, .87, red, .076);
  lettering(g, nameWall, font, inscriptions.auroraEnglish, [0, 1.14, .46], 6.09, .39, bronze, .062);
  for (const sign of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const pos = nameWall(sign * (6.15 + k * .68), .69, .99);
      g.add(new THREE.IcosahedronGeometry(.62, 1).scale(.9, .75 + .1 * Math.cos(k), 1.07), bush, pos);
    }
  }
}

export function museumGlazing(m: THREE.Material) {
  const compile = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.vertexShader = 'varying vec3 museumPoint, museumNormal;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nmuseumPoint=position;museumNormal=normal;');
    shader.fragmentShader = 'varying vec3 museumPoint, museumNormal;\n' + shader.fragmentShader.replace(
      '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float museumWall=1.-abs(museumNormal.y);
      float museumWash=.48+.44*exp(-abs(museumPoint.y-14.)*.19)+.21*exp(-abs(museumPoint.y-35.)*.48);
      totalEmissiveRadiance+=museumWall*mix(vec3(.091,.094,.081),vec3(.015,.115,.91)*museumWash,cityNight);
    `);
  };
  m.userData.spaceShaderKey = 'aurora-opal-v1';
  m.customProgramCacheKey = () => 'aurora-opal-v1';
  return m;
}
