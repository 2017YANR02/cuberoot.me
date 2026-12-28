import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { hallKit } from './space-shanghai-bund-24-hall-kit';
import { hallFabric } from './space-shanghai-bund-24-hall-fabric';
import { hallVault } from './space-shanghai-bund-24-hall-vault';
import { lobbies } from './space-shanghai-bund-24-hall-lobbies';
import { desks } from './space-shanghai-bund-24-hall-desks';

// No. 24, the Bund. The existing yokohamaBank owns the facade, roof and
// gates. This ground-floor addition meets its middle gate at the teak doors.
// The photograph in Shanghai Observer (28 March 2021) resolves the eight
// square piers, glazed barrel, open counters and lamps. The rear lobby and
// stair finishes follow the ICBC photographs in Gold Elite, pp. 66–67.
// Spans, location of the lobby turn and loose fittings are estimates.
export function bund24Hall(lots:Lot, material:MaterialFactory, font:Font) {
  const k=hallKit(lots,material,font);
  hallFabric(k);
  hallVault(k);
  lobbies(k);
  desks(k);
  return k.complete();
}
