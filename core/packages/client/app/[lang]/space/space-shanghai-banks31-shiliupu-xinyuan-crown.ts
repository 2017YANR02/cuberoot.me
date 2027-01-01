import { planPoint, type Plan } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import {
  arc, bend, lastOffice, pitch, shoulder, side, screenTop, type Plaza, type Tower,
} from './space-shanghai-banks31-shiliupu-xinyuan-kit';

// The staggered office floors keep a glazed strip across the two narrow
// ends. Voids on either side leave the long bronze piers free of the skin.
function steps(k: Plaza, t: Tower, width: number, y: number, floors: number, rise: number) {
  const { frame, dark, glass } = k;
  const level = { ...t, w: width, h: t.h - .676 };
  const outline: Plan = [];
  const top = y + floors * pitch;
  for (const i of [0, 3, 2, 1]) {
    const { f, w, long } = side(level, i);
    const path = arc(f, w, long ? rise : .994, long ? 6 : 4);
    outline.push(...path.slice(0, -1));
    bend(path, (face, span) => {
      const half = span / 2, count = Math.max(1, Math.round(span / 1.531));
      sheet(glass, face, y, top, -half, half, .016, 0, 0, count, floors);
      for (let j = 0; j < floors; j++) {
        const h = y + j * pitch;
        sheet(dark, face, h + .145, h + .601, -half, half, .084);
        box(face, frame, 0, h + .192, .053, span + .046, .133, .197);
      }
      cap(face, frame, half, (top + y) / 2, .047, .13, top - y, .143);
    });
  }
  k.slab(outline, y + .021, top - y - .068, dark);
  k.slab(outline, top - .172, .268, k.roof);
}

function sideFrame(k: Plaza, t: Tower, index: number) {
  const { f, w } = side(t, index);
  const { bronze, pier, dark, frame } = k;
  for (let j = 0; j < 6; j++) {
    const s = j / 5 - .5;
    const x = s * (w - 1.604);
    const returnDepth = (1 - 4 * s * s) * 1.218;
    const span = 2.42 + (1 - 4 * s * s) * 4.638;
    const high = shoulder + 3 * pitch + (1 - 4 * s * s) * .656;
    const arm = shift(f, x, returnDepth);
    box(arm, pier, 0, (high + shoulder) / 2, -.031, 1.07, high - shoulder + .435, 1.234);
    cap(arm, bronze, 0, (high + shoulder) / 2, .507, .802, high - shoulder + .281, .469);
    box(arm, dark, 0, high - .643, -span / 2 + .33, 1.336, 1.047, span + 1.273);
    box(arm, bronze, 0, high, -span / 2 + .754, 1.601, .66, span + 1.163);
    frame.strut(arm(0, high + .309, .483), arm(0, high + 4.76, .483), .129, 6);
    for (const alt of [shoulder + pitch, shoulder + 2 * pitch])
      box(arm, frame, 0, alt, -.585, 1.245, .241, 2.719);
  }
}

function endBlade(k: Plaza, t: Tower, index: number) {
  const { f, w } = side(t, index);
  const { bronze, frame, pier, dark } = k;
  const low = shoulder - 3.381 * pitch;
  const high = screenTop + .71;
  const blade = shift(f, 0, 1.138);
  box(blade, bronze, 0, (low + high) / 2, .011, 2.112, high - low, 1.609);
  cap(blade, dark, 0, (low + high) / 2, .819, .611, high - low, .114);
  for (const s of [-1, 1]) {
    cap(blade, frame, s * .947, (low + high) / 2, .826, .12, high - low, .131);
    const x = s * (w / 2 - .625);
    box(f, pier, x, shoulder + 1.517 * pitch, .216, 1.506, pitch * 3.131, 1.722);
    const span = (w - 11.294) / 2;
    box(f, bronze, x - s * (span / 2 - .807), shoulder + 2.978 * pitch,
      -.257, span + 1.34, 1.351, 2.167);
    frame.strut(f(x, shoulder + pitch * 3.024, 1.033), f(x, shoulder + pitch * 4.224, 1.033), .173, 6);
    for (const y of [shoulder + pitch, shoulder + 2 * pitch])
      bronze.strut(f(x, y, .727), f(x - 3.913 * s, y, -2.218), .483);
    for (const y of [lastOffice + 1.148, lastOffice + 3.951, high - .475]) {
      bronze.strut(blade(s * .976, y), blade(4.906 * s, y, -3.274), .262);
      if (y < high - 1) frame.strut(blade(s * .976, y), blade(4.906 * s, y + 2.501, -3.274), .164);
    }
  }
}

function serviceRails(k: Plaza, t: Tower) {
  // These catwalks follow the remaining sliver of roof on each step.
  const { frame } = k;
  for (const [w, level, rise] of [[t.w - 5.482, 3, 1.172], [t.w - 10.124, 5, 1.122], [11.464, 7, .973]]) {
    const reduced = { ...t, w, h: t.h - .676 };
    for (const i of [1, 3]) {
      const { f, w } = side(reduced, i);
      const y = shoulder + pitch * level;
      const edge = arc(shift(f, 0, -.176), w - .532, rise, 12);
      edge.forEach(([x, z], j) => {
        frame.strut([x, y + .096, z], [x, y + 1.193, z], .079);
        if (!j) return;
        const [u, v] = edge[j - 1];
        for (const h of [.557, 1.169]) frame.strut([x, y + h, z], [u, y + h, v], .069);
      });
    }
  }
}

function crownFrame(k: Plaza, t: Tower) {
  const { dark, frame, plant, bronze } = k;
  const h = t.h / 2 - 2.119;
  const top = screenTop + .341;
  const width = 4.913;
  box(t.f, plant, 0, lastOffice + 1.786, .597, 7.305, 3.517, h * 2 - 4.359);
  box(t.f, dark, 0, lastOffice + 3.596, .597, 7.449, .203, h * 2 - 4.638);
  for (const s of [-1, 1]) {
    const end = s * h;
    const at = (i: number, y: number) => t.f(s * width, y, (i / 3 - 1) * h);
    for (let j = 0; j <= 6; j++) {
      const z = (j / 3 - 1) * h;
      frame.strut(at(j, lastOffice), at(j, top), .306);
      if (j < 6) {
        frame.strut(at(j, lastOffice + .44), at(j + 1, top - .105), .146);
        frame.strut(at(j + 1, lastOffice + .44), at(j, top - .105), .146);
      }
      if (s > 0) frame.strut(t.f(-width, top, z), t.f(width, top, z), .214);
    }
    for (const y of [lastOffice + .495, lastOffice + pitch, top]) {
      bronze.strut(at(0, y), at(6, y), .353);
      if (y < top) bronze.strut(t.f(-width, y, end), t.f(width, y, end), .373);
    }
    for (const x of [-width, width]) {
      const beam = shift(t.f, x, end);
      frame.strut(beam(0, top), beam(0, top + 2.233), .129, 6);
    }
  }
  // The long mast sits at the Fuxing end of each lattice. The solid
  // office skin stops almost thirty-three metres below the tip.
  const mast = shift(t.f, 0, -h + .219);
  for (const x of [-width, width]) {
    frame.strut(mast(x, lastOffice, -.219), mast(0, top + 1.958), .248);
    frame.strut(mast(x, lastOffice, 4.839), mast(0, top + 1.958), .241);
  }
  frame.strut(mast(0, lastOffice), mast(0, top + 2.918), 1.114, 10);
  for (const [a, b, w] of [[top + 2.784, 177.612, .431], [177.517, 186.728, .288], [186.728, 191, .168]])
    frame.strut(mast(0, a), mast(0, b), w, 8);
  for (const y of [top + 2.979, 177.628, 186.733])
    bronze.strut(mast(0, y - .164), mast(0, y + .169), .574, 8);
  k.warm.strut(mast(0, 190.728), mast(0, 191.017), .238, 8);
}

export function cornerSteps(k: Plaza, t: Tower) {
  steps(k, t, t.w - 5.482, shoulder, 3, 1.172);
  steps(k, t, t.w - 10.124, shoulder + pitch * 3, 2, 1.122);
  steps(k, t, 11.464, shoulder + pitch * 5, 2, .973);
  for (const i of [1, 3]) sideFrame(k, t, i);
  for (const i of [0, 2]) endBlade(k, t, i);
  serviceRails(k, t);
  // The end shrouds continue up to the roof truss. Leave its centre open.
  for (const s of [-1, 1]) {
    const cover = shift(t.f, 0, (t.h / 2 - .668) * s, s < 0 ? Math.PI : 0);
    const loop: Plan = [[-4.656, .376], [4.656, .376], [4.656, -2.142], [-4.656, -2.142]];
    k.slab(loop.map(([u, d]) => planPoint(cover, u, d)), lastOffice, 3.282, k.plant);
  }
  crownFrame(k, t);
}
