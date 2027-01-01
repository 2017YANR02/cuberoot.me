/** Read-only staging for the public 4–7 collection. Run from packages/client.
 * No account or site access. Library IDs are resolved from a reviewed snapshot.
 * A matched competition alone does not imply a solved reconstruction or video success.
 */
import { existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { strict as assert } from 'node:assert';
import {
  checkReconCompletion, normalizeReconSolution, normalizeReconScrambleSpacing,
} from '@cuberoot/shared/recon-completion';
import { invertMoveString } from '@cuberoot/shared/alg-notation';
import type { ReconSolve } from '@cuberoot/shared/types';
import { computeAllStats } from '../../../lib/recon-stats';
import { normalizeReconVideoUrls } from '../../../lib/recon-video-url';

type Entry = {
  id: number; sourceUrl: string; sourceHash: string; event: string; person: string; single: number;
  method: string; date: string; videoUrls: string[]; moveCount: string; reconstructor: string;
  scramble: string; solution: string;
};
type Match = {
  status: string; fields: ReconSolve;
  evidence?: { via?: string; wcaUrl?: string; officialCs?: number; setupRotation?: string };
};
type Proof = Pick<Entry,'solution'|'scramble'|'sourceHash'>;
type Picked = Partial<ReconSolve>;
const dir = resolve(process.argv[2]);
const read = <T,>(file: string): T => JSON.parse(readFileSync(join(dir,file),'utf8'));
const optional = <T,>(file: string, fallback: T) => existsSync(join(dir,file)) ? read<T>(file) : fallback;
const source = read<Entry[]>('source/rows.json');
const matches = read<Record<string,Match>>('match/rows.json');
const checked = read<Record<string,Proof>>('source/checks.json');
const existing = readdirSync(join(dir,'library/existing')).filter(n=>/^\d+\.json$/.test(n))
  .map(file => read<ReconSolve>('library/existing/' + file));
assert.equal(existing.length,read<ReconSolve[]>('library/before.json').length);
const exceptions = optional<Record<string,{ reason: string; sourceHash: string; solution?: string; scramble?: string; incomplete?: string; cameraAlternative?: boolean; missingScramble?: boolean }>>('library/reviewed.json',{});
// Older validators and statistics readers may skip a bracketed conjugate.
// Materialize the setup, body and exact inverse. Leave free-text comments alone.
const spellConjugates = (part: string) => part.replace(
  /\[([^:\[\],]+):([^:\[\],]+)\]/g,
  (_, head: string, body: string) => [head.trim(),body.trim(),invertMoveString(head.trim())].join(' '),
);
const canonical = (word: string) => word.replace(/[’‘′＇]/g,"'").replace(/(?<![a-zA-Z])(\d*)b(?=2|'|\s|$|\))/g,'$1Bw');
const comparable = (s?: string) => (s || '').trim().replace(/\s+/g,' ').replace(/2'/g,'2')
  .replace(/\b(\d*)([urfdlb])(?=2|'|\s|$)/g,(_m,w,f)=>w+f.toUpperCase()+'w');
const round = (s?: string) => ({d:'1',e:'2',c:'f'}[s??''] ?? s);
const identity = (s:Picked) => [s.event,s.personId,s.compWcaId,round(s.round),s.solveNum].join('|');
const empty = (value: unknown) => value==null || (typeof value==='string' && !value.trim());
const same = (a:Picked,b:Picked) => a.event===b.event && (a.personId ? a.personId===b.personId : a.person===b.person);
const scrambleOf = (r:Picked) => r.optimalScramble || r.wcaScramble || r.scramble || '';
const replay = (row:Picked) => checkReconCompletion({event:row.event!,scramble:scrambleOf(row),solution:row.solution!});
const owners = new Map<string,number[]>();
for(const entry of source){
  const m=matches[entry.id];
  if(m?.status !== 'matched')continue;
  const key=identity(m.fields);
  owners.set(key,[...(owners.get(key)??[]),entry.id]);
}
async function plan(row:Entry) {
  const m=matches[row.id], proof=checked[row.id];
  const id=row.id;
  const review=exceptions[id];
  const wait = (reason: string) => ({id,op:'review',reason});
  if(m?.status!=='matched' || m.evidence?.via==='pending-source')return wait('competition');
  if(!proof || proof.sourceHash!==row.sourceHash)return wait('source');
  if(review)assert.equal(review.sourceHash,row.sourceHash);
  const f=m.fields;
  assert.equal(f.event,row.event);
  assert.equal(row.sourceUrl,'https://reco.nz/solve/'+id);
  assert(['4x4','5x5','6x6','7x7'].includes(f.event));
  if(!f.personId || !f.round || !f.solveNum || !f.compWcaId || !f.value || !f.rawTime)return wait('missing-attempt');
  const key=identity(f);
  if(owners.get(key)?.length!==1)return wait('duplicate-source');
  const links=Array.from(new Set(row.videoUrls.map(url=>normalizeReconVideoUrls(url)).filter(url=>/^https:\/\/(?:youtu\.be\/[-\w]{11}|www\.bilibili\.com\/video\/BV\w+)(?:[?#].*)?$/.test(url))));
  if(row.videoUrls.length && !links.length)return wait('video-format');
  const orig=normalizeReconScrambleSpacing(f.event,canonical(review?.scramble??proof.scramble));
  // Some published setups include the initial grip after the actual scramble.
  // Preserve it as an inspection, never append it to the official scramble.
  const grip=m.evidence?.setupRotation;
  if(grip) assert(/^[xyz2' ]+$/.test(grip));
  const originalSolution = review?.solution ?? proof.solution;
  const withGrip = grip ? grip + (/^.*\/\/\s*insp/i.test(originalSolution) ? ' ' : ' // inspection\n') + originalSolution : originalSolution;
  const solution=normalizeReconSolution(withGrip.split('\n').map(line=>{
    const [word,...rest]=line.split('//');
    return [spellConjugates(canonical(word)),...rest].join('//');
  }).join('\n')).trim();
  if(!solution || !row.reconstructor?.trim())return wait('notation');
  const setup=f.wcaScramble||orig;
  if (review?.missingScramble) assert(!setup && !proof.scramble && !f.wcaScramble);
  if (review?.cameraAlternative) {
    assert(f.wcaScramble && orig && review.incomplete && review.scramble && !review.solution);
    assert.equal((await checkReconCompletion({event:f.event,scramble:orig,solution})).status,'solved');
  }
  const matching=existing.filter(s=>identity(s)===key);
  const suspicious=existing.filter(s=>same(s,f)&&(
    (s.compWcaId===f.compWcaId&&s.value===f.value&&(!s.round||!s.solveNum)) ||
    (!s.compWcaId && s.value===f.value && s.date===f.date) ||
    (setup&&[s.wcaScramble,s.optimalScramble,s.scramble].some(v=>v&&comparable(v)===comparable(setup)))
  ));
  const found=matching.sort((a,b)=>Number(b.reconer===row.reconstructor)-Number(a.reconer===row.reconstructor)||a.id-b.id)[0];
  const state=setup ? (await checkReconCompletion({event:f.event,scramble:setup,solution})).status : 'unchecked';
  const info={id,key,official:!!f.wcaScramble,state,source:row.sourceUrl,originalMoves:Number(row.moveCount),via:m.evidence?.via};
  if(found){
    const fields:Picked={};
    const candidates:Picked={country:f.country,personCountry:f.personCountry,groupId:f.groupId,average:f.average,
      regionalSingleRecord:f.regionalSingleRecord,regionalAverageRecord:f.regionalAverageRecord,
      videoUrl:links.join('\n\n')};
    if(found.value!==f.value && Math.abs((found.rawTime??0)-f.rawTime)>.009)return wait('time-conflict');
    if(!found.wcaScramble && f.wcaScramble && found.solution &&
       (await checkReconCompletion({event:f.event,scramble:f.wcaScramble,solution:found.solution})).status==='solved'){
      candidates.wcaScramble=f.wcaScramble;
    }
    for(const [k,v] of Object.entries(candidates))if(!empty(v)&&empty(found[k as keyof ReconSolve]))Object.assign(fields,{[k]:v});
    const status=(await replay({...found,...fields})).status;
    const canEdit=found.visibility==='public' && status==='solved' && found.recordType!=='timing';
    return {...info,op:canEdit&&Object.keys(fields).length?'update':'exists',siteId:found.id,siteState:status,
      otherIds:matching.slice(1).map(x=>x.id),fields:canEdit?fields:{}};
  }
  if(suspicious.length)return {...wait('possible-duplicate'),otherIds:suspicious.map(x=>x.id)};
  if(state!=='solved' && !(state==='unsolved'&&review?.incomplete) && !(state==='unchecked'&&review?.missingScramble))return {...info,...wait('replay-'+state)};
  const stats=computeAllStats(solution,f.rawTime,f.event);
  const fields:Picked={...f,method:row.method,reconer:row.reconstructor,recordType:'reconstruction',visibility:'public',
    solution, ...((!f.wcaScramble || review?.cameraAlternative) && orig ? {scramble:orig} : {}), ...(links.length?{videoUrl:links.join('\n\n')}:{}),
    ...(row.date>=f.date && {reconDate:row.date}), note:[row.sourceUrl,review?.reason].filter(Boolean).join('\n'),
    ...(state==='unsolved' && {unsolvedReason:review?.incomplete}),
    stm:stats.stm,tps:stats.tps,oll:stats.ollFull,pll:stats.pllFull,ollShort:stats.ollShort,pllShort:stats.pllShort,
    freePair:stats.freePair,yRot:stats.yRot,regrip:stats.regrip,lockup:stats.lockup,crossType:stats.crossType,
    crossStm:stats.crossStm,f2l:stats.f2l,ll:stats.ll,sMove:stats.sMove,crossColor:stats.crossColor};
  assert.equal((await replay(fields)).status,state);
  if(!fields.stm || !fields.tps || Number.isNaN(stats.stm))return wait('count');
  for(const k of Object.keys(fields) as (keyof ReconSolve)[])if(empty(fields[k]))delete fields[k];
  return {...info,op:'create',fields};
}
const rows=[];
for(const entry of source)rows.push(await plan(entry));
const out=join(dir,'library/plan.json');
writeFileSync(out+'.part',JSON.stringify(rows,null,2)+'\n');renameSync(out+'.part',out);
console.log('Total',rows.length,Object.entries(Object.groupBy(rows,r=>r.op==='review'?r.reason:r.op)).map(([k,v])=>[k,v!.length]));

