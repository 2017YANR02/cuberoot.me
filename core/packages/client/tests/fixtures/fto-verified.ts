import { verifiedFtoMigration } from '../../../../scripts/client-artifact-paths.mjs';
import { readFileSync } from 'node:fs';
import type { AlgCase, AlgFile } from '@cuberoot/shared/alg';

// Keep a single copy of the data. Exercise exactly what the importer will
// store, including the references from TCP to the 1L3T T group.
const sql = readFileSync(verifiedFtoMigration, 'utf8');
const methods = JSON.parse(sql.split('$fto_methods$')[1]) as Array<Pick<AlgCase, 'setup' | 'algs'> & { key: string }>;
const links = JSON.parse(sql.split('$fto_cases$')[1]) as Array<Pick<AlgCase, 'name' | 'subgroup' | 'sticker'> & { key: string; slug: string; position: number }>;
const table = new Map(methods.map(item => [item.key, item]));

export const verifiedFtoMethodSets = table.size;
export const verifiedFtoFiles: AlgFile[] = [...new Set(links.map(link => link.slug))].map(set => ({
  puzzle: 'fto', set, source: '0424', scrapedAt: '',
  cases: links.filter(link => link.slug === set).sort((a, b) => a.position - b.position)
    .map(({ key, name, subgroup, sticker }, id) => {
      const { setup, algs } = table.get(key)!;
      return { id: id + 1, name, subgroup, sticker, setup, algs };
    }),
}));
