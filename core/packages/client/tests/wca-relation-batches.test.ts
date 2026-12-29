import { expect, it } from 'vitest';
import { loadRelationBatches } from '@/lib/wca-relation-batches';

it('limits a full directory search and stops queued requests when a table closes', async () => {
  const ids = Array.from({ length: 571 }, (_, index) => String(index));
  let active = 0;
  let peak = 0;
  const sizes: number[] = [];
  const lookup = async (batch: string[]) => {
    sizes.push(batch.length);
    peak = Math.max(peak, ++active);
    await Promise.resolve();
    active--;
    return batch;
  };
  const groups = await loadRelationBatches(ids, lookup, () => false);
  expect(groups.flat()).toEqual(ids);
  expect(sizes).toEqual([100, 100, 100, 100, 100, 71]);
  expect(peak).toBe(2);
  sizes.length = 0;
  let closed = false;
  const pending = loadRelationBatches(ids, lookup, () => closed);
  closed = true;
  await pending;
  expect(sizes).toEqual([100, 100]);
});
