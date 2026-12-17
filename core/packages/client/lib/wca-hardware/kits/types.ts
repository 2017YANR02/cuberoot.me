import type { Edition, Pair, Product } from '../wca-types';

/** Items shipped loose. An installed part is already present in the model. */
export type PartKind =
  | 'case' | 'box' | 'bag' | 'stand' | 'base' | 'tray' | 'holder'
  | 'manual' | 'guide' | 'card' | 'poster' | 'stickers' | 'cloth'
  | 'driver' | 'key' | 'opener' | 'tool' | 'wrench' | 'screw' | 'spring' | 'washer'
  | 'rod' | 'magnet' | 'ring' | 'nut' | 'cap' | 'foot' | 'spacer' | 'pin'
  | 'cable' | 'charger' | 'battery' | 'adapter' | 'strap' | 'lube' | 'brush';

export type KitPart = {
  kind: PartKind;
  /** Separate copies, not the number installed in the puzzle. */
  count?: number;
  /** Supplied by the renderer for groups of non-identical cards, zero-based. */
  copyIndex?: number;
  /** Printed card / item name and use, overrides bilingual defaults. */
  name?: Pair;
  detail?: Pair;
  color?: number;
  accent?: number;
  /** Case or accessory box opening. */
  hinge?: 'flip' | 'lift' | 'split' | 'slide' | 'zip';
  clear?: boolean;
  /** A charging cradle can hold the puzzle without a moving lid. */
  openTop?: boolean;
  /** Specific artwork on a printed item. */
  print?: string;
  url?: string;
};

export type BoxType = 'lift' | 'sleeve' | 'flap' | 'book' | 'drawer' | 'window' | 'case';
export type BoxSpec = {
  /** Physical box style. Colors are sRGB. Dimensions are width, height,
   * depth in mm when stated for that retail package. */
  box: BoxType;
  /** Optional die cuts are independent of the opening motion. */
  aperture?: 'pentagon';
  fingerHole?: boolean;
  /** Rear display card, as a fraction of the sleeve depth. */
  header?: { fraction: number; title: Pair; mark: string };
  /** Fraction of a lift-off package left uncovered at the bottom. */
  plinth?: number;
  base: number;
  accent: number;
  ink?: number;
  mm?: [number, number, number];
  /** Photographic width/height estimate. Never exposed as a measurement. */
  faceRatio?: number;
  /** Transparent display case with a printed band around the lower tray. */
  clearShell?: boolean;
  /** The retail window shows the empty charger beside the puzzle. */
  presentation?: 'side-by-side';
  /** Optional short printed product designation. Defaults to catalog model. */
  print?: string;
  /** A product illustration uses a separate view of the actual speed model. */
  artwork?: 'product' | 'structure' | 'type' | 'mark' | 'band' | 'outline';
  imageRect?: [centerXFraction: number, centerYFraction: number, fractionOfShortEdge: number];
  items: (PartKind | KitPart)[];
  /** list = documented list; photos = observed contents; partial = incomplete
   * evidence, e.g. external package only. None certifies hidden details. */
  evidence: 'list' | 'photos' | 'partial';
  sources: string[];
  note?: Pair;
  manual?: string;
};
export type KitSpec = BoxSpec & {
  /** Optional whitelist for lines with a separate, superseded package. */
  only?: string[];
  /** A replacement items array describes the entire edition, never append. */
  editions?: Record<string, Partial<BoxSpec>>;
};
export type KitCatalog = Record<string, KitSpec>;
export type RetailChoice = { product: Product; edition: Edition };
