import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot, Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { office } from './space-shanghai-banks31-shiliupu-kit';

export type Block = {
  key: string;
  way: number;
  pin: Point;
  levels: number;
  side: 'east' | 'centre' | 'west';
};

export function residential(row: Block, lots: Lot, material: MaterialFactory, font: Font) {
  const k = office(row.key, row.pin, lots, material, font, 0xc7bcac, 0x647783);
  const granite = k.add(exteriorFinish(k.finish('Red granite', 0x995f50, .081, .533, .072), 'cladding'));
  const strip = k.add(curtain(k.finish('Turquoise glass', 0x4e9698, .336, .236, .001), 'laminate'));
  const flat = k.add(curtain(k.finish('Residential glass', 0x75838b, .313, .228, .001), 'apartment'));
  const base = row.side === 'east' ? 12.564 : 4.221;
  const count = row.levels - (row.side === 'east' ? 3 : 1);
  const pitch = row.side === 'east' ? 3.218 : 3.114;
  return { ...k, ...row, base, count, pitch, top: base + pitch * count, granite, strip, flat };
}

export type Tower = ReturnType<typeof residential>;
