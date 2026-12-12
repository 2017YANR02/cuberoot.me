/** Split whole matched takes. Each side trains separately and sees the same pooled validation set. */
import { constants, copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const sources = ['stew', 'sim'];
const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));

export function runDirectory(base: string, name: string) {
  if (!/^[A-Za-z0-9][\w-]{0,99}$/.test(name)) throw new Error('Choose a simple run name');
  return join(base, name);
}

function validatePose(path: string, classes: number) {
  const text = readFileSync(path, 'utf8').trim();
  if (!text) return; // A fully occluded image can be background.
  for (const row of text.split('\n')) {
    const [id, ...rest] = row.trim().split(/\s+/).map(Number);
    if (!Number.isInteger(id) || id < 0 || id >= classes || rest.length !== 7 ||
        !rest.slice(0, 6).every(x => x >= 0 && x <= 1) || ![1, 2].includes(rest[6])) {
      throw new Error('Invalid YOLO Pose label in ' + path);
    }
  }
}

export function buildSets(base: string, name: string, train: string, val: string) {
  const out = runDirectory(base, name);
  const seeds = new Set<number>();
  const pairs = [train, val].flatMap((list, split) => list.split(',').map(id => {
    const dir = runDirectory(base, id);
    const pair = read(join(dir, 'pair.json'));
    if (!Number.isInteger(pair.frames) || pair.frames < 1 || !Number.isInteger(pair.seed) ||
        !Array.isArray(pair.classes) || !pair.classes.length) throw new Error('Invalid pair manifest: ' + id);
    if (seeds.has(pair.seed)) throw new Error('Repeated take or seed: ' + id);
    seeds.add(pair.seed);
    for (const source of sources) {
      const take = read(join(dir, source, 'take.json'));
      const complete = read(join(dir, source, 'complete.json'));
      if (take.handSource !== source || take.seed !== pair.seed || take.puzzle !== pair.puzzle ||
          take.frameCount !== pair.frames || complete.frames !== pair.frames || JSON.stringify(take.classes) !== JSON.stringify(pair.classes)) {
        throw new Error('Incomplete or mismatched take: ' + id);
      }
    }
    return { ...pair, id, split: split ? 'val' : 'train' };
  }));
  const { classes, puzzle } = pairs[0];
  if (pairs.some(p => p.puzzle !== puzzle || JSON.stringify(p.classes) !== JSON.stringify(classes))) {
    throw new Error('Choose pairs for one puzzle with the same class order');
  }
  mkdirSync(out);
  for (const folder of ['images', 'labels']) {
    for (const group of [...sources, 'val']) mkdirSync(join(out, folder, group), { recursive: true });
  }
  for (const { id, split, frames } of pairs) {
    console.log(`[${split}] ${id}: ${frames} matched frames`);
    for (const source of sources) {
      const dest = split === 'val' ? 'val' : source;
      const dir = runDirectory(base, id);
      for (let i = 0; i < frames; ++i) {
        const frame = String(i).padStart(6, '0');
        const stem = (split === 'val' ? source + '-' : '') + id + '-' + frame;
        const label = join(dir, source, 'pose', frame + '.txt');
        validatePose(label, classes.length);
        copyFileSync(join(dir, source, 'images', frame + '.png'), join(out, 'images', dest, stem + '.png'), constants.COPYFILE_FICLONE);
        copyFileSync(label, join(out, 'labels', dest, stem + '.txt'), constants.COPYFILE_FICLONE);
      }
    }
  }
  for (const source of sources) {
    const dataset = { path: out, train: 'images/' + source, val: 'images/val', names: classes, kpt_shape: [1, 3] };
    writeFileSync(join(out, source + '.yaml'), JSON.stringify(dataset, null, 2) + '\n');
  }
  writeFileSync(join(out, 'splits.json'), JSON.stringify(pairs, null, 2) + '\n');
  console.log(out);
}

/** One training example per instant, alternating sources without adding frames or changing validation. */
export function mixSets(dataset: string, dest: string) {
  const configs = sources.map(s => read(join(dataset,s+'.yaml')));
  const lists = sources.map(s => readdirSync(join(dataset,'images',s)).filter(p=>p.endsWith('.png')).sort());
  const split = read(join(dataset,'splits.json'));
  const count = split.reduce((n:number, row:{split:string;frames:number})=>n+(row.split==='train'?row.frames:0),0);
  if (!count || count!==lists[0].length || JSON.stringify(lists[0])!==JSON.stringify(lists[1]) ||
      JSON.stringify(configs[0].names)!==JSON.stringify(configs[1].names) || configs[0].val!==configs[1].val) {
    throw new Error('Mismatched paired training sets');
  }
  mkdirSync(dest);
  for (const folder of ['images','labels']) mkdirSync(join(dest,folder,'mixed'), {recursive:true});
  const rows = lists[0].map((image,i)=>{
    const source = sources[i%2];
    for (const [folder,file] of [['images',image],['labels',image.replace(/\.png$/,'.txt')]]) {
      copyFileSync(join(dataset,folder,source,file),join(dest,folder,'mixed',file),constants.COPYFILE_FICLONE);
    }
    return {image,source};
  });
  writeFileSync(join(dest,'mixed.yaml'),JSON.stringify({...configs[0],path:dest,train:'images/mixed',val:join(dataset,configs[0].val)},null,2));
  writeFileSync(join(dest,'sources.json'),JSON.stringify(rows,null,2));
  writeFileSync(join(dest,'splits.json'),JSON.stringify(split,null,2));
}
