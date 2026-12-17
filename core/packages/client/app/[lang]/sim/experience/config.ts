import { asSize, simulatorHref, type Discipline } from '@/lib/wca-hardware/events';
import { hasKit, GAN16 } from '@/lib/wca-hardware/kits';
import { resetFactory, selectFactory, type FactoryChoice, type FactoryQuery } from '../factorySelection';

/** Only portable hardware settings. Never store a formula, camera, user art or a live mesh. */
export type Setup = FactoryQuery & { hardware: string; edition: string };

export function captureSetup({ hardware: hw, legacy }: FactoryChoice): Setup {
  const c = hw.controls;
  const hasRods = hw.id === GAN16 || hw.id === '333-gan17';
  return {
    hardware: hw.id, edition: hw.edition,
    travel: c.travel ? hw.travel : null,
    tension: c.tension ? hw.tension : null,
    magnet: c.magnet ? hw.magnet : null,
    edgeMagnet: c.edge ? hw.edge : null,
    capMagnet: c.cap ? hw.cap : null,
    screw: c.screw ? Math.round((hw.screwTurns ?? 0) * 8) : null,
    repulsion: hasRods && legacy?.repulsion === false ? '0' : null,
    spring: hw.id === '333-super-aolong-ai' && hw.edition === '19th' && legacy?.spring ? '1' : null,
    film: hw.surface?.stickerKit ? hw.surface.artwork ? 'theme' : hw.surface.form === 'sticker' ? '1' : null : null,
  };
}

export function setupQuery(setup: Setup) {
  return { ...resetFactory, ...setup };
}

export function setupChoice(product: FactoryChoice['product'], setup: Setup) {
  return selectFactory([product], product.event, { ...setupQuery(setup), hardware: product.id })!;
}

/** A setup link works even when shared outside the document it came from. */
export function setupLink(choice: FactoryChoice, discipline?: Discipline) {
  const event = discipline && asSize(discipline) === choice.product.event ? discipline : choice.product.event;
  const href = simulatorHref(event, choice.product, choice.edition);
  const url = new URL(href, window.location.origin);
  if (window.location.pathname.startsWith('/zh/')) url.pathname = '/zh' + url.pathname;
  const { hardware: _model, edition: _edition, ...settings } = captureSetup(choice);
  for (const [key, value] of Object.entries(settings)) {
    if (value != null) url.searchParams.set(key, String(value));
  }
  return url.href;
}

export function setupKey(s: Setup) {
  return [s.hardware, s.edition, s.travel, s.tension, s.magnet, s.edgeMagnet, s.capMagnet, s.screw,
    s.repulsion, s.spring, s.film].join('/');
}

export const shelfKey = (model: string) =>
  model === GAN16 ? 'sim.cabinet.gan16.v1' : 'sim.cabinet.' + model + '.v1';

export function unpack(raw: string | null, product: FactoryChoice['product']) {
  const items: FactoryChoice[] = [];
  if (!raw) return items;
  let list: unknown;
  try { list = JSON.parse(raw); } catch { return items; }
  if (!Array.isArray(list)) return items;
  const seen = new Set<string>();
  for (const value of list) {
    if (!value || !product.editions?.some(e => e.id === value.edition)) continue;
    // The original five-edition GAN shelf predates hardware keys and extra stops.
    const stored = product.id === GAN16 && value.hardware == null
      ? { hardware: GAN16, capMagnet: null, edgeMagnet: null, screw: null, spring: null, ...value }
      : value;
    if (stored.hardware !== product.id) continue;
    const choice = setupChoice(product, stored);
    if (!hasKit(choice)) continue;
    const normalized = captureSetup(choice);
    const key = setupKey(normalized);
    if (seen.has(key) || Object.entries(normalized).some(([k, v]) => stored[k] !== v)) continue;
    seen.add(key);
    items.push(choice);
  }
  return items;
}
