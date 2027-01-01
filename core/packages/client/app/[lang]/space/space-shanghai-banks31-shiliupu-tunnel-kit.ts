import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Face, Lot, Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { sheet } from './space-shanghai-residential';
import { office } from './space-shanghai-banks31-shiliupu-kit';

export const tunnel = 'shiliupuTunnelMuseum';
export const way = 505641151;
export const pin: Point = [-381.5, 3341.9];
export const axis: [number, number, number] = [-392.5, 3366, Math.atan2(-10, 42)];
export const ground = 4.913, pitch = 4.451;
export const crown = ground + pitch * 4, annex = ground + pitch * 2;

export function metalBlock(key: string, center: Point, lots: Lot, material: MaterialFactory, font: Font) {
  const k = office(key, center, lots, material, font, 0x989fa2, 0x657580);
  const silver = k.add(exteriorFinish(k.finish('Silver panels', 0xb8bec0, .409, .408, .049), 'aluminium'));
  const oxide = k.add(exteriorFinish(k.finish('Dark cladding', 0x676f73, .339, .401, .037), 'aluminium'));
  const inset = k.add(curtain(k.finish('Deep glazing', 0x425a66, .438, .235, .001), 'bluecap'));
  return { ...k, silver, oxide, inset };
}
export type MetalBlock = ReturnType<typeof metalBlock>;

// Nearly flush cassette joints are kept close to the ground-level wall.
export function panels(k: MetalBlock, f: Face, w: number, top: number, rows: number, depth = .052) {
  const { oxide, dark } = k;
  const n = Math.round(w / 1.587);
  for (let i = 1; i < n; i++) {
    const x = w * (i / n - .5);
    sheet(oxide, f, .093, top, x - .017, x + .017, depth);
  }
  for (let j = 1; j < rows; j++) {
    const y = top * j / rows;
    sheet(dark, f, y - .024, y + .024, -w / 2, w / 2, depth + .005);
  }
  sheet(oxide, f, .143, .654, -w / 2, w / 2, depth + .008);
}

export function ribbon(k: MetalBlock, f: Face, x: number, y: number, width: number,
  h: number, blue = false, wide = false) {
  const { dark, silver, frame } = k;
  const l = x - width / 2, r = x + width / 2;
  const n = Math.ceil(width / (wide ? 1.979 : 1.463));
  sheet(dark, f, y - .095, y + h + .075, l - .088, r + .088, .086);
  sheet(blue ? k.inset : k.glass, f, y, y + h, l, r, .161, 0, 0, n, 1);
  box(f, frame, x, y + h - .548, .18, width, .072, .119);
  for (let i = 0; i <= n; i++) {
    const u = l + i * width / n;
    box(f, frame, u, y + h / 2, .198, .078, h + .133, .109);
  }
  for (const t of [y - .045, y + h + .029])
    box(f, silver, x, t, .139, width + .226, .109, .389);
}

export function parapet(k: MetalBlock, f: Face, w: number, y: number) {
  box(f, k.oxide, 0, y + .426, -.114, w + .081, .857, .373);
  box(f, k.silver, 0, y + .851, -.076, w + .278, .127, .519);
  box(f, k.dark, 0, y - .059, .049, w + .125, .134, .107);
}
