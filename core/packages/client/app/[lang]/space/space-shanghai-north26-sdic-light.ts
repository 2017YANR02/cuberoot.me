import type { block } from './space-shanghai-block';
import { front, length, type Face, type Plan } from './space-shanghai-block';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';

// Only for the missing 12 m lots in north26-shells. Match the front
// trusses and recessed light channels of sdic() and waterfront() in
// design/space/scripts/hongkou_towers.py. bankN09 and bankN10 supply the
// outer folds, shoulders, dark bays and additional office lighting.
// These rows record occupied cells in the original GLB, starting at the
// first office floor. Four approximate sill heights, 1–4 for muted light
// and a–d for warm light. A dot leaves the existing opening unobstructed.
const towerBays: Record<number, string[]> = {
  0: [
    '......222......', '............1..', '..........2233.', '222244444......',
    '.44.433......2.', '..........333..', '........33.....', '333332.2.333...',
    '......3...11...', '..333..........', '..11.1133......', '...............',
    '.......22222...', '...............', '...............', '4.......22222..',
    '22.22..........', '333............', '...............', '11.............',
    '.........2222..', '...............', '..33......2221.', '...............',
    '2.4...33.1.....', '..4.4..........', '...............', '.......4444.311',
    '...............', '...............', '...............', '......222..2...',
  ],
  1: [
    '...4.3.3...422..', '................', '..1112..2..333..', '............4...',
    '11..1...........', '3333............', '................', '332.............',
    '...........44444', '11.....44......2', '................', '................',
    '.............333', '...............2', '....2222........', '............3333',
    '..............22', '................', '................', '.............2.2',
    '................', '................', '4.............33', '................',
    '................', '...33..22444....', '................', '22.....43333....',
    '...3..33........', '......3.3.33333.', '223......3..2.2.', '1...............',
  ],
  2: [
    '..............333322...33...44', '..............................',
    '3..3....444...2222............', '.....22222....................',
    '.....13.3.......22.2222.......', '..............................',
    '................22.2.22.....22', '.........................2....',
    '...................44.........', '..3.22........................',
    '............................33', '..............................',
    '.....3111.1..............22...', '..............44..............',
    '........3333..................', '..............................',
    '..........1.......33..........', '.......3331...................',
    '...333........................', '............................4.',
    '..............................', '..............................',
    '....................22222.....', '..............................',
    '.........3.333................', '............222.22............',
    '..............................', '...........................333',
    '..............................', '.....................33.......',
    '....3333.........1122..33.....', '..................1.........33',
  ],
  8: [
    '33.33..................2....', '............................',
    '..............3333344.4.....', '.11.2........3..............',
    '............................', '.....4.4.............33.....',
    '......3................33...', '.............3.......33333..',
    '............................', '...222......................',
    '33333.......................', '............................',
    '.....33.......22............', '11.2........................',
    '...22..333333...............', '....222.............4443....',
    '............................', '22.............3.......111..',
    '....................222.....', '....2.......................',
    '............................', '..................333.....22',
    '...........22.3.3...........', '............................',
    '........22..................', '............................',
    '............................', '..333..44.......22233.......',
    '3......44444............22..', '............................',
    '............................', '............................',
  ],
};

const terraceBays: Record<number, string[]> = {
  1: [
    '...c.cccbbb.', '...dddd.....', '..22.....ccc', '2....bbb....',
    '............', '......1.....', '.....3.333..', '....333.....',
    '22....dd....', '...c........', '2222........',
  ],
  2: [
    '.........a..........a.aaa...d2..bb...4', '......................................',
    '.......33..1.11111...........aaabb.bb.', '......................................',
    '...d......3.33c......aaa.......a....11', '......................................',
    'cdd.dd.....44...........bbbb..........', '..aaa......d...33c22222a......1.c.cccc',
    '......................................', 'cccaaa.......44...ccc......bb.........',
    '.22.................b..........333.222',
  ],
  3: [
    '.bb.bddd....', 'bbbbb...3..d', '.....bbbaaaa', '............',
    '3.........cc', '1111.......c', '.......aa.aa', '....1111....',
    'aa..........', '....cc....4.', '............',
  ],
  5: [
    '..............', '333....cc.....', 'd2222.......dd', 'bbcc..........',
    '.....bb.b.....', '.....1........', '...333........', '.....cccc2211b',
    '.....c.c......', '.11.cccc442cc.', '...........bbb',
  ],
  11: [
    '....22222.11b', 'c.3..3.....bb', '..3..........', '.............',
    '..3333.2...b.', 'aaa..c....a..', '.........c..c', '.......4411..',
    '.3....11322dd', '4444.....aa34', '...d.44..1cc.',
  ],
};

type Site = ReturnType<typeof block>;

function edge(plan: Plan, i: number) {
  const a = plan[i], b = plan[(i + 1) % plan.length];
  const w = length(a, b), f = front(b, a);
  const at: Face = (u, y, d) => f(u - w / 2, y, d);
  return { at, w };
}

function pane(m: Members, at: Face, l: number, r: number, b: number, t: number, d: number) {
  m.quad(at(l, b, d), at(r, b, d), at(r, t, d), at(l, t, d));
}

function offices(at: Face, w: number, base: number, pitch: number, d: number,
  rows: string[], muted: Members, warm = muted) {
  const unit = w / rows[0].length;
  rows.forEach((line, level) => {
    const y = base + level * pitch;
    for (let j = 0; j < line.length; j++) {
      const key = line[j];
      if (key === '.') continue;
      const hot = key >= 'a';
      const cut = .28 + .097 * (hot ? 'abcd' : '1234').indexOf(key);
      pane(hot ? warm : muted, at, j * unit + .11, (j + 1) * unit - .085,
        y + pitch * cut, y + pitch * .906, d);
    }
  });
}

function lobby(at: Face, w: number, h: number, steel: Members, lit: Members, glass = lit) {
  const count = Math.max(1, Math.round(w / 4.85)), unit = w / count;
  // At bankN09/10 the old 47 mm spacing against Footprints is below
  // one depth step. Keep the lights inside the 238 mm piers and fold the
  // edges back to the original mullion instead of covering its trim.
  const d = .225;
  for (let j = 0; j < count; j++) {
    const u = j * unit, middle = u + .54 * unit;
    const a = u + .0015, b = u + .3165;
    pane(steel, at, a, b, .1, h, .238);
    steel.quad(at(a, .1), at(a, .1, .238), at(a, h, .238), at(a, h));
    steel.quad(at(b, .1, .238), at(b, .1), at(b, h), at(b, h, .238));
    const l = middle - .065, r = middle + .065, top = h - .9;
    pane(glass, at, u + .42, l, 1, top, d);
    pane(glass, at, r, u + unit - .22, 1, top, d);
    pane(steel, at, l, r, 1, top, .068);
    steel.quad(at(l, 1, d), at(l, 1, .068), at(l, top, .068), at(l, top, d));
    steel.quad(at(r, 1, .068), at(r, 1, d), at(r, top, d), at(r, top, .068));
  }
  solid(steel, at, [w / 2, .38, .09], [w, .75, .2]);
  solid(steel, at, [w / 2, h - .38, .22], [w, .72, .48]);
  pane(lit, at, 0, w, h - .565, h - .415, .47);
}

function tower(site: Site, steel: Members) {
  const plan = site.outline(499430059);
  const chord = new Members(site.g, site.finish('Amber trusses', 0xf3ca85, .09, .36, 3.136));
  const white = new Members(site.g, site.finish('Spine cores', 0xf3dca6, .09, .36, 4.76));
  const soft = new Members(site.g, site.finish('Transoms and offices', 0xe0cfbb, .14, .38, .474));
  const sill = 9.6, parapet = 187.52, top = 188, pitch = (parapet - sill) / 32, span = 4 * pitch;
  for (let i = 0; i < plan.length; i++) {
    const { at, w } = edge(plan, i);
    if (towerBays[i]) offices(at, w, sill, pitch, i < 2 ? .294 : .21, towerBays[i], soft);
    if (i >= 2) {
      solid(steel, at, [w / 2, top - .62, .11], [w, 1.24, .31]);
      continue;
    }
    lobby(at, w, sill, steel, soft);
    const count = towerBays[i][0].length;
    for (let j = 0; j < count; j++) {
      const u = w * j / count;
      pane(steel, at, u, u + .105, sill, parapet, .107);
    }
    const outer = i ? w - .345 : .345, inner = i ? .44 * w : .56 * w;
    const left = Math.min(inner, outer), right = Math.max(inner, outer);
    const a = i ? 0 : inner, b = i ? inner : w;
    for (let j = 0; j < 8; j++) {
      const z = parapet - j * span;
      const [s, t] = j % 2 ? [inner, outer] : [outer, inner];
      const size = Math.hypot(t - s, span), c = (t - s) / size, v = -span / size;
      const axis: Face = (x, y, d) => at((s + t) / 2 + c * x - v * y, z - span / 2 + v * x + c * y, d);
      solid(steel, axis, [0, 0, .199], [size, 1.79, .48]);
      pane(chord, axis, -size / 2, size / 2, -.5025, .5025, .46);
      pane(white, at, s - .508, s + .508, z - 1.27, Math.min(top, z + 1.33), .722);
      pane(soft, at, a, b, z - .565, z - .003, .529);
      for (let p = 1; p <= 4; p++) {
        const h = z - p * pitch + .43, half = p < 4 ? .199 : .274;
        pane(soft, at, left, right, h - half, h + half, .386);
        if (p === 4) continue;
        pane(soft, at, a, b, h - .305, h + .305, .496);
        if ((j + p + i) % 3 !== 1) {
          const slot = (7 * j + 3 * i + 2 * p) % 4, count = (j + p) % 2 ? 2 : 1;
          const unit = (b - a) / 6;
          pane(soft, at, a + slot * unit + .18, a + (slot + count) * unit - .12, h + 1.23, h + 3.98, .509);
        }
      }
    }
    for (const x of [outer, inner]) {
      const half = x === outer ? .235 : .16;
      solid(steel, at, [x, (sill + top) / 2, .2825], [1.692, top - sill, .693]);
      pane(chord, at, x - .5305, x + .5305, sill, top, .672);
      pane(white, at, x - half, x + half, sill, top, .691);
      pane(white, at, x - .575, x + .575, top - 1.13, top, .739);
    }
    solid(steel, at, [w / 2, top - .31, .12], [w, .62, .38]);
    pane(soft, at, left, right, top - .35, top - .03, .352);
    const tip = i ? .37 : w - .37;
    pane(white, at, tip - .3275, tip + .3275, top - .81, top, .393);
  }
  for (const m of [chord, white, soft]) m.flush();
}

function terraces(site: Site, steel: Members) {
  const original = site.outline(1322937148);
  const plan = [original[0], ...original.slice(1).reverse()];
  const warm = new Members(site.g, site.finish('Warm fins', 0xf3cb93, .09, .36, 1.3104));
  const dim = new Members(site.g, site.finish('Balcony lights', 0xf3d2a2, .09, .36, .5712));
  const base = 5.65, roof = 56, pitch = (roof - 2.3 - base) / 11;
  for (let i = 0; i < plan.length; i++) {
    const { at, w } = edge(plan, i);
    if (terraceBays[i]) {
      // Like the lobby lights, keep these within the projecting caps of
      // bankN10, away from the lower 12 m of the procedural facade.
      offices(at, w, base, pitch, .21, terraceBays[i], dim, warm);
      const n = terraceBays[i][0].length;
      for (let j = 0; j < n; j++) {
        const u = j * w / n;
        if (j % 5) pane(steel, at, u, u + .148, base, roof, .107);
        else solid(steel, at, [u + .249, (base + roof - 1.81) / 2, .318], [.449, roof - 1.81 - base, .672]);
      }
    }
    if (i <= 4) lobby(at, w, base, steel, warm, dim);
    // The outer reflector and sill already turn all twelve corners.
    // Complete only the channel between them and the roof wash.
    for (let j = 1; j <= 11; j++) {
      const y = base + j * pitch;
      pane(steel, at, 0, w, y - .518, y + .332, .46);
      pane(w > 16 && j % 3 ? warm : dim, at, 0, w, y - .19, y + .28, .495);
    }
    pane(steel, at, 0, w, roof - 1.6865, roof - .0035, .591);
    pane(dim, at, 0, w, roof - .6485, roof - .0275, .618);
  }
  warm.flush();
  dim.flush();
}

export function sdicShellLight(site: Site, id: string, steel?: Members) {
  if (id !== 'way/499430059' && id !== 'way/1322937148') return;
  const metal = steel ?? new Members(site.g, site.finish('Light supports', 0x676f74, .53, .34));
  if (id === 'way/499430059') tower(site, metal);
  else terraces(site, metal);
  if (!steel) metal.flush();
}
