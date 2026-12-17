import type { FactorySurface } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';

export type Pair = [zh: string, en: string];
export type Size = '222' | '333' | '444' | '555' | '666' | '777' | 'clock' | 'minx' | 'pyram' | 'skewb' | 'sq1' | 'fto';
export type Mechanism = 'plain' | 'magnetic' | 'core' | 'repelling' | 'maglev' | 'maglev-core' | 'maglev-repelling' | 'magdrive' | 'unknown';
/** Verified factory controls. Overrides are per field, zero removes an inherited detent. */
export type Controls = {
  travel?: number;
  tension?: number;
  magnet?: number;
  edge?: number;
  cap?: number;
  screw?: boolean;
};
/** Reference for self-alignment from rest, measured in degrees either side of a detent.
 * Excludes corner cutting, advertised turning arcs and the release snap threshold. */
export type Alignment = { degrees: number; source: string; basis: 'manufacturer' | 'retailer' | 'review'; note?: Pair };
export type Surface = FactorySurface & {
  /** Key evidence. Falls back to the edition or product reference. */
  source?: string;
  note?: Pair;
};
export type Edition = {
  alignment?: Alignment;
  sliceAlignment?: Alignment;
  surface?: Surface;
  controls?: Controls;
  id: string;
  name: Pair;
  mechanism: Mechanism;
  finish?: 'uv' | 'matte' | 'gloss' | 'sticker' | 'frosted';
  mm?: number;
  grams?: number;
  /** Where a separate suspension count is listed, magnets excludes those rings. */
  magnets?: number;
  suspensionMagnets?: number;
  note?: Pair;
  source?: string;
  image?: string;
  catalogId?: string;
};
export type Product = {
  /** Joined only in the lazy retail catalog, never in the bare puzzle definition. */
  kit?: import('./kits/types').KitSpec;
  alignment?: Alignment;
  sliceAlignment?: Alignment;
  surface?: Surface;
  controls?: Controls;
  id: string;
  event: Size;
  brand: string;
  name: Pair;
  year: number | null;
  basis: 'official' | 'retailer' | 'documented' | 'approximate' | 'unknown';
  role: 'flagship' | 'historic' | 'milestone' | 'alternative' | 'announced';
  smart?: boolean;
  info: Pair;
  sources: string[];
  image?: string;
  editions?: Edition[];
};
