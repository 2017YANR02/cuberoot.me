/**
 * Derive a worker-sized model from the same signed motion and cap meshes as
 * Blender. From core/: node --import tsx packages/client/scripts/video-recon-data/poly-geometry.mts [--check]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { SKEWB_WCA_TOKENS } from '@cuberoot/shared/skewb-notation';
import { FACE_NAME } from '@cuberoot/puzzle-render-core/engine/mega/megaState';
import { FACE_TOKEN } from '@cuberoot/puzzle-render-core/engine/fto/ftoState';
import { MEGA_FACE_NAMES } from '@cuberoot/puzzle-render-core/mega-svg';
import mapping from '../../lib/puzzle-image/data/engine-sid-map.json' with { type: 'json' };
import { compile } from './motion.mts';
import { cap, required, simplify, vector } from './poly-cap.mts';

const roots = {
  pyram: ['U', 'L', 'R', 'B', 'u', 'l', 'r', 'b', 'Dw', 'Rw', 'Lw', 'Fw', 'y', 'Lv', 'Rv', 'Bv'],
  skewb: [...SKEWB_WCA_TOKENS, 'x', 'y', 'z'],
  minx: [...FACE_NAME, 'R++', 'D++'],
  fto: [...FACE_TOKEN, 'Rs', 'Ls', 'Us', 'Fs', 'Rw', 'Lw', 'Uw', 'Fw', 'Dw', 'Bw', 'Blw', 'Brw',
    'Ro', 'Lo', 'Uo', 'Fo', 'Rt', 'Lt', 'Ft'],
};

function generate(id: keyof typeof roots) {
  // Pair each turn with its inverse so source IDs refer to home positions.
  const pairs = roots[id].flatMap(name => [name, name.endsWith('++') ? name.replace('++', '--') : name + "'"]);
  const model = compile(id, 1, pairs.join(' '));
  const slotIds = new Map<number, number>();
  const slots = model.parts.flatMap((part, index) => {
    if (!part.sticker) return [];
    slotIds.set(index, slotIds.size);
    return [cap(model, part)];
  });

  // One face suffices. The furthest corner defines a tangent; all remaining
  // faces are proper rotations of this chart. Retain Blender's target order.
  const colors = [...new Set(slots.map(slot => slot.color))];
  const chart: { center: Vector3; vertices: Vector3[] }[] = [];
  const faces = colors.map(color => {
    const indices = slots.flatMap((p, i) => p.color === color ? [i] : []);
    const n = indices.reduce((s, i) => s.add(slots[i].normal), new Vector3()).normalize();
    const x = indices.map(i => slots[i].center.clone().projectOnPlane(n))
      .reduce((a, b) => b.length() > a.length() + 1e-5 ? b : a).normalize();
    const y = n.clone().cross(x);
    const project = (p: Vector3) => new Vector3(p.dot(x), p.dot(y), p.dot(n));
    if (!chart.length) {
      for (const i of indices) chart.push({ center: project(slots[i].center),
        vertices: simplify(slots[i].points).map(project) });
    }
    const order = chart.map(({ center, vertices }) => {
      const i = indices.find(j => center.distanceTo(project(slots[j].center)) < 1e-5);
      required(i !== undefined && n.distanceTo(slots[i].normal) < 1e-5, id + ' asymmetric sticker chart');
      for (const vertex of vertices) {
        required(slots[i].points.some(p => project(p).distanceTo(vertex) < 1e-5), id + ' mirrored cap');
      }
      return i;
    });
    required(new Set(order).size === indices.length, id + ' repeated slot in chart');
    return { color, x: vector(x), y: vector(y), normal: vector(n), order };
  });
  const stickers = chart.map(({ center, vertices }) => ({ center: vector(center), vertices: vertices.map(vector) }));
  function turn(token: string, inverse: string, axis: Vector3, radians: number, from: number[], alias?: string) {
    from.sort((a, b) => a - b);
    const to = from.map(i => {
      const p = slots[i].center.clone().applyAxisAngle(axis, radians);
      const n = slots[i].normal.clone().applyAxisAngle(axis, radians);
      const target = from.find(j => p.distanceTo(slots[j].center) < 1e-5 && n.distanceTo(slots[j].normal) < 1e-5);
      required(target !== undefined, id + ' cannot place ' + i + ' after ' + token);
      return target;
    });
    required(new Set(to).size === from.length && from.length, 'Non-bijective turn ' + token);
    return { token, inverse, alias, axis: vector(axis), degrees: Math.round(radians * 180 / Math.PI), from, to };
  }
  const turns = model.initial.filter((_, i) => !(i % 2)).map(({ token, spins }, k) => {
    const { radians } = spins[0];
    const axis = new Vector3().fromArray(spins[0].axis);
    const from: number[] = [];
    for (const spin of spins) {
      required(axis.distanceTo(new Vector3().fromArray(spin.axis)) < 1e-8 &&
        Math.abs(radians - spin.radians) < 1e-8, 'Expected one rigid layer for ' + token);
      for (const part of spin.objects) {
        const index = slotIds.get(part);
        if (index !== undefined) from.push(index);
      }
    }
    if (id === 'minx' && !token.endsWith('++')) {
      // Follow /predict: use the site's visible lower-hemisphere names instead
      // of the simulator's internal C/A/I/BF/E labels. Still parse both.
      const index = FACE_NAME.findIndex(name => name === token);
      const face = MEGA_FACE_NAMES.find(name => mapping.megaminx[`${name}10`] === `center${index}:${index}`);
      required(face, 'Missing Megaminx face ' + token);
      return turn(face, face + "'", axis, radians, from, face !== token ? token : undefined);
    }
    return turn(token, pairs[2 * k + 1], axis, radians, from);
  });
  if (id === 'minx') {
    // The simulator implements local turns. Re-grips use the same six
    // independent axes but carry all stickers, including the centres.
    const all = slots.map((_, i) => i);
    for (const move of turns.slice(0, 6)) {
      const token = move.token === 'U' ? 'y' : move.token + 'v';
      turns.push(turn(token, token + "'", new Vector3().fromArray(move.axis).normalize(),
        move.degrees * Math.PI / 180, all.slice(), token === 'y' ? 'Uv' : undefined));
    }
    turns.push(turn('x2', 'x2', new Vector3(1, 0, 0), Math.PI, all));
  }
  return { faces, stickers, turns };
}

const rows = Object.keys(roots).map(id => {
  const groups = Object.entries(generate(id as keyof typeof roots)).map(([key, data]) =>
    `    "${key}": [\n${data.map(row => '      ' + JSON.stringify(row)).join(',\n')}\n    ]`);
  return `  "${id}": {\n${groups.join(',\n')}\n  }`;
});
const text = '{\n' + rows.join(',\n') + '\n}\n';
const out = new URL('../../lib/video-recon/multi/poly-geometry.generated.json', import.meta.url);
if (process.argv.includes('--check')) {
  required(readFileSync(out, 'utf8') === text, 'Regenerate multi-puzzle geometry after simulator changes');
} else {
  writeFileSync(out, text);
}
