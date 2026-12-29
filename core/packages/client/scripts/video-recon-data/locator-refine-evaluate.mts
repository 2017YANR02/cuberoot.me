/** Measure local convergence from perturbations and separately from the
 * frozen global estimator. Only RGB, order and the initial pose are sent
 * to the browser. From core/: node --import tsx packages/client/scripts/
 * video-recon-data/locator-refine-evaluate.mts --job DIR --name NAME
 * --weights RUN --set validation|blender|calibration|sweep|rendered [--browser webkit].
 * --chain runs the previous frame's first correction as the next initial
 * pose, with no access to reference cameras or knowledge of move boundaries.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, webkit } from '@playwright/test';
import { build } from 'esbuild';
import { dataRoot, splitTakes, synthetic } from './color-data.mts';
import { geometries, movie, reference, requireMonitor } from './locator-views.mts';
import { trainingReferences } from './locator-landmarks.mts';
import { gallery } from './locator-preview.mts';
import { sweeps } from './locator-sweep.mts';
import { auditTakes, checkAuditTake } from './locator-audit.mts';
import { runDirectory } from './sets.mts';
import { runLocal } from './training-monitor.mts';
import { nearestCubePose } from '../../lib/video-recon/multi/locator-orientation';
import { dot, normalize, project, rotate, type CameraPose } from '../../lib/video-recon/multi/projection';
import type { Vec3 } from '../../lib/video-recon/multi/geometry';
import type { CubePoseEstimate } from '../../lib/video-recon/multi/locator-pose';
import { createCubeCorrespondences, type createCubeRefiner } from '../../lib/video-recon/multi/locator-refine-estimator';

const {values} = parseArgs({options: {
  name: {type:'string'}, job: {type:'string', default:'recon-locator'},
  weights: {type:'string'}, samples: {type:'string'}, browser: {type:'string', default:'chromium'},
  set: {type:'string', default:'validation'}, child: {type:'boolean'}, gallery: {type:'boolean'},
  chain: {type:'boolean'}, edge: {type:'string',default:'208'}, labels: {type:'string', default:'landmarks.json'},
  probe: {type:'boolean'}, tracking: {type:'boolean'}, global: {type:'string'},
}});
const edge = Number(values.edge);
const job = resolve(dataRoot, values.job);
if (!job.startsWith(dataRoot + '/') || !values.name || !values.weights ||
    !Number.isInteger(edge) || edge < 112 || edge > 320 || !/^landmarks[-\w]*\.json$/.test(values.labels) ||
    !['chromium','webkit'].includes(values.browser) ||
    !['validation','blender','calibration','sweep','rendered'].includes(values.set))
  throw new Error('Use --job DIR --name NAME --weights RUN and choose a valid set/browser');
if (values.probe && ['sweep','rendered'].includes(values.set)) throw new Error('Probe only development data');
const runs = join(job, 'runs'), out = runDirectory(runs, values.name);
const source = runDirectory(runs, values.weights);
const validation = values.samples ? runDirectory(runs, values.samples) : source;
for (const path of [source, validation]) {
  if (!existsSync(join(path, 'completed.json'))) throw new Error('Incomplete training run ' + path);
}
const modelDir = resolve(import.meta.dirname, '../../lib/video-recon/multi');
const weights = join(source, 'export.json'), report = join(out, 'score.json');
const candidate = values.global && runDirectory(runs,values.global);
if (candidate && !existsSync(join(candidate,'completed.json'))) throw new Error('Incomplete global model');
const coarse = candidate ? join(candidate,'export.json') : join(modelDir,'locator-pose-weights.generated.json');
const digest = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');

type Label = {id: string; frame: number; camera: CameraPose; order: number; stage: string; prior?: CameraPose};
type Sample = {rgb: Buffer; label: Label; side: number};
const scaled = (p: CameraPose, d: number) => ({...p, x:p.x*d, y:p.y*d, scale:p.scale*d});
function* samples(): Generator<Sample> {
  if (values.set === 'validation') {
    const labels: Label[] = JSON.parse(readFileSync(join(validation, 'check.json'), 'utf8'));
    const frames = readFileSync(join(validation, 'check.rgb')), bytes = 160 * 160 * 3;
    if (frames.length !== bytes * labels.length || !labels[0]?.prior) throw new Error('Use a refine training run');
    for (const [frame, label] of labels.entries()) {
      yield {label:{...label, id:String(label.order), frame}, rgb:frames.subarray(frame*bytes,(frame+1)*bytes), side:160};
    }
  } else if (values.set === 'calibration') {
    const labels = trainingReferences(join(job, values.labels));
    for (const [file, rows] of Map.groupBy(labels, m => m.file)) {
      const side = 480;
      yield* movie(file, rows.sort((a,b)=>a.frame-b.frame).map(({camera,frame,order,stage,width}) => ({
        frame, target: {id:basename(file), order, stage, camera:scaled(camera, side/width)},
      })), side);
    }
  } else if (values.set === 'sweep') {
    for (const clip of sweeps(out,true)) {
      yield* movie(clip.file, clip.rows.map(({frame,target}) => ({
        frame, target:{
          id:target.id, order:Number(target.id.split('-')[1][0]), camera:scaled(target.camera,320),
          stage:target.moving ? 'moving' : target.solved ? 'solved' : 'still',
        },
      })));
    }
  } else {
    const puzzles = geometries(), training = new Set(splitTakes('train'));
    for (const id of values.set === 'rendered' ? auditTakes.map(v=>v.name) : splitTakes('val')) {
      const base = join(synthetic, id);
      if (training.has(id) || !existsSync(join(base,'complete.json'))) throw new Error('Check split ' + id);
      if (values.set === 'rendered') checkAuditTake(id);
      const take = JSON.parse(readFileSync(join(base,'take.json'),'utf8'));
      if (!/^[4-7]{3}$/.test(take.puzzle)) continue;
      const puzzle = puzzles.find(p => p.id === take.puzzle)!;
      const rows = readFileSync(join(base, 'frames.jsonl'), 'utf8').trim().split('\n');
      yield* movie(join(base, 'solve.mp4'), rows.map((line,frame) => {
        const {localToWorld, move, progress} = JSON.parse(line);
        const camera = scaled(reference(puzzle, take.worldToClip, localToWorld).camera, edge);
        const stage = Number.isInteger(move) && progress > .03 && progress < .97 ? 'moving' : 'still';
        return {frame, target:{id, order:Number(puzzle.id[0]), stage, camera}};
      }),edge);
    }
  }
}

let seed = 7894653;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return (seed + .5) / 4294967296;
}
function perturb(p: CameraPose, level: number) {
  const axis = normalize([2*random()-1,2*random()-1,2*random()-1]);
  const radians = level * (3 + 6*random()) * Math.PI/180;
  const turn = (v: Vec3) => rotate(v,axis,radians);
  const angle = 2 * Math.PI * random(), r = level * p.scale * (.045 + .165 * random());
  return {
    x:p.x + r*Math.cos(angle), y:p.y + r*Math.sin(angle),
    scale:p.scale * Math.exp((2*random()-1) * .082 * level),
    perspective:Math.max(0,Math.min(.145,p.perspective + (2*random()-1) * .035 * level)),
    right:turn(p.right), up:turn(p.up), toward:turn(p.toward),
  };
}

function metrics(pose: CameraPose, target: CameraPose, order: number, freeOrientation: boolean) {
  const sample = freeOrientation ? nearestCubePose(pose, target) : pose;
  const trace = dot(sample.right, target.right) + dot(sample.up, target.up) + dot(sample.toward, target.toward);
  const angle = Math.acos(Math.max(-1, Math.min(1,(trace - 1)/2))) * 180 / Math.PI;
  const length = 3 * target.scale;
  let corners = 0;
  for (const x of [-1.5,1.5]) for (const y of [-1.5,1.5]) for (const z of [-1.5,1.5]) {
    const [u,v] = project(sample,[x,y,z]), [s,t] = project(target,[x,y,z]);
    corners += Math.hypot(u-s,v-t) / (8*length);
  }
  const center = Math.hypot(sample.x-target.x,sample.y-target.y) / length;
  const scale = Math.abs(sample.scale / target.scale - 1);
  const pitch = Math.abs(Math.asin(sample.toward[1])-Math.asin(target.toward[1])) * 180 / Math.PI;
  // Reprojection of the stationary grid in units of one cubie at the
  // origin. This measures camera quality, not hidden or moving sticker IDs.
  let cells = 0, count = 0;
  for (let axis=0; axis<3; axis++) {
    if (Math.abs(target.toward[axis]) - 1.5*target.perspective < .16) continue;
    const p: [number,number,number] = [0,0,0];
    p[axis] = Math.sign(target.toward[axis]) * 1.5;
    for (let i=0; i<order; i++) for (let j=0; j<order; j++) {
      p[(axis+1)%3] = (i+.5)*3/order - 1.5;
      p[(axis+2)%3] = (j+.5)*3/order - 1.5;
      const [a,b] = project(sample,p), [u,v] = project(target,p);
      cells += Math.hypot(a-u,b-v) * order / length;
      count++;
    }
  }
  return {angle, center, corners, scale, pitch, cells:cells/count};
}

type ErrorMetrics = ReturnType<typeof metrics>;
interface Result {
  id: string; frame: number; order: number; stage: string; start: string; pass: number;
  error?: ErrorMetrics; ms: number; confidence?: number; applied: boolean;
}
function summary(rows: Result[]) {
  const quantile = (vs: number[], p: number) => vs.length ? vs.sort((a,b)=>a-b)[Math.floor(p*(vs.length-1))] : null;
  const metric = (name: keyof ErrorMetrics, p: number) => quantile(rows.flatMap(r=>r.error?.[name] ?? []), p);
  return {
    n:rows.length, applied:rows.filter(r=>r.applied).length, available:rows.filter(r=>r.error).length,
    within:rows.filter(r=>r.error && r.error.center < .04 && r.error.angle < 4).length,
    p50Angle:metric('angle',.5), p90Angle:metric('angle',.9), p50Pitch:metric('pitch',.5),
    p50Center:metric('center',.5), p90Center:metric('center',.9), p50Scale:metric('scale',.5),
    p50Corners:metric('corners',.5), p90Corners:metric('corners',.9),
    p50Cells:metric('cells',.5), p90Cells:metric('cells',.9),
    p50Ms:quantile(rows.slice(3).map(r=>r.ms),.5), p95Ms:quantile(rows.slice(3).map(r=>r.ms),.95),
  };
}

async function evaluate() {
  const bundle = await build({stdin:{resolveDir:modelDir,loader:'ts', contents:
    'export * from "./locator-model"; export * from "./locator-pose";' +
    'import {createCubeRefiner} from "./locator-refine-estimator";' +
    'import model from ' + JSON.stringify(weights) + '; export const refine = createCubeRefiner(model);'},
    write:false, bundle:true, minify:true, format:'iife', globalName:'cube',
    plugins:[{name:'global-pose',setup(b) {
      b.onResolve({filter:/locator-pose-weights\.generated\.json$/},()=>({path:coarse}));
    }}]});
  const browser = await (values.browser === 'webkit' ? webkit : chromium).launch({headless:true});
  const results: Result[] = [];
  const measure = values.probe && createCubeCorrespondences(JSON.parse(readFileSync(weights,'utf8')));
  const observations: object[] = [];
  try {
    const page = await browser.newPage({offline:true});
    await page.addScriptTag({content:bundle.outputFiles[0].text});
    const preview = values.gallery ? gallery(page,out,true) : undefined;
    let previous: {id:string; frame:number; pose?:CameraPose} | undefined;
    for (const {label, side, rgb} of samples()) {
      const {id, frame, order, stage, camera, prior} = label;
      const repeats = values.set === 'calibration' ? 16 : 1;
      const starts = prior ? [{name:'jitter',pose:prior}] : Array.from({length:repeats},()=>[
        {name:'near',pose:perturb(camera,.44)}, {name:'jitter',pose:perturb(camera,1)},
      ]).flat();
      const chain = !!values.chain && ['blender','sweep','rendered'].includes(values.set);
      const last: CameraPose | undefined = previous?.id === id && previous.frame + 1 === frame ? previous.pose : undefined;
      const groups = await page.evaluate(({starts,order,side,payload,chain,last,tracking}) => {
        const raw = atob(payload), data = new Uint8ClampedArray(side * side * 4);
        for (let i = 0; i < side * side; i++) {
          for (let c = 0; c < 3; c++) data[i*4+c] = raw.charCodeAt(i*3+c);
          data[i*4+3] = 255;
        }
        const {cube} = globalThis as unknown as {cube:typeof import('../../lib/video-recon/multi/locator-model')
          & typeof import('../../lib/video-recon/multi/locator-pose') & {refine:ReturnType<typeof createCubeRefiner>}};
        const image = {width:side, height:side, time:0, data};
        const t = performance.now(), location = cube.locatePuzzle(image);
        const global = location && cube.estimateCubePose(image, location);
        const initial: {name:string;pose?:CameraPose;ms:number}[] = [
          {name:'global',pose:global,ms:performance.now()-t}, ...starts.map(a=>({...a,ms:0})),
        ];
        if (chain) initial.push({name:'chain',pose:last ?? global,ms:0});
        return initial.map(({name,pose,ms})=>{
          type Step = {pose?:CameraPose; confidence?:number; applied:boolean; ms:number};
          const steps:Step[] = [{pose, applied:!!pose, ms, confidence:name === 'global' ? global?.confidence : undefined}];
          for (let i = 0; i < 3; i++) {
            const before = performance.now();
            const next: CubePoseEstimate | undefined = pose && cube.refine(image,order,pose,tracking ? 'tracking' : 'initial');
            pose = next ?? pose;
            steps.push({pose, confidence:next?.confidence, ms:performance.now()-before, applied:!!next});
          }
          return {name,steps};
        });
      }, {starts,order,side,payload:rgb.toString('base64'),chain,last,tracking:!!values.tracking});
      if (chain) previous = {id,frame,pose:groups.at(-1)?.steps[1].pose};
      if (measure) {
        // Development diagnostics run separately, outside measured browser
        // calls. They let camera fitting be compared on identical evidence.
        const data = new Uint8ClampedArray(side*side*4);
        for (let i=0; i<side*side; i++) {
          data[4*i]=rgb[3*i]; data[4*i+1]=rgb[3*i+1]; data[4*i+2]=rgb[3*i+2]; data[4*i+3]=255;
        }
        for (const {name,steps} of groups) {
          const prior = steps[0].pose;
          const observation = prior && measure({data,width:side,height:side,time:0},order,prior);
          observations.push({id,frame,order,stage,name,camera,prior,...observation});
        }
      }
      for (const {name:start,steps} of groups) for (const [pass,{pose,confidence,ms,applied}] of steps.entries()) {
        results.push({id,frame,order,stage,start,pass,confidence,ms,applied,
          error:pose && metrics(pose,camera,order,start === 'global' || start === 'chain')});
      }
      if (preview && (values.set === 'calibration' || [0,8,16,24].includes(frame))) {
        const focus = {frame, x:camera.x/side, y:camera.y/side, size:4.1*camera.scale/side};
        await preview.add(rgb,side,{id, ...focus},undefined,undefined,undefined,'');
        for (const [i,{pose,confidence}] of groups[0].steps.slice(0,3).entries()) {
          const estimate = pose && {...pose,confidence:confidence ?? 0};
          const title = i ? 'Refine ' + i : 'Global';
          await preview.add(rgb,side,{id:title,...focus},undefined,estimate,pose && metrics(pose,camera,order,true).angle);
        }
        await preview.add(rgb,side,{id:'Reference',...focus},undefined,{...camera,confidence:1},undefined,
          values.set === 'calibration' ? 'AI marks' : 'render');
      }
    }
    await preview?.finish();
  } finally { await browser.close(); }
  if (!results.length) throw new Error('Empty evaluation');
  if (measure) writeFileSync(join(out,'observations.json'), JSON.stringify(observations));
  const group = (key: (r: Result)=>string) => Object.fromEntries(
    Array.from(Map.groupBy(results,key),([name,rows])=>[name,summary(rows)]));
  const stem = (r:Result)=>r.start+'/'+r.pass;
  const reportData = {
    set:values.set, edge:['blender','rendered'].includes(values.set) ? edge : undefined,
    browser:values.browser, version:browser.version(), model:digest(weights),
    detector:digest(join(modelDir,'locator-weights.generated.json')),
    pose:digest(coarse), tracking:!!values.tracking,
    metric:'Fraction of projected edge length at cube centre. All poses include fallback to the previous pass on rejection.',
    all:group(stem), byOrder:group(r=>stem(r)+'/'+r.order), byStage:group(r=>stem(r)+'/'+r.stage),
    byClip:group(r=>stem(r)+'/'+r.id), results,
  };
  writeFileSync(report,JSON.stringify(reportData));
  console.log(JSON.stringify(reportData.all));
}

if (values.child) {
  requireMonitor(job);
  await evaluate();
} else await runLocal(job,out,[{
  name:'score', binary:process.execPath,
  args:['--import',import.meta.resolve('tsx'),import.meta.filename,...process.argv.slice(2),'--child'], expected:report,
}]);
