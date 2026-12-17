import type { BoxSpec, RetailChoice } from './types';

export const GAN16 = '333-gan16';

/** Eligibility is version-specific. Archived V11 links can point at the
 * first current edition for labels, but must keep their own hardware. */
export function hasKit({ product: p, edition: e, archived }: RetailChoice & { archived?: boolean }) {
  if (archived || p.role !== 'flagship' || p.event === 'fto' || !p.editions?.some(v => v.id === e.id)) return false;
  return p.id === GAN16 || !!p.kit && (!p.kit.only || p.kit.only.includes(e.id));
}

/** GAN16 has a dedicated printed kit and its own measured compartment plan. */
export function retailBox(choice: RetailChoice): BoxSpec | undefined {
  const kit = choice.product.kit;
  if (!kit || !hasKit(choice)) return;
  const overrides = kit.editions?.[choice.edition.id];
  return overrides ? { ...kit, ...overrides } : kit;
}
