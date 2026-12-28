#!/usr/bin/env node
/**
 * Print the guided tour's actual Web Audio graph without multiplayer,
 * network requests, microphone input, system volume or wall-clock timing.
 * node design/space/scripts/x5_tour_audio.mjs .tmp/cache/x5-tour.wav
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const output = process.argv[2];
if (!output?.endsWith('.wav')) throw new Error('Expected a WAV output path');
const core = fileURLToPath(new URL('../../../core/', import.meta.url));
const client = join(core, 'packages/client');
const { buildSync } = createRequire(join(core, 'package.json'))('esbuild');
const { chromium } = createRequire(join(client, 'package.json'))('@playwright/test');
const bundle = buildSync({
  stdin: {
    contents: `export * from './space-company-sound';
      export * from './space-x5-walkthrough';
      export { SpaceSoundMixer } from './space-sound-mixer';`,
    resolveDir: join(client, 'app/[lang]/space'), loader: 'ts',
  },
  bundle: true, platform: 'browser', format: 'iife', target: 'es2022', write: false, globalName: 'X5',
});
const samples = ['x5-room', 'x5-cooler', 'x5-shoes'].map(key =>
  [key, readFileSync(join(client, 'public/assets/space/sounds', key + '.mp3')).toString('base64')]);

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const report = await page.evaluate(async clips => {
    const { SpaceSoundMixer, officeField, officeFootfall, tourFootfall,
      sampleX5Walkthrough, X5_WALKTHROUGH_DURATION: duration } = window.X5;
    const context = new OfflineAudioContext(2, Math.round(duration * 48000), 48000);
    const samples = new Map(await Promise.all(clips.map(async ([name, encoded]) => {
      const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
      return [name, await context.decodeAudioData(bytes.buffer)];
    })));
    const mixer = new SpaceSoundMixer(() => {}, {context, samples});
    mixer.level(1);
    let steps = 0;
    const update = frame => {
      const t = frame / 30;
      const { position: [x, y, z], target: [tx, , tz] } = sampleX5Walkthrough(t);
      const length = Math.hypot(tx - x, tz - z) || 1;
      const eye = {x, y, z};
      officeField(mixer, eye, {x: (z - tz) / length, z: (tx - x) / length});
      const step = tourFootfall((frame - 1) / 30, t);
      if (step !== undefined) {
        if (step.step !== steps++) throw new Error('Missed a step at ' + t);
        officeFootfall(mixer, eye, step);
      }
    };
    // Pause at successive audio blocks so the normal voice limits, filters
    // and reflection tails run exactly as during an uninterrupted walk.
    update(0);
    let pause = context.suspend(1 / 30);
    const rendered = context.startRendering();
    for (let i = 1; i / 30 < duration; i++) {
      await pause;
      update(i);
      if ((i + 1) / 30 < duration) pause = context.suspend((i + 1) / 30);
      await context.resume();
    }
    const audio = await rendered;
    const left = audio.getChannelData(0), right = audio.getChannelData(1);
    const out = new Float32Array(audio.length * 2);
    let peak = 0;
    for (let i = 0; i < audio.length; i++) {
      out[2*i] = left[i];
      out[2*i+1] = right[i];
      peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
    }
    if (!steps || !(peak > 0)) throw new Error('Invalid tour mix');
    window.pcm = new Uint8Array(out.buffer);
    return {steps, peak, duration, bytes: out.byteLength};
  }, samples);
  const chunks = [];
  const size = 384000;
  for (let offset = 0; offset < report.bytes; offset += size) {
    const chunk = await page.evaluate(([start, size]) => {
      let binary = '';
      for (let i = start; i < start + size; i += 12000)
        binary += String.fromCharCode(...window.pcm.subarray(i, i + 12000));
      return btoa(binary);
    }, [offset, size]);
    chunks.push(Buffer.from(chunk, 'base64'));
  }
  const input = Buffer.concat(chunks);
  if (input.length !== report.bytes) throw new Error('Incomplete audio pass');
  const encode = spawnSync('ffmpeg', ['-v','error','-n','-f','f32le','-ar','48000','-ac','2','-i','pipe:0',
    '-af', 'afade=t=out:st=' + (report.duration - .65) + ':d=0.65', '-c:a','pcm_f32le',output], {input});
  if (encode.status !== 0) throw encode.error ?? new Error(encode.stderr.toString());
  console.log(JSON.stringify({...report, output}));
} finally {
  await browser.close();
}
