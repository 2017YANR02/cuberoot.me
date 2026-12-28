import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { banquet } from './space-shanghai-bund-terminal-dining';
import { terminalKit } from './space-shanghai-bund-terminal-kit';
import { terminalPark } from './space-shanghai-bund-terminal-park';
import { upperDining } from './space-shanghai-bund-terminal-salons';
import { terminalShell } from './space-shanghai-bund-terminal-shell';
import { terminalStairs } from './space-shanghai-bund-terminal-stairs';

// Shanghai Port International Cruise Terminal, observation building only.
// The passenger processing hall is underground. The three decks of the
// glazed building above the park are now dining and event spaces.
export function bundTerminal(lots: Lot, material: MaterialFactory, font: Font) {
  const k = terminalKit(lots, material, font);
  terminalPark(k);
  terminalStairs(k);
  const openings = terminalShell(k);
  banquet(k);
  upperDining(k, openings);
  return k.group();
}
