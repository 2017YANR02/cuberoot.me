/** Offline only. No visitor text, review notes or generated instructions enter a prompt. */
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {z} from 'zod';
import {ASSISTANT_TARGET_MS} from '../src/utils/site_assistant_latency.js';

const mode=z.enum(['fast','auto','deep']);
const topic=z.enum(['navigation','calculation','results','competitions','bulletins','knowledge','rules','writing','conversation','external','complex','clarification','unknown']);
const lessons={
  citation:'Bind each claim to a verified source and check each original separately.',
  destination:'Verify the destination and its identity after selection and after a follow-up.',
  coverage:'Check each requested part and preserve constraints across revisions.',
  layout:'Recheck the delivered format, table positions and formula selections.',
  scope:'Recompute with the selected identity, units and date range. Include boundary cases.',
  routing:'Check the selected intent on a paraphrase and a topic switch.',
  latency:'Compare provider, queue, retrieval and display durations with the full answer intact.',
  availability:'Replay the failed route with an unavailable dependency and with a healthy one.',
};
type Issue=keyof typeof lessons;
const reason=(code:string):Issue=>{
  if(/citation|source|claim|evidence/.test(code))return 'citation';
  if(/link|destination/.test(code))return 'destination';
  if(/presentation|table|card|format/.test(code))return 'layout';
  if(/scope|calculation|mechanic|incorrect/.test(code))return 'scope';
  if(/irrelevant|route/.test(code))return 'routing';
  return 'coverage';
};
const signal=z.object({
  id:z.union([z.string().min(1),z.number()]),feedback:z.string().nullish(),review_status:z.string().nullish(),
  status:z.string().optional(),duration_ms:z.number().nullish(),
  metrics:z.object({route:z.object({intent:topic.catch('unknown')}).optional(),
    reviewChecks:z.array(z.object({after:z.string().optional()})).optional(),
    answerRejections:z.array(z.object({reason:z.string()})).optional()}).nullish(),
});
export function improvementCandidates(input:unknown) {
  const groups=new Map<string,{intent:string;issue:Issue;cases:number;confirmed:number;check:string}>();
  const seen=new Set<string>();
  for(const row of signal.array().parse(input)){
    if(row.review_status==='dismissed'||seen.has(String(row.id)))continue;
    seen.add(String(row.id));
    const issues=new Set<Issue>();
    const confirmed=row.review_status==='confirmed'||row.review_status==='resolved';
    if(row.feedback && row.feedback!=='helpful')issues.add(reason(row.feedback));
    for(const rejection of row.metrics?.answerRejections??[])issues.add(reason(rejection.reason));
    for(const review of row.metrics?.reviewChecks??[])if(review.after)issues.add(reason(review.after));
    if(row.duration_ms!=null && row.duration_ms>ASSISTANT_TARGET_MS)issues.add('latency');
    if(row.status==='error'||row.status==='interrupted')issues.add('availability');
    if(confirmed && !issues.size)issues.add('coverage');
    const intent=row.metrics?.route?.intent??'unknown';
    for(const issue of issues){
      const key=intent+'/'+issue;
      const group=groups.get(key)??{intent,issue,cases:0,confirmed:0,check:lessons[issue]};
      group.cases++;
      if(confirmed)group.confirmed++;
      groups.set(key,group);
    }
  }
  return [...groups.values()].sort((a,b)=>b.confirmed-a.confirmed||b.cases-a.cases);
}

const slot=z.object({id:z.number().int().positive(),chat:z.number().int().nonnegative(),turn:z.number().int().positive(),
  thinking:mode,q:z.string().trim().min(1),gold:z.string().trim().min(1)});
const result=z.object({id:slot.shape.id,thinking:mode,q:slot.shape.q,turn:slot.shape.turn,chat:slot.shape.chat,
  first:z.number().nonnegative().nullable(),full:z.number().positive(),error:z.string(),body:z.string(),correct:z.boolean(),
  phase:z.string().min(1).optional(),start:z.number().nonnegative().optional(),
  modelCalls:z.number().int().nonnegative(),reasoning:z.boolean()});
const canonical=(q:string)=>q.normalize('NFKC').toLowerCase().replace(/[\s。？！?!，,]/g,'');
export function freezeAssistantSuite(bank:unknown,previous:readonly string[]){
  const cases=slot.array().min(1).parse(bank);
  const ids=new Set<number>(),seen=new Set(previous.map(canonical)),last=new Map<number,number>();
  for(const row of cases){
    const text=canonical(row.q);
    if(!text || seen.has(text)||ids.has(row.id)||row.turn!==(last.get(row.chat)??0)+1)
      throw Error('Repeated question, duplicate id or broken history at '+row.id);
    seen.add(text);ids.add(row.id);last.set(row.chat,row.turn);
  }
  return createHash('sha256').update(JSON.stringify(cases)).digest('hex');
}

export function gradeAssistantSuite(bank:unknown,digest:string,observations:unknown,regression:unknown) {
  if(freezeAssistantSuite(bank,[])!==digest)throw Error('Changed test or rubric');
  const expected=slot.array().parse(bank);
  const byId=new Map(expected.map(item=>[item.id,item]));
  const first=new Map<number,z.infer<typeof result>>();
  for(const row of result.array().parse(observations)){
    const item=byId.get(row.id);
    if(!item||item.q!==row.q||item.thinking!==row.thinking||item.chat!==row.chat||item.turn!==row.turn)throw Error('Unmatched turn '+row.id);
    // An export may be newest-first. Never replace an earlier failed send
    // with a later successful retry merely because it appears first.
    const other=first.get(row.id);
    if(!other || (other.start!==undefined && row.start!==undefined && row.start<other.start))first.set(row.id,row);
  }
  // Replays and mixed snapshots are useful reports, never release evidence.
  const independent=expected.every(item=>first.get(item.id)?.phase==='blind');
  const graded=expected.map(item=>{
    const row=first.get(item.id);
    const usable=!!row && !row.error && !!row.body.trim() && row.first!==null && row.first<=row.full;
    return {...item,correct:usable && !!row?.correct,first:row?.first??row?.full??Infinity,full:row?.full??Infinity,
      model:!!row?.modelCalls,reasoning:!!row?.modelCalls && !!row.reasoning};
  });
  function summary(rows:typeof graded){
    const p95=(key:'first'|'full')=>rows.map(r=>r[key]).sort((a,b)=>a-b)[Math.ceil(rows.length*.95)-1]??null;
    return {total:rows.length,correct:rows.filter(r=>r.correct).length,firstP95:p95('first'),fullP95:p95('full'),
      model:rows.filter(r=>r.model).length,reasoned:rows.filter(r=>r.reasoning).length};
  }
  const byMode=mode.options.map(thinking=>({thinking,...summary(graded.filter(row=>row.thinking===thinking))}));
  const slow=graded.filter(row=>row.full>ASSISTANT_TARGET_MS).map(row=>row.id);
  const wrong=graded.filter(row=>!row.correct).map(row=>row.id);
  const prior=z.array(z.object({key:z.string().min(1),passed:z.boolean(),retest:z.boolean().nullable()})).parse(regression);
  const regressions=prior.filter(r=>r.passed && !r.retest).map(r=>r.key);
  const unprovedDeep=graded.filter(r=>r.thinking==='deep' && r.model && !r.reasoning).map(r=>r.id);
  return {all:summary(graded),byMode,initial:summary(graded.filter(r=>r.turn===1)),followUp:summary(graded.filter(r=>r.turn>1)),
    wrong,slow,regressions,unprovedDeep,independent,eligible:independent && expected.length>=100 && wrong.length*100<=expected.length*2 &&
      !slow.length && !regressions.length && prior.some(r=>r.passed) && byMode.every(m=>m.model>0) && !unprovedDeep.length};
}

// Inputs are exported snapshots. No writes to the database or production policy.
// Set phase='blind' only for independent sends on one unchanged build.
// Include start (epoch ms) when exporting attempts from newest to oldest.
// freeze {bank,previous}, feedback [request,...], grade {bank,digest,observations,regression}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const input=JSON.parse(readFileSync(process.argv[3],'utf8'));
  const command=process.argv[2];
  if(!['freeze','feedback','grade'].includes(command))throw Error('Expected freeze, feedback or grade');
  const report=command==='freeze'?freezeAssistantSuite(input.bank,input.previous):command==='feedback'
    ? improvementCandidates(input):gradeAssistantSuite(input.bank,input.digest,input.observations,input.regression);
  console.log(JSON.stringify(report,(_key,value)=>value===Infinity?'missing':value,2));
}
