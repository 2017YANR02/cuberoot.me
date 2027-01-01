import { openSync, readSync, closeSync, writeFileSync, renameSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { assert, json } from './job.mts';
import { nativeJob } from './native-job.mts';
import { measure } from './proposals.mts';

const [folder, cache, input, duration] = process.argv.slice(2);
const job = nativeJob(folder, input);
const { side, frames } = json(job, 'crop');
const movie = join(cache, 'pixels.bgr');
const stride = side * side * 3;
assert(statSync(movie).size === stride * frames);
const bytes = Buffer.alloc(stride), fd = openSync(movie, 'r');
const preview = process.env.CUBEROOT_TRACKING_PREVIEW;
try {
  measure(job, i => {
    assert(readSync(fd, bytes, 0, stride, i * stride) === stride);
    return bytes;
  }, Number(duration), preview ? sample => {
    writeFileSync(preview + '.tmp', JSON.stringify(sample));
    renameSync(preview + '.tmp', preview + '.json');
  } : undefined);
} finally {
  closeSync(fd);
}
