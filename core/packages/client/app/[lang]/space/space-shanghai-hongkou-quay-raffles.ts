import { block, length, localFace, offsetPoint, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box } from './space-shanghai-raffles-one-kit';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Follow the exposed returns of authored/hongkou/raffles-east. The shared
// wall with the shopping centre ends at point 9. Keep the original windows,
// granite foot and lit fascia from hongkou_facade.py, base_storeys().
const lobby = 8.8, shoulder = 27, pitch = (shoulder - lobby) / 3;

// PCPA's external frame and RFR's 880 / 500 mm shading projections.
// https://www.archiposition.com/items/20211021032302
// https://www.sohu.com/a/380266834_120246127
// The folded edge, clamps and sill sections are estimated to fit the
// existing jambs. The two turns share their mitres through the full depth.
function cornice(path: Plan, y: number, frame: Members, trim: Members, recess: Members) {
  const profile = [[-.012, .09], [.824, .061], [.88, .034], [.88, -.046], [.704, -.081], [-.012, -.118]];
  const skin = [frame, trim, trim, frame, recess, recess];
  const sections = path.map((_, i) => profile.map(([d, h]): Vec3 => {
    const [x, z] = offsetPoint(path, i, d);
    return [x, y + h, z];
  }));
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1], b = sections[i];
    skin.forEach((panel, j) => {
      const k = (j + 1) % skin.length;
      panel.quad(a[j], a[k], b[k], b[j]);
    });
  }
  const start = sections[0], end = sections[sections.length - 1];
  for (let j = 1; j < skin.length - 1; j++) {
    frame.triangle(start[0], start[j + 1], start[j]);
    frame.triangle(end[0], end[j], end[j + 1]);
  }
}

export const rafflesQuay: ShanghaiSite = {
  key: 'bundRafflesEastBase',
  ways: [],
  requires: [730914401],
  build(lots, material) {
    const { g, finish, outline, group } = block('Raffles East street bays', [429.6, -123.1], lots, material);
    const p = outline(730914401);
    if (p.length !== 10 || Math.hypot(...p[9]) > .01 || Math.abs(p[8][0] - 34.8) > .01 ||
        Math.abs(p[7][1] + 19.2) > .01 || Math.abs(p[6][0] - 32) > .01) {
      throw Error('Review Raffles East street returns');
    }
    const path = [p[9], p[8], p[7], p[6]];
    const frame = new Members(g, finish('Pewter frame', 0x798892, .5, .38));
    const trim = new Members(g, finish('Brushed steel', 0xbcc6c8, .57, .31));
    const recess = new Members(g, finish('Glazing channels', 0x32404d, .33, .45));
    const stone = new Members(g, finish('Honed stone', 0xbab7ae, .06, .62));

    for (let edge = 1; edge < path.length; edge++) {
      const a = path[edge - 1], b = path[edge], span = length(a, b);
      const face = localFace(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
      const bays = Math.round(span / 4.85), w = span / bays;
      for (let i = 0; i < bays; i++) {
        // One open frame per existing double light. Align the centre cap
        // with its asymmetric 54% divider and leave the glass unobstructed.
        const x = i * w, left = x + .398, right = x + w - .199, split = x + .54 * w;
        const centre = (left + right) / 2, width = right - left;
        for (const u of [left, right]) {
          box(recess, u, 4.45, .084, .094, 7.034, .155, face);
          box(trim, u, 4.45, .167, .047, 7.004, .029, face);
        }
        box(frame, split, 4.45, .097, .092, 6.964, .105, face);
        box(trim, split, 4.45, .152, .046, 6.951, .032, face);
        for (const y of [.955, 7.95]) {
          box(frame, centre, y, .091, width + .022, .112, .17, face);
          box(trim, centre, y, .177, width + .007, .037, .038, face);
        }
        // Split coping above the original 755 mm stone plinth.
        for (const [l, r] of [[left, split], [split, right]]) {
          box(stone, (l + r) / 2, .805, .137, r - l - .014, .146, .252, face);
          box(recess, (l + r) / 2, .881, .108, r - l - .025, .026, .18, face);
        }
      }

      // Three levels below the first tower setback. Each tapered blade
      // meets the surveyed 95 mm mullion and slots into the shelf ends.
      const divisions = Math.round(span / 2.15);
      for (let j = 1; j < divisions; j++) {
        const x = j * span / divisions + .0475;
        for (let level = 0; level < 3; level++) {
          const base = lobby + level * pitch;
          const lo = base + .113, hi = base + pitch - (level === 2 ? .216 : .064);
          const section = (y: number) => [
            face(x - .046, y, .083), face(x - .028, y, .5),
            face(x + .028, y, .5), face(x + .046, y, .083),
          ];
          const foot = section(lo), head = section(hi);
          for (let k = 0; k < 4; k++) {
            const next = (k + 1) % 4;
            (k === 1 ? trim : frame).quad(foot[k], foot[next], head[next], head[k]);
          }
          frame.quad(foot[3], foot[2], foot[1], foot[0]);
          frame.quad(head[0], head[1], head[2], head[3]);
          for (const y of [lo + .202, hi - .202]) {
            box(recess, x, y, .15, .133, .118, .19, face);
          }
        }
      }
    }
    for (const y of [lobby + .054, lobby + pitch, lobby + 2 * pitch, shoulder - .146]) {
      cornice(path, y, frame, trim, recess);
    }
    for (const m of [frame, trim, recess, stone]) m.flush();
    return group();
  },
};
