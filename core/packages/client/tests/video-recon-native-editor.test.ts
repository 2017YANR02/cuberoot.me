import { expect, test } from 'vitest';
import { nativeEditorQuery } from '@/lib/video-recon/native-review-runtime';
import { encodeUrlAlg } from '@/lib/cubedb-url';

test.each([
  ['333', 'cfop', '3x3', 'CFOP', false],
  ['333oh', 'roux', 'oh', 'Roux', true],
  ['333oh', 'zz', 'oh', 'ZZ', false],
] as const)('offline editor passes %s and %s without changing the scramble source', (event, method, id, label, inferred) => {
  const query = new URLSearchParams(nativeEditorQuery(event, method, inferred, "R U'", "U R' // &"));
  expect(Object.fromEntries(query)).toEqual({
    event: id, method: label, [inferred ? 'generic' : 'scramble']: encodeUrlAlg("R U'"), alg: encodeUrlAlg("U R' // &"),
  });
});
