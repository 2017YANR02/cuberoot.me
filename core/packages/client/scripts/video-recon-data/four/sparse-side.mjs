import { runReader } from '../../../lib/video-recon/multi/native/reader-runtime.ts';

self.onmessage = async ({ data: { binary, reverse, env, inputs, args } }) => {
  self.onmessage = null;
  try {
    const result = await runReader({
      name: reverse ? 'four-reverse' : 'four-tracker', binary, args, env,
      inputs: new Map(inputs), preview: preview => self.postMessage({ preview }),
    });
    const { code, stdout, stderr } = result;
    if (code !== 0) return self.postMessage({ code, stderr });
    const outputs = args.length <= 5 ? [args.at(-1)] : [args[8] + '.dat'];
    if (args[0] === 'pickup') outputs.push(args[8] + '.beam');
    self.postMessage({ code, stdout, stderr, outputs: outputs.map(file => [file, result.text(file)]) });
  } catch (error) {
    self.postMessage({ code: -1, stderr: String(error) });
  }
};
