import { between, block, front, length, localFace, planPoint, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import { box, pair, pane, reveal } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Yaohua Riverside Apartments, phase II, the middle slab facing Jiming Road.
// The opening announcement describes 13 blocks of 27 to 31 storeys. The
// opposite-bank photograph shows this block to the left of Jingbin, with a
// four-storey setback, a porous screen and pairs of windows on the end wall.
// https://www.shcngz.com/pages/news_detail.aspx?newsid=357
// https://www.shzjy.com/Project/Info/10198
// https://www.jiemian.com/article/6915326.html
const way = 862247011;
const floor = .21, housing = 4.89, pitch = 2.93;
const shoulder = housing + 24 * pitch, roof = shoulder + 4 * pitch;

type Bay = [centre: number, width: number, panes: number, kind: 'stack' | 'sash' | 'loggia' | 'slit'];

export const bankX03: ShanghaiSite = {
  key: 'bankX03',
  ways: [way],
  build(lots, material) {
    const { g, outline, group, finish } = block('Yaohua Riverside phase II middle slab', [-2618, 9029], lots, material);
    const [a, b, c, d] = outline(way);
    const centre = between(a, c, .5), w = length(a, d) / 2, h = length(a, b) / 2;
    const axis = localFace(...centre, Math.atan2(c[1] - b[1], c[0] - b[0]));
    const stone = new Members(g, exteriorFinish(finish('Buff stone', 0xdacaaf, .068, .58, .092), 'ashlar'));
    const coping = new Members(g, finish('Pale coping and piers', 0xeee0ca, .084, .56, .103));
    const bronze = new Members(g, finish('Bronze surrounds', 0x504840, .39, .45, .031));
    const metal = new Members(g, finish('Screen battens', 0x97918a, .49, .39, .064));
    const dark = new Members(g, finish('Shaded windows', 0x445361, .31, .24, .014));
    const glass = new Members(g, curtain(finish('Sky-facing panes', 0x536573, .41, .21, .006), 'apartment'));
    const guard = new Members(g, architecturalGlass(finish('Guard and sash glass', 0x758a99, .4, .19, .001)));
    const warm = new Members(g, finish('Amber living rooms', 0xf4c186, .072, .62, .82));
    const neutral = new Members(g, finish('Cool living rooms', 0xd4dfe7, .062, .59, .66));

    // The side piers continue through two storeys. On the long elevation
    // two banks of four narrow windows flank a stack of inset balconies.
    function bay(f: Face, [x, width, count, kind]: Bay, start: number, rows: number, id: number) {
      const top = start + rows * pitch, l = x - width / 2, r = x + width / 2;
      const balcony = kind === 'loggia', slot = kind === 'slit', paired = kind === 'stack';
      const back = balcony ? -1.41 : slot ? -.51 : -.264;
      const paneWidth = width / count;
      reveal(stone, f, l, r, start, top, back);
      for (let j = 1; j < count; j++) {
        const u = l + paneWidth * j;
        const middle = j === count / 2;
        const depth = middle ? .388 : .241;
        box(middle || paired ? stone : bronze, f, u, (start + top) / 2, back + depth / 2 - .058,
          middle ? .472 : paired ? .278 : .145, top - start, depth);
      }
      for (let row = 0; row < rows; row++) {
        const y = start + row * pitch, upper = row % 2 === 1;
        const bond = paired && upper;
        const head = y + pitch - .16, sill = y + (bond ? .18 : slot ? .69 : balcony ? .25 : .61);
        const trim = bond || balcony ? bronze : stone;
        const inset = bond ? back + .056 : -.012;
        const lintel = paired && !upper ? back + .056 : -.012;
        pane(trim, f, l, r, y, sill, inset);
        pane(paired && !upper || balcony ? bronze : stone, f, l, r, head, y + pitch, lintel);
        bronze.quad(f(l, head, back), f(r, head, back), f(r, head, lintel), f(l, head, lintel));
        if (balcony) {
          pane(guard, f, l, r, sill, sill + .88, -.188);
          pane(metal, f, l, r, sill + .86, sill + .97, -.153);
          pane(bronze, f, l, r, sill + .36, sill + .426, -.162);
          for (const k of [-1, 0, 1]) {
            const u = x + k * paneWidth;
            pane(bronze, f, u - .048, u + .048, sill, sill + .95, -.129);
          }
        }
        if (!slot && !bond && !balcony) {
          pane(coping, f, l, r, sill - .098, sill + .029, .081);
          coping.quad(f(l, sill + .029, .081), f(r, sill + .029, .081), f(r, sill, back), f(l, sill, back));
        } else trim.quad(f(l, sill, inset), f(r, sill, inset), f(r, sill, back), f(l, sill, back));
        for (let j = 0; j < count; j++) {
          // Units share a colour temperature across a pair of panes.
          const key = Math.imul(id * 479 + row * 677 + Math.floor(j / 2) * 229, 2654435761);
          const seed = Math.imul(key ^ (key >>> 16), 0x045d9f3b) >>> 8;
          const p = l + j * paneWidth, q = p + paneWidth;
          if (!slot && seed % 19 < 3) {
            const lamp = seed % 5 === 0 ? neutral : warm;
            const recess = back - .59;
            pane(guard, f, p, q, sill, head, back);
            if (j % 2 === 0) {
              const end = p + 2 * paneWidth;
              pane(lamp, f, p, end, sill, head, recess);
              reveal(bronze, f, p, end, sill, head, recess, back);
            }
            const curtainWidth = (.17 + .094 * (seed % 5)) * paneWidth;
            const u = j % 2 ? q - curtainWidth : p;
            pane(seed % 2 ? bronze : metal, f, u, u + curtainWidth, sill, head, back - .13);
            if (seed % 3) pane(dark, f, p, q, sill, sill + .28 + .14 * (j % 2), back - .27);
          } else if (!slot && (seed + j) % 5 === 0) {
            const u = 91 * id + j;
            sheet(glass, f, sill, head, p, q, back, u, row, u + 1, row + 1);
          } else pane(dark, f, p, q, sill, head, back);
        }
      }
    }

    function wall(f: Face, extent: number, end: boolean, upper: boolean, serial: number) {
      const start = upper ? shoulder : housing, rows = upper ? 4 : 24, top = start + rows * pitch;
      const bays: Bay[] = end
        ? [[0, 7.24, 4, 'stack']]
        : [[-8.52, 6.36, 4, upper ? 'stack' : 'sash'], [0, 6.63, 4, upper ? 'stack' : 'loggia'],
          [8.52, 6.36, 4, upper ? 'stack' : 'sash']];
      if (!upper) {
        const slit = extent - (end ? 1.52 : 1.72);
        bays.unshift([-slit, 1.15, 1, 'slit']);
        bays.push([slit, 1.15, 1, 'slit']);
      }
      let left = -extent;
      const pier = (right: number) => {
        const u = (left + right) / 2;
        pane(stone, f, left, right, start, top);
        if (right - left > 1.51) {
          box(coping, f, u, (start + top) / 2, .021, right - left - .26, top - start, upper ? .431 : .267);
        }
      };
      for (const [i, unit] of bays.entries()) {
        pier(unit[0] - unit[1] / 2);
        bay(f, unit, start, rows, 11 * serial + i + 1);
        left = unit[0] + unit[1] / 2;
      }
      pier(extent);
      box(coping, f, 0, top - .094, .01, extent * 2 + .18, .188, .42);
    }

    const capX = w - 1.28, capZ = h - 1.92;
    function belt(x: number, z: number, apply: (f: Face, span: number, end: boolean, side: number) => void) {
      const plan = [planPoint(axis, -x, z), planPoint(axis, -x, -z), planPoint(axis, x, -z), planPoint(axis, x, z)];
      for (let i = 0; i < 4; i++) apply(front(plan[i], plan[(i + 1) % 4]), i % 2 ? x : z, i % 2 === 0, i);
    }
    belt(w, h, (f, span, end, i) => wall(f, span, end, false, i));
    box(coping, axis, 0, shoulder - .007, 0, 2 * w + .28, .32, 2 * h + .28);
    belt(capX, capZ, (f, span, end, i) => wall(f, span, end, true, i + 4));
    box(stone, axis, 0, roof + .63, 0, 2 * capX, 1.26, 2 * capZ);

    // An open metal veil encloses the plant room. There is sky between
    // battens at the two short ends when seen from across the river.
    const base = roof + 1.26, crown = base + 4.97;
    belt(capX - .32, capZ - .18, (f, span, end) => {
      const n = end ? 12 : 31;
      for (let j = 0; j < n; j++) {
        const u = span * (1 - 2 * j / n);
        metal.strut(f(u, base), f(u, crown), j % 4 ? .112 : .215);
        if (j % 4 === 0) bronze.strut(f(u, base, -1.76), f(u, crown - .18, -.093), .136);
      }
      for (let j = 0; j <= 4; j++) {
        const y = base + .094 + j * 1.194;
        metal.strut(f(-span, y), f(span, y), j % 2 ? .089 : .184);
      }
    });
    box(bronze, axis, 0, base + 1.96, .06, 13.36, 3.92, 6.57);
    box(coping, axis, 0, base + 4.02, .06, 13.71, .2, 6.85);
    for (const sign of pair) {
      for (let j = 0; j < 3; j++) {
        const x = sign * 10.64, z = 2.96 * (j - 1);
        box(metal, axis, x, base + 1.06, z, 4.38, 2.12, 2.64);
        box(dark, axis, x, base + 2.14, z, 4.13, .075, 2.23);
        for (let k = -3; k <= 3; k++) {
          const u = x + .55 * k;
          metal.strut(axis(u, base + 2.22, z - 1.16), axis(u, base + 2.22, z + 1.16), .106);
        }
      }
    }

    // Raised housing, open garden colonnade and a recessed glazed lobby.
    box(bronze, axis, 0, -.245, 0, 2 * w + .92, .91, 2 * h + .92);
    box(stone, axis, 0, housing - .261, 0, 2 * w + .49, .522, 2 * h + .49);
    box(stone, axis, 0, 2.308, 0, 10.76, 4.24, 8.15);
    for (const sign of pair) {
      const f = front(planPoint(axis, sign * w, sign * h), planPoint(axis, -sign * w, sign * h));
      const side = front(planPoint(axis, sign * 5.38, -sign * 4), planPoint(axis, sign * 5.38, sign * 4));
      pane(bronze, side, -3.63, 3.63, .42, 3.68, .018);
      sheet(glass, side, .67, 3.52, -3.48, 3.48, .052, 21, 3, 27, 4);
      for (let i = -3; i <= 3; i++) {
        const u = i * 1.16;
        metal.strut(side(u, .46, .097), side(u, 3.64, .097), .079);
      }
      for (const x of [-15.93, -11.98, -4.3, 4.3, 11.98, 15.93]) {
        box(stone, f, x, 2.31, -.79, .88, 4.22, 1.12);
        box(bronze, f, x, .429, -.79, .974, .452, 1.23);
      }
      sheet(glass, f, floor, 4.32, -5.25, 5.25, -3.735, 20, 3, 28, 4);
      box(bronze, f, 0, 3.73, -1.47, 7.72, .32, 5.76);
      box(warm, f, 0, 3.54, .939, 6.81, .071, .097);
      for (let i = -3; i <= 3; i++) {
        const u = i * 1.32;
        metal.strut(f(u, floor, -3.631), f(u, 3.71, -3.631), .126);
      }
      for (const s of pair) {
        box(bronze, f, s * .72, 1.719, -3.468, 1.41, 2.97, .11);
        pane(guard, f, s * .72 - .636, s * .72 + .636, .323, 3.107, -3.392);
        metal.strut(f(s * .194, 1.11, -3.282), f(s * .194, 2.26, -3.282), .064);
      }
      box(coping, f, 0, .019, .52, 6.28, .38, 1.66);
    }
    for (const m of [stone, coping, bronze, metal, dark, glass, guard, warm, neutral]) m.flush();
    return group();
  },
};
