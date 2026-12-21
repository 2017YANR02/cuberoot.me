import { PRECOMPUTED_PG_FACTS } from '../../sim/engine/pgFacts.generated';
import type { SerializedPgFacts } from '../../sim/engine/pgFacts';

export const C333_WITH_SLICES = PRECOMPUTED_PG_FACTS['3x3x3'];
const C333_FIXED_ORDER = BigInt(C333_WITH_SLICES.order) / 24n;
const C333_FIXED_REASSEMBLY = BigInt(C333_WITH_SLICES.reassembly) / 720n;
export const C333_FIXED: SerializedPgFacts = {
  ...C333_WITH_SLICES,
  order: C333_FIXED_ORDER.toString(),
  turningOrder: C333_FIXED_ORDER.toString(),
  reassembly: C333_FIXED_REASSEMBLY.toString(),
  index: (C333_FIXED_REASSEMBLY / C333_FIXED_ORDER).toString(),
  orbits: C333_WITH_SLICES.orbits.filter((o) => o.name !== 'CENTERS'),
  moveNames: C333_WITH_SLICES.moveNames.filter((name) => name.length === 1),
};
