// From packages/client: node scripts/deskpet-rootbeast/render-light-bridge.mjs
// Requires Chromium (Playwright) and ffmpeg with libx264. No runtime WebGL.
import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const dir = path => fileURLToPath(new URL(path, import.meta.url));
const cache = dir('../../../../../.tmp/png/rootbeast-cloud/');
const output = dir('../../public/deskpet/rootbeast-light-bridge');
mkdirSync(cache,{recursive:true});
const { outputFiles } = await build({
  entryPoints:[dir('light-bridge.ts')], bundle:true, format:'iife', globalName:'film', write:false,
});
const browser = await chromium.launch();
const count = 90;
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content:outputFiles[0].text });
  const coat = readFileSync(dir('../../public/deskpet/rootbeast/coat.png')).toString('base64');
  await page.evaluate(async data => { window.draw = await film.bridge(data); }, 'data:image/png;base64,'+coat);
  for (let i=0;i<count;i++) {
    if (process.argv.includes('--sample') && ![0,6,14,21,27,31,38,43,50,65,78,89].includes(i)) continue;
    const frame = await page.evaluate(t=>window.draw(t),i/count);
    writeFileSync(cache+String(i).padStart(3,'0')+'.png',Buffer.from(frame,'base64'));
  }
} finally { await browser.close(); }
if (!process.argv.includes('--sample')) {
  await sharp(cache+'000.png').resize(540).webp({quality:82}).toFile(output+'.webp');
  execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','25','-i',cache+'%03d.png',
    '-frames:v',String(count),'-vf','scale=720:432:flags=lanczos','-pix_fmt','yuv420p',
    '-c:v','libx264','-preset','slow','-crf','26','-movflags','+faststart','-an',output+'.mp4']);
}
