import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { guildKit } from './space-shanghai-bund-guild-kit';
import { gateway } from './space-shanghai-bund-guild-gate';
import { theatre } from './space-shanghai-bund-guild-theatre';
import { courtyard } from './space-shanghai-bund-guild-court';
import { halls } from './space-shanghai-bund-guild-halls';
import { roofs } from './space-shanghai-bund-guild-roof';

// 38 Huiguan Street after the 2019 conservation project. The two surviving
// buildings face each other across an open court. The surveyed dimensions
// govern the timber grid. Door positions, stairs and finishes are estimates.
export function bundGuild(lots: Lot, material: MaterialFactory, font: Font) {
  const k=guildKit(lots,material,font);
  gateway(k);
  theatre(k);
  courtyard(k);
  halls(k);
  roofs(k);
  return k.build();
}
