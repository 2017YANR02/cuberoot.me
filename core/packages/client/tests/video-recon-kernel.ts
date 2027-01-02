import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Kernel } from '@/lib/video-recon/multi/native/kernel';

export const testKernel = await Kernel.fromBytes(
  readFileSync(join(import.meta.dirname, '../public/vendor/video-recon/nxn/kernel.wasm')),
);
