/** Offline export gate for locally filmed competition solves. The payload
 * is an allowlist. Camera files, crops and tracking data remain on the Mac. */
import {readFileSync,writeFileSync,existsSync,mkdirSync,renameSync} from 'node:fs';
import {join} from 'node:path';
import {strict as assert} from 'node:assert';
import {createHash} from 'node:crypto';
import {checkReconCompletion, normalizeReconSolution} from '@cuberoot/shared/recon-completion';
import type {ReconSolve} from '@cuberoot/shared/types';
import {computeAllStats} from '../../../lib/recon-stats.ts';

const root=process.argv[2];
const data=(file:string)=>JSON.parse(readFileSync(join(root,file+'.json'),'utf8'));
const out=join(root,'export');
mkdirSync(out,{recursive:true});
type Entry={index:number,key:string,fields:ReconSolve,evidence:Record<string,unknown>};
const matches:Entry[]=[...data('match/rows'),...data('match/additional')];
const plans: {index:number,key:string,proof:string,fields:Partial<ReconSolve>}[]=[];
for(const {index,key,fields:f} of matches){
  const dir='run/'+index;
  if(!existsSync(join(root,dir,'verification.json')))continue;
  const v=data(dir+'/verification');
  if(!v.solved||!v.solution)continue;
  assert(v.source==='pixels'&&v.mode==='given'&&v.kind==='independent-pixels'&&v.fullClip&&v.verifiedScramble);
  assert(f.wcaScramble&&f.wcaScramble===v.scramble&&f.rawTime&&f.solveNum&&f.round&&f.compWcaId&&f.groupId);
  assert.equal([f.event,f.personId,f.compWcaId,f.round,f.solveNum].join('|'),key);
  assert.equal((data('notes')[index]??{}).skip,undefined);
  assert.match(String(v.version),/^[a-z0-9_-]+$/i);
  const folder=String(v.runFolder??index);
  assert([String(index),index+'v',index+'h'].includes(folder));
  const path=join(root,'run',folder,v.version,'replay.json');
  const hash=createHash('sha256').update(readFileSync(path)).digest('hex');
  assert.equal(v.replayHash,hash);
  const replay=JSON.parse(readFileSync(path,'utf8'));
  assert(!replay.segment&&!replay.referenceOnly&&!replay.referenceSource);
  assert(replay.diagnostics?.version==='nxn-local-v1'&&replay.status==='matched'&&replay.solution===v.solution);
  assert.equal(replay.scramble,f.wcaScramble);
  const solution=normalizeReconSolution(replay.solution).trim();
  assert(!/(?:^|\s)\d*b(?=$|[\s2'])/.test(solution));
  const check=await checkReconCompletion({event:f.event,scramble:f.wcaScramble,solution});
  assert.equal(check.status,'solved');
  const stats=computeAllStats(solution,f.rawTime,f.event);
  assert(stats.stm>0&&stats.stm===v.steps&&stats.tps>0);
  // Only provide a method when the opening structure supports it. The Yau
  // order is two opposite centres, three cross edges, then the other centres.
  const fields:Partial<ReconSolve>={official:'wca',event:f.event,person:f.person,personId:f.personId,personCountry:f.personCountry,
    compWcaId:f.compWcaId,comp:f.comp,country:f.country,date:f.date,round:f.round,solveNum:f.solveNum,groupId:f.groupId,
    rawTime:f.rawTime,value:f.value,average:f.average,regionalSingleRecord:f.regionalSingleRecord,
    regionalAverageRecord:f.regionalAverageRecord,wcaScramble:f.wcaScramble,
    reconer:'CubeRoot',recordType:'reconstruction',visibility:'public',solution,
    note:v.reviewedWindows
      ? '由 CubeRoot 根据比赛录像识别，部分片段经分段复核。按官方打乱回放已还原，部分动作和转体由前后画面推定。'
      : '由 CubeRoot 根据比赛录像自动识别，使用官方打乱回放已还原。部分动作和转体由前后画面推定。',
    stm:stats.stm,tps:stats.tps,oll:stats.ollFull,pll:stats.pllFull,ollShort:stats.ollShort,pllShort:stats.pllShort,
    freePair:stats.freePair,yRot:stats.yRot,regrip:stats.regrip,lockup:stats.lockup,crossType:stats.crossType,
    crossStm:stats.crossStm,f2l:stats.f2l,ll:stats.ll,sMove:stats.sMove,crossColor:stats.crossColor};
  const comments=solution.split('\n').map(s=>s.split('//')[1]?.trim()||'').filter(s=>s&&!/^insp/.test(s));
  const color=(s:string)=>({blue:'B',green:'G',white:'W',yellow:'Y',red:'R',orange:'O'}[s.toLowerCase()]??s);
  // Multiple cross edges may finish in the same move. Count all tags in the segment.
  const [a,b,...rest]=comments.flatMap(s=>s.split('/').map(part=>color(part.trim())));
  if(a&&b&&['WY','YW','RO','OR','BG','GB'].includes(a+b)&&rest.length>=4&&
    [a,b].some(face=>rest.slice(0,3).every(c=>/^[YWROGB]{2}$/.test(c)&&c.includes(face)))&&new Set(rest.slice(0,3)).size===3&&
    /^[YWROGB]$/.test(rest[3]))fields.method='Yau';
  for(const k of Object.keys(fields) as (keyof ReconSolve)[])if(fields[k]==null||fields[k]==='')delete fields[k];
  assert(!/https?:|file:|data:|\/Users\/|\/Volumes\/|\.mov\b|\.mp4\b|videoUrl|thumbnail|frameTimes|\.local-data/i.test(JSON.stringify(fields)));
  plans.push({index,key,proof:hash,fields});
}
assert.equal(new Set(plans.map(r=>r.key)).size,plans.length);
writeFileSync(join(out,'plans.json.tmp'),JSON.stringify(plans,null,2)+'\n');
renameSync(join(out,'plans.json.tmp'),join(out,'plans.json'));
console.log('Independent camera solves',plans.map(r=>[r.index,r.fields.value,r.fields.stm,r.fields.method]));

