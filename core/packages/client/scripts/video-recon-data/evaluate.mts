/** Rescore frozen pose labels in a new directory. Never run a training environment. */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { runDirectory } from './sets.mts';
import { pixelColor } from './pixel-color.mts';

const { values: v } = parseArgs({options: {
  name: {type:'string'}, output: {type:'string'}, runs: {type:'string'}, test: {type:'string'}, real: {type:'boolean'},
  'real-only': {type:'string'}, diagnostics: {type:'boolean'},
}});
const realOnly = v['real-only'];
if (!v.name || !v.output || !v.runs || (!v.test && !realOnly) || (realOnly && (v.test || v.real))) {
  throw new Error('Expected --name EXISTING_COMPARISON --output NEW_REPORT --runs RUN[,RUN] with --test PAIR [--real] or --real-only LOCAL_SET');
}
const base = resolve(import.meta.dirname, '../../../../../.local-data/recon-synthetic');
const job = join(base, 'grip-training-333'), real = runDirectory(job, realOnly ?? 'real-check');
const test = v.test ? runDirectory(base, v.test) : undefined;
const frozen = runDirectory(join(job, 'runs'), v.name);
const out = runDirectory(join(job, 'runs'), v.output);
if (!existsSync(join(frozen, 'completed.json'))) throw new Error('Expected a complete prediction run');
const input = runDirectory(join(job, 'check-inputs'), v.name);
const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const pair = test ? read(join(test, 'pair.json')) : undefined;
const settings = v.real || realOnly ? read(join(real, 'point-check.json')) :
  { minBoxConfidence: .25, minKeypointConfidence: .5, radiusFraction: .055, nmsIoU: .5, maxPredictions: 36 };
const sources = ['stew','sim'];
if (test && pair.puzzle !== '333') throw new Error('Expected a paired 3x3 holdout');
if (v.real || realOnly) {
  const manifest = readFileSync(join(real, 'manifest.sha256'), 'utf8').trimEnd();
  for (const line of manifest.split(/\r?\n/)) {
    const entry = /^([a-f0-9]{64}) [ *](.+)$/.exec(line);
    if (!entry || entry[2].startsWith('/') || entry[2].split('/').includes('..'))
      throw new Error('Invalid real-set SHA-256 manifest');
    const digest = createHash('sha256').update(readFileSync(join(real, entry[2]))).digest('hex');
    if (digest !== entry[1]) throw new Error(`Checksum mismatch: ${entry[2]}`);
  }
}
let classes: string[] | undefined = pair?.classes;
const tasks = v.runs.split(',').flatMap(run => {
  const dir = runDirectory(join(job,'runs'), run);
  const train = read(join(dir, 'settings.json'));
  const dataset = train.dataset ?? resolve(train.tasks[0].args.find((a:string) => a.startsWith('data=')).slice(5), '..');
  if (!existsSync(join(dir,'completed.json')) ||
      read(join(dataset,'splits.json')).some((s: {seed:number}) => s.seed === pair?.seed)) {
    throw new Error('Incomplete training or repeated test seed: ' + run);
  }
  const models: string[] = train.tasks?.map((t:{name:string}) => t.name) ?? sources;
  return models.map(source => {
    const name = run + '-' + source;
    const names = read(join(dataset,source+'.yaml')).names;
    classes ??= names;
    if (JSON.stringify(classes) !== JSON.stringify(names)) {
      throw new Error('Unexpected class order');
    }
    const labels = join(runDirectory(frozen, name), 'labels');
    if (!existsSync(labels)) throw new Error('Missing frozen labels for ' + name);
    return { name, labels };
  });
});

type Point = { c:number; x:number; y:number };
type Sample = { group:string; stem:string; truth:Point[] };
const frames:Sample[] = [];
function add(group:string, stem:string, image:string, truth:Point[]) {
  if (v.diagnostics) {
    const digest = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');
    if (digest(image) !== digest(join(input, stem + '.png'))) throw new Error('Changed input: ' + stem);
  }
  frames.push({group,stem,truth});
}
if (test) for (const side of sources) {
  const dir = join(test,side);
  const {size,targets} = read(join(dir,'take.json'));
  const rows = readFileSync(join(dir,'frames.jsonl'),'utf8').trim().split('\n');
  if (rows.length !== pair.frames) throw new Error('Missing test frames');
  for (const row of rows) {
    const f = JSON.parse(row), stem = String(f.frame).padStart(6,'0');
    const truth:Point[] = [];
    for (const t of f.targets) if (t.visibility===2) {
      truth.push({c:classes!.indexOf(targets[t.id-1].class), x:t.pixel[0]/size, y:t.pixel[1]/size});
    }
    add('synthetic-'+side,side+'-'+stem,join(dir,'images',stem+'.png'),truth);
  }
}
if (v.real || realOnly) for (const {image,source,frame,size} of read(join(real,'crops.json'))) {
  const truth = settings.points[image].split(' ').map((label:string) => {
    const [x,y] = label.slice(1).split(',').map(Number);
    const c = classes!.indexOf(settings.labels[label[0]]);
    if (c<0 || !(x>=0 && y>=0 && x<size && y<size)) throw new Error('Bad real label: '+label);
    return {c,x:x/size,y:y/size};
  });
  add('real-'+source,'real-'+source+'-'+frame,join(real,image),truth);
}
const truth = read(join(input, 'truth.json'));
if (JSON.stringify(truth) !== JSON.stringify({test,settings,frames})) {
  throw new Error('The requested samples or thresholds differ from the prediction run');
}
mkdirSync(out);
for (const {name} of tasks) mkdirSync(join(out, name));

function hits(truth:Point[], predicted:Point[], byColor:boolean) {
  // Maximum one-to-one matching within a fixed fraction of the square crop.
  const owner = predicted.map(() => -1);
  function assign(i:number, used:Set<number>):boolean {
    const t = truth[i];
    return predicted.some((p,k) => {
      if (used.has(k) || (byColor && p.c!==t.c) || Math.hypot(t.x-p.x,t.y-p.y)>settings.radiusFraction) return false;
      used.add(k);
      if (owner[k]>=0 && !assign(owner[k],used)) return false;
      owner[k]=i;
      return true;
    });
  }
  return truth.filter((_,i) => assign(i,new Set())).length;
}

type Prediction = Point & {w:number; h:number; score:number};
type Row = {group:string; stem:string; points:number; predictions:number; located:number; correct:number};
const comparisons = v.diagnostics ? ['raw','pixel','equal','equal-pixel'] : ['raw'];
const tables = new Map(comparisons.map(mode=>[mode, new Map(tasks.map(t=>[t.name, [] as Row[]]))]));
for (const {group,stem,truth} of frames) {
  const predictions = tasks.map(({name,labels}) => {
    const path=join(labels,stem+'.txt');
    const pred:Prediction[] = [];
    if (existsSync(path)) for (const line of readFileSync(path,'utf8').trim().split('\n').filter(Boolean)) {
      const fields=line.trim().split(/\s+/).map(Number);
      if (fields.length!==9 || fields.some(n=>!Number.isFinite(n))) throw new Error('Unexpected YOLO Pose row in '+path);
      const [c,,,w,h,x,y,k,p]=fields;
      if (k>=settings.minKeypointConfidence && p>=settings.minBoxConfidence) pred.push({c,x,y,w,h,score:p});
    }
    return {name, pred:pred.sort((a,b)=>b.score-a.score)};
  });
  // With a common per-frame budget a high-recall model cannot win by producing more boxes.
  const budget = Math.min(...predictions.map(p=>p.pred.length));
  const color = v.diagnostics ? await pixelColor(join(input,stem+'.png'),classes!) : undefined;
  for (const {name,pred} of predictions) {
    const refined = color ? pred.map(p=>({...p,c:color(p)})) : pred;
    for (const [mode, table] of tables) {
      const candidate = mode.endsWith('pixel') ? refined : pred;
      const selected = mode.startsWith('equal') ? candidate.slice(0,budget) : candidate;
      table.get(name)!.push({group,stem,points:truth.length, predictions:selected.length,
        located:hits(truth,selected,false), correct:hits(truth,selected,true)});
    }
  }
}

function summarize(rows: Row[]) {
  const summary = Object.fromEntries([...new Set(rows.flatMap(f=>[f.group,f.group.split('-')[0]]))].map(group => {
    const sample=rows.filter(r=>r.group===group || r.group.startsWith(group+'-'));
    const sum=(field:'points'|'predictions'|'located'|'correct')=>sample.reduce((n,r)=>n+r[field],0);
    return [group,{frames:sample.length,points:sum('points'),predictions:sum('predictions'),located:sum('located'),
      correct:sum('correct'),recall:sum('correct')/sum('points')}];
  }));
  return summary;
}
for (const [mode, table] of tables) {
  const suffix = mode === 'raw' ? '' : '-' + mode;
  const report: Record<string, unknown> = {};
  for (const [name,rows] of table) {
    writeFileSync(join(out,name,'per-frame'+suffix+'.json'),JSON.stringify(rows,null,2));
    report[name]=summarize(rows);
    if (mode === 'raw') console.log(name, report[name]);
  }
  writeFileSync(join(out,'report'+suffix+'.json'),JSON.stringify(report,null,2));
}
