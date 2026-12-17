import { WCA_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import type { Edition, Pair, Product, Size } from './wca-types';

// Event IDs carry the discipline. A single physical puzzle can serve several events.
const disciplines = {
  '333bf': '333', '333fm': '333', '333oh': '333', '333mbf': '333', '444bf': '444', '555bf': '555',
} as const;
export type Discipline = keyof typeof disciplines;
export type EventId = Size | Discipline;
// Regulation 3l permits a marked center in 3BLD as of 2025.
export const requiresPlainCaps = (event?: Discipline) =>
  event === '444bf' || event === '555bf' || event === '333mbf';
export const specialEvents = Object.keys(disciplines) as Discipline[];
export const puzzleForSize = {
  '222': 2, '333': 3, '444': 4, '555': 5, '666': 6, '777': 7,
  clock: 'clock', minx: 'megaminx', pyram: 'pyraminx', skewb: 'skewb', sq1: 'sq1', fto: 'fto',
} as const satisfies Record<Size, string | number>;
export const asSize = (event: EventId): Size =>
  Object.hasOwn(disciplines, event) ? disciplines[event as Discipline] : event as Size;
export function sizeForPuzzle(puzzle: string | number): Size | undefined {
  return (Object.keys(puzzleForSize) as Size[]).find(key => puzzleForSize[key] === puzzle);
}
export const retired = ['333ft', '333mbo', 'magic', 'mmagic'] as const;
export type FormerEvent = typeof retired[number];
export const official = WCA_EVENT_ORDER.filter((event): event is Exclude<EventId, 'fto'> =>
  Object.hasOwn(puzzleForSize, event) || Object.hasOwn(disciplines, event));
// The 2026-06-24 decision sets separate dates for adding FTO and retiring Clock.
export const events: EventId[] = [...official, 'fto'];
export const eventsAvailable = new Set<string>(events);
export const announcement = 'https://www.worldcubeassociation.org/posts/changes-to-the-wca-s-list-of-official-events-june-2026';
export const eventLabel = (event: string, zh: string, en: string) =>
  event === 'fto' ? { zh: '转面八面体（FTO）', en: 'Face Turning Octahedron (FTO)' } : { zh, en };
export const localized = ([zh, en]: Pair) => ({ zh, en });
export const provenanceDate = '2026-12-15';
export const historyId = (product: Product, edition?: Edition) =>
  edition?.catalogId ?? (edition ? product.id + '-' + edition.id : product.id);

export function historyHref(puzzle: string | number, discipline?: Discipline, stock?: { product: Product; edition: Edition }): string {
  if (puzzle === 'magic' || puzzle === 'mmagic') return '/cube-history?view=timeline&event=' + puzzle;
  const event = discipline ?? sizeForPuzzle(puzzle);
  if (!event) return '/cube-history';
  const params = new URLSearchParams({ event });
  if (stock?.product.event === asSize(event)) {
    params.set('model', historyId(stock.product, stock.edition));
  }
  return '/cube-history?' + params;
}

export function simulatorHref(chapter: EventId | FormerEvent, product?: Product, edition?: Edition): string {
  if (chapter === 'magic' || chapter === 'mmagic') return '/sim?puzzle=' + chapter;
  const event = chapter === '333ft' || chapter === '333mbo' ? '333' : chapter;
  const size = asSize(event);
  const params = new URLSearchParams({ puzzle: String(puzzleForSize[size]), renderer: 'speed' });
  if (event !== size) params.set('event', event);
  if (product?.event === size && edition) {
    // A product with several stock options always links to the exact selected option.
    params.set('hardware', product.id === '333-weilong-v11' ? 'weilong-v11' : product.id);
    params.set('edition', edition.id);
  }
  return '/sim?' + params;
}
