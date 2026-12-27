import {describe,expect,it,vi} from 'vitest';
import {progressRequest,publicPersonResults,publicSourceHealth,publishedWinner,readPublishedWinner,unspecifiedWinner} from '../src/utils/site_assistant_public_results.js';
import {AssistantFailure} from '../src/utils/site_assistant_diagnostics.js';
import {podiumIntent} from '../src/utils/site_assistant_meet.js';
import {glossaryTranslation,runDataTool} from '../src/utils/site_assistant_tools.js';
import {answerSiteQuestion} from '../src/utils/site_assistant.js';
import {assistantAnswerContext} from '../src/utils/site_assistant_context.js';
const id='2023TEST01';
const person={name:'Example',wca_id:id,country_iso2:'CN'};
const profile={person,personal_records:{'333':{single:{best:800},average:{best:950}}}};
const comps=[{id:'Example2025',name:'Example',start_date:'2025-03-05'}];
const results=[1000,-1,800,900].map((best,i)=>({best,average:[1100,-1,950,1000][i],name:person.name,wca_id:id,competition_id:comps[0].id,event_id:'333',round_type_id:['1','2','3','f'][i],pos:1}));
const blocked=()=>{throw new AssistantFailure('source_verification_required',403)};
async function fallback(url:string){
  if(url.endsWith('/competitions'))return comps;
  if(url.includes('/results'))return results;
  if(url.endsWith('/'+id))return profile;
  return blocked();
}
const fetcher:typeof fetch=async url=>{
  if(String(url).endsWith('/results/333'))return Response.json({id:'333',rounds:[{roundTypeId:'f',results:[results[3]]}]});
  try{return Response.json(await fallback(String(url)))}catch{return new Response('',{status:403})}
};
describe('public results',()=>{
  it('recognizes a progress request and refuses a negative or mismatched order',()=>{
    expect(progressRequest('请展示耿暄一三阶单次成绩的个人最佳进步曲线。')).toEqual({event:'333',name:'耿暄一',metric:'single'});
    for(const lead of ['请给出','想看','我想看一下','请帮我画出','请为我查询','调出','给我看看']){
      expect(progressRequest(lead+' 2015TEST01 的四阶单次个人最佳进步曲线。')).toEqual({event:'444',name:'2015TEST01',metric:'single'});
    }
    expect(progressRequest('不要展示李明三阶单次PB曲线')).toBeUndefined();
    expect(progressRequest('Plot Example 3x4 single PB chart')).toBeUndefined();
  });
  it('clarifies an unbound winner without any model or data request',async()=>{
    const f=vi.fn(fetcher);
    const r=await answerSiteQuestion('上一次比赛的冠军是谁','zh',null,AbortSignal.timeout(2000),f,[{role:'user',content:'练习五次平均是多少？'},{role:'assistant',content:'请提供成绩。'}]);
    expect(r.clarificationOptions).toHaveLength(3);
    expect(f).not.toHaveBeenCalled();
    for(const o of r.clarificationOptions!.slice(0,2))expect(podiumIntent(o.reply)?.country).toBeTruthy();
    expect(unspecifiedWinner('上一次比赛的冠军是谁','en')?.answer).toContain('Which competition');
  });
  it('keeps verified scope across a metric edit, latest attendance and a winner',async()=>{
    let context;
    const history:{role:'user'|'assistant';content:string}[]=[];
    for(const q of ['请展示'+id+'三阶单次成绩的个人最佳进步曲线。','平均呢？','他上一次参加的比赛是什么？','冠军是谁？']){
      const r=await answerSiteQuestion(q,'zh',null,AbortSignal.timeout(2500),fetcher,history,undefined,undefined,'UTC',[],'auto',{},context);
      context=assistantAnswerContext(r);
      if(history.length<4){
        const chart=r.artifacts?.find(a=>a.kind==='progress');
        expect(chart?.points.map(p=>p.value)).toEqual(history.length?[1100,950]:[1000,800]);
        expect(r.sources[0].href).toContain('worldcubeassociation.org');
      }else expect(r.answer).toContain(history.length===4?'Example':'冠军');
      history.push({role:'user',content:q},{role:'assistant',content:r.answer});
    }
  });
  it('accepts local results without translation and metadata',async()=>{
    const r=await runDataTool({tool:'person',event:'333',metric:'single',rankings:false,progress:true,wcaId:id},'zh',async u=>u.includes('/person-page')?{profile,results,comps}:blocked());
    expect(r.artifacts.find(a=>a.kind==='progress')?.points).toHaveLength(2);
    expect(r.sources[0].statistics?.dataDate).toBeUndefined();
  });
  it('rejects an incomplete local event even when a different event has the missing PB',async()=>{
    const local=[results[0],{...results[2],event_id:'222'}];
    const page=await publicPersonResults(async url=>url.includes('person-page')
      ?{profile,results:local,comps}:fallback(url),id,'333');
    expect(page.official).toBe(true);
    expect(page.data.results).toEqual(results);
  });
  it('does not guess a final from heats or wrong competitions',async()=>{
    for(const row of [results[0],{...results[3],competition_id:'Other2025'},{...results[3],best:-1}]){
      expect(await publishedWinner({kind:'podium',event:'333',id:comps[0].id,limit:1},async()=>({id:'333',rounds:[{roundTypeId:'f',results:[row]}]}),'zh')).toBeUndefined();
    }
  });
  it('recovers from a public outage without affecting owner resources',async()=>{
    let now=0;
    const health=publicSourceHealth(()=>now);
    const load=vi.fn(async()=>blocked());
    const url='https://api.cuberoot.me/v1/wca/person-page?wcaId='+id;
    for(let i=0;i<3;i++)await expect(health(url,load)).rejects.toThrow();
    expect(load).toHaveBeenCalledTimes(2);
    expect(await health('https://api.cuberoot.me/v1/me',async()=>42)).toBe(42);
    now=20000;
    expect(await health(url,async()=>32)).toBe(32);
  });
  it('rejects incomplete dates, cross-person, cross-event and missing PB',async()=>{
    for(const invalid of [[],results.slice(0,2),results.map(r=>({...r,wca_id:'2022TEST01'})),results.map(r=>({...r,event_id:'222'})),results.map(r=>({...r,competition_id:'Missing'}))]){
      await expect(publicPersonResults(async u=>u.includes('/results')?invalid:fallback(u),id,'333')).rejects.toThrow();
    }
  });
});

it('does not rank an incomplete calendar or stop after the first full page',async()=>{
  const {recentMeets}=await import('../src/utils/site_assistant_public_results.js');
  const rows=Array.from({length:100},(_,i)=>({id:'Test'+i+'2025',name:'Example',country_iso2:'CN',start_date:'2025-06-01',end_date:'2025-06-01'}));
  const read=vi.fn(async(url:string)=>url.endsWith('page=2')?[{...rows[0],id:'Recent2025',end_date:'2025-06-02'}]:rows);
  const list=await recentMeets('2025-06-03','CN',read);
  expect(list.at(-1)?.id).toBe('Recent2025');
  expect(read).toHaveBeenCalledTimes(2);
  expect(read.mock.calls[0][0]).toContain('per_page=100');
  await expect(recentMeets('2025-06-03','*',async()=>rows)).rejects.toThrow();
});

it('renders verified inverses with explicit spacing without discarding extra requirements',async()=>{
  const {inverseMoveAnswer}=await import('../src/utils/site_assistant_moves.js');
  const signal=AbortSignal.timeout(2000);
  const a=await inverseMoveAnswer("按原样逐步求U2 L' D2 R B'的逆公式，保留空格。",'zh',signal);
  expect(a?.answer).toContain("B R' D2 L U2");
  expect(await inverseMoveAnswer("按原样逐步求U2 L'的逆公式并比较两种解法。",'zh',signal)).toBeUndefined();
});

it('cancels a stalled event read after validating the official final in bulk',async()=>{
  vi.useFakeTimers();
  try {
    const scope={kind:'podium' as const,id:comps[0].id,event:'333' as const,limit:1 as const};
    const cancel=vi.fn();
    const read=vi.fn(async(url:string,signal:AbortSignal)=>{
      if(url.endsWith('/333'))return new Promise((_,reject)=>signal.addEventListener('abort',()=>{cancel();reject(signal.reason)}));
      return results.map(r=>({...r,round_id:r.round_type_id}));
    });
    const pending=readPublishedWinner(scope,read,'zh',new AbortController().signal);
    expect(read).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1500);
    expect((await pending)?.answer).toContain('Example');
    expect(cancel).toHaveBeenCalledOnce();
    const denied=vi.fn(async()=>blocked());
    await expect(readPublishedWinner(scope,denied,'zh',new AbortController().signal)).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(1500);
    expect(denied).toHaveBeenCalledTimes(1);
  }finally{vi.useRealTimers()}
});

it('looks up the exact cubing term with or without quotes and classifiers',()=>{
  for(const prefix of ['请查阅本站的词典','请依据站内术语表查查','查询网站字典中的','参考本站术语表查询']){
    expect(glossaryTranslation(prefix+'“Polaris Cube”的中文译名是什么？')).toEqual({term:'Polaris Cube',english:false});
  }
  expect(glossaryTranslation('请查阅本站词典的“Regrip”的译名并查我的成绩')).toBeUndefined();
  expect(glossaryTranslation('不要查阅本站词典的“Regrip”的译名')).toBeUndefined();
  for(const classifier of ['这条','这一条','这一项','这个','该']){
    expect(glossaryTranslation('把换手'+classifier+'魔方术语译成英文')).toEqual({term:'换手',english:true});
    expect(glossaryTranslation('请将“Regrip”'+classifier+'速拧术语翻译成中文。')).toEqual({term:'Regrip',english:false});
  }
  expect(glossaryTranslation('请将这条通知翻译成英文。')).toBeUndefined();
});
