import {gradeFirstSends} from './assistant-acceptance.mts';

export const profileMix={
  '选手主页':[200,180,180],'比赛':[180,180,160],'统计':[120,120,120],
  '教学':[100,100,100],'复盘':[80,80,80],'训练':[100,100,100],
  '其他':[80,80,80],'多轮':[100,120,140],'权限':[40,40,40],
} as const;
type Case=Parameters<typeof gradeFirstSends>[0][number]&{domain:string;fixture?:boolean};
type Answer=Parameters<typeof gradeFirstSends>[1][number]&{conversation:string};
type Call={n:number;id:string;model?:string;status?:number;usage?:number;thinking?:{type?:string};reasoning?:number};
type Sample={cases:Case[];observations:Answer[];calls:Call[];reviews:ReadonlyMap<number,boolean>};
type Measures={total:number;correct:number;completeP95:number|null;maxMs:number|null};
export function regressions(current:Measures,prior:Measures){
  if(!prior.total||!current.total||!prior.completeP95||!prior.maxMs||!current.completeP95||!current.maxMs)
    throw Error('missing comparison');
  return {accuracy:current.correct*prior.total<prior.correct*current.total,
    p95:current.completeP95>prior.completeP95,max:current.maxMs>prior.maxMs};
}
export function qualifyProfiles(samples:Sample[],previous:Iterable<string>){
  if(samples.length!==3)throw Error('expected three cohorts');
  const key=(q:string)=>q.normalize('NFKC').toLowerCase().replace(/[\s。！？，,?!]/gu,'');
  const questions=new Set(Array.from(previous,key));
  const requests=new Set<string>(),threads=new Set<string>();
  const modes={fast:0,auto:0,deep:0};
  const batches=samples.map(({cases,observations,calls,reviews},index)=>{
    if(cases.length!==1000||cases[0].step!==0)throw Error('incomplete batch');
    const report=gradeFirstSends(cases,observations,reviews);
    const domains:Record<string,{total:number;correct:number}>={};
    for(const [domain,sizes] of Object.entries(profileMix)){
      const rows=report.rows.filter(r=>cases[r.n-1].domain===domain);
      if(rows.length!==sizes[index])throw Error('unexpected mix for '+domain);
      domains[domain]={total:rows.length,correct:rows.filter(r=>!r.issues.length).length};
    }
    const used=new Set<number>(),reasoned=new Set<number>();
    for(const call of calls){
      const row=observations[call.n-1];
      if(!row||!row.id||call.id!==row.id)throw Error('provider call not attributed to question');
      if(call.status===200&&!!call.model&&(call.usage??0)>0){
        used.add(call.n);
        if(call.thinking?.type==='enabled'&&(call.reasoning??0)>0)reasoned.add(call.n);
      }
    }
    for(const [i,c] of cases.entries()){
      const o=observations[i];
      if(!o.id||requests.has(o.id)||!o.conversation||questions.has(key(c.q)))throw Error('duplicate or unidentified question '+o.n);
      if(!Object.hasOwn(modes,c.mode))throw Error('unknown mode');
      if(c.domain==='多轮'){
        if(c.step<0||c.step>3||c.step&&cases[i-1]?.domain!=='多轮'||c.step<3&&cases[i+1]?.step!==c.step+1)throw Error('incomplete dialogue');
      }else if(c.step)throw Error('unexpected follow-up');
      if(c.step?(o.conversation!==observations[i-1].conversation||cases[i-1].mode!==c.mode):threads.has(o.conversation))
        throw Error('invalid thread');
      modes[c.mode]++;
      requests.add(o.id);threads.add(o.conversation);questions.add(key(c.q));
    }
    const unverified=observations.filter(o=>o.mode==='deep'&&!reasoned.has(o.n)).map(o=>o.n);
    const fixtures=report.rows.filter(r=>cases[r.n-1].fixture);
    return {report,domains,unverified,modelQuestions:used.size,deepVerified:reasoned.size,
      fixtureQuestions:fixtures.length,fixtureCorrect:fixtures.filter(x=>!x.issues.length).length,
      passed:report.passed&&!unverified.length&&observations.every(o=>o.complete===true)&&
        Object.values(domains).every(d=>d.correct*100>=95*d.total)};
  });
  return {batches,modes,passed:batches.every(b=>b.passed)&&Object.values(modes).every(n=>n===1000)};
}
