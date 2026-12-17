import { useEffect, useMemo, useState } from 'react';
import { hasSpareFeet, maglevSettings, weiLongVersion, type FactoryHardware, type HardwareModel, type MaglevSettings } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { sizeForPuzzle, type Discipline } from '@/lib/wca-hardware/events';
import type { Product, Edition, Size } from '@/lib/wca-hardware/wca-types';

export type FactoryQuery = {
  hardware: string | null;
  edition: string | null;
  film: '1' | 'theme' | null;
  travel: number | null;
  tension: number | null;
  magnet: number | null;
  edgeMagnet: number | null;
  capMagnet: number | null;
  screw: number | null;
  repulsion: '0' | null;
  spring: '1' | null;
};

export type FactoryChoice = {
  product: Product;
  edition: Edition;
  hardware: FactoryHardware;
  /** Only the original custom moulds use the original tuning panel. */
  legacy?: MaglevSettings;
  /** An existing non-standard V11 link must keep its distinct configuration. */
  archived: boolean;
};

const defaults: Record<Size, string> = {
  '222': '222-gan251-m', '333': '333-gan16', '444': '444-gan460-v2',
  '555': '555-gan562-m', '666': '666-aoshi-v4', '777': '777-aofu-v5',
  clock: 'clock-qiyi', sq1: 'sq1-gan', skewb: 'skewb-gan', pyram: 'pyram-gan',
  minx: 'minx-gan-maglev', fto: 'fto-dayan',
};

const aliases = new Map<string, string>([
  ['gan16', '333-gan16'], ['gan17', '333-gan17'], ['gan16-ui', '333-gan16-ui'],
  ['aolong-v6', '333-aolong-v6'], ['super-aolong-ai', '333-super-aolong-ai'],
  ['tornado-v4-ai', '333-tornado-v4-ai'], ['weilong-v11', '333-weilong-v11'],
  ['mfg-large', '333-mfg-g3'], ['mfg-compact', '333-mfg-g3'],
]);
const stop = (n: number | null, count?: number) => {
  if (!count) return 1;
  return n != null && Number.isInteger(n) && n > 0 && n <= count ? n : Math.ceil(count / 2);
};

/** Initial photographed settings, without implying all production batches
 * ship this way. The same pose drives first load and the animated reset. */
export function initialStops({ id, edition, controls: c }: Pick<FactoryHardware, 'id' | 'edition' | 'controls'>) {
  const greenNut = id === '222-gan251-m' && edition === 'pro';
  const solar = id === 'pyram-solar-s';
  // ZhanChi V5 booklet p. 2 shows lavender installed and three spare carriers.
  const lavender = id === '333-zhanchi-v5' && edition === 'premium';
  return {
    travel: stop(null, c.travel),
    tension: stop(greenNut ? 3 : solar ? 4 : null, c.tension),
    magnet: stop(null, c.magnet),
    edgeMagnet: stop(null, c.edge),
    cap: solar ? 1 : lavender ? 3 : stop(null, c.cap),
    screwTurns: 0,
  };
}

export const resetFactory = {
  travel: null, tension: null, magnet: null, edgeMagnet: null, capMagnet: null, screw: null,
  repulsion: null, spring: null, light: null,
};

function oldModel(p: Product, e: Edition): HardwareModel | 'gan16' | undefined {
  switch (p.id) {
    case '333-gan16': return 'gan16';
    case '333-gan17': return 'gan17';
    case '333-gan16-ui': return 'gan16-ui';
    case '333-aolong-v6': return e.id.startsWith('20m') ? 'aolong-v6' : undefined;
    case '333-weilong-v11-ai':
    case '333-weilong-v11': return 'weilong-v11';
    case '333-super-aolong-ai': return 'super-aolong-ai';
    case '333-mfg-g3': return e.id.startsWith('small') ? 'mfg-compact' : 'mfg-large';
    case '333-tornado-v4-ai': return 'tornado-v4-ai';
  }
}

export function selectFactory(lines: Product[], size: Size, q: FactoryQuery): FactoryChoice | undefined {
  const requested = q.hardware && (aliases.get(q.hardware) ?? q.hardware);
  const v11 = requested === '333-weilong-v11';
  const v = v11 ? weiLongVersion(q.edition ?? undefined) : undefined;
  const key = v?.ai ? '333-weilong-v11-ai' : requested;
  const selected = lines.find(p => p.id === key && p.event === size);
  const p = selected ?? lines.find(p => p.id === defaults[size]) ?? lines.find(p => p.event === size);
  if (!p?.editions?.length) return;
  const editionId = selected && (v?.id ?? q.edition ?? (q.hardware === 'mfg-compact' ? 'small' : undefined));
  const exact = p.editions.find(e => e.id === editionId);
  const e = exact ?? p.editions[0];
  const archived = !!(v && selected && !exact);
  const model = oldModel(p, e);
  const keep = !q.hardware || !!selected;
  const fields = keep ? q : resetFactory;
  const controls = { ...p.controls, ...e.controls };
  const legacy = model && maglevSettings({
    model: model === 'gan16' ? undefined : model,
    version: model === 'weilong-v11' ? v?.id ?? weiLongVersion(e.id).id : undefined,
    travel: fields.travel ?? undefined, tension: fields.tension ?? undefined,
    magnet: fields.magnet ?? undefined, edgeMagnet: fields.edgeMagnet ?? undefined,
    repulsion: fields.repulsion !== '0', spring: e.id === '19th' && fields.spring === '1',
  });
  const skin = archived ? undefined : e.surface ?? p.surface;
  const artwork = skin?.stickerKit && q.film === 'theme' && (e.id === 'aqualis' || e.id === 'amyth' || e.id === 'umbra')
    ? e.id : undefined;
  const applied = skin?.stickerKit && (q.film === '1' || !!artwork);
  const alignment = e.alignment ?? p.alignment;
  const initial = initialStops({ id: p.id, edition: e.id, controls });
  const hardware: FactoryHardware = {
    id: p.id, edition: archived ? v!.id : e.id, brand: p.brand, smart: p.smart,
    mechanism: e.mechanism, finish: archived ? v!.finish : e.finish,
    mm: e.mm, grams: e.grams, magnets: e.magnets,
    alignment: archived || alignment?.basis === 'review' ? undefined : alignment?.degrees,
    sliceAlignment: (e.sliceAlignment ?? p.sliceAlignment)?.degrees,
    surface: skin && {
      form: applied ? 'sticker' : skin.form, coat: artwork ? 'gloss' : applied ? 'satin' : skin.coat,
      frame: skin.frame, core: skin.core, colors: skin.colors, splitFrame: skin.splitFrame, splitEdges: skin.splitEdges,
      inlaidHands: skin.inlaidHands, faceClear: skin.faceClear, stickerKit: skin.stickerKit, artwork,
      frameClear: skin.frameClear, coreClear: skin.coreClear,
      shaft: skin.shaft, shaftClear: skin.shaftClear,
      filmMm: applied || !skin.stickerKit ? skin.filmMm : undefined, mirrored: skin.mirrored,
      marginMm: skin.marginMm, outsideMarginMm: skin.outsideMarginMm,
      radiusMm: skin.radiusMm, outsideRadiusMm: skin.outsideRadiusMm,
    },
    controls,
    travel: legacy?.travel ?? stop(fields.travel, controls.travel),
    tension: legacy?.tension ?? stop(fields.tension ?? initial.tension, controls.tension),
    magnet: legacy?.magnet ?? stop(fields.magnet, controls.magnet),
    edge: legacy?.edgeMagnet ?? stop(fields.edgeMagnet, controls.edge),
    cap: stop(fields.capMagnet ?? initial.cap, controls.cap),
    screwTurns: controls.screw ? Math.max(-8, Math.min(8, fields.screw ?? 0)) / 8 : 0,
  };
  const rodsRemoved = (p.id === '333-gan16' || p.id === '333-gan17') && legacy?.repulsion === false;
  if (rodsRemoved || (hasSpareFeet(hardware) && hardware.cap === 2)) {
    if (hardware.magnets) hardware.magnets -= 12;
  }
  // The white carrier omits four magnets per face. The four in each
  // lid and the suspension stack are unchanged (ZhanChi V5, pp. 2, 5).
  if (p.id === '333-zhanchi-v5' && e.id === 'premium' && hardware.cap === 1 && hardware.magnets) {
    hardware.magnets -= 6 * 4;
  }
  if (p.id === '333-super-aolong-ai' && legacy?.spring) hardware.mechanism = 'core';
  if (hardware.magnets !== e.magnets || hardware.mechanism !== e.mechanism) {
    // Only the assembled weight is published. Do not show it as a
    // measurement of the modified cube, or switch to a heavier default.
    hardware.stockGrams = e.grams;
    hardware.grams = undefined;
  }
  if (archived && v) {
    hardware.mechanism = v.core === 0 ? 'magnetic'
      : v.spring ? v.edgeRepulsion ? 'repelling' : 'core'
      : v.edgeRepulsion ? 'maglev-repelling' : 'maglev-core';
    hardware.grams = hardware.magnets = undefined;
  }
  return { product: p, edition: e, hardware, legacy, archived };
}

let cached: Product[] | undefined;
// The simple model only needs the catalog when its picker opens.
export function useFactoryLines(active: boolean, puzzle: number | string) {
  const size = sizeForPuzzle(puzzle);
  const [catalog, setCatalog] = useState(cached);
  useEffect(() => {
    if (!active || !size || catalog) return;
    let live = true;
    void import('@/lib/wca-hardware/catalog').then(({ factoryLines }) => {
      cached = factoryLines;
      if (live) setCatalog(factoryLines);
    });
    return () => { live = false; };
  }, [active, size, catalog]);
  return useMemo(() => catalog?.filter(p => p.event === size) ?? [], [catalog, size]);
}

export function useFactorySelection(active: boolean, puzzle: number | string, q: FactoryQuery) {
  const lines = useFactoryLines(active, puzzle);
  const size = sizeForPuzzle(puzzle);
  const { hardware, edition, film, travel, tension, magnet, edgeMagnet, capMagnet, screw, repulsion, spring } = q;
  const choice = useMemo(() => active && size ? selectFactory(lines, size, {
    hardware, edition, film, travel, tension, magnet, edgeMagnet, capMagnet, screw, repulsion, spring,
  }) : undefined, [active, size, lines, hardware, edition, film, travel, tension, magnet, edgeMagnet, capMagnet, screw, repulsion, spring]);
  return { choice, lines };
}

export type FactoryControls = {
  discipline?: Discipline;
  plainCaps?: boolean;
  lines: Product[];
  selected: FactoryChoice;
  archiveHref: string;
  applySetup?: (choice: FactoryChoice) => void;
  adjust: (patch: Partial<Record<StopKey, number>> | 'reset') => void;
  applyFilm: (film: FactoryQuery['film']) => void;
  reveal: (uncap: boolean, reassemble?: boolean) => void;
};

export type StopKey = 'travel' | 'tension' | 'magnet' | 'edgeMagnet' | 'capMagnet' | 'screw';
