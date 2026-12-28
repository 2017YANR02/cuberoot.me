import { TorusGeometry } from 'three';
import { between, block, front, length, offsetPoint, onFace, panel, scaled, type Face, type Plan, type Point } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Badaitou, middle of the three apartment buildings on Yangshupu Road.
// https://www.openstreetmap.org/way/1320332585 (30 levels, 96 m in the city)
// https://q0.itc.cn/q_70/images03/20250225/c47a86eff1594a658b76b5ae0c9e2eed.jpeg
// https://sh.focus.cn/zixun/220f075bbda92926.html
// The four punched attic openings, curved south bay and white bands follow
// the street photo. Balcony depth, doorway, rear lights and plant are estimates.
const way = 1320332585;
export const bankD01: ShanghaiSite = {
  key: 'bankD01', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Badaitou middle residence', [1730, -152], lots, material);
    const p = outline(way);
    const stone = new Members(g, finish('ivory limestone', 0xe8e6df, .035, .73, .061));
    const shade = new Members(g, finish('slab returns', 0xbdbfbc, .045, .69, .023));
    const glass = new Members(g, finish('smoke glass', 0x516478, .39, .23, .044));
    const dim = new Members(g, finish('drawn blinds', 0x364759, .29, .32, .024));
    const warm = new Members(g, finish('occupied bays', 0xfad59f, .14, .4, 1.42));
    const pale = new Members(g, finish('sheer curtains', 0x9eadb7, .24, .36, .24));
    const metal = new Members(g, finish('window frames', 0x283846, .55, .34, .018));
    const blue = new Members(g, architecturalGlass(finish('balustrade glazing', 0x7295a9, .21, .17, .021)));
    const satin = new Members(g, finish('silver bronze', 0xa19782, .61, .34, .042));
    const start = 4.55, eaves = 93, top = 96, pitch = (eaves - start) / 29;
    const light = (row: number, column: number) => {
      const r = (row * 37 + column * 61 + column * row * 3 + row * row * 7) % 103;
      return r < 13 ? warm : r < 26 ? pale : r < 55 ? dim : glass;
    };
    const plane = (m: Members, f: Face, l: number, r: number, y: number, h: number, d: number) =>
      m.quad(f(l, y, d), f(r, y, d), f(r, h, d), f(l, h, d));
    const box = (m: Members, f: Face, l: number, r: number, y: number, h: number, back: number, out: number) =>
      panel(g, f, [r - l, h - y, out - back], [(l + r) / 2, (y + h) / 2, (back + out) / 2], m.material);
    // The survey is clockwise. Read each elevation in metres from its left jamb.
    function face(a: Point, b: Point): Face {
      const at = front(b, a), half = length(a, b) / 2;
      return (u, y, d) => at(u - half, y, d);
    }
    // A mitred section avoids doubled coping and handrail faces at each bend.
    function cap(m: Members, plan: Plan, i: number, y: number, h: number, back: number, out: number) {
      const a = offsetPoint(plan, i, out), b = offsetPoint(plan, i + 1, out);
      const c = offsetPoint(plan, i + 1, back), d = offsetPoint(plan, i, back);
      const lo = (p: Point): [number,number,number] => [p[0], y, p[1]];
      const hi = (p: Point): [number,number,number] => [p[0], h, p[1]];
      m.quad(lo(a), lo(b), hi(b), hi(a));
      m.quad(lo(c), lo(d), hi(d), hi(c));
      m.quad(hi(a), hi(b), hi(c), hi(d));
      m.quad(lo(d), lo(c), lo(b), lo(a));
      if (i === 0) m.quad(lo(d), lo(a), hi(a), hi(d));
      if (i + 2 === plan.length) m.quad(lo(b), lo(c), hi(c), hi(b));
    }

    // The nose has an asymmetric return to a much narrower bay at the back.
    // Use the three survey vertices as the ends and apex of a half ellipse.
    const middle = between(p[0], p[2], .5);
    const nose: Plan = Array.from({ length: 7 }, (_, i) => {
      const t = Math.PI * i / 6, q = between(p[0], p[2], (1 - Math.cos(t)) / 2);
      return [q[0] + (p[1][0] - middle[0]) * Math.sin(t), q[1] + (p[1][1] - middle[1]) * Math.sin(t)];
    });
    const bend = between(p[12], p[13], .36);
    const arc: Plan = [p[11]];
    for (let i = 1; i <= 4; i++) {
      const t = i / 4;
      arc.push(between(between(p[11], p[12], t), between(p[12], bend, t), t));
    }
    const split = between(p[13], p[0], .638);
    const outlineRing = [...nose, ...p.slice(3, 11), ...arc, p[13]];
    const lobby = scaled(outlineRing, .942);
    g.extrude({ points: outlineRing }, -.78, .99, shade.material);
    g.extrude({ points: lobby }, .19, start - .26, dim.material);
    g.extrude({ points: scaled(outlineRing, 1.004) }, start - .14, .19, stone.material);
    g.extrude({ points: scaled(outlineRing, 1.006) }, eaves - .075, .22, shade.material);

    // Keep the four top lights open to the sky. Below them, kitchen vents
    // interrupt the leftmost window stack only on the lower storeys.
    function punched(index: number, openings: [number, number, number][]) {
      const a = p[index], b = p[index + 1], f = face(a, b), w = length(a, b);
      const south = index === 3;
      let last = 0;
      for (let i = 0; i < openings.length; i++) {
        const [from, to, count] = openings[i], l = from * w, r = to * w;
        box(stone, f, last, l, start - .014, south ? top - .16 : eaves - .023, south ? -.32 : -.125, .188);
        for (let row = 0; row < 29; row++) {
          const y = start + row * pitch, hi = y + pitch;
          const m = light(row, index * 4 + i);
          const vent = south && !i && row < 11;
          const end = vent ? l + (r - l) * .71 : r;
          plane(m, f, l, end, y + .98, hi, 0);
          if (vent) {
            plane(metal, f, end, r, y + .98, hi, 0);
            box(stone, f, end - .12, end + .13, y + .96, hi + .024, -.02, .093);
            for (let n = 0; n < 5; n++) box(shade, f, end + .11, r + .012, y + 1.14 + n * .39, y + 1.19 + n * .39, -.012, .055);
          }
        }
        for (let j = 1; j < count; j++) {
          const u = l + (r - l) * j / count;
          box(metal, f, u - .034, u + .034, start + .2, eaves, -.044, .052);
        }
        last = r;
      }
      box(stone, f, last, w, start - .023, south ? top - .16 : eaves - .018, -.29, .188);
      const left = openings[0][0] * w - .024, right = last + .024;
      for (let row = 0; row < 29; row++) {
        const y = start + row * pitch, hi = y + .98;
        plane(stone, f, left, right, y, hi, .153);
        shade.quad(f(left, hi, .153), f(right, hi, .153), f(right, hi, -.02), f(left, hi, -.02));
        shade.quad(f(left, y, -.02), f(right, y, -.02), f(right, y, .153), f(left, y, .153));
      }
      if (south) {
        box(stone, f, -.03, w + .04, eaves - .14, eaves + .67, -.41, .203);
        box(stone, f, -.04, w + .06, top - .78, top - .032, -.42, .22);
      } else {
        const coping = [between(p[4], p[5], -.002), ...p.slice(5, 11), between(p[10], p[11], 1.007)];
        cap(stone, coping, index - 4, eaves - .16, eaves + 1.22, -.26, .2);
      }
    }
    punched(3, [[.035,.323,4], [.388,.552,2], [.626,.757,2], [.829,.954,2]]);
    punched(4, [[.092,.222,2], [.398,.531,2], [.589,.717,2], [.868,.922,1]]);
    punched(5, [[.067,.241,2], [.448,.586,1], [.648,.895,2]]);
    punched(6, [[.09,.352,2], [.699,.83,1]]);
    punched(7, [[.28,.56,1]]);
    punched(8, [[.141,.387,2], [.548,.903,3]]);
    punched(9, [[.114,.29,2], [.424,.585,2], [.671,.906,2]]);
    punched(10, [[.144,.712,2]]);

    // A single continuous shelf under the loggias turns back into the
    // stone facade at the dividing pier. Both the glass and the handrail
    // follow the outside curve, while the apartment windows sit behind it.
    function ribbon(outside: Plan, inside: Plan, open: boolean, column: number) {
      for (let i = 0; i < outside.length - 1; i++) {
        const a = outside[i], b = outside[i + 1], at = face(a, b), width = length(a, b);
        const c = inside[i], d = inside[i + 1], f = face(c, d), w = length(c, d);
        const count = Math.max(1, Math.round(w / 1.5));
        for (let k = 0; k < count; k++) {
          const u = k * w / count;
          box(metal, f, u - .031, u + .031, start + .022, eaves - .04, -.06, .038);
        }
        for (let row = 0; row < 29; row++) {
          const y = start + row * pitch, sill = y + (open ? .56 : 1.02);
          plane(stone, at, 0, width, y, sill, 0);
          // The setback runs out at the west end. Each surface there is
          // triangular since the two edges converge onto the same jamb.
          if (length(a, c) < .001) {
            shade.triangle(at(0, sill), at(width, sill), f(w, sill));
            shade.triangle(at(0, y), f(w, y), at(width, y));
          } else {
            shade.quad(at(0, sill), at(width, sill), f(w, sill), f(0, sill));
            shade.quad(f(0, y), f(w, y), at(width, y), at(0, y));
          }
          const rooms = Math.max(1, Math.round(w / 3.9));
          for (let j = 0; j < rooms; j++) {
            const room = open ? column + i * 3 + j : i > 0 && i <= 6 ? column + 4 : column + i + j;
            plane(light(row, room), f, w * j / rooms, w * (j + 1) / rooms, sill, y + pitch, 0);
          }
          if (!open) continue;
          plane(blue, at, 0, width, sill, sill + .85, 0);
          cap(satin, outside, i, sill + .82, sill + .925, -.051, .051);
          for (let j = 1; j < count; j++) {
            const u = width * j / count;
            plane(metal, at, u - .019, u + .019, sill, sill + .86, .019);
            metal.quad(at(u, sill - .02, -.018), at(u, sill - .02, .02), at(u, sill + .88, .02), at(u, sill + .88, -.018));
          }
        }
      }
    }
    const balconies = [...arc, p[13], split];
    const inset = balconies.map((a, i) => between(a, [0, -9], i === 0 ? 0 : .073));
    ribbon(balconies, inset, true, 47);
    const prow = [split, ...nose, p[3]];
    const glazing = prow.map((_, i) => offsetPoint(prow, i, -.123));
    glazing[0] = between(split, inset[inset.length - 1], .068);
    ribbon(prow, glazing, false, 57);
    const divide = face(inset[inset.length - 1], split);
    const depth = length(inset[inset.length - 1], split);
    box(stone, divide, -.32, depth + .24, start - .02, top - .41, -.61, .55);
    g.extrude({ points: scaled([...prow, between(p[3], [0,0], .135), between(split, [0,0], .21)], 1.009) },
      eaves - .079, top - eaves + .079, stone.material);
    const frontAt = face(between([0,0], split, 1.009), between([0,0], p[0], 1.009));
    for (const y of [94.15, 94.98]) {
      onFace(g, frontAt, new TorusGeometry(.45, .103, 5, 18).translate(1.65, y, .041), dim.material);
    }

    // Pierced parapet at the front of the attic and a set-back lift box.
    const axis = face(p[13], p[0]);
    box(shade, axis, 2.5, 15.7, eaves + .09, top - .34, -16.58, -8.96);
    box(stone, axis, 2.2, 15.99, top - .41, top - .18, -16.89, -8.69);
    for (let i = 0; i < 10; i++) box(metal, axis, 4, 10.8, eaves + .42 + i * .184, eaves + .51 + i * .184, -9.05, -8.87);
    for (let i = 0; i < balconies.length - 1; i++) {
      const a = balconies[i], b = balconies[i + 1], f = face(a, b), w = length(a, b);
      cap(stone, balconies, i, eaves - .05, eaves + .5, -.29, .054);
      cap(stone, balconies, i, top - .59, top - .1, -.39, .062);
      for (let k = 0; k < Math.ceil(w / 7); k++) {
        const x = k * w / Math.ceil(w / 7);
        box(stone, f, x - .131, x + .139, eaves + .36, top - .49, -.36, .043);
      }
    }

    // Recessed entrance under the four window stacks. The outer supports
    // descend through the projecting soffit into the perimeter plinth.
    const entryA = lobby[nose.length], entryB = lobby[nose.length + 1];
    const door = front(entryB, entryA);
    for (let i = 0; i < lobby.length; i++) {
      const a = lobby[i], b = lobby[(i + 1) % lobby.length], f = face(a, b), w = length(a, b);
      if (w < 1.4) continue;
      const n = Math.ceil(w / 1.63);
      for (let k = 0; k < n; k++) {
        const u = k * w / n;
        if (i === nose.length && Math.abs(u - w / 2) < 2.9) continue;
        box(k % 4 ? metal : stone, f, u - .035, u + (k % 4 ? .035 : .4), .18, start - .1, -.07, k % 4 ? .09 : .41);
      }
      box(satin, f, .076, w - .076, 3.26, 3.37, -.011, .086);
    }
    for (const x of [-2.8, 2.8]) {
      box(stone, door, x - .31, x + .31, .135, start - .11, -.28, 1.44);
      box(shade, door, x - .38, x + .38, .14, .52, -.33, 1.53);
      box(satin, door, x - .091, x + .091, 1.01, 2.76, 1.4, 1.53);
      box(warm, door, x - .054, x + .054, 1.09, 2.68, 1.5, 1.566);
    }
    box(satin, door, -3.54, 3.54, 3.39, 3.67, -.2, 2.89);
    box(stone, door, -3.58, 3.58, 3.65, 3.76, -.24, 2.93);
    box(warm, door, -2.4, 2.4, 3.335, 3.415, 2.41, 2.54);
    for (let i = 0; i < 4; i++) {
      const frontEdge = 2.08 + i * .345, rise = .225 - i * .144;
      box(shade, door, -3.35 - i * .075, 3.35 + i * .075, -.47 - i * .01, rise, 1.19 + i * .34, frontEdge);
      box(stone, door, -3.36 - i * .075, 3.36 + i * .075, rise - .048, rise + .009, frontEdge - .09, frontEdge + .035);
    }
    for (const x of [-1.32, 0, 1.32]) box(satin, door, x - .04, x + .04, .205, 3.45, -.03, .135);
    for (const x of [-.11, .11]) box(satin, door, x - .023, x + .023, .92, 1.77, -.012, .18);
    for (const m of [stone, shade, glass, dim, warm, pale, metal, blue, satin]) m.flush();
    return group();
  },
};
