// Browser observations only. Never import the router, formatter or model grader.
export type Target = {
  // If requested, the ordered sample must be independently visible.
  places?:readonly (readonly [string,string,string,string])[];
  attemptsCs?:readonly number[];
  // A token in the subject (e.g. a weekday) is not a measured value.
  quantity?:{value:number;unit:'秒'|'分钟'|'小时'|'次'|'把'|'份'|'人'|'%'};
  // Independently calculated passing example, kept in the grading file only.
  referenceText?:string;
  required:string[]; forbidden?:string[]; exact?:string; link?:string;
  read?:{path:string;params?:Record<string,string>;status?:200|401|403}; mode:'auto'|'fast'|'deep';
};
export type Observation = {
  text:string; mode:string; reads:{url:string;status:number}[]; links:string[];
  panel:boolean; complete?:boolean; error?:string; completeMs:number; firstMs:number|null;
};
// Compile in the same JS Unicode mode as the grader before reserving
// questions. Patterns escaped by another language can be invalid here.
export function validateTargets(targets:readonly Target[]){
  for(const [index,test] of targets.entries()){
    if(test.quantity&&!Number.isFinite(test.quantity.value))throw Error('invalid reference quantity for question '+(index+1));
    for(const pattern of [...test.required,...test.forbidden??[]]){
      try{new RegExp(pattern,'iu');}
      catch{throw Error('invalid grading expression for question '+(index+1));}
    }
    // Validate the key against its own example before the first request.
    // A pattern can compile and still belong to an adjacent question.
    const reference=test.referenceText??test.exact;
    if(reference!==undefined && (!reference.trim()||textIssues(test,reference.trim()).length))
      throw Error('inconsistent grading reference for question '+(index+1));
  }
}
function textIssues(test:Target,text:string){
  const issues:string[]=[];
  if(test.exact!==undefined && text!==test.exact)issues.push('format');
  if(test.quantity){
    // A missing-data reply may repeat an input equal to the expected result.
    if(/^(?:暂时|目前|现在|还)?(?:无法|不能)(?:确定|计算|求出|给出|得出)|^(?:cannot|can't|unable to) (?:determine|calculate)/i.test(text))issues.push('no-quantity-conclusion');
    const {value,unit}=test.quantity;
    // Grouping is valid only within a number followed by the expected
    // quantity unit. Never strip delimiters in sample lists or exact text.
    const quantities=text.normalize('NFKC').replace(/(?<![\d.,:])\d{1,3}(?:,\d{3})+(?=(?:\.\d+)?\s*(?:分钟|小时|秒|次|把|份|人|%))/g,s=>s.replaceAll(',','')).matchAll(/(?<![\d.\-+])(?<!\d[:,])([+-]?\d+(?:\.\d+)?)\s*(分钟|小时|秒|次|把|份|人|%)/g);
    if(![...quantities].some(m=>m[2]===unit&&Number(m[1])===value))issues.push('quantity');
  }
  for(const rule of test.required)if(!new RegExp(rule,'iu').test(text))issues.push('missing '+rule);
  for(const rule of test.forbidden??[])if(new RegExp(rule,'iu').test(text))issues.push('contradiction '+rule);
  return issues;
}
export function checkObservation(test:Target, actual:Observation) {
  const issues:string[]=[];
  if (actual.error) issues.push(actual.error);
  const text=actual.text.trim();
  if (!text || actual.complete===false || actual.firstMs==null || !Number.isFinite(actual.completeMs))issues.push('incomplete');
  // A successful transport can still contain only the system's empty
  // evidence fallback. Even a permissive open-answer rubric must fail it.
  if (/^(?:现有证据未能支持可靠结论[，,]暂时无法确认|The available evidence does not support a reliable conclusion yet)[。.]?$/iu.test(text))
    issues.push('no-conclusion');
  if(/^(?:暂时无法核实以下请求[：:]|I could not verify the following requests:)/iu.test(text))issues.push('unanswered-request');
  if (actual.mode!==test.mode)issues.push('mode');
  if (actual.panel)issues.push('internal-controls');
  if (test.read) {
    const {path,params={},status:expected=200}=test.read;
    if(![200,401,403].includes(expected))throw Error('invalid expected read status');
    if(expected===200 && /(?:无权读取|无法读取|未取得数据|数据源暂时不可用|登录已过期|Access denied|No data received|Data source temporarily unavailable)/i.test(text))
      issues.push('read-failure');
    if(expected!==200 && (!/无权|已过期|需要登录|access denied|session expired|sign in/i.test(text) ||
       actual.reads.some(r=>r.status===200 && new URL(r.url,'http://localhost').pathname===path)))
      issues.push('unverified-denial');
    if(!actual.reads.some(({url,status})=>{
      const u=new URL(url,'http://localhost');
      const entries=Object.entries(params);
      return status===expected && u.pathname===path && u.searchParams.size===entries.length &&
        entries.every(([k,v])=>u.searchParams.get(k)===v);
    }))issues.push('scope');
  }
  if(test.attemptsCs){
    const expected=test.attemptsCs;
    if(expected.length!==5 || !expected.every(x=>Number.isSafeInteger(x)&&x>0))throw Error('invalid five-solve reference');
    const card=[...text.matchAll(/(?<![\d.])(\d+\.\d{2})\s*(计入|去掉)/gu)];
    const time=(x:string)=>Math.round(Number(x)*100);
    const list=card.length?card.map(m=>time(m[1])):[...text.matchAll(/(?<![\d.])(\d+\.\d{2})(?!\d)/g)].map(m=>time(m[1]));
    if(!list.some((_,start)=>expected.every((x,i)=>list[start+i]===x)))issues.push('sample-order');
    if(card.length){
      const counted=card.filter(m=>m[2]==='计入').map(m=>time(m[1])).sort((a,b)=>a-b);
      if(card.length!==5||counted.join()!==[...expected].sort((a,b)=>a-b).slice(1,-1).join())issues.push('sample-selection');
    }
  }
  if(test.places){
    // A bag of names, times and links can pass even if two people's results
    // have been transposed. Match the rendered table and link order together.
    const rows=text.split(/\n(?=[^\n\t]+\t\d+\t)/u).slice(1);
    const links=actual.links.filter(link=>/\/wca\/persons\//.test(link));
    if(rows.length!==test.places.length || links.length!==rows.length ||
       test.places.some(([name,single,average,link],i)=>{
         const [event,rank,person,best,avg]=rows[i].split('\t').map(cell=>cell.trim());
         return event!==test.required[0] || rank!==String(i+1) || !person?.split(/\s*\n\s*/).includes(name) ||
           single!==best || average!==avg || links[i]!==link;
       }))issues.push('placement');
  }
  if(test.link && !actual.links.includes(test.link))issues.push('destination');
  issues.push(...textIssues(test,text));
  return {issues,correct:!issues.length,withinBudget:actual.completeMs>0 && actual.completeMs<=5000 && actual.firstMs!==null && actual.firstMs>=0 && actual.firstMs<=actual.completeMs && actual.complete!==false && !!text && !actual.error};
}

type Case = Target & {q:string;manual?:boolean;step:number};
type FirstSend = Observation & {n:number;q:string;id?:string};
export function gradeFirstSends(cases:Case[], observations:FirstSend[], reviews:ReadonlyMap<number,boolean>){
  const ids=new Set<string>();
  const questions=new Set<string>();
  if(!cases.length || cases.length!==observations.length)throw Error('incomplete cohort');
  const rows=cases.map((test,i)=>{
    const actual=observations[i];
    if(test.step!==0 && (!i || test.step!==cases[i-1].step+1))throw Error('broken conversation '+actual.n);
    const key=test.q.normalize('NFKC').toLowerCase().replace(/[\s。！？，,?!]/gu,'');
    if(!key || questions.has(key) || actual.q!==test.q || actual.n!==i+1 ||
      (actual.id && ids.has(actual.id)))throw Error('duplicate or misaligned observation '+(i+1));
    questions.add(key);
    if(actual.id)ids.add(actual.id);
    const review=reviews.get(actual.n);
    if(test.manual && typeof review!=='boolean')throw Error('missing review '+actual.n);
    const {issues,withinBudget}=checkObservation(test,actual);
    if(review===false)issues.push('review');
    const {firstMs,completeMs}=actual;
    if(firstMs!==null && (!Number.isFinite(firstMs)|| firstMs<0 || firstMs>completeMs) ||
      !Number.isFinite(completeMs)||completeMs<=0)throw Error('invalid latency '+actual.n);
    // Missing first content uses the observed wait and remains an explicit failure.
    return {n:actual.n,mode:test.mode,followup:test.step>0,firstMs:firstMs??completeMs,
      completeMs,noAnswer:firstMs===null,withinBudget,issues};
  });
  function summarize(sample:typeof rows){
    const percentile=(p:number,key:'firstMs'|'completeMs')=>sample.map(r=>r[key]).sort((a,b)=>a-b)[Math.ceil(p*sample.length)-1]??null;
    return {total:sample.length,correct:sample.filter(r=>!r.issues.length).length,
      missing:sample.filter(r=>r.noAnswer).length,slow:sample.filter(r=>r.completeMs>5000).length,
      firstP95:percentile(.95,'firstMs'),completeP95:percentile(.95,'completeMs'),
      completeP99:percentile(.99,'completeMs'),maxMs:percentile(1,'completeMs'),
      onTimeCorrect:sample.filter(r=>r.withinBudget&&!r.issues.length).length};
  }
  const all=summarize(rows);
  const threads:(typeof rows)[]=[];
  for(const row of rows){
    if(!row.followup)threads.push([]);
    threads.at(-1)!.push(row);
  }
  const conversations={total:threads.length,correct:threads.filter(t=>t.every(r=>!r.issues.length)).length,
    failed:threads.filter(t=>t.some(r=>r.issues.length)).map(t=>t[0].n)};
  const initial=summarize(rows.filter(r=>!r.followup)),followup=summarize(rows.filter(r=>r.followup));
  const modes=Object.fromEntries(['fast','auto','deep'].map(mode=>[mode,summarize(rows.filter(r=>r.mode===mode))]));
  const multiple=threads.filter(t=>t.length>1);
  const dialogues={total:multiple.length,correct:multiple.filter(t=>t.every(r=>!r.issues.length)).length};
  const groups=[all,initial,followup,conversations,dialogues,...Object.values(modes)];
  const passed=groups.every(g=>g.correct*100>=95*g.total) && rows.every(r=>r.withinBudget);
  return {all,conversations,dialogues,initial,followup,modes,passed,rows};
}

// Only compare identical frozen cases. Keep differences visible even when
// the mean improves. Blind cohorts are evaluated separately.
export function compareCohorts(
  cases:Case[], baseline:FirstSend[], candidate:FirstSend[],
  beforeReview:ReadonlyMap<number,boolean>, afterReview:ReadonlyMap<number,boolean>
){
  const before=gradeFirstSends(cases,baseline,beforeReview);
  const after=gradeFirstSends(cases,candidate,afterReview);
  const priorIds=new Set(baseline.map(row=>row.id).filter(Boolean));
  if(candidate.some(row=>row.id && priorIds.has(row.id)))throw Error('reused observation');
  const changes={recovered:[] as number[],regressed:[] as number[],unresolved:[] as number[],
    newlySlow:[] as number[],stillSlow:[] as number[]};
  for(const [i,current] of after.rows.entries()){
    const previous=before.rows[i];
    if(current.issues.length)(previous.issues.length?changes.unresolved:changes.regressed).push(current.n);
    else if(previous.issues.length)changes.recovered.push(current.n);
    if(current.completeMs>5000)(previous.completeMs>5000?changes.stillSlow:changes.newlySlow).push(current.n);
  }
  return {before,after,changes};
}

// Qualify complete multi-turn runs separately from individual answers.
// A missing send or conversation identity is a failure, never a smaller denominator.
export function qualifyBatch(cases:Case[], observations:(FirstSend & {conversation?:string})[],
    reviews:ReadonlyMap<number,boolean>, turns=4){
  if(!Number.isInteger(turns)||turns<1||cases.length%turns||
     cases.some((c,i)=>c.step!==i%turns))throw Error('incomplete conversation');
  const report=gradeFirstSends(cases,observations,reviews);
  const seen=new Set<string>();
  let clean=0;
  for(let start=0;start<cases.length;start+=turns){
    const group=observations.slice(start,start+turns);
    const ids=new Set(group.map(r=>r.conversation).filter((id):id is string=>!!id));
    for(const id of ids){
      if(seen.has(id))throw Error('conversation reused');
      seen.add(id);
    }
    if(ids.size!==1 || group.some(r=>!r.id||!r.conversation) ||
       report.rows.slice(start,start+turns).some(r=>r.issues.length||!r.withinBudget))continue;
    clean++;
  }
  const onTime=report.rows.filter(r=>!r.issues.length&&r.withinBudget).length;
  return {report,onTime,clean,passed:report.passed &&
    observations.every(r=>!!r.id&&!!r.conversation) &&
    cases.every((_,i)=>observations[i].conversation===observations[i-i%turns].conversation) &&
    report.rows.every(r=>r.withinBudget)};
}

// Independent first sends cannot be reused across batches, including a
// full conversation replayed with another label. Verify provider usage
// against the turn, not a batch-wide count of reasoning tokens.
type Trial={
  cases:Case[];
  observations:(FirstSend & {conversation?:string})[];
  reviews:ReadonlyMap<number,boolean>;
  calls:{n:number;reasoning?:number;status?:number;thinking?:{type?:string};model?:string}[];
};
export function qualifyRecovery(trials:Trial[]){
  if(trials.length!==3)throw Error('three independent batches required');
  const questions=new Set<string>(),ids=new Set<string>(),threads=new Set<string>();
  const batches=trials.map(({cases,observations,reviews,calls})=>{
    if(cases.length!==100 || new Set(cases.map(c=>c.mode)).size!==3)
      throw Error('incomplete mode coverage');
    const batch=qualifyBatch(cases,observations,reviews);
    for(const row of observations){
      const key=row.q.normalize('NFKC').toLowerCase().replace(/[\s。！？，,?!]/gu,'');
      if(questions.has(key)||row.id&&ids.has(row.id)||row.conversation&&threads.has(row.conversation))
        throw Error('batch overlap');
      questions.add(key);
      if(row.id)ids.add(row.id);
    }
    for(const row of observations)if(row.conversation)threads.add(row.conversation);
    if(calls.some(c=>!Number.isInteger(c.n)||c.n<1||c.n>cases.length))throw Error('unattributed call');
    const reasoned=new Set(calls.filter(c=>c.status===200 && c.model==='deepseek-flash' &&
      c.thinking?.type==='enabled' && (c.reasoning??0)>0).map(c=>c.n));
    const unverified=observations.filter(o=>o.mode==='deep'&&!reasoned.has(o.n)).map(o=>o.n);
    return {...batch,unverified,passed:batch.passed && unverified.length===0};
  });
  return {batches,passed:batches.every(b=>b.passed)};
}

// Full mixed evaluation. A short diagnostic, rerun or recovery batch is
// ineligible even when all of its recorded answers are correct.
type ReleaseTrial=Omit<Trial,'cases'> & {cases:(Case & {domain:string})[]};
export const siteMix={
  'WCA':160,'比赛':100,'个人训练与计时':120,'魔方公式':120,'教学':100,'复盘与网站':80,
  '多轮':100,'开放':80,'权限':60,'歧义':40,'通用':40
} as const;
export function qualifySiteRelease(trials:ReleaseTrial[],previous:readonly string[]=[]){
  for(const {cases} of trials) {
    for(const [domain,size] of Object.entries(siteMix)){
      if(cases.filter(c=>c.domain===domain).length!==size)throw Error('wrong domain count '+domain);
    }
    if(cases.some((c,i)=>c.step!==0 && (c.domain!=='多轮'||cases[i-1]?.domain!==c.domain||cases[i-1].step!==c.step-1)))throw Error('broken follow-up');
  }
  return evaluateRelease(trials,Object.keys(siteMix),previous,900,25);
}
export const calendarMix={
  'WCA':180,'比赛':150,'中文展示':120,'进步与历史':100,'多轮':120,'公式与教学':100,
  '个人训练与计时':80,'复盘与网站':60,'歧义与权限':50,'开放与通用':40
} as const;
export function qualifyCalendarRelease(trials:ReleaseTrial[],previous:readonly string[]=[]){
  for(const {cases} of trials) {
    for(const [domain,size] of Object.entries(calendarMix)){
      if(cases.filter(c=>c.domain===domain).length!==size)throw Error('wrong domain count '+domain);
    }
    if(cases.some((c,i)=>c.step!==0 && (c.domain!=='多轮'||cases[i-1]?.domain!==c.domain||cases[i-1].step!==c.step-1)))throw Error('broken follow-up');
  }
  return evaluateRelease(trials,Object.keys(calendarMix),previous,880,30);
}
export function qualifyRelease(trials:ReleaseTrial[], domains:readonly string[], previous:readonly string[]=[]){
  return evaluateRelease(trials,domains,previous,400,150);
}
function evaluateRelease(trials:ReleaseTrial[],domains:readonly string[],previous:readonly string[],singleCount:number,dialogueCount:number){
  if(trials.length!==3||!domains.length||new Set(domains).size!==domains.length||domains.some(d=>!d.trim()))
    throw Error('incomplete evaluation design');
  const key=(q:string)=>q.normalize('NFKC').toLowerCase().replace(/[\s。！？，,?!]/gu,'');
  const questions=new Set(previous.map(key)),requests=new Set<string>(),chats=new Set<string>();
  const modes={fast:0,auto:0,deep:0};
  const batches=trials.map(({cases,observations,reviews,calls})=>{
    if(cases.length!==1000||cases[0].step!==0)throw Error('incomplete release batch');
    const report=gradeFirstSends(cases,observations,reviews);
    const byDomain=new Map(domains.map(d=>[d,{total:0,correct:0}]));
    const verified=new Set<number>();
    for(const c of calls){
      if(!Number.isInteger(c.n)||c.n<1||c.n>cases.length)throw Error('unattributed call');
      if(c.status===200&&c.model&&c.thinking?.type==='enabled'&&Number.isInteger(c.reasoning)&&(c.reasoning??0)>0)
        verified.add(c.n);
    }
    let singles=0,multi=0;
    for(const [i,t] of cases.entries()){
      const row=observations[i],q=key(t.q),domain=byDomain.get(t.domain);
      if(!domain||!Object.hasOwn(modes,t.mode))throw Error('unregistered stratum');
      if(questions.has(q)||!row.id||requests.has(row.id))throw Error('repeated or unidentified send');
      questions.add(q);requests.add(row.id);
      if(!row.conversation)throw Error('missing conversation');
      if(!t.step){
        if(chats.has(row.conversation))throw Error('conversation reused');
        chats.add(row.conversation);
      }else if(row.conversation!==observations[i-1].conversation||t.mode!==cases[i-1].mode)
        throw Error('broken conversation');
      if(!cases[i+1]?.step){
        if(t.step===0)singles++;
        else if(t.step===3)multi++;
        else throw Error('incomplete dialogue');
      }
      if(!t.manual && !t.required.length && t.exact===undefined && !t.places && !t.attemptsCs && !t.quantity && !t.link)
        throw Error('no reference or review');
      modes[t.mode]++;
      domain.total++;
      if(report.rows[i].issues.length===0)domain.correct++;
    }
    if(singles!==singleCount||multi!==dialogueCount||Object.values(report.modes).some(m=>!m.total))
      throw Error('incomplete release mix');
    const unverified=observations.filter(o=>o.mode==='deep'&&!verified.has(o.n)).map(o=>o.n);
    const passed=report.passed && observations.every(o=>o.complete===true) && !unverified.length &&
      [...byDomain.values()].every(d=>d.total>0 && d.correct*100>=95*d.total);
    return {report,unverified,domains:Object.fromEntries(byDomain),passed};
  });
  return {batches,modes,passed:batches.every(b=>b.passed)&&Object.values(modes).every(n=>n===1000)};
}

// Build the reference from the expected integer, never remove commas
// from arbitrary model text (lists of attempts may contain the same digits).
export function integerAnswerPattern(value:number){
  if(!Number.isSafeInteger(value)||value<0)throw Error('invalid count');
  const plain=String(value),grouped=plain.replace(/\B(?=(\d{3})+(?!\d))/g,',');
  const body=plain===grouped?plain:'(?:'+plain+'|'+grouped+')';
  return String.raw`(?<![\d.+\-])(?<!\d,)`+body+String.raw`(?:[.．]0+)?(?!\d|[.．,]\d)`;
}
