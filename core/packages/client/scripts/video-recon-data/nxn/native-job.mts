import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Job } from './job.mts';

export function nativeJob(root: string, input = join(root, 'input.json')): Job {
  const path = (name: string) => name === 'input.json' ? input : join(root, name);
  return {
    report: console.log,
    has: name => existsSync(path(name)),
    get: name => readFileSync(path(name)),
    set(name, value) {
      const target = path(name);
      writeFileSync(target + '.part', value);
      renameSync(target + '.part', target);
    },
  };
}
