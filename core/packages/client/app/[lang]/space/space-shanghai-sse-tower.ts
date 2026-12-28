import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { exchangeKit } from './space-shanghai-sse-tower-kit';
import { exchangeFrame } from './space-shanghai-sse-tower-frame';
import { exchangePodium } from './space-shanghai-sse-tower-podium';
import { exchangeLobby } from './space-shanghai-sse-tower-lobby';
import { exchangeStairs } from './space-shanghai-sse-tower-stairs';
import { tradingHall } from './space-shanghai-sse-tower-trading';
import { exchangeGallery } from './space-shanghai-sse-tower-gallery';

export function sseTower(lots: Lot, material: MaterialFactory, font: Font) {
  const site = exchangeKit(lots, material, font);
  exchangeFrame(site);
  exchangePodium(site);
  exchangeLobby(site);
  exchangeStairs(site);
  tradingHall(site);
  exchangeGallery(site);
  return site.group();
}
