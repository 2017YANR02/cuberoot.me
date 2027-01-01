import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import {
  altitude, bridgeBottom, spring, vaultInset, vaultSides,
} from './space-shanghai-banks31-shiliupu-danfeng-lane-plan';
import type { Lane } from './space-shanghai-banks31-shiliupu-lane-kit';
import { casement } from './space-shanghai-banks31-shiliupu-lane-windows';
import { arch } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';

// The surviving photograph of 120 shows a projecting dressed archivolt,
// a single keystone and strongly banded square piers. Keep the haunches
// open underneath, including the view looking out from the passage.
function vault(k: Lane, f: Face, w: number) {
  const r = w / 2 - vaultInset;
  const n = vaultSides;
  const p = (j: number, front: number, top = false) => {
    const a = Math.PI * j / n;
    return f(r * Math.cos(a), top ? bridgeBottom + .034 : spring + altitude * Math.sin(a), front);
  };
  for (let j = 0; j < n; j++) {
    const i = j + 1;
    k.brick.quad(p(j, .107), p(j, .107, true), p(i, .107, true), p(i, .107));
    k.shutter.quad(p(i, -.197), p(i, -.197, true), p(j, -.197, true), p(j, -.197));
    k.brick.quad(p(j, .107), p(i, .107), p(i, -.197), p(j, -.197));
  }
  arch(f, k.lime, spring, .083, 2 * r, altitude, .314, .301, n);
  arch(f, k.roof, spring, .261, 2 * r + .578, altitude + .289, .091, .156, n);
  arch(f, k.stain, spring, .342, 2 * r + .028, altitude + .014, .059, .062, n);
  box(f, k.brick, 0, 4.668, .287, .312, .493, .387);
  box(f, k.lime, 0, 4.693, .472, .199, .268, .079);
}

export function portal(k: Lane, f: Face, w: number, address?: string) {
  vault(k, f, w);
  const coping = address ? k.lime : k.brick;
  for (const s of [-1, 1]) {
    const g = shift(f, (w / 2 + .157) * s, .132);
    k.pavingBlock(g, k.shutter, 0, bridgeBottom + .009, .028, .483, .376);
    k.pavingBlock(g, k.brick, 0, .524, .024, .55, .436);
    for (let j = 0; j < 6; j++) box(g, coping, 0, .697 + j * .364, .216, .487, .329, .106);
    for (const h of [.534, 2.732, 2.976]) box(g, k.stain, 0, h, .034, .583, .086, .494);
    box(g, k.brick, 0, 2.849, .044, .604, .168, .489);
    box(g, k.slate, 0, 3.025, .072, .69, .075, .562);
  }
  if (address) {
    const plate = shift(f, w / 2 + .067, .431);
    box(plate, k.lime, 0, 2.391, .011, .691, .338, .073);
    box(plate, k.dark, 0, 2.391, .049, .652, .296, .04);
    k.sign(plate, k.lime, address + '弄', 0, 2.388, .077, .543, .178);
  }
  box(f, k.slate, 0, 4.939, .187, w + .827, .105, .535);
  for (const s of [-1, 1]) {
    casement(k, shift(f, 1.237 * s, 0), 1.396, 5.147, 1.182, address && s < 0 ? 'board' : 'glass', true);
  }
  box(f, coping, 0, 6.659, .081, w, .145, .23);
}
