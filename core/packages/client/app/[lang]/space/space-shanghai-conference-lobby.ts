import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { riversideKit } from './space-shanghai-conference-lobby-kit';
import { atriumShell } from './space-shanghai-conference-lobby-court';
import { lobbyLounge } from './space-shanghai-conference-lobby-lounge';
import { riversideDining } from './space-shanghai-conference-lobby-riverside';
import { arrival } from './space-shanghai-conference-lobby-entry';

// Gate 3, reception and the west-globe restaurant share the existing
// Shanghai International Convention Center origin and entry datum.
// https://www.shicc.net/cn/zh/datangba.detail.html
// https://www.shicc.net/cn/zh/cantin2.detail.html
export function conferenceLobby(lots: Lot, material: MaterialFactory, font: Font) {
  const k = riversideKit(lots, material, font);
  arrival(k);
  atriumShell(k);
  lobbyLounge(k);
  riversideDining(k);
  return k.complete();
}
