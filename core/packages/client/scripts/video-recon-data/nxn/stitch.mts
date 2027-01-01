import { searchPair } from './parallel.mts';
import { nativeJob } from './native-job.mts';
import { stitch } from './join-paths.mts';

const [root, output, arg1, arg2] = process.argv.slice(2);
if (arg1 === '--parallel') {
  await stitch(nativeJob(root), output, output, output, {
    searchPair, commands: JSON.parse(arg2),
  });
} else {
  await stitch(nativeJob(root), output, arg1, arg2);
}
