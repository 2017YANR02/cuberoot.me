import { block, front, length, offsetPoint, panel, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { Members } from './space-shanghai-tower-members';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// Yunfang, Lane 20 Baoding Road. The eastern tower faces Dalian Road.
// The 12 m in the map is a fallback. Listings for this estate give 18 floors.
// https://www.openstreetmap.org/way/1352904844
// https://www.fang.com/xiaoqu/sh-1210526444/
// https://shanghai.anjuke.com/prop/view/S3815195457937413
// Alternating balcony panels and the blank returns between apartment stacks:
// https://imgs.soufunimg.com/viewimage/house/2011_03/28/sh/1301301059558_000/730x440.jpg
// https://imgs.soufunimg.com/viewimage/house/2011_03/28/sh/1301301138347_000/730x440.jpg
// Refurbished condenser screens, utility pipes and clothes rails in the court:
// https://sh.5i5j.com/leased/825820069.html
// https://image2a.5i5j.com/floor/c135224b2b8642c4a4aed40595e765c2.jpg
// The 2.8 m pitch, window recesses and service equipment sizes are estimates.
const floors = 18, pitch = 2.8, roof = floors * pitch, base = .166, eaves = roof - .163;

type Stack = [from: number, to: number, use: 'balcony' | 'room' | 'vent' | 'entry'];

// Read each recess independently in the order of way 1352904844. The south
// elevation has a single balcony on the left and two pairs towards Huimin
// Road. There is a narrow row of lights in the otherwise bare east return.
const stacks: Stack[][] = [
  [[.059, .958, 'balcony']],
  [],
  [],
  [[.039, .489, 'balcony'], [.633, .849, 'room']],
  [[.158, .775, 'room']],
  [],
  [[.044, .478, 'balcony'], [.512, .956, 'balcony']],
  [],
  [[.105, .581, 'vent']],
  [[.046, .491, 'balcony'], [.51, .955, 'balcony']],
  [[.574, .67, 'vent']],
  [[.104, .323, 'room'], [.647, .827, 'room']],
  [],
  [[.039, .478, 'balcony'], [.512, .967, 'balcony']],
  [],
  [[.177, .611, 'room']],
  [[.413, .521, 'vent']],
  [[.128, .383, 'room'], [.64, .824, 'room']],
  [[.22, .68, 'room']],
  [],
  [[.047, .46, 'balcony'], [.498, .953, 'balcony']],
  [],
  [[.357, .68, 'vent']],
  [[.17, .374, 'room'], [.607, .801, 'room']],
  [[.108, .356, 'room'], [.573, .774, 'room']],
  [[.041, .121, 'room'], [.209, .273, 'vent'], [.335, .412, 'room'],
    [.474, .62, 'entry'], [.695, .766, 'room'], [.863, .951, 'room']],
];

export const bankT04: ShanghaiSite = {
  key: 'bankT04',
  ways: [1352904844],
  build(lots, material) {
    const { g, outline, finish, group } = block('Yunfang Dalian Road', [1081, -414], lots, material);
    const plan = outline(1352904844);
    if (plan.length !== stacks.length || Math.abs(length(plan[25], plan[0]) - 19.9) > .2) {
      throw Error('Check the Yunfang east tower entrance against the updated outline');
    }
    const plaster = new Members(g, exteriorFinish(finish('apricot walls', 0xdac49f, .035, .835, .034), 'dash'));
    const white = new Members(g, finish('pearl balcony aprons', 0xe3e1d1, .045, .772, .039));
    const concrete = new Members(g, finish('roof and plinth', 0x636258, .052, .833, .018));
    const zinc = new Members(g, finish('galvanised rails', 0x929997, .461, .41, .026));
    const silver = new Members(g, exteriorFinish(finish('aluminium grilles', 0xd7d9d2, .399, .38, .017), 'louvre'));
    const straw = new Members(g, exteriorFinish(finish('yellow grilles', 0xceba7d, .256, .548, .024), 'louvre'));
    const glass = new Members(g, curtain(finish('smoky windows', 0x374854, .31, .285, .012), 'apartment'));
    const blue = new Members(g, curtain(finish('balcony glazing', 0x71888c, .271, .298, .018), 'apartment'));
    const lit = new Members(g, curtain(finish('window shades', 0xb8986b, .109, .424, 1.107), 'apartment'));
    const face = (i: number) => front(plan[(i + 1) % plan.length], plan[i]);
    const fit = (f: Face, m: Members, at: Vec3, size: Vec3) => panel(g, f, size, at, m.material);
    const strip = (m: Members, f: Face, l: number, r: number, y: number, h: number, d = 0) =>
      m.quad(f(l, y, d), f(r, y, d), f(r, h, d), f(l, h, d));

    // Entrance on the court side. Keep the porch and risers inside the
    // long north recess, away from the traffic lanes at the SE corner.
    function porch(f: Face, l: number, r: number) {
      const c = (l + r) / 2, w = r - l;
      fit(f, glass, [c, 1.333, -.623], [w + .01, 2.345, .086]);
      fit(f, lit, [c, 2.319, -.559], [w - .18, .289, .048]);
      for (const sign of [-1, 1]) {
        fit(f, concrete, [c + sign * (w / 2 + .138), 1.32, -.228], [.319, 2.343, .917]);
        fit(f, zinc, [c + sign * .902, 1.165, -.531], [.064, 2.025, .155]);
        fit(f, zinc, [c + sign * .456, .276, -.537], [.85, .235, .106]);
        const grip = c + sign * .124;
        for (const y of [1.093, 1.497]) fit(f, zinc, [grip, y, -.517], [.039, .04, .171]);
        fit(f, white, [grip, 1.295, -.448], [.036, .447, .039]);
      }
      fit(f, zinc, [c, 1.165, -.539], [.054, 2.031, .127]);
      fit(f, zinc, [c, 2.162, -.532], [w, .071, .163]);
      fit(f, concrete, [c, 2.583, .531], [w + 1.25, .214, 2.511]);
      fit(f, plaster, [c, 2.596, 1.801], [w + 1.27, .316, .124]);
      fit(f, lit, [c, 2.475, .69], [1.145, .065, .227]);
      for (let k = 0; k < 3; k++) {
        const h = base - .014 - .168 * k, foot = -.52 - k * .01;
        fit(f, concrete, [c, (h + foot) / 2, .212 + k * .361], [w + .88 + k * .173, h - foot, .477]);
      }
      const rail = c - w / 2 - .298;
      zinc.strut(f(rail, base - .124, .292), f(rail, base + .859, .292), .052, 6);
      zinc.strut(f(rail, base - .44, 1.054), f(rail, base + .522, 1.054), .052, 6);
      zinc.strut(f(rail, base + .959, .066), f(rail, base + .409, 1.309), .065, 6);
    }

    // Shallow paired covers sit just below the sliding windows. Their
    // backs are open against the masonry, not on a shared floating plane.
    function condenser(f: Face, x: number, y: number, warm: boolean) {
      const l = x - .49, r = x + .49, a = y + .117, b = y + .729, d = .454;
      const grille = warm ? straw : silver;
      strip(grille, f, l, r, a, b, d);
      grille.quad(f(l, a, -.03), f(l, a, d), f(l, b, d), f(l, b, -.03));
      grille.quad(f(r, a, d), f(r, a, -.03), f(r, b, -.03), f(r, b, d));
      zinc.quad(f(l, b, d), f(r, b, d), f(r, b, -.03), f(l, b, -.03));
      concrete.quad(f(l, a, -.03), f(r, a, -.03), f(r, a, d), f(l, a, d));
    }

    function rack(f: Face, x: number, y: number, width: number, cloth: boolean) {
      const a = x - width / 2, b = x + width / 2;
      for (const u of [a, b]) zinc.strut(f(u, y, -.19), f(u, y + .125, 1.141), .035);
      zinc.strut(f(a - .12, y + .108, .947), f(b + .12, y + .108, .947), .037);
      if (!cloth) return;
      for (const sign of [-1, 1]) {
        const u = x + sign * .364;
        const m = sign < 0 ? white : plaster;
        m.quad(f(u - .272, y + .107, .951), f(u - .225, y - .672, 1.171),
          f(u + .316, y - .698, 1.115), f(u + .269, y + .106, .951));
      }
    }

    function windows(f: Face, l: number, r: number, kind: Stack[2], key: number) {
      const balcony = kind === 'balcony', small = kind === 'vent', door = kind === 'entry';
      const recess = balcony ? -.165 : small ? -.243 : -.132;
      const w = r - l, cells = balcony ? 4 : small ? 1 : 2, mid = (l + r) / 2;
      const lower = door ? 2.67 : base;
      if (door) porch(f, l, r);
      for (const x of [l, r]) {
        const a = x === l ? 0 : recess, b = x === l ? recess : 0;
        concrete.quad(f(x, lower, a), f(x, lower, b), f(x, eaves, b), f(x, eaves, a));
      }
      // Continuous sash sections are concealed behind each solid apron.
      for (let i = 1; i < cells; i++) {
        const x = l + w * i / cells;
        zinc.strut(f(x, lower, recess + .009), f(x, eaves, recess + .009), .049);
      }
      let last = lower;
      for (let n = door ? 1 : 0; n < floors; n++) {
        const y = n * pitch, sill = y + (balcony ? .886 : small ? 1.142 : .941);
        const top = y + (balcony ? 2.56 : 2.367);
        const wave = Math.sin(118.742 * key + 19.39 * n + 9.82) * 13903.743;
        const p = wave - Math.floor(wave);
        const pane = p < (small ? .068 : .177) ? lit : p < (balcony ? .612 : .363) ? blue : glass;
        strip(balcony ? white : plaster, f, l, r, last, sill);
        white.quad(f(l, sill), f(r, sill), f(r, sill, recess), f(l, sill, recess));
        concrete.quad(f(l, top, recess), f(r, top, recess), f(r, top), f(l, top));
        pane.quad(f(r, sill, recess), f(r, top, recess), f(l, top, recess), f(l, sill, recess),
          key * 7, 72 + n, key * 7 + cells, 73 + n);
        if (balcony) {
          strip(zinc, f, l, r, top - .382, top - .326, recess + .019);
          const drying = (p * 17.16 + .307 * n + key * .645) % 1;
          if (n && drying < .342) rack(f, mid, y + 2.066, w * .739, drying < .114);
        }
        const fitted = (p * 7.13 + .342 * n + key * .09) % 1;
        if (!small && !door && n && fitted > (balcony ? .515 : .357)) {
          condenser(f, mid + (key % 2 ? -.5 : .5) * (w - 1.03), y, balcony);
        }
        last = top;
      }
      strip(balcony ? white : plaster, f, l, r, last, eaves);
    }

    function facade() {
      g.extrude({ points: plan }, -.547, base + .547, concrete.material);
      // Back the openings behind the doorway. The distant mesh drops
      // the narrow jambs, so sky must not show between adjacent rooms.
      const closed = [plan[plan.length - 1], ...plan, plan[0]];
      const backing = plan.map((_, i) => offsetPoint(closed, i + 1, -.76));
      g.extrude({ points: backing }, base - .03, eaves - base + .06, concrete.material);
      for (let i = 0; i < plan.length; i++) {
        const f = face(i), span = length(plan[i], plan[(i + 1) % plan.length]);
        let start = -span / 2;
        for (const [j, [a, b, use]] of stacks[i].entries()) {
          const l = (a - .5) * span, r = (b - .5) * span;
          strip(plaster, f, start, l, base, eaves);
          windows(f, l, r, use, i * 11 + j + 419);
          start = r;
        }
        strip(plaster, f, start, span / 2, base, eaves);
      }
      // Downpipes flank the enclosed balcony pairs.
      for (const [i, loc] of [[3, .533], [6, .495], [9, .5], [11, .405], [13, .495],
        [16, .596], [17, .497], [20, .489], [23, .501], [25, .654]]) {
        const f = face(i), x = (loc - .5) * length(plan[i], plan[(i + 1) % plan.length]);
        white.strut(f(x, -.16, .031), f(x, roof, .031), .106, 6);
      }
    }

    // Dark flat roof and pale return walls. The small stair head is
    // north of centre, as seen on the other towers of this estate.
    // https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214180/439106
    function roofDeck() {
      g.extrude({ points: plan }, eaves, roof - eaves, concrete.material);
      const ring = [plan[plan.length - 1], ...plan, plan[0]];
      const vertex = (i: number, y: number, d: number): Vec3 => {
        const [x, z] = offsetPoint(ring, i % plan.length + 1, d);
        return [x, y, z];
      };
      for (let i = 0; i < plan.length; i++) {
        const j = i + 1, a = vertex(i, roof + .751, 0), b = vertex(j, roof + .751, 0);
        const c = vertex(j, roof + .751, -.223), d = vertex(i, roof + .751, -.223);
        plaster.quad(vertex(i, roof, 0), vertex(j, roof, 0), b, a);
        concrete.quad(vertex(j, roof, -.223), vertex(i, roof, -.223), d, c);
        white.quad(a, b, c, d);
        white.strut(a, b, .307, 4, .118);
      }
      const f = face(25);
      fit(f, white, [-6.967, roof + 1.308, -4.154], [3.884, 2.702, 6.468]);
      fit(f, concrete, [-6.967, roof + 2.675, -4.154], [4.244, .199, 6.847]);
      fit(f, silver, [-7.867, roof + 1.376, -.899], [1.482, 1.266, .129]);
      fit(f, zinc, [-6.056, roof + 1.083, -.875], [1.177, 2.181, .157]);
      for (const x of [-12.793, -11.392, 2.685, 3.976]) {
        fit(f, concrete, [x, roof + .317, -4.603], [.856, .669, 1.016]);
        fit(f, silver, [x, roof + .803, -4.603], [.692, .379, .83]);
        fit(f, white, [x, roof + 1.036, -4.603], [.973, .154, 1.113]);
      }
    }
    facade();
    roofDeck();
    for (const m of [plaster, white, concrete, zinc, silver, straw, glass, blue, lit]) m.flush();
    return group();
  },
};
