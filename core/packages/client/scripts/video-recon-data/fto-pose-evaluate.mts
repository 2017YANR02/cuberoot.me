/** Evaluate a quantized candidate in an offline browser. From core/:
 * node --import tsx packages/client/scripts/video-recon-data/fto-pose-evaluate.mts
 *   --job DIR --weights RUN --name EVAL [--development] [--browser webkit]
 * Synthetic pose crops always use the same fixed region as the shared trainer.
 * Development uses unmarked RGB frames. Camera references stay in Node.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, webkit } from '@playwright/test';
import { build } from 'esbuild';
import type { Vec3 } from '../../lib/video-recon/multi/geometry';
import { nearestFtoPose, simulatorFrame, vertexFrame } from '../../lib/video-recon/multi/fto-pose-frame';
import { FTO_TIP } from '../../lib/video-recon/multi/fto-pose-lines';
import type { createFtoPoseEstimator } from '../../lib/video-recon/multi/fto-pose-estimator';
import type { CubePoseEstimate } from '../../lib/video-recon/multi/locator-pose-estimator';
import type { locatePuzzle } from '../../lib/video-recon/multi/locator-model';
import { dot, project, type CameraPose } from '../../lib/video-recon/multi/projection';
import { dataRoot } from './color-data.mts';
import { requireMonitor } from './locator-views.mts';
import { runDirectory } from './sets.mts';
import { runLocal } from './training-monitor.mts';

const {values} = parseArgs({options: {
  name: {type:'string'}, job: {type:'string', default:'recon-fto-pose'}, weights: {type:'string'},
  browser: {type:'string', default:'chromium'}, development: {type:'boolean'}, child: {type:'boolean'}, raw: {type:'boolean'},
  labels: {type:'string', default:'labels.json'},
}});
const job = resolve(dataRoot, values.job);
if (!job.startsWith(dataRoot + '/') || !values.name || !values.weights || !['chromium', 'webkit'].includes(values.browser))
  throw new Error('Use --job DIR --name EVAL --weights RUN --browser chromium|webkit');
const train = runDirectory(join(job, 'runs'), values.weights), output = runDirectory(join(job, 'runs'), values.name);
if (!existsSync(join(train, 'completed.json'))) throw new Error('Incomplete training run');
const weights = join(train, 'export.json'), report = join(output, 'score.json');
type Target = { id: string; camera: CameraPose & {size:number}; frame?: number; moving?: boolean; solved?: boolean };
type Sample = { label: Target; width:number; height:number; rgb:Buffer };

function* samples(): Generator<Sample> {
  if (!values.development) {
    const labels: Target[] = JSON.parse(readFileSync(join(train, 'check.json'), 'utf8'));
    const frames = readFileSync(join(train, 'check.rgb')), bytes = 64 * 64 * 3;
    if (frames.length !== labels.length * bytes || labels.some(l => l.id !== 'fto')) throw new Error('Wrong validation file');
    for (const [i,label] of labels.entries()) yield {
      label, width:64, height:64, rgb:frames.subarray(i * bytes, (i + 1) * bytes),
    };
    return;
  }
  // Independent camera labels from manually selected grid intersections in
  // the original video resolution. Their axes are arbitrary up to symmetry.
  if (!/^[\w-]+\.json$/.test(values.labels)) throw new Error('Use label files under the job directory');
  const labels: Target[] = JSON.parse(readFileSync(join(job, values.labels), 'utf8'));
  if (!labels.length || labels.length > 64) throw new Error('Use 1 to 64 manual labels');
  for (const [id,rows] of Map.groupBy(labels, l => l.id)) {
    if (!/^[\w-]+\.mp4$/.test(id) || rows.some((r,i) => !Number.isInteger(r.frame) || r.frame! < 0 ||
        (i && r.frame! <= rows[i - 1].frame!))) throw new Error('Use chronological development video frames');
    const file = join(job, '../public/development/clips', id);
    const [w,h] = execFileSync('ffprobe', ['-v','error','-select_streams','v:0','-show_entries','stream=width,height',
      '-of','csv=p=0',file], {encoding:'utf8'}).trim().split(',').map(Number);
    const s = 512 / Math.max(w,h), width = Math.round(w*s), height = Math.round(h*s);
    const filter = "select='" + rows.map(l => 'eq(n,' + l.frame + ')').join('+') + "',scale=" + width + ':' + height + ':flags=area';
    const rgb = execFileSync('ffmpeg', ['-v','error','-nostdin','-threads','2','-i',file,'-an','-vf',filter,
      '-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','pipe:1'], {maxBuffer: 64 << 20});
    const bytes = width * height * 3;
    if (rgb.length !== rows.length * bytes) throw new Error('Wrong frame count');
    for (const [i, {camera:c,frame}] of rows.entries()) {
      const camera = {...c, x:c.x*s, y:c.y*s, scale:c.scale*s, size:c.size*s};
      yield { label:{id,frame,camera}, width,height, rgb:rgb.subarray(i*bytes,(i+1)*bytes) };
    }
  }
}

function score(estimate: CubePoseEstimate, camera: Target['camera']) {
  const pose = vertexFrame(nearestFtoPose(estimate, simulatorFrame(camera)));
  const trace = dot(pose.right, camera.right) + dot(pose.up, camera.up) + dot(pose.toward, camera.toward);
  const angle = Math.acos(Math.max(-1,Math.min(1,(trace-1)/2))) * 180 / Math.PI;
  let vertices = 0;
  for (let j = 0; j < 3; j++) for (const r of [-FTO_TIP,FTO_TIP]) {
    const point: Vec3 = j === 0 ? [r,0,0] : j === 1 ? [0,r,0] : [0,0,r];
    const p = project(pose,point), q = project(camera,point);
    vertices += Math.hypot(p[0]-q[0],p[1]-q[1]) / (6 * camera.size);
  }
  const center = Math.hypot(pose.x-camera.x, pose.y-camera.y) / camera.size;
  return {angle, vertices, center, scaleRatio:pose.scale / camera.scale, hit:angle < 15 && vertices < .12};
}

type Detector = { locatePuzzle:typeof locatePuzzle; estimate:ReturnType<typeof createFtoPoseEstimator> };
async function evaluate() {
  const bundle = await build({
    stdin: { contents: 'import { createFtoPoseEstimator } from "./fto-pose-estimator";' +
      'import model from ' + JSON.stringify(weights) + '; export const estimate = createFtoPoseEstimator(model,' + !values.raw + ');' +
      'export { locatePuzzle } from "./locator-model";',
      loader:'ts', resolveDir: resolve(import.meta.dirname, '../../lib/video-recon/multi') },
    write:false, bundle:true, minify:true, format:'iife', globalName:'detector',
  });
  const browser = await (values.browser === 'webkit' ? webkit : chromium).launch({headless:true});
  const results: ({ label:Target; region?:ReturnType<typeof locatePuzzle>; ms:number; estimate?:CubePoseEstimate }
    & Partial<ReturnType<typeof score>>)[] = [];
  try {
    const page = await browser.newPage({offline:true});
    await page.addScriptTag({content:bundle.outputFiles[0].text});
    for (const {label, width, height, rgb} of samples()) {
      const prediction = await page.evaluate(({width,height,patch,raw}) => {
        const frame = { time:0, width, height, data:new Uint8ClampedArray(width * height * 4) };
        const chars = atob(raw);
        for (let i = 0; i < width * height; i++) {
          for (let j = 0; j < 3; j++) frame.data[4*i+j] = chars.charCodeAt(3*i+j);
          frame.data[4*i+3] = 255;
        }
        const {detector} = globalThis as unknown as {detector:Detector};
        const region = patch ? {x:32,y:32,size:44,confidence:1} : detector.locatePuzzle(frame);
        const start = performance.now();
        const estimate = region && detector.estimate(frame,region);
        return {region,estimate,ms:performance.now()-start};
      }, {width,height,patch:!values.development,raw:rgb.toString('base64')});
      results.push({label, ...prediction, ...(prediction.estimate && score(prediction.estimate, label.camera))});
    }
  } finally { await browser.close(); }
  const quantile = (a:number[], p=.5) => {
    if (!a.length) return null;
    a.sort((x,y) => x-y);
    const at = (a.length-1)*p, lo = Math.floor(at), hi = Math.ceil(at);
    return a[lo] + (a[hi]-a[lo]) * (at-lo);
  };
  const stats = (rows:typeof results) => ({
    n:rows.length, located:rows.filter(r=>r.region).length, predicted:rows.filter(r=>r.estimate).length,
    hits:rows.filter(r=>r.hit).length, p50Angle:quantile(rows.flatMap(r=>r.angle??[])),
    p90Angle:quantile(rows.flatMap(r=>r.angle??[]),.9), p50Vertices:quantile(rows.flatMap(r=>r.vertices??[])),
    p90Vertices:quantile(rows.flatMap(r=>r.vertices??[]),.9), p50Center:quantile(rows.flatMap(r=>r.center??[])),
    p50ScaleRatio:quantile(rows.flatMap(r=>r.scaleRatio??[])),
  });
  const groups = (key:(r:typeof results[number])=>string) =>
    Object.fromEntries(Array.from(Map.groupBy(results,key),([name,rows])=>[name,stats(rows)]));
  const summary = {browser:values.browser,version:browser.version(),development:!!values.development,raw:!!values.raw,
    model:createHash('sha256').update(readFileSync(weights)).digest('hex'),metric:'angle<15deg,vertices<12%',
    locator:values.development ? createHash('sha256').update(readFileSync(resolve(import.meta.dirname,
      '../../lib/video-recon/multi/locator-weights.generated.json'))).digest('hex') : undefined,
    poseMs:quantile(results.slice(3).filter(r=>r.estimate).map(r=>r.ms)),all:stats(results),
    state:groups(r=>values.development?r.label.id:r.label.moving?'moving':r.label.solved?'solved':'mixed'),
    confidence:groups(r=>!r.estimate?'miss':r.estimate.confidence<.4?'low':r.estimate.confidence<.7?'mid':'high')};
  writeFileSync(report,JSON.stringify({summary,results}, null, 2));
  console.log(JSON.stringify(summary));
}

if (values.child) {
  requireMonitor(job);
  await evaluate();
} else await runLocal(job, output, [{
  name:'score', binary: process.execPath, args:['--import', import.meta.resolve('tsx'), import.meta.filename, ...process.argv.slice(2), '--child'],
  expected:report,
}]);
