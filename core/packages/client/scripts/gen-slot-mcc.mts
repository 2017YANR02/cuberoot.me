// From core/packages/client: node --no-experimental-strip-types --import tsx scripts/gen-slot-mcc.mts
// Offline authoring only. MCC = trangium's Movecount Coefficient, using the
// site's port and defaults (lib/mcc.ts), just like LSLL case scoring.
import { appendFileSync, mkdirSync, readFileSync, writeFileSync, existsSync, renameSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { Alg } from 'cubing/alg';
import { cube3x3x3 } from 'cubing/puzzles';
import { enumerateSlotWords } from './lsll-search.mts';

const require = createRequire(import.meta.url);
const { rawPhi, rotPhi, displayPhi, zblsLibRefs } = require('../lib/lsll/class3.ts') as typeof import('../lib/lsll/class3');
const { slots } = require('../lib/lsll/slot-htm.ts') as typeof import('../lib/lsll/slot-htm');
// The client module re-exports two unrelated timer helpers. Tree-shake them
// so this Node tool doesn't require the browser timer and its ESM-only imports.
const { build } = await import('esbuild');
const bundle = await build({
  stdin: { contents: "export { algSpeed } from './mcc.ts'", resolveDir: fileURLToPath(new URL('../lib/', import.meta.url)) },
  bundle: true, format: 'esm', platform: 'node', write: false,
  plugins: [{ name: 'score-only', setup(b) {
    b.onResolve({ filter: /^@cuberoot\/shared\/timer$/ }, args => ({ path: args.path, external: true, sideEffects: false }));
  } }],
});
const { algSpeed } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64')) as typeof import('../lib/mcc');
const { invertMoveString } = require('@cuberoot/shared/alg-notation') as typeof import('@cuberoot/shared/alg-notation');
const now = () => performance.now();
const start = now();
const cases = slots.filter(c => !c.pure);
const turns = ['', 'U', 'U2', "U'"];
const families = ['ILS','LLS'];
const masks = [[5,10], [3,6,9,12]];
const hash = createHash('sha256');
for (const file of ['gen-slot-mcc.mts','lsll-search.mts','../lib/mcc.ts','../lib/lsll/slot-htm.json',
  '../lib/lsll/cube333.ts','../lib/lsll/class3.ts','../lib/lsll/slot-htm.ts'])
  hash.update(readFileSync(new URL(file,import.meta.url)));
const root = fileURLToPath(new URL('../../../../.local-data/lsll-slot-htm/',import.meta.url)) + hash.digest('hex').slice(0,12);
mkdirSync(root, { recursive: true });
console.log(root);
const depthLimit = 12;
const phases = new Map<number, {code:string; u:number}>();
for (const c of cases) for (let u=0; u<c.weight; u++) phases.set(rotPhi(displayPhi(c.id),u), {code:c.code,u});
if (phases.size !== 1192) throw Error('Slot coverage');

// Normalize commuting opposite faces even across the join. Discard moves
// that combine/cancel, or that become external AUF, after normalization.
function normal(body:string) {
  const moves = body.split(' ');
  for (let i=1; i<moves.length; i++) {
    const a='URFDLB'.indexOf(moves[i-1][0]), b='URFDLB'.indexOf(moves[i][0]);
    if (a%3 !== b%3) continue;
    if (a===b || (i>1 && 'URFDLB'.indexOf(moves[i-2][0])%3 === a%3)) return '';
    if (a>b) [moves[i-1],moves[i]]=[moves[i],moves[i-1]];
    if (i===moves.length-1 && moves[i-1][0]==='U') return '';
  }
  return moves[0].startsWith('U') ? '' : moves.join(' ');
}

const atomic = (path:string, text:string) => {
  writeFileSync(path+'.part', text);
  renameSync(path+'.part',path);
};
const reportPath = root+'/search.json';
if (!existsSync(reportPath)) {
  const buffer = new Map<string,string>();
  const flush = (key:string) => {
    appendFileSync(root+'/'+key+'.txt',buffer.get(key)!);
    buffer.delete(key);
  };
  for (const name of families) for (const c of cases) writeFileSync(root+'/'+name+c.code+'.txt','');
  let scored=0, scoreMs=0;
  const generated=[0,0];
  enumerateSlotWords((s,alg,depth) => {
    if (!depth || (s.cp[4]===4 && !s.co[4] && s.ep[4]===4 && !s.eo[4])) return;
    const body=normal(alg);
    if (!body) return;
    const flips=s.eo.slice();
    // AUF is free. The same word can be scored once for six distinct inputs.
    const before=now();
    const mcc=algSpeed(body,false,true);
    scoreMs+=now()-before;
    if (typeof mcc!=='number' || !Number.isFinite(mcc)) throw Error(body);
    scored++;
    masks.forEach((group,g) => {
      for (const mask of group) {
        for(let i=0;i<5;i++) s.eo[i]=flips[i]^((mask>>s.ep[i])&1);
        const phase=phases.get(rawPhi(s))!;
        const key=families[g]+phase.code;
        const text=(buffer.get(key)??'')+phase.u+','+mcc+','+body+'\n';
        buffer.set(key,text);
        if (text.length>=8192) flush(key);
        generated[g]++;
      }
    });
  }, depth => {
    console.log({depth,scored,generated,seconds:(now()-start)/1000});
    return depth>=depthLimit;
  });
  for(const key of buffer.keys()) flush(key);
  atomic(reportPath,JSON.stringify({scored,generated,scoreMs,generationMs:now()-start-scoreMs}));
}
const search=JSON.parse(readFileSync(reportPath,'utf8'));
console.log(search);
const kp=await cube3x3x3.kpuzzle();
const solved=kp.defaultPattern();
const moveTable=new Map([...'URFDLB'].flatMap(f=>['','2',"'"].map(s=>[f+s,kp.algToTransformation(f+s)] as const)));
const header='family,case_code,name,rank,mcc,htm,auf,body,algorithm,scramble,eo_mask';
for(const [g,name] of families.entries()){
  const tick=now();
  let verifyMs=0,rankMs=0,avg=0,avgMcc=0;
  const out=root+'/'+name+'.csv';
  const counts:number[]=[];
  writeFileSync(out+'.part',header+'\n');
  for(const c of cases){
    const stamp=now();
    const setup=invertMoveString(c.algs[0]);
    const base=solved.applyAlg(new Alg(setup));
    const starts=turns.map(t=>base.applyAlg(t));
    const words=new Set(readFileSync(root+'/'+name+c.code+'.txt','utf8').trim().split('\n'));
    const ranked=Array.from(words,line=>{
      const [u,score,body]=line.split(',');
      return {u:+u,mcc:+score,body,htm:body.split(' ').length};
    }).sort((a,b)=>a.mcc-b.mcc || a.htm-b.htm || a.u-b.u || a.body.localeCompare(b.body,'en'));
    if (ranked.length<2 || Math.min(...ranked.map(r=>r.htm))!==c.lengths[g+1]) throw Error('Incomplete '+c.code);
    counts.push(ranked.length);
    avg+=ranked[0].htm*c.weight;
    avgMcc+=ranked[0].mcc*c.weight;
    const label=zblsLibRefs(c.id)?.[0]?.name??c.code;
    const replay=now();
    rankMs+=replay-stamp;
    const lines=ranked.map(({u,mcc,htm,body},i)=>{
      let state=starts[u];
      for (const tok of body.split(' ')) state=state.applyTransformation(moveTable.get(tok)!);
      const {CORNERS,EDGES}=state.patternData;
      const mask=[1,0,3,2].reduce((m,p,j)=>m|(EDGES.orientation[p]<<j),0);
      if (!masks[g].includes(mask) || [CORNERS,EDGES].some(o=>o.pieces.some((p,j)=>j>=4 && (p!==j||o.orientation[j]))))
        throw Error('Replay failed '+c.code+' '+body);
      return [c.letter,c.code,label,i+1,mcc.toFixed(1),htm,turns[u],body,[turns[u],body].filter(Boolean).join(' '),setup,mask].join(',');
    });
    verifyMs+=now()-replay;
    appendFileSync(out+'.part',lines.join('\n')+'\n');
  }
  renameSync(out+'.part',out);
  counts.sort((a,b)=>a-b);
  const stats={name,cases:counts.length,total:counts.reduce((a,b)=>a+b,0),min:counts[0],median:counts[151],
    max:counts.at(-1),firstHtm:avg/1192,firstMcc:avgMcc/1192,rankMs,verifyMs,elapsedMs:now()-tick};
  console.log(stats);
  atomic(root+'/'+name+'.json',JSON.stringify(stats));
}
console.log({totalMs:now()-start});
