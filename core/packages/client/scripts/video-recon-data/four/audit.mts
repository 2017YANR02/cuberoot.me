/** Score saved results in a separate process. This is the only command which
 * consumes reference solutions. Do not import it in the inference code. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { scoreFourReplay } from './verify.mts';

const file = process.argv[2];
if (!file || process.argv.length !== 3 || file === '--help') {
  console.error('node --import tsx packages/client/scripts/video-recon-data/four/audit.mts cases.json');
  if (file !== '--help') process.exitCode = 2;
} else {
  const cases = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert(Array.isArray(cases) && cases.length, 'Expected a nonempty list of reference cases');
  const seen = new Set<string>();
  type Score = Awaited<ReturnType<typeof scoreFourReplay>>;
  const results: (Score & {
    replay: string;
    mode: 'given' | 'unknown';
    sha256: string;
    inputMatches: boolean;
    clockValid: boolean;
  })[] = [];
  for (const { replay, mode, scramble, solution } of cases) {
    assert(mode === 'given' || mode === 'unknown', 'Expected given or unknown');
    const source = fs.realpathSync(path.resolve(path.dirname(file), replay));
    assert(!seen.has(source), 'Duplicate replay file');
    seen.add(source);
    const recording = fs.readFileSync(source);
    const data = JSON.parse(recording.toString());
    const result = await scoreFourReplay(data, scramble, solution);
    const supplied = mode === 'given';
    const expectedInput = supplied ? scramble.trim() : '';
    const inputMatches =
      data.status === (supplied ? 'matched' : 'inferred') &&
      (data.inputScramble === undefined || data.inputScramble === expectedInput) &&
      (!supplied || data.scramble === expectedInput);
    const times = data.frameTimes;
    const clockValid =
      Array.isArray(times) &&
      times.length === data.frames &&
      times.length > 0 &&
      times.every((t: number, i: number) => Number.isFinite(t) && t >= 0 && (!i || t > times[i - 1])) &&
      data.moves.every((m: { start: number; end: number }) => m.start >= 0 && m.end <= times.at(-1) + 1e-5) &&
      (!data.range ||
        (times[0] >= data.range.start - 1e-5 &&
          times.at(-1) < data.range.end + 1e-5 &&
          data.moves.every((m: { start: number }) => m.start >= data.range.start - 1e-5)));
    results.push({
      replay,
      mode,
      sha256: createHash('sha256').update(recording).digest('hex'),
      inputMatches,
      clockValid,
      ...result,
      pass: result.pass && inputMatches && clockValid,
    });
  }
  const summary = Object.fromEntries(
    ['given', 'unknown'].map((mode) => {
      const rows = results.filter((r) => r.mode === mode);
      return [
        mode,
        {
          passed: rows.filter((r) => r.pass).length,
          total: rows.length,
          hits: rows.reduce((n, r) => n + r.hits, 0),
          expected: rows.reduce((n, r) => n + r.expected, 0),
        },
      ];
    }),
  );
  const pass = results.every((r) => r.pass);
  console.log(JSON.stringify({ pass, summary, results }, null, 2));
  if (!pass) process.exitCode = 1;
}
