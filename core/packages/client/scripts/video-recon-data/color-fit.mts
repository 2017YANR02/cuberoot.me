/** Supervised RGB density fitting. Keep the same generated labels for a raw
 * render and its H.264 version. No move, pose or frame index reaches inference. */
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { splitTakes, synthetic } from './color-data.mts';

const { positionals: [stage, out], values } = parseArgs({
  allowPositionals: true,
  options: { camera: { type: 'boolean' }, 'real-check': { type: 'boolean' },
    weights: { type: 'string' }, stress: { type: 'string' }, balance: { type: 'boolean' } },
});
if (!['train', 'score', 'audit'].includes(stage) || !out) throw new Error('Use color-data.mts and the local resource monitor');
const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const save = (name: string, data: unknown) => writeFileSync(join(out, name), JSON.stringify(data, null, 2) + '\n');
const hash = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');
let seed = 0x463a9c75;
const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
const noise = () => (random() + random() + random() - 1.5) * 2;
const byte = (n: number) => Math.max(0, Math.min(255, n + .5 | 0));
const pack = (r: number, g: number, b: number) => (byte(r) << 16) | (byte(g) << 8) | byte(b);
type RGB = [number, number, number];
const rgb = (v: number): RGB => [v >> 16, (v >> 8) & 255, v & 255];
type Target = { id: number; class: string };
type Take = { puzzle: string; size: number; fps: number; frameCount: number; classes: string[]; seed: number; scramble: string[];
  targets: Target[]; handIds: Record<string,number>; handSource: string };
type Item = { name: string; dir: string; take: Take; video: string; sha256: string };

function manifest(split: 'train' | 'val' | 'audit'): Item[] {
  return splitTakes(split).map(name => {
    const dir = join(synthetic, name), video = join(dir, 'solve.mp4');
    const take: Take = read(join(dir, 'take.json'));
    if (!take.frameCount || !(take.fps > 0) || take.frameCount !== read(join(dir, 'complete.json')).frames ||
        !take.classes.every(c => /^[0-9a-f]{6}$/.test(c)) ||
        !take.targets.every((t, i) => t.id === i + 1 && take.classes.includes(t.class)))
      throw new Error('Incomplete or mismatched take ' + name);
    return {name, dir, take, video, sha256: hash(video)};
  });
}
const train = manifest('train'), score = stage !== 'train';
const data = score ? manifest(stage === 'audit' ? 'audit' : 'val') : train;
const seen = stage === 'audit' ? [...train, ...manifest('val')] : train;
if (score && data.some(v => seen.some(t => v.take.seed === t.take.seed || v.sha256 === t.sha256 ||
    (v.take.puzzle === t.take.puzzle && v.take.scramble.join(' ') === t.take.scramble.join(' ')))))
  throw new Error('Training and evaluation clips overlap');
save('input.json', data.map(({name, take, sha256}) => ({name, puzzle:take.puzzle, seed:take.seed, frames:take.frameCount, sha256})));
sharp.cache(false);

async function* frames({ video, take, dir }: Item) {
  const process = spawn('ffmpeg', ['-nostdin', '-v', 'error', '-i', video, '-an', '-fps_mode', 'passthrough',
    '-threads', '2', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], {stdio:['ignore','pipe','inherit']});
  const ended = new Promise<number | null>((done, fail) => { process.once('error', fail); process.once('close', done); });
  const image = Buffer.alloc(take.size * take.size * 3);
  let pos = 0, frame = 0;
  try {
    for await (const buf of process.stdout) for (let start = 0; start < buf.length;) {
      const n = buf.copy(image, pos, start, start + image.length - pos);
      start += n;
      pos += n;
      if (pos < image.length) continue;
      const filename = String(frame).padStart(6, '0') + '.png';
      const { data, info } = await sharp(join(dir, 'instances', filename)).toColourspace('grey16')
        .raw({depth:'ushort'}).toBuffer({resolveWithObject:true});
      if (info.channels !== 1 || info.width !== take.size || info.height !== take.size)
        throw new Error('Bad 16-bit Cryptomatte instance mask ' + filename);
      const mask = new Uint16Array(data.buffer, data.byteOffset, data.byteLength / 2);
      yield {frame, image, mask, filename};
      pos = 0;
      ++frame;
    }
    if (await ended !== 0 || frame !== take.frameCount || pos !== 0) throw new Error('Inconsistent video ' + video);
  } finally {
    if (process.exitCode === null) process.kill();
  }
}

// Bound memory independently of frame count, and avoid large front-facing
// stickers outweighing rare classes in the final prior.
type Reservoir = { seen: number; samples: number[] };
const reservoirs = new Map<string, Reservoir>();
const simHand: Reservoir = {seen:0, samples:[]};
let handSeed = 0x97a53fbc;
const handRandom = () => ((handSeed = (Math.imul(1664525, handSeed) + 1013904223) >>> 0) / 4294967296);
function sample(set: Reservoir, r: number, g: number, b: number, draw: () => number) {
  const index = ++set.seen <= 16000 ? set.seen - 1 : Math.floor(draw() * set.seen);
  if (index < 16000) set.samples[index] = pack(r, g, b);
}
function collect(label: string, r: number, g: number, b: number) {
  let set = reservoirs.get(label);
  if (!set) reservoirs.set(label, set = {seen:0, samples:[]});
  sample(set, r, g, b, random);
}

async function learn(item: Item) {
  const {dir, take} = item, side = take.size;
  const names: string[] = ['', ...take.targets.map(t => t.class)];
  for (const id of Object.values(take.handIds)) names[id] = 'hand';
  for await (const {image, mask, frame, filename} of frames(item)) {
    const raw = frame % 3 === 0
      ? await sharp(join(dir, 'images', filename)).removeAlpha().toColourspace('srgb').raw().toBuffer() : null;
    const gain = .83 + .36 * random(), gamma = .85 + .34 * random();
    const exposure = Array.from({length:3}, () => {
      const balance = gain * (.94 + .12 * random());
      return Uint8Array.from({length:256}, (_, c) => byte(255 * balance * (c / 255) ** gamma));
    });
    for (let i = 2 * side + 2 + frame % 5; i < mask.length - 2 * side - 2; i += 5) {
      const id = mask[i];
      let name = names[id];
      if (name === undefined) throw new Error('Unknown mask id ' + id);
      const k = 3 * i, r = image[k], g = image[k + 1], b = image[k + 2];
      if (!id) {
        const close = [i-2,i+2,i-2*side,i+2*side].some(j => mask[j] > 0 && mask[j] <= take.targets.length);
        if (close && Math.max(r,g,b) < 102 && Math.max(r,g,b) - Math.min(r,g,b) < 54) name = 'seam';
        else if (!close && i % 7 === 0) name = 'background';
        else continue;
      } else if (mask[i-1] !== id || mask[i+1] !== id || mask[i-side] !== id || mask[i+side] !== id) continue;
      collect(name, r, g, b);
      if (name === 'hand' && take.handSource === 'sim') sample(simHand,r,g,b,handRandom);
      if (raw) collect(name, raw[k], raw[k+1], raw[k+2]);
      if (i % 3 === 0) collect(name, exposure[0][r], exposure[1][g], exposure[2][b]);
    }
  }
}

/** A second distribution covers pigment, ambient light and sensor response
 * outside the small Blender scenes. Keep neutral patches near the grey axis. */
function cameraSamples(key: string) {
  const base = rgb(parseInt(key, 16));
  const peak = Math.max(...base), gray = Math.min(...base) === peak;
  const warm = base[0] === peak && base[2] < peak * .3;
  return Array.from({length:3600}, () => {
    // A camera's black level can clip charcoal to black. Glossy medium
    // gray can reflect the key light almost as strongly as white.
    const v = gray && peak < 32 ? peak * random() * 1.3
      : gray && peak < 192 ? peak * (.45 + 1.15 * random())
      : Math.min(252, peak * (.36 + .81 * random()) + (gray ? 0 : 14));
    const gloss = gray ? 0 : random() ** 2 * (warm ? .3 : .52);
    const gamma = .7 + 1.1 * random();
    const gain = gray ? .032 : .065;
    const channels = base.map(value => {
      const color = (value / peak) ** gamma;
      return v * (gloss + (1 - gloss) * color) * (1 + gain * noise()) + noise() * 3;
    }) as RGB;
    return pack(...channels);
  });
}

/** Only labeled RGB patches are used. Read the training manifest directly,
 * verify clip identities and extract at most three 320px frames per clip.
 * No source footage or per-pixel reference survives in the browser model. */
function cameraTraining() {
  type Row = { id: string; sha256: string; frames: [number, string][] };
  type Clip = { id: string; sha256: string; file: string };
  const dir = join(out, '../../..', 'real/train-only');
  const annotations = join(out, '../..', 'real-training.json');
  const { key, annotated }: { key: Record<string,string>; annotated: Row[] } = read(annotations);
  const clips: Clip[] = read(join(dir, 'manifest.json'));
  const patches = new Map<string, number[]>();
  for (const {id, sha256, frames} of annotated) {
    const clip = clips.find(c => c.id === id);
    if (!clip || !/^[a-z0-9]+-\d+$/.test(id) || clip.file !== 'clips/' + id + '.mp4' ||
        clip.sha256 !== sha256 || hash(join(dir, clip.file)) !== sha256)
      throw new Error('Not a verified training clip: ' + id);
    if (!frames.length || frames.length > 3 || !frames.every(([f],i) => Number.isInteger(f) && f >= 0 && (!i || f > frames[i-1][0])))
      throw new Error('Invalid frame order: ' + id);
    const filter = frames.map(([f]) => 'eq(n,' + f + ')').join('+');
    const image = execFileSync('ffmpeg', ['-nostdin','-v','error','-threads','2','-i',join(dir,clip.file),
      '-vf',"select='" + filter + "',scale=320:320:flags=area",'-an','-fps_mode','passthrough',
      '-threads','2','-pix_fmt','rgb24','-f','rawvideo','-']);
    if (image.length !== frames.length * 320 * 320 * 3) throw new Error('Missing camera frames: ' + id);
    frames.forEach(([,points],i) => {
      for (const point of points.split(' ')) {
        const label = key[point[0]], [x,y] = point.slice(1).split(',').map(Number);
        if (!reservoirs.has(label) || ![x,y].every(v => Number.isInteger(v) && v > 0 && v < 319))
          throw new Error('Invalid color annotation: ' + point);
        const offset = ((320 * i + y) * 320 + x) * 3;
        const patch = [0,1,2].map(c => [-321,-320,-319,-1,0,1,319,320,321]
          .map(d => image[offset + c + 3 * d]).sort((a,b) => a-b)[4]) as RGB;
        if (!patches.has(label)) patches.set(label, []);
        patches.get(label)!.push(pack(...patch));
      }
    });
  }
  save('camera.json', { annotations: hash(annotations), clips: annotated.map(r => r.sha256),
    patchCounts: Object.fromEntries([...patches].map(([k,v]) => [k,v.length])) });
  return patches;
}

function augment(patches: number[]) {
  return Array.from({length: 3200}, () => {
    const base = rgb(patches[Math.floor(random() * patches.length)]);
    const gamma = 1 + noise() * .11, exposure = 1 + noise() * .14;
    return pack(...base.map(v => 255 * exposure * (v/255) ** gamma * (1 + noise() * .042) + noise()*2) as RGB);
  });
}

// Reuse part of the measured variation on matching pigments. Keep the
// paired Megaminx blues and greens separate from the six-color scheme.
const related: Record<string,string[]> = {
  ee0000: ['ff0000', 'd0021b'], ffa100: ['ff8000'], fefe00: ['f4f400'],
  '0000f2': ['2266ff', '1f4dff'], '00d800': ['44ee00', '00b53d'], ffffff: ['f0f0f0'],
};

function fit(samples: number[], count: number, variance: number, prior: number) {
  const points = samples.map(rgb);
  // Deterministic K-means++ seeds, Lloyd iterations and full regularized
  // within-cluster covariance. One Gaussian for each lighting mode.
  const centers = [points[Math.floor(random() * points.length)].slice()];
  const best = new Float64Array(points.length).fill(Infinity);
  const distance = (a:number[], b:number[]) => (a[0]-b[0])**2 + (a[1]-b[1])**2 + (a[2]-b[2])**2;
  while (centers.length < count) {
    let sum = 0;
    for (let i=0; i<points.length; i++) sum += best[i] = Math.min(best[i], distance(points[i],centers.at(-1)!));
    if (!sum) break;
    let target = random() * sum, index = 0;
    while (index+1 < best.length && (target -= best[index]) > 0) ++index;
    centers.push(points[index].slice());
  }
  const assignments = new Uint8Array(points.length);
  for (let iteration=0; iteration<24; iteration++) {
    const totals = centers.map(() => [0,0,0,0]);
    let changed = 0;
    for (let i=0; i<points.length; i++) {
      const p = points[i];
      let j = 0, d = Infinity;
      for (let k=0; k<centers.length; k++) {
        const loss = distance(p,centers[k]);
        if (loss < d) { d = loss; j = k; }
      }
      if (assignments[i] !== j) changed++;
      assignments[i] = j;
      const sum = totals[j];
      sum[0] += p[0]; sum[1] += p[1]; sum[2] += p[2]; sum[3]++;
    }
    totals.forEach(([r,g,b,n], j) => { if (n) centers[j] = [r/n,g/n,b/n]; });
    if (!changed && iteration) break;
  }
  return centers.flatMap(([r,g,b], j) => {
    let n=0, rr=0, rg=0, rb=0, gg=0, gb=0, bb=0;
    points.forEach(([x,y,z], i) => {
      if (assignments[i] !== j) return;
      ++n; x -= r; y -= g; z -= b;
      rr+=x*x; rg+=x*y; rb+=x*z; gg+=y*y; gb+=y*z; bb+=z*z;
    });
    if (n < 3) return [];
    const row = [r,g,b,rr/n+variance,rg/n,rb/n,gg/n+variance,gb/n,bb/n+variance,prior*n/samples.length];
    return [row.map((x,i) => +x.toFixed(i===9 ? 6 : 2))];
  });
}
async function trainColors() {
  for (const item of data) {
    await learn(item);
    console.log('Read',item.name,item.take.frameCount);
  }
  const model: Record<string,number[][]> = {}, counts: Record<string,number> = {};
  for (const key of Array.from(reservoirs.keys()).sort()) {
    const { seen, samples } = reservoirs.get(key)!;
    counts[key] = seen;
    const sticker = /^[0-9a-f]{6}$/.test(key);
    const prior = key === 'hand' ? 4 : key === 'background' ? 3 : key === 'seam' ? 1.25 : .68;
    model[key] = fit(samples, sticker ? 7 : 11, 24, prior);
    if (sticker) {
      const color = rgb(parseInt(key, 16));
      const dark = Math.max(...color) < 32;
      model[key].push(...fit(cameraSamples(key), 5, dark ? 40 : 95, dark ? .48 : .32));
      // Retain a narrow component for the actual pigment. Otherwise
      // pale cream can disappear under the much larger hand prior.
      model[key].push([...color,64,0,0,64,0,64,.02]);
    }
  }
  // Append after fitting all base components so the random draws used
  // for those components are identical in camera and simulator-only runs.
  if (values.camera) for (const [key, patches] of cameraTraining()) {
    const components = fit(augment(patches), 6, 56, key === 'hand' ? .65 : .25);
    model[key].push(...components);
    for (const pigment of related[key] ?? []) {
      model[pigment].push(...components.map(c => [...c.slice(0,9), +(c[9] * .4).toFixed(6)]));
    }
  }
  // Preserve the much less common /sim hand material even when most
  // training clips use Magic Stew hands with a different skin tone.
  if (simHand.seen) model.hand.push(...fit(simHand.samples, 7, 25, .86));
  const missing = [...new Set(data.flatMap(i => i.take.classes))].filter(c => !model[c]);
  if (missing.length) throw new Error('Unseen labels: ' + missing.join(', '));
  save('counts.json', counts);
  const text = '{\n' + Object.entries(model).map(([k,v]) => '  "' + k + '": ' + JSON.stringify(v)).join(',\n') + '\n}\n';
  const result = join(out,'color-weights.json');
  writeFileSync(result, text);
  console.log('Fitted', Object.keys(model).length, 'classes', text.length, 'bytes', hash(result));
}
/** Score held-out takes on the decoded H.264 stream. The classifier
 * receives only its palette and RGB bytes, never label coordinates. */
type Prediction = ReturnType<typeof metric>;
function metric() {
  return { samples:0, stickers:0, proposed:0, hits:0, hands:0, handFalsePositives:0, correctHidden:0,
    strongHits:0, strongProposed:0,
    confusion: {} as Record<string,Record<string,number>> };
}
function add(stats:Prediction, labels:string[], expected:string, p:number) {
  const predicted = labels[p & 255] ?? ((p & 255) === 254 ? 'seam' : 'other');
  const sticker = labels.includes(expected), positive = (p & 255) < labels.length;
  stats.samples++;
  if (sticker) stats.stickers++;
  if (positive) stats.proposed++;
  if (sticker && predicted === expected) stats.hits++;
  if (positive && (p >>> 12) >= 13) {
    stats.strongProposed++;
    if (sticker && predicted === expected) stats.strongHits++;
  }
  if (!sticker && !positive) stats.correctHidden++;
  if (expected === 'hand') { stats.hands++; if (positive) stats.handFalsePositives++; }
  const row = stats.confusion[expected] ??= {};
  row[predicted] = (row[predicted] ?? 0) + 1;
}
function summary(stats:Prediction) {
  return { ...stats, recall: stats.hits / stats.stickers, precision: stats.hits / stats.proposed,
    strongRecall: stats.strongHits / stats.stickers, strongPrecision: stats.strongHits / stats.strongProposed,
    handFpr: stats.hands ? stats.handFalsePositives / stats.hands : undefined };
}

/** Reuse the exact same H.264 frames, masks and sample coordinates. Change
 * channel gains in linear light before applying the global exposure in EV,
 * or apply a second lossy compression to the already decoded image. */
async function perturb(image: Buffer, side: number, t: number, profile: string) {
  if (profile === 'jpeg') {
    const jpeg = await sharp(image, {raw:{width:side,height:side,channels:3}})
      .jpeg({quality:48, chromaSubsampling:'4:2:0'}).toBuffer();
    return sharp(jpeg).raw().toBuffer();
  }
  const [ev,warmth] = profile === 'warm' ? [.25,.2] : profile === 'cool' ? [-.65,-.18]
    : [.65 * Math.sin(2 * Math.PI * t), .2 * Math.cos(2 * Math.PI * t)];
  const lut = [1+warmth,1,1-warmth].map(gain => Uint8Array.from({length:256}, (_,c) => {
    const x = c / 255;
    const linear = gain * 2**ev * (x <= .04045 ? x/12.92 : ((x+.055)/1.055)**2.4);
    return byte(255 * (linear <= .0031308 ? 12.92*linear : 1.055*linear**(1/2.4)-.055));
  }));
  for (let i=0; i<image.length; i++) image[i] = lut[i%3][image[i]];
  return image;
}
async function evaluateColors() {
  const { createColorModel } = await import('../../lib/video-recon/multi/color-model.ts');
  const { balanceColorModel, createVideoColorModel } = await import('../../lib/video-recon/multi/color-balance.ts');
  const weights = values.weights ?? join(import.meta.dirname, '../../lib/video-recon/multi/color-weights.json');
  const bank = read(weights);
  const digest = hash(weights), totals = metric(), anchors = metric(), syntheticRows = [];
  for (const item of data) {
    const {dir, take} = item, labels = take.classes, model = createColorModel(labels, bank);
    const stream = createVideoColorModel(model);
    const all = metric(), targets = metric();
    const byId = take.targets.map(t => t.class);
    const records = readFileSync(join(dir, 'frames.jsonl'), 'utf8').trim().split('\n');
    let elapsedMs = 0;
    for await (const {frame, image:base, mask} of frames(item)) {
      const image = values.stress ? await perturb(base, take.size, frame/take.frameCount, values.stress) : base;
      const prediction = new Uint16Array(mask.length);
      const start = performance.now();
      const classify = values.balance ? stream(image, frame/take.fps, 3) : model;
      for (let i=0,k=0; i<mask.length; i++,k+=3) prediction[i] = classify(image[k], image[k+1], image[k+2]);
      elapsedMs += performance.now() - start;
      for (let i=frame%5; i<mask.length; i+=5) {
        const expected = mask[i] === 0 ? 'background' : byId[mask[i]-1] ?? 'hand';
        add(all, labels, expected, prediction[i]);
        add(totals, labels, expected, prediction[i]);
      }
      const row = JSON.parse(records[frame]);
      if (row.frame !== frame) throw new Error('Mismatched frame labels in ' + item.name);
      for (const {pixel:[x,y],visibility,id} of row.targets) {
        if (visibility !== 2) continue;
        if (!(x >= 0 && y >= 0 && x < take.size && y < take.size && byId[id-1]))
          throw new Error('Invalid center in ' + item.name + ' frame ' + frame);
        const p = prediction[Math.floor(y)*take.size + Math.floor(x)];
        add(targets, labels, byId[id-1], p);
        add(anchors, labels, byId[id-1], p);
      }
    }
    const row = { name:item.name, frames:take.frameCount, pixels:summary(all), centers:summary(targets),
      msPerFrame:elapsedMs / take.frameCount };
    syntheticRows.push(row);
    console.log(item.name, 'R', row.pixels.recall.toFixed(4), 'P', row.pixels.precision.toFixed(4),
      'center', row.centers.recall.toFixed(4), 'hands', row.pixels.handFpr?.toFixed(4), 'ms', row.msPerFrame.toFixed(2));
  }
  const realRows = [];
  for (const name of values['real-check'] ? ['real-check', 'real-extra', 'real-low'] : []) {
    const dir = join(synthetic, 'grip-training-333', name), stats = metric();
    const table = read(join(dir, 'point-check.json'));
    const labels = Object.values(table.labels) as string[];
    const model = createColorModel(labels, bank);
    for (const line of readFileSync(join(dir, 'manifest.sha256'), 'utf8').trim().split('\n')) {
      const m = /^([a-f0-9]{64}) [ *](.+)$/.exec(line);
      if (!m || m[2].startsWith('/') || m[2].split('/').includes('..') || hash(join(dir,m[2])) !== m[1])
        throw new Error('Mismatched local image manifest ' + name);
    }
    for (const [image, line] of Object.entries(table.points) as [string,string][]) {
      const {data,info} = await sharp(join(dir, image)).removeAlpha().toColourspace('srgb')
        .raw().toBuffer({resolveWithObject:true});
      const classify = values.balance ? balanceColorModel(model, data, 3) : model;
      for (const point of line.split(' ')) {
        const [x,y] = point.slice(1).split(',').map(Number), k=3*(y*info.width+x);
        if (x<0 || x>=info.width || y<0 || y>=info.height || !table.labels[point[0]])
          throw new Error('Bad real label ' + image);
        add(stats, labels, table.labels[point[0]], classify(data[k],data[k+1],data[k+2]));
      }
    }
    realRows.push({name, centers:summary(stats)});
    console.log(name, stats.hits, '/', stats.stickers);
  }
  if (hash(weights) !== digest) throw new Error('Color weights changed during validation');
  save('score.json', { digest, stress:values.stress, balance:!!values.balance, temporal:!!values.balance,
    pixels:summary(totals), centers:summary(anchors), syntheticRows, realRows });
}
if (score) await evaluateColors();
else await trainColors();
