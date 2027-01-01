/** Reconcile the selected official reco.nz records with a local WCA dump.
 * Run from core/packages/client with node --import tsx scripts/video-recon-data/import-reconz/match.mts <job-root>.
 * Inputs are source/index.json and, once downloaded, source/rows.json.
 * No network access, no database writes, no model access to these answers.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { normalizeReconScrambleSpacing } from '@cuberoot/shared/recon-completion';
import { computePrRank, type RankFlag } from '../../../components/persons/logic/progress';
import { formatWcaResult } from '../../../lib/wca-format-result';
import { wcaResultRowKey, type WcaCompetition, type WcaResultRow } from '../../../lib/wca-person-api';
import { roundChronologicalOrder } from '@cuberoot/shared/wca-round';
import { toWcaEventId } from '../../../lib/wca-events';

interface Source {
  id: number; event: string; person: string; comp: string; date: string; single: number;
  sourceUrl: string; tags?: string; scramble?: string;
}
type Hit = {
  rid: number; roundId: number; personId: string; person: string; recordedName: string;
  personCountry: string; compWcaId: string; event: string; roundType: string; solveNum: number; cs: number;
};
type SetScramble = { id: number; roundId: number; groupId: string; solveNum: number; extra: number; scramble: string };
type RoundResult = WcaResultRow & {id: number; personId: string};
type Snapshot = {
  version: number; key: string; exportedAt: string; comps: WcaCompetition[]; hits: Hit[]; scrambles: SetScramble[]; results: RoundResult[];
};

const root = resolve(process.argv[2]);
mkdirSync(resolve(root, 'match'), { recursive: true });
const read = (name: string) => JSON.parse(readFileSync(resolve(root, name + '.json'), 'utf8'));
const save = (name: string, data: unknown, pretty = true) => {
  const dest = resolve(root, 'match', name + '.json');
  writeFileSync(dest + '.part', JSON.stringify(data, null, pretty ? 2 : undefined) + '\n');
  renameSync(dest + '.part', dest);
};
const source: Source[] = read('source/index');
const details: Source[] = existsSync(resolve(root, 'source/rows.json')) ? read('source/rows') : [];
const byId = new Map(details.map(r => [r.id, r]));
assert.equal(new Set(source.map(r => r.id)).size, source.length);
assert(source.length > 0 && source.every(r => /^[4567]x[4567]$/.test(r.event) &&
  /^([4567])\1\1$/.test(toWcaEventId(r.event)) && Number.isFinite(r.single) && r.single > 0));
const single = (s: Source) => Math.round(s.single * 100) + (s.tags?.includes('[+2]') ? 200 : 0);
const nameKey = (s: string) => s.toLowerCase().normalize('NFKD').replace(/đ/g, 'd').replace(/[^\p{L}\p{N}]/gu, '');
const compKey = (s: string) => nameKey(s.replace(/^Rubik's /i, ''));
const personKey = (s: string) => nameKey(s.split('(')[0]);
const unique = <T,>(a: T[]) => [...new Set(a)];
function compMatches(row: Source, c: WcaCompetition) {
  return compKey(c.name) === compKey(row.comp) || nameKey(c.id) === nameKey(row.comp);
}
function hitMatches(row: Source, h: Hit) {
  return h.event === toWcaEventId(row.event) && h.cs === single(row) &&
    [h.person, h.recordedName].some(n => personKey(n) === personKey(row.person));
}
// All SQL parameters are allowlisted ids from the WCA dump or integer centiseconds.
// Source names, dates, scramble strings and algorithms never enter SQL.
const ids = (values: (string | number)[]) => unique(values).map(v => {
  assert(/^[a-z0-9_]+$/i.test(String(v)));
  return `'${v}'`;
}).join(',') || 'NULL';
function fetch<T>(query: string): T[] {
  const rows = execFileSync('mysql', ['--batch','--raw','--skip-column-names','--default-character-set=utf8mb4',
    '--host=127.0.0.1', '--port=3306', '--connect-timeout=4', 'wca_developer_database'], {
      input: `SET TRANSACTION READ ONLY; START TRANSACTION READ ONLY; ${query}; COMMIT;`, encoding:'utf8', maxBuffer: 24*1024*1024,
    }).trim();
  return rows ? rows.split('\n').map(line => JSON.parse(line)) : [];
}
const key = createHash('sha256').update(JSON.stringify(source.map(r => [r.id,r.person,r.event,single(r),r.comp]))).digest('hex');
function snapshot(): Snapshot {
  const version = 1;
  const cache = 'match/wca-snapshot';
  if (existsSync(resolve(root, cache + '.json'))) {
    const old = read(cache) as Snapshot;
    if (old.version === version && old.key === key) return old;
    throw new Error('Different selection. Keep previous evidence and use another job directory.');
  }
  const [exportedAt] = fetch<string>("SELECT JSON_QUOTE(value) FROM wca_statistics_metadata WHERE field='export_timestamp'");
  assert(exportedAt);
  const all = fetch<WcaCompetition>(`SELECT JSON_OBJECT('id', c.id, 'name', c.name, 'city', c.city_name, 'country_iso2', LOWER(k.iso2),
    'start_date', c.start_date, 'end_date', c.end_date) FROM competitions c JOIN countries k ON k.id=c.country_id
    WHERE c.start_date IS NOT NULL AND c.cancelled_at IS NULL`);
  const names = new Set(source.map(r => compKey(r.comp)));
  const comps = all.filter(c => names.has(compKey(c.name)) || names.has(nameKey(c.id)));
  const hits: Hit[] = [];
  // Restrict by competition/event first, then attempt. Avoid a full scan of result_attempts.
  for (let i = 0; i < comps.length; i+= 16) {
    const group = comps.slice(i,i+16);
    const target = source.filter(r => group.some(c => compMatches(r,c)));
    hits.push(...fetch<Hit>(`SELECT JSON_OBJECT('rid', r.id, 'roundId', r.round_id, 'roundType', r.round_type_id,
      'personId', r.person_id, 'person', p.name, 'recordedName', r.person_name, 'personCountry', LOWER(k.iso2),
      'compWcaId', r.competition_id, 'event', r.event_id, 'solveNum', a.attempt_number, 'cs', a.value)
      FROM results r FORCE INDEX (index_results_on_competition_id_and_person_id)
      STRAIGHT_JOIN result_attempts a ON a.result_id=r.id
      JOIN persons p ON p.wca_id=r.person_id AND p.sub_id=1
      JOIN countries k ON k.id=r.country_id
      WHERE r.competition_id IN (${ids(group.map(c=>c.id))}) AND r.event_id IN (${ids(target.map(r=>toWcaEventId(r.event)))})
      AND a.value IN (${ids(target.map(single))})`));
  }
  const viable = hits.filter(h => source.some(r=> h.cs===single(r) && compMatches(r,comps.find(c=>c.id===h.compWcaId)!)));
  const scrambles = fetch<SetScramble>(`SELECT JSON_OBJECT('id', id, 'roundId', round_id, 'groupId', group_id,
    'solveNum', scramble_num, 'extra', is_extra, 'scramble', scramble) FROM scrambles WHERE round_id IN (${ids(viable.map(h=>h.roundId))})`);
  const results = fetch<RoundResult>(`SELECT JSON_OBJECT('id',r.id,'personId',r.person_id,'event_id',r.event_id,
      'competition_id',r.competition_id,'round_type_id',r.round_type_id,'format_id',r.format_id,'pos',r.pos,'best',r.best,
      'average',r.average,'regional_single_record',r.regional_single_record,'regional_average_record',r.regional_average_record,
      'attempts',CAST(CONCAT('[',(SELECT GROUP_CONCAT(a.value ORDER BY a.attempt_number) FROM result_attempts a WHERE a.result_id=r.id),']') AS JSON))
    FROM results r FORCE INDEX (Results_fk_competitor) WHERE r.person_id IN (${ids(viable.map(h=>h.personId))})
    AND r.event_id IN ('444','555','666','777')`);
  const used = new Set([...comps.map(c=>c.id), ...results.map(r=>r.competition_id)]);
  const snapshot = {version, key, exportedAt, comps:all.filter(c=>used.has(c.id)), hits:viable, scrambles, results};
  save('wca-snapshot',snapshot,false);
  return snapshot;
}
const db = snapshot();
console.log('WCA', db.exportedAt, db.hits.length, db.results.length, db.scrambles.length);
const compsById = new Map(db.comps.map(c => [c.id, c]));
const hitsFor = (s:Source) => db.hits.filter(h => h.cs===single(s) && h.event===toWcaEventId(s.event) && compMatches(s,compsById.get(h.compWcaId)!));
const byRound = new Map(db.results.map(r=>[r.id,r]));
const ranks = new Map<number,RankFlag>();
for(const personId of unique(db.results.map(r=>r.personId))) {
  const results=db.results.filter(r=>r.personId===personId);
  const rmap=computePrRank(results,db.comps);
  for(const r of results) {
    const rank=rmap.get(wcaResultRowKey(r));
    if(rank) ranks.set(r.id,rank);
  }
}
function normalized(event: string, value: string) {
  return normalizeReconScrambleSpacing(event, value)
    .replace(/\b(\d*)([urfdlb])(?=2?'?(\s|$))/g,(_,n,face)=>n+face.toUpperCase()+'w')
    .replace(/\b2([URFDLB]w)/g,'$1').replace(/2'/g,'2').trim().replace(/\s+/g,' ');
}
// Additional lookups are constrained to known competitors, the original event
// and either matching score or competition. Only an exact scramble or a
// corroborated ordered average is allowed to resolve conflicting metadata.
function supplement() {
  const nameIds = (r:Source)=>unique(db.hits.filter(h=>personKey(h.person)===personKey(r.person)||
      personKey(h.recordedName)===personKey(r.person)).map(h=>h.personId));
  const mismatch=source.filter(r=>!hitsFor(r).some(h=>hitMatches(r,h)));
  const more=db.results.filter(result=>mismatch.some(row=>result.event_id===toWcaEventId(row.event) &&
    (result.attempts.includes(single(row)) || compMatches(row, compsById.get(result.competition_id)!)) &&
    nameIds(row).includes(result.personId)));
  const cache = 'match/wca-extra';
  if(existsSync(resolve(root,cache+'.json'))) {
    const extra=read(cache) as Pick<Snapshot,'key'|'hits'|'scrambles'>;
    assert.equal(extra.key,key);
    return extra;
  }
  const hits=fetch<Hit>(`SELECT JSON_OBJECT('rid', r.id, 'roundId', r.round_id, 'roundType', r.round_type_id,
      'personId', r.person_id, 'person', p.name, 'recordedName', r.person_name, 'personCountry', LOWER(k.iso2),
      'compWcaId', r.competition_id, 'event', r.event_id, 'solveNum', a.attempt_number, 'cs', a.value)
      FROM results r JOIN result_attempts a ON a.result_id=r.id
      JOIN persons p ON p.wca_id=r.person_id AND p.sub_id=1 JOIN countries k ON k.id=r.country_id
      WHERE r.id IN (${ids(more.map(h=>h.id))}) AND a.value>0`);
  const scrambles=fetch<SetScramble>(`SELECT JSON_OBJECT('id', id, 'roundId', round_id, 'groupId', group_id,
    'solveNum', scramble_num, 'extra', is_extra, 'scramble', scramble) FROM scrambles WHERE round_id IN (${ids(hits.map(h=>h.roundId))})`);
  const extras = {key,hits,scrambles};
  save('wca-extra',extras);
  return extras;
}
const extra=supplement();
const grouped=[...new Map([...db.scrambles,...extra.scrambles].map(s=>[s.id,s])).values()];
const indexedScrambles=new Map(grouped.map(s=>[s.id,s]));
const cross=existsSync(resolve(root,'source/wca-cross-checks.json')) ? read('source/wca-cross-checks') : {};
function orderedAverage(r:Source) {
  const html=resolve(root,'source',r.id+'.html');
  if(!existsSync(html)) return [];
  const block=readFileSync(html,'utf8').split('other solves in this average:')[1]?.split('</ul>')[0] ?? '';
  return [...block.matchAll(/href="(\d+)"[\s\S]*?>\s*([0-9.:]+)\s*<\/a>/g)].map(m=>{
    const parts=m[2].split(':').map(Number);
    return {id:Number(m[1]),cs:Math.round(100*parts.reduce((a,b)=>60*a+b,0))};
  });
}
function evidenceFor(row: Source) {
  const related=orderedAverage(row);
  const matches = (results:RoundResult) => related.length===results.attempts.length && related.length>=3 &&
    related.every((e,i)=> e.id===row.id || e.cs===results.attempts[i]);
  return {related,orderedIndex:related.findIndex(a=>a.id===row.id)+1,matches};
}
function firstAndLast(name: string){
  const parts=name.split(' (')[0].split(/\s+/).filter(Boolean);
  return parts.length<2 ? '' : nameKey(parts[0]+' '+parts.at(-1));
}
function nearScramble(event:string, official:string, actual:string) {
  const a=normalized(event,official).split(' '),b=actual.split(' ');
  // Allow a single substituted token and/or one omitted final move for locating
  // likely group metadata. Never use proximity to override an actual scramble.
  if(b.length<20||a.length-b.length<0||a.length-b.length>1)return false;
  if (a.length === b.length+1) {
    const first=b.findIndex((move,i)=>move!==a[i]);
    if(first<0||b.slice(first).every((move,j)=>move===a[first+j+1]))return true;
  }
  return b.filter((move,i)=>a[i]!==move).length<=1;
}
function pr(v: number | null | undefined) {
  return !v ? undefined : v===1?'PR':'PR'+v;
}
type Selection={hit:Hit; link?:SetScramble; via:string; setupRotation?:string};
function summarize(row:Source, decision: Selection) {
  const {hit:h,via,link} = decision;
  const r = byRound.get(h.rid)!; const c=compsById.get(h.compWcaId)!;
  assert.equal(r.attempts[h.solveNum-1],h.cs);
  const rank=ranks.get(r.id);
  const round=['0','1','2','3','f','f'][Math.floor(roundChronologicalOrder(h.roundType)/2)];
  assert(round);
  const correctedTime=h.cs!==single(row);
  const issues:string[]=[];
  const sourceScramble = row.scramble?.trim() || '';
  const useOfficial = link && (decision.setupRotation || !sourceScramble || normalized(row.event,sourceScramble)===normalized(row.event,link.scramble));
  if(link && !useOfficial) issues.push('official-source-scramble-differs');
  if(link?.extra) issues.push('extra-scramble');
  if(link && !link.extra && link.solveNum!==h.solveNum && r.format_id!=='h')issues.push('scramble-number-differs');
  if(correctedTime) issues.push('corrected-source-time');
  if(!compMatches(row,c)) issues.push('corrected-source-competition');
  if(!hitMatches({...row,single:h.cs/100,tags:''},h)) issues.push('source-name-variant');
  if(!link) issues.push(row.scramble ? 'external-scramble' : 'missing-scramble');
  const fields={
    official:'wca', event:row.event, person:h.person, personId:h.personId, personCountry:h.personCountry,
    comp:c.name, compWcaId:c.id, country:c.country_iso2, date:c.start_date, round, solveNum:h.solveNum,
    rawTime:(h.cs-(row.tags?.includes('[+2]') ? 200 : 0))/100, value:formatWcaResult(h.cs,h.event,'single'),
    average: r.average>0?r.average/100:r.average<0?r.average:undefined,
    regionalSingleRecord: (r.attempts.indexOf(r.best)===h.solveNum-1 && r.regional_single_record) || pr(rank?.attemptRanks?.[h.solveNum-1]),
    regionalAverageRecord: r.regional_average_record || pr(rank?.averageRank),
    ...(link ? {groupId:link.groupId} : {}),
    ...(useOfficial ? {wcaScramble:link.scramble} : sourceScramble ? {scramble:sourceScramble} : {}),
  };
  const evidence={
    via, sourceUrl:row.sourceUrl,sourceTime:row.single,sourceComp:row.comp,sourceDate:row.date,
    wcaUrl:'https://www.worldcubeassociation.org/competitions/'+c.id+'/results/all?event='+h.event,
    wcaDump:db.exportedAt, resultId:r.id,roundId:h.roundId,roundType:h.roundType,
    format:r.format_id,position:r.pos,attempts:r.attempts,officialCs:h.cs,
    scrambleId:link?.id,scrambleNum:link?.solveNum,isExtra:link?!!link.extra:undefined,
    officialScramble: link?.scramble, setupRotation: decision.setupRotation,
    sourceAverage: via.includes('order') ? orderedAverage(row) : undefined,
  };
  return {status:'matched',fields,evidence,issues};
}
const decisions = new Map<number,Selection>();
const issues = new Map<number,string>();
for (const input of source){
  const r=byId.get(input.id)??input;
  const direct=hitsFor(r).filter(h=>hitMatches(r,h));
  const alg=r.scramble?normalized(r.event,r.scramble):'';
  const evidence=evidenceFor(r);
  const ordered=evidence.related.map(a=>a.id);
  if(!direct.length){
    const aliases=hitsFor(r).filter(h=>firstAndLast(r.person) && firstAndLast(r.person)===firstAndLast(h.person));
    if(aliases.length===1) direct.push(aliases[0]);
  }
  if (!direct.length) {
    const alternate=extra.hits.filter(h=>h.event===toWcaEventId(r.event)&&personKey(h.person)===personKey(r.person)&&
      (h.cs===single(r) || compMatches(r,compsById.get(h.compWcaId)!)));
    const linked=alternate.flatMap(hit=>extra.scrambles.filter(s=>s.roundId===hit.roundId && s.solveNum===hit.solveNum && !s.extra &&
      alg && normalized(r.event,s.scramble)===alg).map(link=>({hit,link,via:'exact-scramble-corrected-source'})));
    if(linked.length===1){decisions.set(r.id,linked[0]);continue}
    const byOrder=alternate.filter(h=>compMatches(r,compsById.get(h.compWcaId)!) && evidence.orderedIndex===h.solveNum &&
      evidence.matches(byRound.get(h.rid)!));
    if(byOrder.length===1){decisions.set(r.id,{hit:byOrder[0],via:'source-average-order-corrected-time'});continue}
  }
  const same=direct.filter(h=>!ordered.length||ordered.indexOf(r.id)+1===h.solveNum);
  const possible=direct.flatMap(h=>db.scrambles.filter(s=>s.roundId===h.roundId && (s.solveNum===h.solveNum || byRound.get(h.rid)?.format_id==='h')&&!s.extra).map(link=>({hit:h,link,via:'wca-attempt'})));
  const exact=possible.filter(d=>alg && normalized(r.event,d.link.scramble)===alg);
  if(exact.length===1){decisions.set(r.id,{...exact[0],via:'wca-attempt-and-scramble'});continue}
  if(alg){
    // Some reconstructions store the starting grip at the end of the setup.
    // Keep WCA text immutable and move only these rotations into inspection.
    const suffix=alg.match(/(?:\s+[xyz]2?'?)+$/)?.[0];
    if(suffix){
      const start=alg.slice(0,-suffix.length);
      const hits=possible.filter(d=>normalized(r.event,d.link.scramble)===start);
      if(hits.length===1){
        decisions.set(r.id,{...hits[0],via:'wca-scramble-with-grip',setupRotation:suffix.trim()});continue;
      }
    }
  }
  if(direct.length===1 && alg){
    const h=direct[0];
    const sameRound=grouped.filter(s=>s.roundId===h.roundId && normalized(r.event,s.scramble)===alg);
    if(sameRound.length===1) {
      const link=sameRound[0];
      const round=byRound.get(h.rid)!;
      if(evidence.orderedIndex===link.solveNum && evidence.orderedIndex!==h.solveNum && !link.extra &&
        evidence.matches(round) && round.attempts[link.solveNum-1]>0) {
        decisions.set(r.id,{hit:{...h,solveNum:link.solveNum,cs:round.attempts[link.solveNum-1]},link,via:'scramble-and-order-corrected-time'});
      } else {
        decisions.set(r.id,{hit:h,link,via:link.extra?'wca-extra-scramble':'wca-attempt-other-scramble-number'});
      }
      continue;
    }
    const near=possible.filter(a=>nearScramble(r.event,a.link.scramble,alg));
    if(near.length===1) {decisions.set(r.id,{...near[0],via:'wca-attempt-source-scramble-variation'});continue;}
  }
  if(!alg && direct.length===1 && cross[r.id]?.matching?.length===1){
    const linked=indexedScrambles.get(cross[r.id].matching[0].id);
    if(linked && linked.roundId===direct[0].roundId && linked.solveNum===direct[0].solveNum) {
      decisions.set(r.id,{hit:direct[0],link:linked,via:'unique-reference-replay'});continue;
    }
  }
  if(same.length===1 && !alg && possible.length===1){decisions.set(r.id,possible[0]);continue}
  if(same.length===1 && !possible.length){decisions.set(r.id,{hit:same[0],via:direct.length===1?'wca-attempt':'source-average-order'});continue}
  if(direct.length===1 && !alg){decisions.set(r.id,{hit:direct[0],via:byId.has(r.id)?'wca-attempt-no-scramble':'pending-source'});continue}
  issues.set(r.id,direct.length===0?'no-direct-attempt':direct.length>1?'same-time-attempts':'scramble-conflict');
}
const out=Object.fromEntries(source.map(input=>{
  const row=byId.get(input.id)??input;
  const d=decisions.get(row.id);
  return [row.id,d?summarize(row,d):{status:'unmatched',fields:{},evidence:{sourceUrl:row.sourceUrl},issues:[issues.get(row.id)]}];
}));
save('rows',out);
console.log('source detail', details.length,'matched',decisions.size);
for(const [id,issue] of issues) console.log(id,issue);
