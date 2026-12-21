import { m2pScrambleForFacelets } from '@/lib/m2p-scramble';

const channel = self as unknown as DedicatedWorkerGlobalScope;

channel.onmessage = async ({ data }: MessageEvent<string>) => {
  try {
    // The input is the relative transformation, not the target scramble.
    channel.postMessage(await m2pScrambleForFacelets(data, { maxDepth: 21, probeMax: 5000 }));
  } catch {
    channel.postMessage(null);
  }
};
