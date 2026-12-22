import {createHash} from 'node:crypto';
import {z} from 'zod';
import {evaluateBrowserHoldout} from './assistant-evaluation.js';
import {freezeAssistantSuite} from './assistant-improvement.js';

const batch=z.object({
  build:z.string().min(1),digest:z.string(),bank:z.array(z.object({
    topic:z.string().trim().min(1),chat:z.number(),turn:z.number(),id:z.number(),
    thinking:z.enum(['fast','auto','deep']),q:z.string(),gold:z.string()
  })).length(100),rows:z.array(z.object({requestId:z.string(),id:z.number(),chat:z.number()}).passthrough())
});
type Cases=z.infer<typeof batch>['bank'];
export function sealCases(cases:Cases,previous:string[]){
  const questions=freezeAssistantSuite(cases,previous);
  return createHash('sha256').update(JSON.stringify([questions,cases.map(r=>r.topic)])).digest('hex');
}

// A renamed topic or a new set of numbers does not make a conversation
// independent. Test complete trajectories, not generic short follow-ups.
// Preserve arithmetic signs, units, comparison operators and turn boundaries.
function template(text:string){
  return text.normalize('NFKC').toLowerCase().replace(/\d+(?:\.\d+)?/gu,'#')
    .replace(/[\s。!?,，？！]/gu,'');
}

function verifyScenarios(bank:Cases, seen:Set<string>, development:Set<string>){
  const chats=new Map<number,string[]>();
  for(const {chat,turn,q,id} of bank){
    const row=template(q);
    if(turn===1 && row.length>=16 && development.has(row))
      throw Error('Development template reused at '+id);
    const entries=chats.get(chat)??[];
    entries.push(row);
    chats.set(chat,entries);
  }
  for(const [chat,rows] of chats){
    if(rows.join('').length<24)continue;
    const fingerprint=JSON.stringify(rows);
    if(seen.has(fingerprint))throw Error('Repeated dialogue template at '+chat);
    seen.add(fingerprint);
  }
}

// All three cohorts must be evaluated on the same frozen build. A single
// successful replay cannot overwrite a failed first send or an old regression.
export function certifyAssistantRelease(input:unknown,previous:string[],regression:unknown){
  const cohorts=batch.array().length(3).parse(input);
  const baseline=z.object({key:z.string().min(1),passed:z.boolean(),retest:z.boolean().nullable()}).array().parse(regression);
  if(new Set(cohorts.map(c=>c.build)).size!==1)throw Error('Mixed builds');
  const seen=new Set<string>(),topics=new Set<string>(),history=[...previous];
  const templates=new Set<string>(), development=new Set(previous.map(template));
  if(new Set(baseline.map(r=>r.key)).size!==baseline.length)throw Error('Duplicate regression key');
  const reports=cohorts.map(({bank,digest,rows})=>{
    if(sealCases(bank,history)!==digest)throw Error('Changed bank');
    verifyScenarios(bank,templates,development);
    const groups=new Map<string,number>();
    for(const item of bank){
      history.push(item.q);
      const topic=item.topic.normalize('NFKC').toLowerCase().trim();
      if(topics.has(topic) || (groups.has(topic) && groups.get(topic)!==item.chat))throw Error('Repeated scenario');
      groups.set(topic,item.chat);
    }
    for(const k of groups.keys())topics.add(k);
    for(const row of rows){
      if(seen.has(row.requestId) || bank.find(r=>r.id===row.id)?.chat!==row.chat)throw Error('Repeated or misplaced request');
      seen.add(row.requestId);
    }
    const report=evaluateBrowserHoldout(bank,rows);
    const lost=new Set([...report.incorrect,...report.missing]);
    const partitions=['fast','auto','deep','initial','followUp'].map(key=>{
      const items=bank.filter(r=>key==='initial'?r.turn===1:key==='followUp'?r.turn>1:r.thinking===key);
      return {key,total:items.length,errors:items.filter(r=>lost.has(r.id)).length};
    });
    const conversations=new Set(bank.map(i=>i.chat)).size;
    return {...report,partitions,conversations,complete:conversations-new Set(bank.filter(i=>lost.has(i.id)).map(i=>i.chat)).size,
      accepted:report.passed && !report.deepLocal && report.initial.count>=20 && report.followUp.count>=20 &&
        partitions.every(g=>g.total>=20 && g.errors*100<=2*g.total) &&
        [report.initial,report.followUp].every(g=>g.firstP95!==null && g.firstP95<=2000 && g.fullP95!==null && g.fullP95<=4000)};
  });
  const regressions=baseline.filter(r=>r.passed && r.retest!==true).map(r=>r.key);
  return {reports,regressions,accepted:baseline.some(r=>r.passed) && !regressions.length && reports.every(r=>r.accepted)};
}

// Keep the test identity and failure class. Never promote the user's text
// or a model's answer to reusable knowledge based on one review.
export function regressionSignals(input:unknown) {
  const samples=z.array(z.object({
    key:z.string().min(1),domain:z.string().regex(/^[a-z_]{1,32}$/),
    stage:z.enum(['intent','state','evidence','execution','generation','delivery','validation']),
    previous:z.boolean(),results:z.array(z.boolean()).min(1)
  })).parse(input);
  const seen=new Set<string>();
  const groups=new Map<string,string[]>();
  const lost:string[]=[],gained:string[]=[],unstable:string[]=[];
  for(const {key,stage,domain,previous,results} of samples){
    if(seen.has(key))throw Error('Duplicate history key');
    seen.add(key);
    if(results.every(Boolean)){
      if(!previous)gained.push(key);
      continue;
    }
    if(previous)lost.push(key);
    if(results.some(Boolean))unstable.push(key);
    const k=domain+'/'+stage;
    const ids=groups.get(k)??[];
    ids.push(key);
    groups.set(k,ids);
  }
  const recurring=[...groups].filter(([,ids])=>ids.length>=2).map(([group,ids])=>({group,ids}));
  return {lost,gained,unstable,recurring};
}
