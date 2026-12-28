import { counterclockwise, offsetPoint, wall, type Face, type Plan } from './space-shanghai-block';
import { majesticOpening, ninth, suiteGlazing } from './space-shanghai-bund-peninsula-suite-openings';
import { either, offset, type Hotel, type Mat } from './space-bund-peninsula-kit';

export const lobbyTop = 8.62;
export const storey = 3.68;
export const level = (i: number) => lobbyTop + i * storey;
export type Bay = [centre: number, width: number, type?: 'ribbon' | 'sash' | 'french' | 'pair'];
export type Facades = ReturnType<typeof facades>;

export function facades(site: Hotel) {
  const { g, quad, rect, m, box, rebate, inscription } = site;
  const suite = suiteGlazing(site);

  function lightwell(f: Face, x: number, lo: number, hi: number, w: number, mat: Mat,
    bars = 0, depth = .225, frame = .069, transom = 0) {
    const rim = frame + .027;
    if (lo >= level(1)) rebate(f, x, lo, hi, w, 0, -depth, rim, m.metal);
    else {
      rebate(f, x, lo, hi, w, 0, .051 - depth, .027, m.reveals);
      rebate(f, x, lo + .027, hi - .027, w - .054, .051 - depth, -depth, frame, m.metal);
    }
    const span = w - 2 * rim, sill = lo + rim, lintel = hi - rim;
    rect(f, x, sill, lintel, span, -depth, mat);
    for (let k = 0; k < bars; k++) {
      const u = bars === 2 ? (k ? .269 : -.269) : (k + 1) / (bars + 1) - .5;
      rect(f, x + u * span, sill, lintel, .071, .024 - depth, m.metal);
    }
    if (transom > 0) rect(f, x, sill + transom, sill + transom + .064, span, .038 - depth, m.metal);
  }

  // Full-height piers and independent spandrels leave real apertures. The
  // deeper French windows open on to the inward-facing balcony stacks.
  function rooms(f: Face, width: number, bays: Bay[], first: number, count: number, top: number,
    crown = true, base = level(first), stone = m.stone) {
    let cursor = -width / 2;
    const pier = (end: number) => {
      if (end > cursor + .001) rect(f, (end + cursor) / 2, base, top, end - cursor, 0, stone);
    };
    for (const [x, w, type = 'sash'] of bays) {
      pier(x - w / 2);
      cursor = x + w / 2;
      let y = base;
      const [px, , pz] = f(x, 0);
      for (let i = first; i < first + count; i++) {
        const r = Math.abs(Math.sin(px * .375 + pz * .579 + i * (px * .147 + pz * .34)) * 129.343) % 1;
        const glass = m.glass[r < .36 ? 0 : r < .61 ? 1 : r < .91 ? 2 : 3];
        const upper = crown && i >= first + count - 2 && w > 2.35;
        const tall = upper || type === 'ribbon' || type === 'french';
        const lo = Math.max(y + .04, level(i) + (tall ? .11 : .49));
        const hi = Math.min(top - .18, level(i + 1) - (tall ? .45 : .68));
        const bronze = type === 'ribbon' || (upper && i === first + count - 1);
        rect(f, x, y, lo, w, 0, bronze ? m.metal : stone);
        if (bronze && lo - y > .22) {
          rect(f, x, y + .07, lo - .07, w - .17, .012, m.base);
          if (w > 3.5) for (const side of either)
            rect(f, x + side * w * .25, y, lo, .076, .024, m.metal);
        }
        const fitted = majesticOpening(i, px, pz);
        if (fitted && i === ninth && type === 'ribbon') suite.balcony(f, x, lo, hi, w);
        else lightwell(f, x, lo, hi, w, fitted ? suite.clear : glass,
          type === 'pair' ? 1 : w > 3 ? 2 : w > 2.25 ? 1 : 0,
          type === 'french' ? .35 : .199, .065, type === 'pair' || w < 1.37 ? 0 : tall ? .92 : .708);
        y = hi;
      }
      rect(f, x, y, top, w, 0, stone);
    }
    pier(width / 2);
  }

  function coping(f: Face, w: number, top: number, deep = false, x = 0) {
    // A continuous raking light sits under the last stone lip. Short
    // cornices use the same section at the two-level setbacks.
    const h = deep ? .87 : .44;
    const face = offset(f, x);
    const profile = [[0, -h], [.089, -h], [.089, -.87 * h], [.185, -.87 * h], [.183, -.37 * h],
      [.26, -.32 * h], [.26, 0], [-.064, 0]];
    const material = [m.reveals, m.light, m.trim, m.trim, m.brass, m.trim, m.trim];
    for (let i = 1; i < profile.length; i++) {
      const [d0, y0] = profile[i - 1], [d1, y1] = profile[i];
      quad(material[i - 1], face(-w / 2, top + y0, d0), face(w / 2, top + y0, d0),
        face(w / 2, top + y1, d1), face(-w / 2, top + y1, d1));
    }
  }

  function parapet(outline: Plan, top: number, drop: number) {
    const outer = counterclockwise(outline);
    const loop = [outer[outer.length - 1], ...outer, outer[0]];
    const inner = outer.map((_, i) => offsetPoint(loop, i + 1, .32));
    site.cap(inner, top - drop, m.roof);
    site.cap(outer, top - .016, m.trim, [inner]);
    wall(g, inner.slice().reverse(), top - drop, top - .016, m.stone);
  }

  function uplight(f: Face, x: number, y = lobbyTop, d = .086) {
    box(f, x, y, d, .69, .86, .32, m.metal);
    box(f, x, y + .401, d + .095, .89, .14, .49, m.brass);
    box(f, x, y + .491, d + .128, .685, .068, .35, m.opal);
    box(f, x, y - .26, d + .141, .447, .456, .134, m.base);
  }

  function sconce(f: Face, x: number, y = 3.94) {
    box(f, x, y, .093, .4, 1.96, .22, m.metal);
    box(f, x, y, .336, .425, 1.62, .37, m.opal);
    for (const sign of either) {
      box(f, x, y + sign * .835, .334, .57, .097, .476, m.brass);
      box(f, x, y + sign * .938, .334, .374, .121, .304, m.metal);
      box(f, x + sign * .201, y, .52, .035, 1.61, .042, m.brass);
    }
  }

  // Bronze chevrons above both river-side doors repeat in a larger open
  // fanlight over the apartment entrance on the inner court.
  function grille(f: Face, width: number, lo: number, hi: number, solid: boolean) {
    const w = width / 4, pitch = (hi - lo - .11) / 5;
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * w;
      if (solid) rect(f, x, lo, hi, w - .047, .029, m.dark);
      for (const s of either) {
        for (let k = 0; k < 5; k++) {
          const a = x + s * (w * .5 - .077), y = lo + .04 + k * pitch;
          const left = s > 0 ? x : a, right = s > 0 ? a : x;
          const y1 = s > 0 ? y : y + .874 * pitch, y2 = s > 0 ? y + .874 * pitch : y;
          quad(m.brass, f(left, y1, .059), f(right, y2, .059),
            f(right, y2 + .049, .059), f(left, y1 + .049, .059));
          if (!solid) {
            const v = hi - .078 - k * pitch;
            const a1 = s > 0 ? v : v - .874 * pitch, b1 = s > 0 ? v - .874 * pitch : v;
            quad(m.brass, f(left, a1, .027), f(right, b1, .027),
              f(right, b1 + .039, .027), f(left, a1 + .039, .027));
          }
        }
        rect(f, x + s * (w * .5 - .057), lo - .027, hi + .01, .047, .067, m.brass);
      }
      rect(f, x, lo + .061, hi - .048, .04, .055, m.metal);
    }
  }

  function awning(f: Face, w: number, y: number, name = '') {
    const a = w / 2;
    quad(m.awning, f(-a, y, .88), f(a, y, .88), f(a, y + .53, -.078), f(-a, y + .53, -.078));
    quad(m.awning, f(-a, y - .053, .88), f(-a, y + .477, -.078), f(a, y + .477, -.078), f(a, y - .053, .88));
    box(f, 0, y - .101, .86, w, .205, .046, m.awning);
    rect(f, 0, y - .189, y - .17, w - .056, .886, m.brass);
    for (const s of either) {
      const u = s * a;
      const at = f(u, y, .88), wall = f(u, y + .53, -.078);
      const low = f(u, y - .092, .88), end = f(u, y + .373, -.078);
      if (s === 1) quad(m.awning, low, end, wall, at);
      else quad(m.awning, low, at, wall, end);
      g.beam(f(s * (a - .062), y - .6), f(s * (a - .062), y - .063, .843), .032, m.metal);
    }
    if (name) inscription(f, name, y - .09, w * .62, .127, .893, m.opal);
  }

  function display(f: Face, x: number, w: number, h: number, withShade = true, name = '') {
    const local = offset(f, x);
    lightwell(local, 0, .22, h, w, m.shop, w > 2.95 ? 1 : 0, .444, .126, 2.63);
    box(local, 0, .149, -.023, w + .041, .197, .947, m.base);
    const waist = Math.min(3.53, h * .48);
    // Set the bronze edge and stone display sill back from the street.
    rect(local, 0, .352, .503, w - .264, -.238, m.trim);
    for (const s of either) rect(local, s * (w / 2 - .214), .472, waist, .038, -.322, m.brass);
    quad(m.base, local(-w / 2 + .132, .503, -.238), local(w / 2 - .132, .503, -.238),
      local(w / 2 - .132, .503, -.441), local(-w / 2 + .132, .503, -.441));
    rect(local, 0, waist, waist + .82, w - .045, -.077, m.metal);
    for (let j = 0; j < 4; j++) {
      const y = waist + .053 + .119 * j, left = -w / 2 + .127, right = -left;
      quad(m.brass, local(left, y + .365, -.037), local(0, y, -.037), local(0, y + .021, -.037),
        local(left, y + .386, -.037));
      quad(m.brass, local(0, y, -.037), local(right, y + .365, -.037), local(right, y + .386, -.037),
        local(0, y + .021, -.037));
    }
    if (withShade) awning(local, w + .104, waist - .23, name);
    else rect(local, 0, waist - .16, waist - .116, w, -.097, m.brass);
  }

  function base(f: Face, width: number, bays: Bay[], top = lobbyTop, awnings = false) {
    let cursor = -width / 2;
    const fill = (end: number) => {
      const w = end - cursor, x = (end + cursor) / 2;
      if (w < .01) return;
      rect(f, x, -.38, 1.072, w, 0, m.base);
      rect(f, x, 1.072, top, w, 0, m.stone);
    };
    for (const [x, w] of bays) {
      fill(x - w / 2);
      cursor = x + w / 2;
      const lintel = Math.min(7.48, top - .44);
      display(f, x, w, lintel, awnings);
      rect(f, x, -.38, .22, w, 0, m.base);
      rect(f, x, lintel, top, w, 0, m.stone);
    }
    fill(width / 2);
  }

  function balcony(f: Face, width: number, y: number, d: number, n: number, stone = false) {
    const half = width / 2;
    box(f, 0, y - .143, d / 2 - .05, width + .14, .257, d + .28, stone ? m.trim : m.metal);
    box(f, 0, y + .984, d, width + .076, .077, .077, m.metal);
    box(f, 0, y + .092, d, width, .055, .054, m.dark);
    for (const s of either) {
      box(f, s * half, y + .984, d / 2, .072, .076, d, m.metal);
      box(f, s * half, y + .501, d, .074, 1, .075, m.dark);
    }
    const span = width / n;
    for (let j = 0; j < n; j++) {
      const x = (j - (n - 1) / 2) * span;
      if (j) box(f, x - span / 2, y + .5, d, .072, 1, .072, m.metal);
      const ribs = Math.round(span / .295);
      for (let k = 1; k < ribs; k++) {
        const u = x + (k / ribs - .5) * span;
        rect(f, u, y + .12, y + .951, .043, d, m.dark);
      }
      // A bronze lozenge sits in the middle of each black rail panel.
      const diamond = [[0, .14], [.391, .528], [0, .936], [-.391, .528], [0, .14]];
      for (let k = 1; k < diamond.length; k++) {
        const [a, b] = diamond[k - 1], [c, e] = diamond[k];
        quad(m.brass, f(x + a, y + b, d + .034), f(x + c, y + e, d + .034),
          f(x + .86 * c, y + .075 + .86 * e, d + .034), f(x + .86 * a, y + .075 + .86 * b, d + .034));
      }
    }
  }

  function doors(f: Face, w: number, y: number, h: number, d: number) {
    lightwell(f, 0, y, y + h, w, m.shop, 0, d, .14);
    for (const s of either) {
      box(f, s * w * .248, y + h - .52, .123 - d, w * .49, .083, .151, m.metal);
      box(f, s * w * .24, y + .252, .107 - d, w * .476, .188, .117, m.brass);
      box(f, s * .093, y + h * .47, .155 - d, .105, h * .911, .176, m.metal);
      box(f, s * .239, y + 1.26, .266 - d, .049, .894, .073, m.brass);
      for (const end of either) box(f, s * .239, y + 1.26 + end * .361, .149 - d, .044, .044, .269, m.brass);
    }
  }
  return { lightwell, rooms, coping, parapet, uplight, sconce, grille, awning, display, base, balcony, doors };
}
