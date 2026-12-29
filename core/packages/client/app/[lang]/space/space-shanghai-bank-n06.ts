import { between, block, front, length, offsetPoint, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Shanghai Ruifeng International Building, 248 Yangshupu Road.
// https://www.openstreetmap.org/way/307911305
// https://www.fanghuitong.net/loupan/1467.html (aerials 0459 and 0519, facade 0510, dusk 0522)
// The photographs show an undulating retail base, a much straighter office
// face with fine white lines at each slab, amber returns and a roof grille.
// Keep hongkou_towers.ruifeng's approximation of the upper arc, blue trims
// and 99.6 m datum. The folds, blind drops and night occupancy are estimated.
// Levels 1–6 and 8–28 follow the report cited in references/hongkou-river.md.
const way = 307911305;
const podium = 23.8, service = 27.4, crown = 96.07;

// The nine river-facing chords read from 27 towards 18, bottom floor first.
// Leave every existing illuminated bay in authored/hongkou/ruifeng alone.
// Adjacent tenants share light across floors. g = gold, c = cream, s = silver.
const offices = [
  '...s sss ... ..ggg gg.gg g.... ..ccc cc..... gg...',
  '.... ... ... .gggg g.... ccc.. ...cc .c..sss .....',
  '.... ccc ... ..... ..ss. s...s .sss. ....... .gggg',
  '.sss ... ... ...gg g.... ..... sssss .cc.... .....',
  '.... ... .gg gg.gg ggg.. ...cc c.... cccccc. ..ss.',
  '.... ... ... .ggg. ..gg. ...c. ccccc ..ccc.. .....',
  'ggg. ..g gg. ....s ss..s s.ss. ..... ....ggg .....',
  '..gg gg. ... .ss.. .sss. ..sss ..... .gggg.. .....',
  '.... ... ccc cc.cc cc..g gg... gggg. ....sss .....',
  '..ss ... ccc c..cc cc..g gg... ggg.. ....... .....',
  '.... ... ... ssss. ..ccc cg... ...cc cc...cc cc...',
  '.... .cc c.. ..... ..... cccc. ..... .....c. c....',
  '.... .gg ggg gggg. .sss. ..sss s.... gg..... gggg.',
  '..c. ... .gg .gg.. ..... ..sss .cccc .ccccc. .....',
  '.... ... ... ..... ....c c...c ccc.. .cccc.g gg...',
  '..cc ... ... ...gg ggggg ..ccc ggg.. ...ss.. .....',
  '...c ccc ... .gggg ..ggg ..... ..... ssss..s s....',
  'ccc. .gg gg. .sss. ..... ..... ss... ssss..g gg...',
  '.... ... ggg ggg.. .ccc. ..... .sssg g...... .....',
  '.... ... .gg gg..c cc... .gggg ....g ggggg.. sssss',
  '.... sss s.. .ssss ss..c cccc. ..... ....ccc c....',
].map(row => row.split(' '));
const shops = [
  '.... ggg ... ..c. ccc. ..... ..... gg..... cc..',
  '.... ... ggg .g.. ..cc ccc.. ..... .....c. ccc.',
  's... ... ... .sss .... ggggg ggg.. ......g ggg.',
  '.... cc. .cc c... ..gg ..... ..... .s..... ....',
  '..cc ccc ... ..ss .... ..... ..... gg..... gg..',
].map(row => row.split(' '));

export const bankN06: ShanghaiSite = {
  key: 'bankN06',
  ways: [],
  requires: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Ruifeng river suites', [1157.8, 64.4985], lots, material);
    const ring = outline(way), path = ring.slice(18, 28);
    if (ring.length !== 36 || Math.abs(length(path[1], path[2]) - 12.12) > .01) {
      throw new Error('Check the south chords of Ruifeng way/307911305');
    }

    const shade = new Members(g, finish('blue graphite returns', 0x253642, .42, .32));
    const metal = new Members(g, finish('extruded aluminium', 0x9ba6aa, .52, .33));
    const bronze = new Members(g, finish('bronze screens', 0x675947, .41, .38));
    const white = new Members(g, finish('frosted slab lens', 0xf7f1dc, .1, .38, 1.32));
    const amber = new Members(g, finish('west return lamps', 0xffc783, .1, .38, 1.13));
    // Lower day albedo behind tinted glass. Leave the luminous flux to the city night rig.
    const cream = new Members(g, finish('warm white suites', 0x9c907b, .17, .28, 2.17));
    const gold = new Members(g, finish('shaded suites', 0x967a55, .16, .28, 1.69));
    const silver = new Members(g, finish('daylight suites', 0x7f919c, .2, .26, 1.11));
    const blue = new Members(g, finish('crown reflected blue', 0x729edd, .12, .41, .32));

    // Mitre each fold through all nine chords. The two returns penetrate
    // the original opaque wall. Leave its even-floor light rails exposed.
    function fold(lo: number, hi: number, depth: number, skin: Members, warmEnds = false, contour = path) {
      const row = (d: number, y: number): Vec3[] => contour.map((_, i) => {
        const [x, z] = offsetPoint(contour, i, -d);
        return [x, y, z];
      });
      const a = row(-.024, lo), b = row(depth, lo + .014);
      const c = row(depth, hi), d = row(-.024, hi);
      const end = contour.length - 1;
      for (let i = 0; i < end; i++) {
        const face = warmEnds && (i === 0 || i >= 6) ? amber : skin;
        shade.quad(a[i], b[i], b[i + 1], a[i + 1]);
        face.quad(b[i], c[i], c[i + 1], b[i + 1]);
        metal.quad(c[i], d[i], d[i + 1], c[i + 1]);
      }
      shade.quad(a[0], d[0], c[0], b[0]);
      shade.quad(a[end], b[end], c[end], d[end]);
    }

    // Split the folded mullions at each slab. Leave the dark glass
    // in place between occupied suites and around the brighter fanlights.
    function fin(f: Face, x: number, lo: number, hi: number, w: number, depth: number, cap: Members,
      ends: 'slabs' | 'head' | 'both' = 'both') {
      const a = x + w * .21, b = x + w * .79;
      shade.quad(f(x, lo, -.018), f(a, lo, depth), f(a, hi, depth), f(x, hi, -.018));
      cap.quad(f(a, lo, depth), f(b, lo, depth), f(b, hi, depth), f(a, hi, depth));
      shade.quad(f(b, lo, depth), f(x + w, lo, -.018), f(x + w, hi, -.018), f(b, hi, depth));
      if (ends !== 'slabs') {
        shade.quad(f(x, hi, -.018), f(a, hi, depth), f(b, hi, depth), f(x + w, hi, -.018));
      }
      if (ends === 'both') {
        shade.quad(f(x, lo, -.018), f(x + w, lo, -.018), f(b, lo, depth), f(a, lo, depth));
      }
    }

    // Shallow closed reveals project from the authored glazing. Each
    // ceiling light, blind and vision pane occupies its own vertical zone.
    function suite(f: Face, l: number, r: number, lo: number, hi: number, lamp: string, blind: number) {
      const light = lamp === 'g' ? gold : lamp === 'c' ? cream : silver;
      const d = .269, head = hi - .227, transom = lo + blind;
      const sill = lamp === 'g' ? lo : transom;
      const a = f(l, sill, d), b = f(r, sill, d), c = f(r, hi, d), e = f(l, hi, d);
      const u = f(l, sill, -.019), v = f(r, sill, -.019), w = f(r, hi, -.019), x = f(l, hi, -.019);
      shade.quad(u, v, b, a);
      shade.quad(e, c, w, x);
      shade.quad(u, a, e, x);
      shade.quad(b, v, w, c);
      const ll = f(l, transom, d), lr = f(r, transom, d);
      const hl = f(l, head, d), hr = f(r, head, d);
      if (lamp === 'g') bronze.quad(a, b, lr, ll);
      light.quad(ll, lr, hr, hl);
      (lamp === 'g' ? amber : lamp === 'c' ? white : cream).quad(hl, hr, c, e);
    }

    const pitch = (crown - service) / offices.length, retail = (podium - 5.1) / shops.length;
    for (let k = 0; k < offices.length; k++) {
      const y = service + k * pitch;
      fold(y - .149, y + .044, .511, shade);
      fold(y + .827, y + .947, .524, metal);
      if (k % 2 === 1) fold(y + .382, y + .779, .479, white, true);
    }
    // Pass between the silver rails of ruifengEastPodium, continuing
    // past the main tower to the last return of the west wing.
    const wing = ring.slice(18, 36);
    for (let k = 0; k < shops.length; k++) {
      const y = 5.1 + k * retail;
      fold(y + .259, y + .578, .501, k === 0 || k === 3 ? cream : silver, false, wing);
    }
    // The two blue lamps in the original roof enclose a 2.28 m void.
    // Keep their gaps and the top line clear of the recessed plant grille.
    // Set both back pans in from the ends of their louvres. The cuts
    // would otherwise expose coincident end plates at the two returns.
    const back = path.slice(), end = path.length - 1;
    back[0] = between(path[0], path[1], .01);
    back[end] = between(path[end], path[end - 1], .01);
    fold(crown + .755, crown + 2.822, .153, blue, false, back);
    for (let j = 0; j < 3; j++) fold(crown + .923 + .852 * j, crown + 1.024 + .852 * j, .387, shade);
    fold(podium + .12, service - .253, .167, shade, false, back);
    for (let j = 0; j < 6; j++) fold(podium + .276 + .512 * j, podium + .382 + .512 * j, .424, metal);

    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1], f = front(a, b), w = length(a, b);
      const section = path.length - 2 - i;
      for (const floors of [offices, shops]) {
        const tower = floors === offices;
        const count = Math.round(w / (tower ? 1.662 : 1.85)), step = w / count;
        const level = tower ? service : 5.1, h = tower ? pitch : retail;
        for (let k = 0; k < floors.length; k++) {
          const row = floors[k][section];
          if (row.length !== count) throw new Error('Recheck the Ruifeng curtain wall pitch');
          const y = level + k * h;
          const lo = y + (tower ? .931 : .870);
          const last = k === floors.length - 1;
          const head = tower ? (last ? .69 : .131) : (last ? .846 : .094);
          const hi = y + h - head;
          for (let j = 0; j < count; j++) {
            const x = j * step - w / 2, wide = tower && j === 0;
            const width = wide ? .223 : tower ? .121 : .093;
            fin(f, x + .007, lo, hi, width, tower ? .435 : .414, wide ? metal : shade,
              tower ? (last ? 'head' : 'slabs') : 'both');
            if (row[j] === '.') continue;
            const drop = .115 + ((k * 3 + i + Math.floor(j / 2)) % 5) * .113;
            suite(f, x + width + .022, x + step - .032, lo + .036, hi - .045, row[j], drop);
          }
        }
      }
      const n = offices[0][section].length;
      for (let j = 0; j < n; j++) {
        const x = j * w / n - w / 2 + .019;
        fin(f, x, podium + .099, service - .235, .198, .468, metal);
        fin(f, x, crown + .733, crown + 2.852, .185, .409, metal);
        fin(f, x + .5 * w / n, crown + .753, crown + 2.843, .11, .367, shade);
      }
    }
    for (const batch of [shade, metal, bronze, white, amber, cream, gold, silver, blue]) batch.flush();
    return group();
  },
};
