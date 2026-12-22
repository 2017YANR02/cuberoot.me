import { readFileSync } from 'node:fs';
import type { AlgFile } from '@cuberoot/shared/alg';

// Keep the large workbook out of the TypeScript program. Use the same
// on-disk fixture and AlgFile contract as the ground-truth tests.
export const libraries: Record<string, AlgFile> = JSON.parse(
  readFileSync(new URL('./fixtures/recon-workbook/libraries.json', import.meta.url), 'utf8'),
);
