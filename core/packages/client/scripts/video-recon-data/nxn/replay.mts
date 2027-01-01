import { nativeJob } from './native-job.mts';
import { verifyReplay } from './verify-replay.mts';
import { write } from './job.mts';

const [root, folder, mode = 'render', elapsed = '0'] = process.argv.slice(2);
const job = nativeJob(root);
const segment = mode === 'render' ? (await import('./segments.mts')).segmentSolve : undefined;
const result = await verifyReplay(job, folder, Number(elapsed), segment);
write(job, folder + (segment ? '/replay.json' : '/oriented.json'), JSON.stringify(result));
const { steps, rotations } = result;
console.log(root.split('/').at(-1), folder, result.initialGrip, { steps, rotations }, 'solved');
