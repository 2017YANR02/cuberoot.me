import { workshop } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { hasKit, GAN16 } from '@/lib/wca-hardware/kits';
import { resetFactory, type FactoryChoice, type FactoryControls, type StopKey } from '../../factorySelection';
import { captureSetup, setupChoice } from '../config';
import type { Pair } from './protocol';
import { response } from './tracks';

export type Tuning = Partial<Record<StopKey, number> & { repulsion: boolean; spring: boolean }>;
/** A private, in-memory comparison list. Never added to the factory catalog or shelf. */
export type LabSource = FactoryControls | {
  selected: FactoryChoice;
  samples: FactoryChoice[];
  plainCaps?: boolean;
  discipline?: undefined;
  applySetup: (choice: FactoryChoice) => void;
};
export type Retail = Pick<FactoryChoice, 'product' | 'edition'>;
export const keyOf = ({ product, edition }: Retail) => product.id + '/' + edition.id;

export function optionsFor({ lines, selected }: FactoryControls) {
  return lines.filter(p => p.event === selected.product.event).flatMap(product =>
    product.editions?.map(edition => ({ product, edition })).filter(hasKit) ?? []);
}

/** A new model or revision starts with its own settings. Never transfer
 * spring, film, hardware-specific pins or knob indices across outfits. */
export function fresh({ product, edition }: Retail) {
  return setupChoice(product, { ...resetFactory, hardware: product.id, edition: edition.id, film: null });
}

export function tune(base: FactoryChoice, patch: Tuning) {
  if (base.hardware.design) {
    const d = base.hardware.design;
    return { ...base, hardware: workshop.designHardware({ ...d,
      travel: patch.travel ?? d.travel, tension: patch.tension ?? d.tension }) };
  }
  const setup = captureSetup(base);
  const { repulsion, spring, ...stops } = patch;
  return setupChoice(base.product, { ...setup, ...stops,
    repulsion: repulsion == null ? setup.repulsion : repulsion ? null : '0',
    spring: spring == null ? setup.spring : spring ? '1' : null,
  });
}

function alternate(base: FactoryChoice, options: Retail[]) {
  const hw = base.hardware;
  if (hw.id === GAN16) return tune(base, response(base, 'U').rangeDegrees >= 34
    ? { travel: 1, tension: 12, magnet: 1 } : { travel: 6, tension: 1, magnet: 3 });

  const family = options.filter(opt => opt.product.id === hw.id && opt.edition.id !== hw.edition);
  const mechanism = family.find(opt => opt.edition.mechanism !== base.edition.mechanism);
  if (mechanism) return fresh(mechanism);
  const c = hw.controls;
  if (hw.id === 'sq1-estar' && c.cap === 2) return tune(base, { capMagnet: hw.cap === 1 ? 2 : 1 });
  const patch: Tuning = {};
  // Compare two settings a user can actually apply. For a fixed assembly
  // use another build of this puzzle, not an invented level of magnetism.
  if (c.travel && c.travel > 1) patch.travel = hw.travel === c.travel ? 1 : c.travel;
  if (c.tension && c.tension > 1) patch.tension = hw.tension === 1 ? c.tension : 1;
  if (c.magnet && c.magnet > 1) patch.magnet = hw.magnet === 1 ? c.magnet : 1;
  if (c.screw) patch.screw = (hw.screwTurns ?? 0) < 0 ? 4 : -4;
  if (Object.keys(patch).length) return tune(base, patch);
  const candidate = family.find(opt => opt.edition.grams !== hw.grams || opt.edition.magnets !== hw.magnets)
    ?? options.find(opt => opt.product.id !== hw.id) ?? family[0];
  return candidate ? fresh(candidate) : base;
}

export function comparison(base: FactoryChoice, options: Retail[]): Pair<FactoryChoice> {
  return [base, alternate(base, options)];
}
