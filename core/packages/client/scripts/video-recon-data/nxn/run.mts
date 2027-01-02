/** One fresh worker job with the same resource lock as the four-layer CLI. */
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { runReview } from '../review-local.mts';

const {
  values: { id, selection },
  positionals,
} = parseArgs({
  allowPositionals: true,
  options: { id: { type: 'string' }, selection: { type: 'string' } },
});
if (!id || !selection || positionals.length !== 3)
  throw Error('Use MOVIE OUT REQUEST.json --id ID --selection review.json');
const [file, out, request] = positionals;
await runReview({ id, selection, file, out, input: JSON.parse(readFileSync(request, 'utf8')) });
