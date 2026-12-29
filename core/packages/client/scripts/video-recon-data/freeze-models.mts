/** Installer for reviewed local model exports. In a clean checkout the
 * default check requires only the project files, not any training media.
 * Check every input before replacing any output. */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const models = [
  ['color-weights.json', 'color/runs/train-v8/color-weights.json', '4f4ee367b4d3d0c9729e50842b7e3982b1bd6fb109bab0a7d4221efaf103d648'],
  ['locator-weights.generated.json', 'locator/runs/locator-v5/export.json', 'a2ef44f676ff03d96ecf557197e0ce6a654d31ade1f6a9c20f4ff214ac18fcb3'],
  ['locator-pose-weights.generated.json', 'locator/runs/pose-v3/export.json', '3f12c0b3af8934e7035a20e3356a799c0105f2e8ac739bfb55ccaada39318d08'],
  ['locator-refine-weights.generated.json', 'locator/runs/refine-v1/export.json', 'ce99a86e5e7f6c4eb7a4a7d529f4b04559975ba7d0bc0525def253a3eeaa4389'],
  ['fto-pose-weights.generated.json', 'fto-pose/runs/pose-v1/export.json', 'b591a6efab7db8c9033756a25539c7fbff06b598328dbca08d91a0aad3279063'],
  ['square-pose.generated.json', 'square/runs/pose3/export.json', 'e70d7f87a059a05b8386437cc1777612deaba557d433ceb18383eb966a47b009'],
  ['square-motion.generated.json', 'square/runs/tempo1/export.json', '0b4217ef3048063c70b849197b7b3ea3aa1fd0cf73f8e984fdea778c4a2a9141'],
  ['square-burst.generated.json', 'square/runs/tempo3b/export.json', '9267d26354619d9bf91ada715839165a65898188a5989e49400a5f4da1de8e3e'],
  ['turn-prior.generated.json', 'prior/runs/v2/turn-prior.generated.json', '8e4f094040cf2ee12c612a01d63518ed3648887fda307ec8b4dff6e1102a68e3'],
] as const;

const root = resolve(import.meta.dirname, '../../../../../.local-data/recon-multievent/20261228');
const destination = resolve(import.meta.dirname, '../../lib/video-recon/multi');
const mode = process.argv[2] ?? '--check';
if (process.argv.length > 3 || !['--check', '--check-exports', '--write'].includes(mode)) {
  throw new Error('Expected --check, --check-exports or --write');
}

const verified = models.map(([file, source, digest]) => {
  const target = join(destination, file);
  const path = mode === '--check' ? target : join(root, source);
  const data = readFileSync(path);
  if (createHash('sha256').update(data).digest('hex') !== digest) throw new Error('Unexpected model bytes for ' + file);
  return { target, data };
});
if (mode === '--write') for (const { target, data } of verified) writeFileSync(target, data);
console.log(mode, verified.length, 'reviewed video reconstruction model files');
