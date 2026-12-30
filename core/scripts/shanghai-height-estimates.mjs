// Preserve OSM ground footprints. Keep remote estimates and permitted heights separate.
import { applyCrystalHeights } from '../../design/space/scripts/shanghai-crystal-heights.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const file = new URL('../../design/space/references/shanghai-height-estimates-20261229.json', import.meta.url);
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const source = '3d-globfp-2020';

export function applyShanghaiEstimates(map) {
  const review = JSON.parse(readFileSync(file, 'utf8'));
  assert.equal(review.version, 1);
  assert.deepEqual(map.origin, review.sources.osm.origin);
  assert.deepEqual(map.bounds, review.sources.osm.bounds);
  assert.equal(map.acquired, review.sources.osm.acquired);
  assert(!Object.hasOwn(map.counts, source));
  const seen = new Set();
  for (const row of review.applied) {
    const p = map.polygons[row.mapIndex];
    assert(p?.id === row.id && !seen.has(row.id) && p.kind === 'building' &&
      !p.name && p.heightSource === 'fallback' && p.height === 12 && p.minHeight === 0 &&
      digest([p.points, p.holes ?? []]) === row.outlineSha256,
      'Footprint changed since Blender review, rematch before rebuilding: ' + row.id);
    assert(['high', 'medium'].includes(row.confidence) && Number.isFinite(row.height) &&
      row.height > 0 && row.height <= 80 && row.height !== p.height);
    seen.add(row.id);
  }
  assert(seen.size && map.counts.fallback >= seen.size);
  for (const row of review.applied) {
    const p = map.polygons[row.mapIndex];
    p.height = row.height;
    p.heightSource = source;
  }
  map.counts.fallback -= seen.size;
  map.counts[source] = seen.size;
  return { [source]: { ...review.sources[source], buildings: seen.size }, ...applyCrystalHeights(map) };
}
