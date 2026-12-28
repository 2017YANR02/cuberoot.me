import { length, localFace, type block, type Plan } from './space-shanghai-block';
import { Members } from './space-shanghai-tower-members';

// Authored HK river-158, bronze-bays and lobby, from hongkou_towers.amber.
// Each string follows one directed survey edge. Slashes separate storeys
// from low to high. A dot is an empty bay, with trailing dots omitted.
// Warm, amber, late, blind and reveal follow the original pane materials.
// Capitals mark their 371 lit clerestories. Sills and heads below use mean
// heights per finish. Do not put random occupants behind the added suites
// in bankN02, which were explicitly fitted into the empty bays.
const bays = [
  [16, 'walla', '/.......rrrrrrrrr/A.............rr/.......LlL.ll/.a..........rrrr/AAAA......aA..aw///.............a/.rwwWWW/bbb.b........WL/..WwbbWwW/.........b.....W/aa...wWA.....wWW/.wWWw......A.A//LL..WWW.WWW.Ll/...llaAAAA.wWw/raAArrrrr......a///......wwW.rraa//WwAAAAa..AAbbWWw/...............L/...l..AAAA/W..rr.A...ALWwWW'],
  [2, 'r', '///AA/////////.r/////.A/r///rr//.l///a'],
  [4, 'a', '////a/Ww.A//////.Wr///..WW//a..b/////rr.A//lL.L/rr.a/Aa/A'],
  [2, 'a', 'aA//l//Aa/LL/AA////LL//A////bb/Ab////////rr/'],
  [14, 'warr', '..wW/..WWwww/AA.aLlL....WwW/wLLLLa.aaA.www/.....bb/.Wl/aA.A.Aaa.babbb//bb..b.AAaaabbL/WWAA.A.aA/AAA.rrr/AAaAa.wwWwwrWb/.AA.aAAAaAWbrr/a.bbbb/brr....bbbAA//AAAabbbbb.a/wWWw..AAaA//.A...b.bbwwLlL/wW.WW.bb.b.rl/....bbwbrra//....w..A.WW.Ww/......rrrrw.w/bbbba.AA.A/..LWWw....WW'],
  [2, 'a', '/.w/.W/aA//.w///b/.a/Ll//ww//////aA/W//////AA/'],
  [6, 'wl', '...rr/wWWW/...wW///WWA.aA/Wbbb///L///WwWwbb//aAL.Aa//Aa/aa.wWL/.A/AA...A//bbbbbA//...aA/b.b//..rrrr'],
  [10, 'alr', '//.......a///.W/A...WWWwaA//..LLLL.AAA/wW.ww/wwww.rrrrL/a........W/WWW..r...A/lLLL/..A.A///....WW//AA...A.AA////A...aa..bb///A......bbb'],
  [5, 'bb', '/.LlL/Lb.bb/...W/LW.WW/..LLa//////bb//////rraaA/W///b/////wW'],
  [5, 'w', '.lLaA/A..aA///.aAA/....b///...aa/////aaAAa////....b//W..aA/.WwW/..aa//wWlLA/.AA/..r/'],
  [5, 'ra', '.aAbb/..AA///.b.br//.L.Ll///wW/////Aa..r///A//.AAaA/.llLL/Www.b///AAAa//'],
  [5, 'b', '//.aA.A/.WW//////W..wW///...ll/.W/Ll/////AAAAA/ba////....b/.ll.L/'],
  [3, 'l', '/bbb/ww/WWW/b.r/lLL///rrr/LL/Lwr/bbr/LLL//////////////WW'],
  [7, 'al', 'aab/..aAAaw/....LlL/lL//.wWwwWA/......l///ww.WWWW/...Ww/AAaAaW/AaAALLa/aA/bA//WWrrr.r//AWWbb/b.bbbwW/..wW/WwWlrrr///AabbAaA/Lll/AA'],
  [4, 'l', '////.A////rrrr///W/bb/.r.r/Aa.r///..LL////WWW//AArr//AA/'],
  [4, 'l', '.wW/LLlL//aA/.LLL/AA/WWW////.bb/aaA//b..W/.AAa//r////A//////w.wW'],
  [4, 'b', '//AA//////WW////////////Www/////.Ww/'],
] as const;

const heights: Record<string, [number, number]> = {
  w: [1.77,3.94], a: [1.82,3.91], l: [1.87,3.94], b: [1.8,3.92], r: [1.78,3.9],
};

export function amberShellLight(site: ReturnType<typeof block>, original: Plan, steel: Members) {
  const ring = [original[0], ...original.slice(1).reverse()];
  const { g, finish } = site;
  const amber = new Members(g, finish('Bronze grille', 0xf3b16a, .09, .36, .62048));
  const warm = new Members(g, finish('Warm suites', 0xf3d6a6, .09, .36, .37744));
  const shade = new Members(g, finish('Drawn blinds', 0xa89075, .09, .36, .35));
  const fin = new Members(g, finish('Warm fin', 0xf3cb93, .09, .36, 1.3104));
  const edge = new Members(g, finish('Corner light', 0xf3ae69, .09, .36, 2.016));
  const bronze = new Members(g, finish('Bronze returns', 0x7d674d, .44, .33));
  const light = (mark: string) => mark === 'w' ? warm : mark === 'a' || mark === 'l' ? amber : shade;

  for (let side = 0; side < bays.length; side++) {
    const a = ring[side], b = ring[(side+1)%ring.length], w = length(a,b);
    const f = localFace(a[0], a[1], Math.atan2(b[1]-a[1], b[0]-a[0]));
    const [count, ground, pattern] = bays[side];
    const span = w/count, shop = w/ground.length;
    function face(m: Members, l: number, r: number, lo: number, hi: number, d: number) {
      m.quad(f(l,lo,d), f(r,lo,d), f(r,hi,d), f(l,hi,d));
    }
    function rail(m: Members, y: number, h: number, d: number) {
      const lo = y-h/2, hi = y+h/2;
      face(m, 0, w, lo, hi, d);
      bronze.quad(f(0,lo), f(w,lo), f(w,lo,d), f(0,lo,d));
      bronze.quad(f(0,hi,d), f(w,hi,d), f(w,hi), f(0,hi));
    }
    function post(m: Members, u: number, width: number, top: number, d: number) {
      const l = u-width/2, r = u+width/2;
      face(m, l, r, 7.4, top, d);
      bronze.quad(f(l,7.4), f(l,7.4,d), f(l,top,d), f(l,top));
      bronze.quad(f(r,7.4,d), f(r,7.4), f(r,top), f(r,top,d));
    }

    // Keep the real channels behind the independently streamed shop
    // doors and the east quay returns. Only the 12 m plinth stays generic.
    for (let i=0; i<ground.length; i++) {
      const s = i*shop;
      face(steel, s+.0015, s+.3165, .1, 7.4, .238);
      face(light(ground[i]), s+.42, s+shop-.22, 1, 6.5, .047);
      face(bronze, s+.54*shop-.065, s+.54*shop+.065, 1, 6.5, .068);
    }
    rail(fin, 6.91, .15, .47);
    for (const [floor, row] of pattern.split('/').entries()) {
      const y = 7.4+4.35*floor;
      rail(floor%4 ? amber : fin, y+.52, .558, .39);
      for (let i=0; i<row.length; i++) {
        if (row[i] === '.') continue;
        const mark = row[i].toLowerCase(), [sill, head] = heights[mark];
        const l = i*span+.11, r = (i+1)*span-.085;
        const clerestory = row[i] !== mark;
        face(light(mark), l, r, y+sill, y+head-(clerestory ? .18 : 0), .165);
        if (clerestory) face(fin, l+.05, r-.065, y+head-.18, y+head-.052, .177);
      }
    }
    for (let i=0; i<count; i++) {
      const x = i*span;
      if (i%3) face(bronze, x, x+.187, 7.4, 130, .138);
      else post(amber, x+.234, .252, 124.85, .522);
    }
    if (side === 1 || side === 4 || side === 6) post(edge, .37, .652, 130, .358);
    rail(edge, 124.24, .512, .346);
    rail(fin, 129.609, .772, .332);
  }
  for (const m of [amber, warm, shade, fin, edge, bronze]) m.flush();
}
