import { readFile, writeFile } from 'node:fs/promises';
import { apple, play } from './providers.ts';
import { ReportError } from './reports.ts';
import { readStoreState, storeTotals, type StoreState } from '../../packages/shared/src/store-sync.ts';

const [provider, input, output] = process.argv.slice(2);
if (provider !== 'apple' && provider !== 'play') throw new Error('Unknown store');
const raw = await readFile(input, 'utf8');
// Abort before writing if the saved checkpoint itself cannot be read safely.
const previous = raw ? readStoreState(provider, raw) : undefined;
const checkedAt = new Date().toISOString();
let next: StoreState;
try {
  const data = await (provider === 'apple' ? apple : play)(previous);
  next = readStoreState(provider, JSON.stringify({ ...data, checkedAt, lastSuccessAt: checkedAt, status: 'ok' }));
  const [total] = storeTotals(provider, next.days);
  console.log(provider, 'report through', total.date);
} catch (error) {
  // Do not log response bodies, signed links, raw rows, or credential errors in public CI.
  const status = error instanceof ReportError ? error.message : 'unavailable';
  next = { days: {}, ...previous, checkedAt, status };
  console.error(provider, status);
  // A provider without reporting credentials is pending setup, independent of the other job.
  if (status !== 'credentials' || previous?.lastSuccessAt) process.exitCode = 1;
}
await writeFile(output, JSON.stringify(next), { flag: 'wx', mode: 0o600 });
