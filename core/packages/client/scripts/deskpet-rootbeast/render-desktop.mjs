import { rootbeastNavigationImages as ios } from '../../../../scripts/client-artifact-paths.mjs';
// From packages/client: node scripts/deskpet-rootbeast/render-desktop.mjs [scene ids...]
import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { renderRigs } from './desktop-rigs.mjs';

const dir = path => fileURLToPath(new URL(path, import.meta.url));
const output = dir('../../public/deskpet/rootbeast-3d/');
const manifest = JSON.parse(readFileSync(dir('../../public/deskpet/rootbeast/manifest.json')));
const source = dir('../../public/deskpet/');
const motion = JSON.parse(readFileSync(source+'rootbeast-motion/manifest.json'));
const {posters,articulated} = JSON.parse(readFileSync(dir('../../lib/rootbeast3d/desktop.json')));
const rigs = motion.filter(({id}) => articulated.includes(id));
const shots = motion.filter(clip => !rigs.includes(clip)).concat({id:'run',duration:2.4})
  .map(clip => ({...clip,id:'motion/'+clip.id,once:clip.id !== 'run'}));
const ids = process.argv.slice(2);
mkdirSync(output + 'motion',{recursive:true});
const scenes = manifest.filter(({id}) => !ids.length || ids.includes(id));
mkdirSync(output + 'still',{recursive:true});
const { outputFiles } = await build({
  entryPoints:[dir('desktop.ts')], bundle:true, format:'iife', globalName:'film', write:false,
});
const browser = await chromium.launch();
const size = 288;
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content:outputFiles[0].text });
  const coat = readFileSync(dir('../../public/deskpet/rootbeast/coat.png')).toString('base64');
  await page.evaluate(async data => { window.draw = await film.desktop(data); }, 'data:image/png;base64,'+coat);
  async function frame(id,t) {
    const png = await page.evaluate(([name, time])=>window.draw(name, time),[id,t]);
    return sharp(Buffer.from(png,'base64'));
  }
  if (!ids.length || ids.includes('motion') || ids.includes('motion/review-stride')) {
    // Static strip for VideoFrameProgressRing. 0–11 cycle, 12–24 settle, 24 is rest.
    const side = 144;
    const frames = [];
    for (let i=0; i<=24; i++) {
      const image = i < 12 ? await frame('motion/review-stride', i/12)
        : await frame('motion/review-brake', (i-12)/12);
      const rgba = await image.resize(side).ensureAlpha().raw().toBuffer();
      // A clipped tail can bleed into the previous pose when the strip is scaled.
      for (let x=3; x<side*4; x+=4) {
        if (rgba[x] > 16 || rgba[rgba.length-side*4+x] > 16) throw new Error('Cropped review pose '+i);
      }
      frames.push(rgba);
    }
    const result = await sharp(Buffer.concat(frames), {
      raw:{width:side,height:side*frames.length,channels:4},
    }).webp({quality:92,alphaQuality:96}).toFile(output+'motion/review-stride.webp');
    console.log('motion/review-stride',result.size);
  }
  if (!ids.length || ids.includes('cover')) {
    for (const name of ['cover','cover-small']) {
      const image = await frame(name,0);
      await image.webp({quality:91}).toFile(output+name+'.webp');
    }
  }
  if (!ids.length || ids.includes('rigs')) {
    await renderRigs(frame,dir('rigs/'),output,rigs, xml => page.evaluate(s=>film.initialPose(s),xml));
    console.log('Rigs ready');
  }
  for (const {id,poster} of scenes) {
    const still = await frame(id,posters[id] ?? poster);
    await still.clone().webp({quality:92}).toFile(output+'still/'+id+'.webp');
    if (id === 'idle') {
      const portrait = await still.trim({threshold:24}).png().toBuffer();
      await sharp(portrait).resize({width:320}).webp({quality:93}).toFile(output+'portrait.webp');
      mkdirSync(ios,{recursive:true});
      for (const scale of [1,2,3]) {
        await sharp(portrait).resize(30*scale,30*scale,{fit:'contain',background:'#0000'}).png()
          .toFile(ios+'RootbeastNavigation3D@'+scale+'x.png');
      }
    }
  }
  console.log('Posters ready');
  for (const {id,duration,once} of scenes.concat(shots.filter(({id})=>!ids.length || ids.includes('motion') || ids.includes(id)))) {
    const count = Math.round(20 * duration);
    const frames = [];
    const delay = [];
    for (let i=0;i<count;i++) {
      const image = await frame(id, i/(once ? count-1 : count));
      frames.push(await image.resize(size).ensureAlpha().raw().toBuffer());
      delay.push(Math.round((i+1)*duration*1000/count)-Math.round(i*duration*1000/count));
    }
    const result = await sharp(Buffer.concat(frames),{
      raw:{width:size,height:size*count,channels:4,pageHeight:size},
    }).webp({quality:82,alphaQuality:90,effort:3,loop:once ? 1 : 0,delay}).toFile(output+id+'.webp');
    console.log(id, result.size);
  }
} finally { await browser.close(); }
