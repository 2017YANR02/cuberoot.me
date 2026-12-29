/**
 * From core/, with local public audit, refreshed metadata and three
 * candidate exclusion files present, run
 * node --import tsx packages/client/scripts/video-recon-data/turn-prior-train.mts \
 *   recon-completion-audit-2026-11-13 recon-multievent/20261228 v1
 * Review the report before promoting turn-prior.generated.json.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { runDirectory } from './sets.mts';
import { runLocal } from './training-monitor.mts';
import { digest, readHistories, select } from './turn-prior-corpus.mts';
import { evaluate, fit, fitSettings } from './turn-prior-fit.mts';

const root = resolve(import.meta.dirname, '../../../../../.local-data');
const [source, base, name, stage] = process.argv.slice(2);
if (!source || !base || !name) throw new Error('Expected AUDIT EVIDENCE RUN_NAME under .local-data');
const audit = resolve(root, source), evidence = resolve(root, base);
if (![audit, evidence].every(path => path.startsWith(root + '/'))) throw new Error('Use .local-data');
const job = join(evidence, 'prior');
const out = runDirectory(join(job, 'runs'), name);
const model = join(out, 'turn-prior.generated.json');
const save = (file: string, value: object) =>
  writeFileSync(join(out, file), JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });

if (!stage) {
  await runLocal(job, out, ['train', 'validate'].map(task => ({
    name: task, expected: join(out, task + '.json'), binary: process.execPath,
    args: ['--max-old-space-size=192', '--import', import.meta.resolve('tsx'), import.meta.filename,
      source, base, name, task],
  })));
} else {
  const split = select(audit, evidence);
  if (stage === 'train') {
    save('split.json', split);
    const { histories, texts, report } = readHistories(audit, split.train);
    if (histories.length < 50) throw new Error('Insufficient training examples');
    const start = performance.now();
    const weights = JSON.stringify(fit(histories)) + '\n';
    const elapsedMs = performance.now() - start;
    writeFileSync(model, weights, { flag: 'wx' });
    const summary = {
      ...report, settings: fitSettings, elapsedMs, bytes: weights.length, gzipBytes: gzipSync(weights).length,
      modelSha256: digest(weights), historyDigests: [...texts], maxRssKiB: process.resourceUsage().maxRSS,
    };
    save('train.json', summary);
    console.log('Fitted outer-turn model', report.histories, report.outer, summary.modelSha256);
  } else if (stage === 'validate') {
    // Separate process. The frozen artifact and selection must match the
    // finished training run before any validation text is decoded.
    const original = JSON.parse(readFileSync(join(out, 'split.json'), 'utf8'));
    const trained = JSON.parse(readFileSync(join(out, 'train.json'), 'utf8'));
    const weights = readFileSync(model, 'utf8');
    if (JSON.stringify(split) !== JSON.stringify(original) || digest(weights) !== trained.modelSha256)
      throw new Error('Split or model changed after training');
    const { histories, texts, report } = readHistories(audit, split.valid);
    if (histories.length < 10 || report.sha256 !== trained.sha256) throw new Error('Inconsistent validation sample');
    if (trained.historyDigests.some((hash: string) => texts.has(hash))) throw new Error('Repeated text across splits');
    const scores = evaluate(histories, JSON.parse(weights));
    save('validate.json', {
      ...report, scores, modelSha256: digest(weights), maxRssKiB: process.resourceUsage().maxRSS,
      overlap: { solver: 0, competition: 0, record: 0, normalizedText: 0 },
    });
    console.log('Independent text validation', scores);
  } else throw new Error('Unknown stage');
}
