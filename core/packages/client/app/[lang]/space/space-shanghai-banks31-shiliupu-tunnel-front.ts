import { front, length, type Face, type Plan } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { crown, ground, panels, parapet, pitch, ribbon, type MetalBlock } from './space-shanghai-banks31-shiliupu-tunnel-kit';

// The existing secondary carriageway approaches within centimetres of the
// southwest end. Start the projecting bands above the first spandrel.
export function south(k: MetalBlock, f: Face, w: number) {
  const { silver, frame, dark, plant, oxide } = k;
  const n = 6, step = w / n;
  panels(k, f, w, crown, 11, .026);
  for (let i = 0; i < n; i++) {
    const x = (i + .5 - n / 2) * step;
    const l = x - step * .386, r = x + step * .386;
    sheet(dark, f, 1.218, 3.926, l, r, .051);
    if (i < 2 || i === 5) {
      sheet(plant, f, 1.373, 3.769, l + .143, r - .143, .069);
      for (let j = 0; j < 10; j++) {
        const y = 1.417 + .251 * j;
        sheet(frame, f, y, y + .071, l, r, .083);
      }
    } else {
      sheet(k.lobby, f, 1.325, 3.855, l + .115, r - .115, .071, 0, 0, 4, 1);
      sheet(frame, f, 3.118, 3.187, l, r, .084);
    }
    const main = i < 5;
    for (let j = 0; j < 4; j++) {
      const y = ground + pitch * j;
      if (main) {
        ribbon(k, f, x, y + (j ? .999 : 1.746), step - .275, j ? 2.715 : 2.026, true, true);
        box(f, silver, x, y + 4.049, .207, step, .551, .668);
      } else {
        for (const s of [-1, 1]) ribbon(k, f, x + s * 1.284, y + (j ? .819 : 1.783), 1.592, j ? 2.648 : 1.858);
      }
    }
    if (!i) continue;
    const z = x - step / 2;
    box(f, oxide, z, (crown + 6.577) / 2, .217, .374, crown - 6.577, .542);
    box(f, silver, z, (crown + 6.649) / 2, .537, .252, crown - 6.649, .196);
  }
  for (const y of [6.671, 15.199, 21.944])
    box(f, frame, -step / 2, y, .403, w - step, .164, .928);
  parapet(k, f, w, crown);
}

export function bend(k: MetalBlock, ring: Plan, plinth: Plan) {
  // Keep every panel on its own supporting chord. The upper sweep steps
  // back from the ground polygon, so it cannot carry these lower windows.
  for (let i = 0; i < plinth.length - 1; i++) {
    const a = plinth[i], b = plinth[i + 1], w = length(a, b), f = front(b, a);
    panels(k, f, w, ground, 3, .022);
    sheet(k.oxide, f, 1.461, 4.132, -w / 2, w / 2, .044);
    sheet(k.lobby, f, 1.543, 4.01, -w / 2 + .197, w / 2 - .197, .063, 0, 0, 4, 1);
    sheet(k.frame, f, 3.326, 3.417, -w / 2, w / 2, .076);
    for (let n = -1; n <= 1; n++) {
      const x = n * (w - .395) / 4;
      sheet(k.frame, f, 1.546, 4.013, x - .033, x + .033, .083);
    }
  }
  for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i], b = ring[i + 1];
    const f = front(b, a), w = length(a, b);
    sheet(k.oxide, f, ground + .071, 6.411, -w / 2, w / 2, .067);
    for (let j = 0; j < 4; j++) {
      const y = ground + pitch * j;
      const sill = y + (j ? .999 : 1.746);
      const h = j ? 2.715 : 2.026;
      sheet(k.inset, f, sill, sill + h, -w / 2 - .039, w / 2 + .039, .179, 0, 0, 2, 1);
      for (const z of [sill - .049, sill + h - .485, sill + h + .061])
        box(f, k.frame, 0, z, .142, w + .127, .104, .315);
      for (const u of [-w / 2, 0])
        box(f, k.frame, u, sill + h / 2, .232, .094, h, .137);
      box(f, k.silver, 0, y + 4.046, .199, w + .175, .556, .663);
    }
    parapet(k, f, w, crown);
  }
}

function bank(k: MetalBlock, f: Face, w: number, levels: number, entry: boolean, gallery: boolean) {
  const n = Math.max(1, Math.round(w / 5.688)), step = w / n;
  const height = ground + pitch * levels;
  panels(k, f, w, height, levels * 2 + 2);
  for (let i = 0; i < n; i++) {
    const x = (i + .5 - n / 2) * step;
    const shop = entry && i === Math.floor(n / 2);
    const vent = !shop && ((i + n) % 4 === 3);
    if (shop) {
      k.entrance(f, x, .144, 3.932);
      k.canopy(f, x, .023, 5.038, 4.207, 2.454, 4);
    } else if (gallery && i < 2) {
      sheet(k.lobby, f, .572, 4.184, x - step / 2, x + step / 2, .134, 0, 0, 4, 1);
      box(f, k.frame, x, 3.611, .194, step, .084, .147);
    } else if (vent) {
      box(f, k.oxide, x, 2.46, .075, step * .724, 3.725, .209);
      sheet(k.dark, f, .813, 4.141, x - step * .321, x + step * .321, .196);
      for (let j = 0; j < 15; j++) box(f, k.plant, x, .977 + j * .216, .244, step * .675, .132, .248);
    } else ribbon(k, f, x, 1.111, .677 * step, 2.465);
    for (let j = 0; j < levels; j++) {
      const y = ground + pitch * j;
      if (vent) {
        box(f, k.plant, x, y + 2.159, .066, .612 * step, 2.152, .194);
        for (const s of [-1, 1])
          box(f, k.frame, x + s * .316 * step, y + 2.159, .173, .097, 2.314, .184);
      } else ribbon(k, f, x, y + .978, .682 * step, 2.417, i % 2 === 0);
    }
  }
  for (const y of [ground, height - .338]) box(f, k.silver, 0, y, .068, w + .174, .233, .388);
  parapet(k, f, w, height);
}

export function fronts(k: MetalBlock, r: Plan) {
  for (const [a, b, levels, entry] of [[2, 1, 4, 1], [3, 2, 4, 0], [12, 11, 4, 0],
    [11, 10, 4, 0], [6, 5, 2, 0], [7, 6, 2, 1], [8, 7, 2, 0], [5, 4, 2, 0], [9, 8, 2, 0]]) {
    const f = front(r[a], r[b]);
    bank(k, f, length(r[a], r[b]), levels, !!entry, a === 12);
  }
  // The short connecting wing receives light from the two small courts.
  const f = front(r[4], r[3]), w = length(r[4], r[3]);
  const g = shift(f, -.789, 0);
  for (const j of [0, 1, 2]) {
    const y = j === 0 ? .601 : ground + pitch * (j - 1) + .429;
    ribbon(k, g, 0, y, w * .477, j ? 3.572 : 3.745, true);
  }
  cap(f, k.oxide, 0, 5.007, .07, w - .051, .518, .259);
}
