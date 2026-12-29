/** New Blender sequences reserved for a frozen camera estimator. Reuse the
 * pinned generator and local monitoring, keeping this split separate from
 * colour development and end-to-end release checks. From core/, invoke with
 * node --import tsx packages/client/scripts/video-recon-data/locator-audit.mts
 * --job DIR --name NAME. Only the local synthetic data directory receives
 * rendered media. Never overwrite a previous sequence. */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { dataRoot, splitTakes, synthetic } from './color-data.mts';
import { runDirectory } from './sets.mts';
import { runLocal } from './training-monitor.mts';

const cases: [string,number,string][] = [
  ['444', 9342411, "Lw' U2 R2 Fw D' B2"],
  ['555', 9342542, "F' Uw L2 Rw' U B"],
  ['666', 9342663, "3Fw U2 L' Dw2 B Rw'"],
  ['777', 9342794, "Bw 3Dw' R U2 Lw F'"],
];
export const auditTakes = cases.map(([puzzle,seed,scramble])=>({
  puzzle, seed, scramble, name:'locator-audit-'+puzzle,
}));

export function checkAuditTake(name: string) {
  const item = auditTakes.find(v=>v.name === name);
  const take = JSON.parse(readFileSync(join(synthetic,name,'take.json'),'utf8'));
  if (!item || take.puzzle !== item.puzzle || take.seed !== item.seed ||
      take.scramble.join(' ') !== item.scramble || take.fps !== 30 || take.frameCount !== 41 ||
      take.handSource !== 'stew' || take.hands !== 'both') throw new Error('Unexpected audit clip ' + name);
}

async function main() {
  const {values} = parseArgs({options:{name:{type:'string'}, job:{type:'string', default:'recon-locator'}}});
  const job = resolve(dataRoot,values.job);
  if (!values.name || !job.startsWith(dataRoot+'/')) throw new Error('Expected --job DIR --name NAME');
  const out = runDirectory(join(job,'runs'),values.name);
  for (const name of [...splitTakes('train'), ...splitTakes('val')]) {
    const path = join(synthetic,name,'take.json');
    if (!existsSync(path)) continue;
    const info = JSON.parse(readFileSync(path,'utf8'));
    if (auditTakes.some(t=>info.seed === t.seed || info.scramble.join(' ') === t.scramble))
      throw new Error('Camera or scramble collision with ' + name);
  }
  const tasks = auditTakes.flatMap(({puzzle,seed,scramble,name})=>{
    const path = join(synthetic,name), expected = join(path,'complete.json');
    if (existsSync(expected)) {
      checkAuditTake(name);
      return [];
    }
    if (existsSync(path)) throw new Error('Incomplete previous clip ' + name);
    return [{name, expected, binary:process.execPath, args:[
      '--import', import.meta.resolve('tsx'), join(import.meta.dirname,'run.mts'), 'clip',
      '--name', name, '--puzzle', puzzle, '--seed', String(seed), '--scramble', scramble,
      '--hand-source', 'stew', '--hands', 'both', '--fps', '30', '--frames-per-move', '4',
      '--size', '320', '--samples', '6',
    ]}];
  });
  if (tasks.length) await runLocal(job,out,tasks);
  for (const {name} of auditTakes) checkAuditTake(name);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await main();
