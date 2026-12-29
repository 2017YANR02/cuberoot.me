import * as THREE from 'three';
import { block, front, length, localFace, panel, scaled, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { outlineLight } from './space-shanghai-outline-light';
import { Members } from './space-shanghai-tower-members';

// Shanghai C&D, the retail wing at Yangshupu / Qinhuangdao Roads.
// https://www.cndrealty.com/trading.html (上海建发浦悦荟)
// https://www.openstreetmap.org/way/1318770896 (commercial, no height)
// gad: splayed retail corner, three-storey podium, garages and elevations.
// https://www.gooood.cn/shanghai-cd-building-china-by-gad.htm (01, 06, 22–25)
// https://www.archdaily.com/zh/892168/shang-hai-jian-fa-da-sha-gad
// https://www.quanhuaoffice.com/images/ypq/jianfa03.jpg (folded screen)
// https://www.quanhuaoffice.com/images/ypq/jianfa06.jpg (upper setback)
// https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer/tile/19/214186/439108
// The two existing corner sites own the three street faces through 11.994,
// the street trees and their approach. Match their -0.65 origin. Estimate
// dimensions of the upper enclosure, plant banks and south court by scaling
// the photos to the measured frontage and the adjoining D08 transfer slab.
const wing = 1318770896, tower = 1318770897;
const sides = [-1, 1] as const;

// Isolate the architectural lighting on D08. Each of the three offset
// office stacks has its own sill line, 33 divisions and a different nose.
// Project only on the exposed south mullions. Fold the light ribbons back
// into the metal, stopping clear of the existing horizontal cove lights.
function southLight(m: Members, wash: Members, plan: Plan) {
  if (plan.length !== 6 || Math.abs(length(plan[3], plan[4]) - 54.793) > .1)
    throw Error('Check the C&D south mullion grid against bankD08');
  const theta = Math.atan2(plan[4][1] - plan[3][1], plan[4][0] - plan[3][0]);
  const f = localFace(1266.3 - 1230, 21.5 - 4, theta);
  const tier = 5 * 4.18;
  for (const [row, dx, dz] of [[0, -3.9, 2.5], [1, 5.1, 5.3], [2, -1.65, 1.2]]) {
    const low = 13.14 + tier * row + .291, high = 13.14 + tier * (row + 1) - .272;
    const tip = dz + (row === 1 ? .384 : .085);
    for (let i = 0; i < 33; i++) {
      const u = dx - 24.75 + 1.5 * i;
      const v = tip + .032;
      const w = row === 1 ? .118 : .104;
      m.quad(f(u - w, low, v), f(u + w, low, v), f(u + w, high, v), f(u - w, high, v));
      for (const s of sides) {
        const base = u + s * .015, edge = u + s * w;
        const a = f(base, low, tip - .032), b = f(base, high, tip - .032);
        const c = f(edge, high, v), d = f(edge, low, v);
        if (s > 0) m.quad(a, b, c, d);
        else m.quad(d, c, b, a);
        // At 800 metres a bare diffuser is narrower than one pixel. Light
        // the shoulders of its mullion too, fading back towards the glass.
        const lip = u + s * .264;
        const p = f(lip, low, tip + .005), q = f(lip, high, tip + .005);
        if (s > 0) wash.quad(d, p, q, c);
        else wash.quad(c, q, p, d);
      }
    }
  }
}

export const bankV07: ShanghaiSite = {
  key: 'bankV07', ways: [wing], requires: [tower],
  build(lots, material) {
    const { g, finish, outline, group } = block('Puyuehui retail wing', [1230, 4], lots, material);
    const ring = outline(wing);
    if (ring.length !== 9 || Math.abs(length(ring[4], ring[5]) - 15.655) > .1 ||
        ring[4][0] > ring[5][0] || ring[3][1] > ring[4][1])
      throw Error('Check the retail return and the two common C&D wall segments');
    const batch = (name: string, color: number, metal: number, rough: number, light: number) =>
      new Members(g, finish(name, color, metal, rough, light));
    const bronze = batch('dark bronze blades', 0x303941, .49, .38, .062);
    const steel = batch('silver folded steel', 0xaab4ba, .54, .34, .127);
    const slate = batch('deep recesses', 0x222d35, .19, .75, .026);
    const stone = batch('paving and roof gravel', 0x8a8984, .061, .78, .076);
    const glazing = batch('blue grey curtain wall', 0x536c81, .37, .23, .086);
    const sky = batch('silver blue clerestory glass', 0x8095a8, .29, .22, .123);
    const lit = batch('warm retail lights', 0xe5bc85, .145, .38, .927);
    const amber = new Members(g, outlineLight(finish('river elevation gold lines', 0xffbe7f, .12, .31, 1.158)));
    const wash = new Members(g, outlineLight(finish('river elevation amber wash', 0xf2b779, .13, .41, .986)));
    const box = (f: Face, m: Members, u: number, y: number, d: number, w: number, h: number, t: number) =>
      panel(g, f, [w, h, t], [u, y, d], m.material);
    const band = (f: Face, m: Members, l: number, r: number, y: number, d: number, h: number, t: number) =>
      m.strut(f(l, y, d), f(r, y, d), t, 4, h);
    const pane = (f: Face, m: Members, l: number, r: number, low: number, high: number, d: number) =>
      m.quad(f(l, low, d), f(r, low, d), f(r, high, d), f(l, high, d));
    const axis = localFace(0, 0, 0);
    const shell: Plan = ring.map(([x, z], i) => {
      // Relieve the last pier at the joint to the D08 ground-floor glass.
      const inset = i === 5 ? .31 : i === 6 ? .365 : i > 6 ? .074 : 0;
      return [x - inset, z];
    });
    const slab = (points: Plan, low: number, high: number, m: Members) =>
      g.extrude({ points }, low, high - low, m.material);
    // Small offsets keep the exposed slab arrises distinct from the glass
    // and avoid coincident side faces where the extrusions overlap.
    slab(scaled(shell, 1.0006), -.447, -.237, stone);
    slab(shell, -.261, 11.981, slate);
    slab(scaled(shell, .9992), 11.96, 12.607, bronze);
    slab(scaled(shell, 1.0004), 12.583, 12.742, stone);

    // Extend the missing roof joint up from the preserved west and north
    // corner glazing. No second shop front or street is placed over it.
    for (let i = 0; i <= 4; i++) {
      const f = front(shell[i + 1], shell[i]), w = length(shell[i], shell[i + 1]);
      const joint = .002 * (i % 2);
      box(f, bronze, 0, 12.19 + joint, .076, w - .013, .417, .216);
      box(f, steel, 0, 12.487 + joint, .132, w - .062, .142, .328);
      box(f, steel, 0, 12.677 + joint, .089, w - .058, .141, .296);
      if (i !== 0 && i !== 4) continue;
      // The two free returns turn the dark louvres towards the river.
      const n = Math.round(w / 1.54), pitch = w / n;
      for (let j = 0; j <= n; j++) {
        const u = (j - n / 2) * pitch;
        box(f, bronze, u, 7.977, .069, .062, 8.177, .211);
        if (j === n) continue;
        for (const k of [0, 1]) {
          const bottom = 3.889 + k * 4.085;
          const light = i === 4 && (k ? j === 2 || j === 3 : j === 7);
          pane(f, light ? lit : (j + k) % 5 === 0 ? sky : glazing,
            u + .026, u + pitch - .026, bottom, bottom + 4.082, .111);
        }
      }
      for (let j = 0; j < 13; j++) {
        const y = 4.13 + j * .623;
        band(f, bronze, -w / 2 + .015, w / 2 - .036, y + .055, .238, .109, .274);
        band(f, steel, -w / 2 + .018, w / 2 - .038, y + .096, .362, .033, .043);
      }
      box(f, bronze, 0, 3.812, .145, w - .019, .515, .486);
      band(f, steel, -w / 2 + .026, w / 2 - .028, 3.639, .387, .043, .091);
      for (let j = 0; j < n; j++)
        box(f, lit, (j - n / 2 + .5) * pitch, 3.555, .319, pitch - .17, .049, .062);
      if (i === 4) {
        box(f, bronze, 0, 1.626, .03, w - .104, 3.892, .141);
        for (let j = 0; j < n; j++) {
          const u = (j - n / 2 + .5) * pitch;
          const shop = j === 0 || j >= n - 2;
          if (shop) {
            box(f, j === n - 1 ? lit : glazing, u, 1.668, .108, pitch - .079, 3.542, .049);
            box(f, steel, u, 2.557, .137, pitch - .049, .046, .065);
          } else {
            for (let k = 0; k < 6; k++)
              box(f, stone, u, .021 + k * .641, .092, pitch - .014, .623, .107);
          }
        }
      } else {
        for (let j = 0; j < n; j++)
          box(f, j % 3 ? glazing : lit, (j - n / 2 + .5) * pitch, 1.631, .048, pitch - .073, 3.854, .135);
      }
    }
    // Close the short end between the splayed outer corner and party wall.
    const flank = front(shell[6], shell[5]);
    const end = length(shell[6], shell[5]);
    for (let j = 0; j < 13; j++)
      box(flank, steel, 0, .207 + .949 * j, .004, end - .053, .935, .046);

    // The glass box rises above the louvres, set in from both the splay
    // and the river edge. Its east side clears the first office cantilever.
    const attic: Plan = [
      [6.386, -15.281], [4.624, -18.471], [-18.432, -14.597], [-20.081, -8.073],
      [-4.964, 16.808], [4.783, 15.414], [5.152, 11.126], [6.214, -8.783],
    ];
    const top = 16.454;
    slab(attic, 12.714, top, glazing);
    slab(scaled(attic, 1.0006), top - .038, top + .118, stone);
    for (let i = 0; i < attic.length; i++) {
      const a = attic[i], b = attic[(i + 1) % attic.length], f = front(b, a);
      const w = length(a, b), n = Math.ceil(w / 1.625), step = w / n;
      const joint = .002 * (i % 2);
      box(f, bronze, 0, top + .072 + joint, .018, w, .147, .155);
      for (let j = 0; j < n; j++) {
        const u = (j - n / 2) * step;
        box(f, bronze, u, 14.588, .014, .049, 3.693, .103);
        if ((j + i) % 5 !== 2)
          pane(f, sky, u + .016, u + step - .016, 12.802, top - .106, .024);
      }
      for (const h of [12.789, 13.584, top - .066])
        band(f, bronze, -w / 2 + .003, w / 2 - .003, h + joint, .029, h === 13.584 ? .061 : .092, .148);
      if (i === 2 || i === 3 || i === 4)
        band(f, steel, -w / 2 + .026, w / 2 - .026, 13.611, .094, .036, .036);
    }

    // At the south end the stepped silver frames turn down towards the
    // corner of the parking entrance. Model the exposed steel and cheek
    // walls only. The deck sits at grade and stops short of D08's terrace.
    const court = front(shell[5], shell[4]);
    box(court, stone, -.834, -.299, 5.132, 12.977, .322, 10.232);
    for (let j = 0; j < 14; j++) {
      const u = -6.978 + j * .944;
      box(court, steel, u, -.131, .815, .926, .034, 1.47);
      box(court, steel, u, -.129, 9.404, .925, .041, 1.646);
    }
    for (let j = 0; j < 7; j++) {
      box(court, steel, -6.266, -.13, 2.068 + j * 1.003, 2.056, .04, .976);
      box(court, steel, 4.929, -.13, 2.068 + j * 1.003, 1.357, .04, .976);
    }
    box(court, slate, -.556, -.128, 5.071, 9.344, .063, 6.992);
    for (const d of [1.755, 8.307]) {
      box(court, stone, -.543, .164, d, 9.428, .666, .334);
      box(court, bronze, -.543, .487, d, 9.543, .088, .387);
      for (let i = 0; i < 6; i++) {
        const u = -4.453 + i * 1.569;
        box(court, steel, u, .221, d + .171, 1.539, .431, .042);
        box(court, lit, u, .308, d + .191, .36, .063, .036);
      }
    }
    // Each rectangular section moves a little further in at the shoulder.
    // Varying both shoulders produces a ruled surface with an open centre.
    const rib = (t: number) => {
      const foot = -5.114 + t * 9.154;
      const shoulder = -3.172 + t * 6.976;
      const high = 3.586 + 1.547 * Math.sin(1.793 * t);
      const turn = .799 * Math.cos(t * 2.25);
      return [
        court(foot, .458, 1.754),
        court(foot + .529 * (shoulder - foot), high * .59, 1.706 + turn),
        court(shoulder, high, 2.066 + turn),
        court(shoulder, high, 7.965 - turn),
        court(foot + .541 * (shoulder - foot), high * .584, 8.331 - turn),
        court(foot, .458, 8.307),
      ];
    };
    const count = 19;
    for (let j = 0; j <= count; j++) {
      const frame = rib(j / count);
      const edge = j === 0 || j === count;
      for (let i = 1; i < frame.length; i++) {
        steel.strut(frame[i - 1], frame[i], edge ? .155 : .108, 4, .246);
      }
      if (!j) continue;
      const previous = rib((j - 1) / count);
      for (const i of [1, 2, 3, 4]) {
        bronze.strut(previous[i], frame[i], .061, 4, .115);
      }
    }
    for (let i = 0; i < 4; i++) {
      const u = -3.89 + i * 2.184;
      for (const d of [1.975, 8.074])
        box(court, bronze, u, .425, d, .096, 1.132, .098);
    }
    for (const d of [1.973, 8.074])
      box(court, steel, -.56, .973, d, 9.157, .058, .066);

    // The roof photo shows an elongated bank of square condenser housings
    // behind the west screen and a smaller screened service volume.
    const terrace = top + .118;
    for (let i = 0; i < attic.length; i++) {
      const a = attic[i], b = attic[(i + 1) % attic.length];
      const f = front(b, a), w = length(a, b);
      const joint = .002 * (i % 2);
      box(f, steel, 0, terrace + .249 + joint, -.105, w - .013, .534, .168);
      box(f, bronze, 0, terrace + .513 + joint, -.105, w, .061, .203);
    }
    const platform = terrace + .157;
    box(axis, slate, -4.041, terrace + .062, -1.025, 9.796, .188, 13.479);
    const plant = (u: number, v: number) => {
      box(axis, steel, u, platform + .084, v, 2.232, .217, 2.267);
      box(axis, steel, u, platform + .589, v, 2.029, .843, 2.129);
      box(axis, bronze, u, platform + 1.036, v, 2.068, .092, 2.15);
      const hub = (mat: Members, y: number, r: number, h: number) =>
        g.add(new THREE.CylinderGeometry(r, r * 1.028, h, 12), mat.material, axis(u, platform + y, v));
      hub(steel, 1.121, .892, .172);
      hub(slate, 1.209, .766, .057);
      hub(steel, 1.251, .14, .089);
      for (let i = 0; i < 5; i++) {
        const blade = localFace(u, v, i * Math.PI * .4);
        band(blade, steel, .095, .767, platform + 1.239, 0, .059, .136);
      }
      for (let i = 0; i < 4; i++)
        band(axis, steel, u - .913, u + .913, platform + .308 + .173 * i, v + 1.067, .069, .078);
    };
    for (let i = 0; i < 3; i++) {
      const u = -7.321 + 3.275 * i;
      for (let j = 0; j < 5; j++) plant(u, -6.188 + j * 2.571);
      if (i < 2) {
        const at = (d: number, h: number) => axis(u + 1.619, platform + h, d);
        for (let j = 0; j < 5; j++) {
          const v = -6.188 + j * 2.571;
          steel.strut(axis(u + .968, platform + .504, v), axis(u + 2.305, platform + .504, v), .135, 8);
        }
        bronze.chain([at(-7.037, -.027), at(-7.037, .497), at(4.949, .497), at(4.949, -.027)], .214, 8);
      }
    }
    for (const u of [-9.213, 1.17]) {
      for (const v of [-7.412, -.934, 5.435])
        box(axis, steel, u, terrace + .666, v, .105, 1.381, .121);
      for (let j = 0; j < 9; j++)
        box(axis, steel, u, terrace + .153 + .143 * j, -1.007, .185, .093, 13.067);
    }
    box(axis, stone, -12.286, terrace + .575, -9.281, 5.861, 1.201, 3.391);
    box(axis, bronze, -12.286, terrace + 1.21, -9.281, 5.997, .151, 3.512);
    for (let j = 0; j < 8; j++)
      box(axis, steel, -12.286, terrace + .136 + .134 * j, -7.573, 5.663, .064, .116);

    southLight(amber, wash, outline(tower));
    for (const m of [bronze, steel, slate, stone, glazing, sky, lit, amber, wash]) m.flush();
    return group();
  },
};
