import { BufferAttribute, Color, CylinderGeometry, ShapeUtils, Vector2 } from 'three';
import { block } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Longhua's former terminal, airside only. The restoration photograph
// shows the deep cornice, three lights per bay and a pale glazed spandrel.
// https://www.shanghai.gov.cn/nw17239/20260727/521b75c6882d432eb6fbe4c092390c15.html
// The Housing Administration's seventh photograph shows the round shaft
// and the aggregate finish. Sections are estimated from the bay spacing.
// https://fgj.sh.gov.cn/gzdt/20251002/05ef25aca1b34ed98452c930aabd5192.html
const way = 279318456;
const bays = 18;
// Projected from the centre three bays in the restoration photograph.
// Heights follow the retained building's 3 m storey datum.
const sill = 3.01, shoulder = 5.115, rail = 5.784, head = 7.83, soffit = 8.77;
type Arc = (bay: number, radius: number, y: number) => Vec3;
type Section = [radius: number, y: number][];

// Mitre every section on the same radii. Omit a buried back edge only
// where the entire run keys into the old facade or into a column.
function sweep(m: Members, at: Arc, left: number, right: number, section: Section, buried = false) {
  const segments = Math.ceil(2 * (right - left));
  const face = (t: number) => section.map(([r, y]) => at(t, r, y));
  const start = face(left);
  let a = start;
  for (let i = 1; i <= segments; i++) {
    const b = face(left + (right - left) * i / segments);
    for (let j = 0; j + 1 < section.length; j++) m.quad(a[j], b[j], b[j + 1], a[j + 1]);
    if (!buried) m.quad(a[a.length - 1], b[b.length - 1], b[0], a[0]);
    a = b;
  }
  for (const [i, j, k] of ShapeUtils.triangulateShape(section.map(p => new Vector2(...p)), [])) {
    m.triangle(start[i], start[j], start[k]);
    m.triangle(a[k], a[j], a[i]);
  }
}

function cornice(render: Members, railings: Members, at: Arc) {
  sweep(render, at, 0, bays, [
    [58.6, head], [62.203, head], [62.203, soffit], [65.09, soffit],
    [65.09, 8.882], [65.174, 8.882], [65.174, 9.013], [65.043, 9.013],
    [65.043, 9.812], [65.106, 9.812], [65.106, 9.888], [64.772, 9.888],
    [64.772, 9.235], [58.6, 9.235],
  ], true);
  // Three central bays have a solid upstand. The shorter rails on either
  // side sit on the coping, beyond the upper-storey casements.
  sweep(render, at, 7, 10, [
    [64.756, 9.862], [65.119, 9.862], [65.119, 10.084], [64.756, 10.084],
  ]);
  for (const [l, r] of [[0, 7], [10, bays]]) {
    sweep(railings, at, l + .044, r - .044, [
      [64.852, 10.237], [65.025, 10.237], [65.025, 10.347], [64.852, 10.347],
    ]);
    for (let j = 0; j < (r - l) * 5; j++) {
      const t = l + (j + .5) / 5;
      railings.strut(at(t, 64.93, 9.874), at(t, 64.93, 10.252), .038);
    }
  }
}

// A folded steel channel with the back against the glass. Its front
// and returns remain continuous across the transoms of the double hall.
function upright(m: Members, at: Arc, t: number, half: number) {
  const edge = (r: number, y: number, sign: number) => at(t + sign * half, r, y);
  const lo = sill, hi = head + .02;
  const a = edge(62.009, lo, -1), b = edge(62.009, lo, 1);
  const c = edge(62.009, hi, 1), d = edge(62.009, hi, -1);
  m.quad(a, b, c, d);
  m.quad(edge(61.825, lo, -1), a, d, edge(61.825, hi, -1));
  m.quad(b, edge(61.825, lo, 1), edge(61.825, hi, 1), c);
}

export const xuhuiTerminal: ShanghaiSite = {
  key: 'xuhuiTerminal', ways: [], requires: [way],
  build(lots, material) {
    // Share the centre, storeys and 91 m balcony of westTerminalCraft.
    // Leave its ground floor, balcony rails, landward entrance and cab in place.
    const { g, finish, outline, group } = block('Longhua airside colonnade', [-4716.62, 9121.555], lots, material);
    const plan = outline(way);
    const axis = (Math.atan2(...plan[1]) + Math.atan2(...plan[6])) / 2;
    const scale = lots.get('way/' + way)!.height! / 12;
    const at: Arc = (t, r, y) => {
      const a = axis + (t / bays - .5) * 91 / 64.4;
      return [r * Math.sin(a), y * scale, r * Math.cos(a)];
    };
    const steel = finish('Casements', 0xffffff, .394, .363, .021);
    steel.vertexColors = true;
    const frame = new Members(g, steel), spandrel = new Members(g, steel), trim = new Members(g, steel);
    const render = new Members(g, finish('Pressed render', 0xe1ded3, .026, .84, .017));
    const stone = finish('Washed columns', 0xcac3b4, .028, .792, .016);
    const glass = finish('Hall glazing', 0x19282d, .523, .217, .03);
    glass.userData.spaceShaderKey = 'xuhui-glazing-v1';
    const panes = new Members(g, glass);
    cornice(render, trim, at);
    for (let i = 1; i < bays; i++) {
      const p = at(i, 63.74, (sill + soffit + .02) / 2);
      g.add(new CylinderGeometry(.305, .305, (soffit + .02 - sill) * scale, 16, 1, true), stone, p);
      // Small stepped fittings visible on the outer face of the shafts.
      sweep(trim, at, i - .027, i + .027, [
        [63.964, 8.014], [64.26, 8.014], [64.26, 8.1],
        [64.135, 8.1], [64.135, 8.25], [63.964, 8.25],
      ], true);
    }

    // The existing glass and horizontal sills follow the underlying map
    // chords. Glaze the recessed hall outside the furthest of those mitres.
    for (let i = 0; i < bays; i++) {
      const l = i === 0 ? .064 : i, r = i + 1 === bays ? bays - .064 : i + 1;
      const course = (m: Members, low: number, high: number) =>
        m.quad(at(l, 61.9, low), at(r, 61.9, low), at(r, 61.9, high), at(l, 61.9, high));
      course(panes, sill, shoulder);
      course(spandrel, shoulder, rail);
      course(panes, rail, head + .02);
      // Project the returns radially. Consecutive chords share the same
      // mitre, including the upper and lower flanges behind each upright.
      for (const y of [sill + .065, 4.38, shoulder, rail, 6.44, 7.108, head - .043]) {
        const half = y === 4.38 ? .054 : .03;
        const a = at(l, 61.98, y - half), b = at(r, 61.98, y - half);
        const c = at(r, 61.98, y + half), d = at(l, 61.98, y + half);
        frame.quad(a, b, c, d);
        frame.quad(at(l, 61.88, y - half), at(r, 61.88, y - half), b, a);
        frame.quad(d, c, at(r, 61.88, y + half), at(l, 61.88, y + half));
      }
      if (i) upright(frame, at, i, .013);
      for (const d of [1 / 3, 2 / 3]) upright(frame, at, i + d, .009);
    }

    // Return the two end walls behind the existing side railings.
    for (const i of [0, bays]) {
      const a = i ? i - .106 : .021, b = i ? i - .021 : .106;
      const wall = (t: number, outer: boolean) => {
        const p = at(t, 58.6, sill), q = at(t, 63.96, sill);
        const r = at(t, 63.96, soffit + .02), s = at(t, 58.6, soffit + .02);
        if (outer) render.quad(p, q, r, s);
        else render.quad(s, r, q, p);
      };
      wall(a, true);
      wall(b, false);
      render.quad(at(a, 63.96, sill), at(b, 63.96, sill),
        at(b, 63.96, soffit + .02), at(a, 63.96, soffit + .02));
    }
    // Keep the powder-coated spandrel distinct from the reflected skyline.
    for (const m of [frame, spandrel, trim]) m.flush(geometry => {
      const tone = new Color(m === frame ? 0x243035 : m === trim ? 0x999c95 : 0x778e95);
      const rgb = new Float32Array(geometry.attributes.position.count * 3);
      for (let i = 0; i < rgb.length; i += 3) tone.toArray(rgb, i);
      geometry.setAttribute('color', new BufferAttribute(rgb, 3));
    });
    panes.flush();
    render.flush();
    return group();
  },
};
