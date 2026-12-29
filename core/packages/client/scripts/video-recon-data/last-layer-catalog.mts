/** Extract the outer-only PLL algorithms from the site's public ZBLL
 * catalog. No solver table, video annotation, or reconstruction is used.
 * From core/ use node --import tsx packages/client/scripts/video-recon-data/last-layer-catalog.mts
 * and add --write to regenerate the compact client asset. */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { cleanReconAlgForPlayer } from '@cuberoot/shared/recon-completion';
import { orientedFaceColors } from '@cuberoot/shared/timer/cube-orientation';
import { cubeGeometry } from '../../lib/video-recon/multi/cube-geometry.ts';
import { playTurns } from '../../lib/video-recon/multi/geometry.ts';

const client = resolve(import.meta.dirname, '../..');
const source = join(client, 'public/data/double-zbll');
const { casesFile, casesSha256 } = JSON.parse(readFileSync(join(source, 'manifest.json'), 'utf8'));
const data = readFileSync(join(source, casesFile), 'utf8');
if (createHash('sha256').update(data).digest('hex') !== casesSha256) throw new Error('Unexpected catalog bytes');
interface Case { name: string; subgroup: string; algs: { alg: string }[][] }
const pll = (JSON.parse(data).cases as Case[]).filter(c => c.subgroup.startsWith('PLL/'));
const puzzle = cubeGeometry(3);

function normalize(algorithm: string) {
  const tokens = cleanReconAlgForPlayer(algorithm).trim().split(/\s+/);
  const body: string[] = [];
  let rotations = '';
  for (const raw of tokens) {
    const token = raw.replace(/2'$/, '2');
    if (/^[xyz](?:'|2)?$/.test(token)) { rotations += ' ' + token; continue; }
    if (!/^[URFDLB](?:'|2)?$/.test(token)) return;
    const map = orientedFaceColors(rotations);
    body.push(map[token[0] as keyof typeof map] + token.slice(1));
  }
  // Any AUF on either side will be inferred from the recording.
  while (body.at(0)?.startsWith('U')) body.shift();
  while (body.at(-1)?.startsWith('U')) body.pop();
  if (body.length < 6 || body.length > 24 || body.some((t, i) => t[0] === body[i - 1]?.[0])) return;
  const state = playTurns(puzzle, body);
  // A true PLL changes only the side stickers in the uppermost row.
  const changed = puzzle.slots.filter((_, i) => state[i] !== puzzle.solved[i]);
  if (changed.length < 2 || !changed.every(s => Math.abs(s.center[1] - 1) < .01)) return;
  return body;
}

const catalog = pll.map(c => {
  const variants: string[] = [];
  const seen = new Set<string>();
  for (const entry of c.algs[0]) {
    const body = normalize(entry.alg);
    if (!body || seen.has(body.join(' '))) continue;
    variants.push(body.join(' '));
    for (const rotation of ['', 'y', 'y2', "y'"]) {
      const map = orientedFaceColors(rotation);
      seen.add(body.map(t => map[t[0] as keyof typeof map] + t.slice(1)).join(' '));
    }
    if (variants.length === 2) break;
  }
  if (!variants.length) throw new Error('No outer-only algorithm for ' + c.name);
  return { name: c.name, variants };
});
if (catalog.length !== 21) throw new Error('Expected 21 PLL cases');
const text = JSON.stringify(catalog, null, 2) + '\n';
const file = join(client, 'lib/video-recon/multi/last-layer-catalog.generated.json');
if (process.argv.includes('--write')) writeFileSync(file, text);
if (readFileSync(file, 'utf8') !== text) throw new Error('Regenerate the PLL catalog');
console.log({ casesFile, casesSha256, cases: catalog.length, variants: catalog.flatMap(c => c.variants).length });
