import {describe,expect,it,vi} from 'vitest';
import {answerSiteQuestion} from '../src/utils/site_assistant.js';
import {assistantAnswerContext,parseAssistantContext,type AssistantContext} from '../src/utils/site_assistant_context.js';
import {interpretAssistantTask} from '../src/utils/site_assistant_routing.js';
import {performanceAnswer} from '../src/utils/site_assistant_performance.js';
import type {AnnualState} from '../src/utils/site_assistant_annual_scope.js';
import {studyIntent,studyScope} from '../src/utils/site_assistant_study.js';
import {practiceDialogueAnswer} from '../src/utils/site_assistant_practice_series.js';
import {displayEdit,orderPair} from '../src/utils/site_assistant_turn.js';

const config={key:'fixture',baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen3.8-flash'};
const entries=['CO (Corner Orientation) 翻角','EO (Edge Orientation) 翻棱','CP (Corner Permutation) 角序','EP (Edge Permutation) 棱序']
  .map((head,id)=>({id:id+1,head,bodyZh:'词典条目'}));
const seed='查本站词典，CO 和 EO 的英文全称是什么？';
const pair=['2011TEST91','2011TEST92'] as [string,string];

describe('ordered subjects across capabilities',()=>{
  it.each(['交换两人的顺序','把两行对调','第二个挪到前面','两项互换位置','顺序反过来'])('preserves identity for %s',q=>{
    const {order,rest}=displayEdit(q);
    expect(rest).toBe('');
    expect(order).toBe('swap');
    const first=orderPair(pair,false,order);
    expect(first.pair).toEqual([pair[1],pair[0]]);
    for(const undo of ['swap','restore'] as const)expect(orderPair(first.pair,first.reversed,undo)).toEqual({pair,reversed:false});
  });

  it('resolves a year and a display edit once, then re-reads results with the confirmed IDs',async()=>{
    const lookup=vi.fn(async(id:string)=>[{wcaId:id,name:id,country:'CN',match:'id' as const}]);
    const run=vi.fn(async()=>[]);
    let scope:AnnualState['previous']={kind:'annual-pair',ids:pair,year:2025,view:'both'};
    for(const [question,ids,year,view] of [
      ['把第二个放到前面，改成2024年',[pair[1],pair[0]],2024,'both'],
      ['只看有效轮数',[pair[1],pair[0]],2024,'rounds'],
      ['恢复最初的顺序，去年呢？',pair,2025,'rounds'],
    ] as const){
      const state:AnnualState={previous:scope};
      const plan=interpretAssistantTask({question,history:[],lang:'zh',timeZone:'UTC',now:new Date('2026-06-01'),
        priorContext:{version:1,createdAt:new Date().toISOString(),expiresAt:new Date(Date.now()+60000).toISOString(),
          observations:[],sources:[],queryScope:scope}});
      expect(plan.annual?.kind).toBe('comparison');
      await performanceAnswer(question,[],plan.timeContext.today,lookup,run,undefined,state,plan.annual);
      expect(run.mock.calls.at(-1)?.[1]).toEqual([...ids,year+'-01-01',(year+1)+'-01-01']);
      expect(state.next).toMatchObject({ids,year,view});
      scope=state.next;
    }
    for(const question of ['不要交换顺序','改成2024年，另外列出冠军','调换顺序再反转顺序','第二名是谁']){
      expect(interpretAssistantTask({question,lang:'zh',history:[],timeZone:'UTC',priorContext:{
        version:1,createdAt:new Date().toISOString(),expiresAt:new Date(Date.now()+60000).toISOString(),
        observations:[],sources:[],queryScope:scope}}).annual).toBeUndefined();
    }
  });

  it('keeps arithmetic operands independent of the displayed rows',()=>{
    const start=practiceDialogueAnswer('同组，单位秒。甲：6、6；乙：7、8。净差按甲减乙，正数带+。');
    const next=practiceDialogueAnswer('把两行对调，净差方向不变。',start?.scope);
    expect(next?.answer).toBe('-3');
    expect(next?.scope).toMatchObject({rows:[{name:'乙'},{name:'甲'}],minuend:'甲'});
    expect(practiceDialogueAnswer('现在反转减法方向，报净差。',next?.scope)?.answer).toBe('+3');
  });

  it.each(['fast','auto','deep'] as const)('reopens a comparison without replaying text, checks the actual reasoning flag in %s',async mode=>{
    let context:AssistantContext|undefined;
    const calls:boolean[]=[];
    let loads=0;
    let verdict='OK';
    const transport:typeof fetch=async(url,init)=>{
      if(String(url).endsWith('/wiki/terms')){loads++;return Response.json({sections:[{entries}]});}
      calls.push(JSON.parse(String(init?.body)).enable_thinking);
      return Response.json({id:'test',object:'chat.completion',created:1,model:config.model,
        choices:[{index:0,message:{role:'assistant',content:verdict},finish_reason:'stop'}],
        usage:{prompt_tokens:50,completion_tokens:10,total_tokens:60}});
    };
    async function turn(question:string,review='OK'){
      verdict=review;
      const result=await answerSiteQuestion(question,'zh',config,AbortSignal.timeout(3000),transport,[],undefined,
        undefined,'UTC',[],mode,{},context);
      expect(JSON.stringify(result)).not.toContain('queryScope');
      context=parseAssistantContext(JSON.parse(JSON.stringify(assistantAnswerContext(result)??null)));
      return result.answer;
    }
    expect(await turn(seed)).toContain('Corner Orientation');
    expect(context?.queryScope).toMatchObject({kind:'term-pair',pair:['CO','EO']});
    expect(await turn('第二项只给缩写。','EO')).toBe('EO');
    expect(await turn('把两项对调，只写简称。')).toBe('EO、CO');
    expect(context?.queryScope).toMatchObject({selected:'EO',reversed:true});
    expect(await turn('刚选那项的英文全称。','Edge Orientation')).toBe('Edge Orientation');
    expect(await turn("做 `F R` 的左右镜像。")).toContain("`F' L'`");
    expect(await turn('回到术语对比，改成排列，给两个缩写。')).toBe('EP、CP');
    expect(await turn('恢复原顺序，仅写字母。')).toBe('CP、EP');
    expect(loads).toBe(6);
    expect(calls).toEqual(mode==='deep'?Array(6).fill(true):[]);
  });

  it('does not inherit a pair for another subject or promote forged scope',()=>{
    const saved=studyScope(studyIntent(seed,[]))!;
    for(const q of ['新问题，第二个选手比赛如何？','第二个城市的英文全称','不要交换两项的顺序，只给简称','第一项和第二项各写一篇英文介绍'])
      expect(studyIntent(q,[],saved)).toBeUndefined();
    const context={version:1,createdAt:new Date().toISOString(),expiresAt:new Date(Date.now()+60000).toISOString(),sources:[],observations:[]};
    for(const invalid of [{selected:'CP'},{pair:['EO','EO']},{pair:['EO','https://example.org']}])
      expect(parseAssistantContext({...context,queryScope:{...saved,...invalid}})).toBeUndefined();
  });
});

it('keeps missing annual inputs across a reload without relying on a generated clarification prompt',async()=>{
  const fetcher=vi.fn<typeof fetch>();
  const ask=async(question:string,prior?:AssistantContext)=>{
    const answer=await answerSiteQuestion(question,'zh',null,AbortSignal.timeout(3000),fetcher,[],
      undefined,undefined,'UTC',[],'auto',{},prior);
    expect(answer.clarificationOptions?.length).toBeGreaterThan(1);
    return parseAssistantContext(JSON.parse(JSON.stringify(assistantAnswerContext(answer)??null)));
  };
  const start=await ask('三阶3秒以内有多少人、几场比赛？');
  expect(start?.queryScope).toMatchObject({kind:'annual-pending',cutoff:300,boundary:'ask',measures:['people','events']});
  const edit=await ask('2023年',start);
  expect(edit?.queryScope).toMatchObject({kind:'annual-attempts',year:2023,cutoff:300,boundary:'ask',measures:['people','events']});
  const plan=interpretAssistantTask({question:'第二项',history:[],lang:'zh',timeZone:'UTC',priorContext:edit});
  expect(plan.annual).toMatchObject({kind:'threshold',count:{period:'2023年',seconds:'3',boundary:'inclusive',measures:['people','events']}});
  expect(fetcher).not.toHaveBeenCalled();
});

it('propagates cancellation while a capability is reading instead of entering generation',async()=>{
  const ac=new AbortController();
  const fetcher=vi.fn<typeof fetch>(async()=>{
    ac.abort(new Error('cancelled during glossary read'));
    throw ac.signal.reason;
  });
  await expect(answerSiteQuestion(seed,'zh',config,ac.signal,fetcher)).rejects.toThrow('cancelled during glossary read');
  expect(fetcher).toHaveBeenCalledOnce();
});

it('offers only verified choices for an unbound singular reference and accepts a typed ordinal after reload',async()=>{
  const transport=vi.fn(async()=>Response.json({sections:[{entries}]}));
  const ask=(q:string,prior?:AssistantContext)=>answerSiteQuestion(q,'zh',null,AbortSignal.timeout(3000),
    transport,[],undefined,undefined,'UTC',[],'auto',{},prior);
  const first=await ask(seed);
  const choice=await ask('只给它的英文全称。',assistantAnswerContext(first));
  expect(choice.clarificationOptions?.slice(0,2).map(o=>o.label)).toEqual(['CO (Corner Orientation)','EO (Edge Orientation)']);
  const checkpoint=parseAssistantContext(JSON.parse(JSON.stringify(assistantAnswerContext(choice)??null)));
  expect(checkpoint?.queryScope).toMatchObject({choosing:true});
  for(const input of ['第二项',choice.clarificationOptions![1].reply!]){
    expect(studyIntent(input,[],checkpoint?.queryScope),input).toMatchObject({expandChoice:true});
    const result=await ask(input,checkpoint);
    expect(result.answer).toBe('Edge Orientation');
    expect(assistantAnswerContext(result)?.queryScope).toMatchObject({selected:'EO'});
  }
});

describe('durable five-solve round',()=>{
  const ask=async(question:string,context?:AssistantContext)=>{
    const reply=await answerSiteQuestion(question,'zh',null,AbortSignal.timeout(3000),
      vi.fn(),[],undefined,undefined,'UTC',[],'auto',{},context);
    expect(JSON.stringify(reply)).not.toContain('queryScope');
    const saved=parseAssistantContext(JSON.parse(JSON.stringify(assistantAnswerContext(reply)??null)));
    return {reply,saved};
  };

  it('distinguishes the second option from the second solve, even after losing the text history',async()=>{
    const first=await ask('五把 8、9、10、9.00、12，算 Ao5。');
    const choose=await ask('把 9 秒改为 DNF，平均是多少？',first.saved);
    expect(choose.reply.clarificationOptions?.map(c=>c.label)).toEqual(['第 2 把','第 4 把']);
    const retry=await ask('第 3 把',choose.saved);
    expect(retry.reply.clarificationOptions).toEqual(choose.reply.clarificationOptions);
    for(const input of ['第二项',choose.reply.clarificationOptions![1].reply]){
      const change=await ask(input,retry.saved);
      expect(change.saved?.queryScope).toMatchObject({kind:'ao5',inputs:['8','9','10','DNF','12']});
      expect(change.reply.answer).toContain('10.33 秒');
      const other=await ask("做 `F R` 的左右镜像。",change.saved);
      const again=await ask('回到五次平均，第二把改为 DNS，重算。',other.saved);
      expect(again.reply.answer).toContain('Ao5 = DNF');
      const restored=await ask('恢复第四把，重算。',again.saved);
      expect(restored.saved?.queryScope).toMatchObject({inputs:['8','DNS','10','9.00','12']});
      expect(restored.reply.answer).toContain('10.33 秒');
    }
    expect((await ask('第二把',choose.saved)).saved?.queryScope).toMatchObject({inputs:['8','DNF','10','9.00','12']});
    expect(first.saved?.queryScope).toMatchObject({inputs:['8','9','10','9.00','12']});
  });

  it('keeps the chosen statistic separate from solve order and preserves deep review for number-only answers',async()=>{
    const first=await ask('五把 6、7、8、9、20，求 Ao5。');
    const mean=await ask('这组不去头尾，五把算术平均只给两位小数的数字。',first.saved);
    expect(mean.reply.answer).toBe('10.00');
    const transport=vi.fn<typeof fetch>(async(_url,init)=>{
      expect(JSON.parse(String(init?.body)).enable_thinking).toBe(true);
      // The independent extraction wrongly sorted the supplied results.
      return Response.json({id:'test',object:'chat.completion',created:1,model:config.model,
        choices:[{index:0,message:{role:'assistant',content:'6,8,9,12,20'},finish_reason:'stop'}],
        usage:{prompt_tokens:60,completion_tokens:12,total_tokens:72}});
    });
    const edit=await answerSiteQuestion('第二把改成12秒，重算。','zh',config,AbortSignal.timeout(3000),
      transport,[],undefined,undefined,'UTC',[],'deep',{},mean.saved);
    expect(transport).toHaveBeenCalledOnce();
    expect(edit.answer).toBe('11.00');
    const changed=assistantAnswerContext(edit);
    expect(changed?.queryScope).toMatchObject({metric:'mean',inputs:['6','12','8','9','20']});
    const back=await ask('切回 Ao5。',changed);
    expect(back.reply.answer).toContain('6, 12, 8, 9, 20 → Ao5 = 9.67');
    expect((await ask('恢复第二把，重算。',back.saved)).reply.answer).toContain('Ao5 = 8.00');
  });

  it('starts a fresh round on new input and rejects unrelated edits or corrupted snapshots',async()=>{
    const initial=await ask('12.09,10.7,10.6,9.7,8.1 这一组求 AO5');
    expect(initial.saved?.queryScope).toMatchObject({kind:'ao5',inputs:['12.09','10.7','10.6','9.7','8.1']});
    const fresh=await ask('五把 7、8、9、11、12，求 Ao5。',initial.saved);
    const scope=fresh.saved!.queryScope!;
    expect(scope).toMatchObject({original:['7','8','9','11','12']});
    for(const inputs of [['1','2','3','4'],['1','2','3','4','0'],['1','2','3','4','100 days']]){
      expect(parseAssistantContext({...fresh.saved,queryScope:{...scope,inputs}})).toBeUndefined();
    }
    for(const question of ['第二把改成 8.00 后，另外查一下我的排名','第二名是谁','把 9 改为 DNF，并查比赛']){
      expect(interpretAssistantTask({question,history:[],lang:'zh',timeZone:'UTC',priorContext:fresh.saved}).round).toBeUndefined();
    }
  });
});

it('keeps the focused record stable when restoring a reference pair',async()=>{
  const {researchScope}=await import('../src/utils/site_assistant_research.js');
  const seed={kind:'standard-pair' as const,labels:['RFC 34','RFC 33'] as [string,string],field:'title' as const,selected:1 as const,bare:true as const};
  const reversed=researchScope(['两行互换，照旧。'],seed);
  expect(reversed?.docs.map(d=>d.label)).toEqual(['RFC 33','RFC 34']);
  expect(reversed).toMatchObject({field:'title',selected:0,reversed:true,bare:true});
  const swapped={...seed,labels:['RFC 33','RFC 34'] as [string,string],selected:0 as const,reversed:true as const};
  expect(researchScope(['另一个也一样。'],swapped)).toMatchObject({selected:1,field:'title',bare:true});
  expect(researchScope(['恢复原顺序，第一份只给标题。'],swapped)?.docs.map(d=>d.label)).toEqual(seed.labels);
  expect(researchScope(['另一个赛事呢？'],swapped)).toBeUndefined();
});

it('stores ordered sample data separately from sorted answers and rejects partial edits',async()=>{
  const {sampleTurn}=await import('../src/utils/site_assistant_sample.js');
  const start=sampleTurn('数据为 27、9、17、7，求平均数与中位数。');
  expect(start?.answer).toContain('中位数为 13');
  const next=sampleTurn('第一个改为11，再算一次。',start?.scope);
  expect(next?.scope.values).toEqual([11,9,17,7]);
  expect(sampleTurn('极差是多少？只给数字。',next?.scope)?.answer).toBe('10');
  expect(sampleTurn('切回原始数据，算极差。',next?.scope)?.answer).toBe('极差为 20。');
  expect(sampleTurn('把9改成12，算平均数并说明方差。',next?.scope)).toBeUndefined();
  expect(sampleTurn('把7改成9。',{...next!.scope,values:[7,11,17,7]})).toBeUndefined();
  expect(start?.scope.values).toEqual([27,9,17,7]);
});

it('applies one solve correction at a time even across two non-finishes and a restore',async()=>{
  const {resolveAo5}=await import('../src/utils/site_assistant_calculation.js');
  const seed=resolveAo5('帮算这组 Ao5，按顺序 9.10、10.10、10.30、DNF、11.30。',[],'zh');
  const two=resolveAo5('最后那把也记作 DNF，结果只写三个字母。',[],'zh',seed?.scope);
  expect(two?.answer).toBe('DNF');
  const restored=resolveAo5('第四把改成 13.10，其他保留。重新计算。',[],'zh',two?.scope);
  expect(restored?.scope.inputs).toEqual(['9.10','10.10','10.30','13.10','DNF']);
  expect(restored?.answer).toContain('11.17');
  const last=resolveAo5('再把第五把恢复成原先的成绩，重算一次。',[],'zh',restored?.scope);
  expect(last?.scope.inputs).toEqual(['9.10','10.10','10.30','13.10','11.30']);
  expect(last?.answer).toContain('10.57');
});

it('applies the selected header, row and display setting together and rejects additional predicates',async()=>{
  const {researchScope}=await import('../src/utils/site_assistant_research.js');
  const prior={kind:'standard-pair' as const,labels:['PEP 498','PEP 557'] as [string,string],field:'authors' as const,selected:1 as const,bare:true as const};
  expect(researchScope(['那前者也同样处理吧。'],prior)?.expanded).toBe('只给前者的作者');
  expect(researchScope(['另一份也照这个格式。'],prior)?.selected).toBe(0);
  expect(researchScope(['只想看目前第一行的标题。'],prior)?.expanded).toBe('只给前者的标题');
  expect(researchScope(['第二份也给我一篇评价。'],prior)?.expanded).toBeUndefined();
  expect(researchScope(['不要调换两行。'],prior)?.expanded).toBeUndefined();
});

it('distinguishes the other glossary item from a change of the piece axis',()=>{
  const prior={kind:'term-pair' as const,pair:['EO','EP'] as [string,string],reversed:false};
  const converted=studyScope(studyIntent('这回换成角块的两项，依然先色向后位置，只写简称。',[],prior));
  expect(converted).toMatchObject({pair:['CO','CP'],form:'short'});
  const second=studyScope(studyIntent('只要后者完整的英文名。',[],converted));
  expect(second).toMatchObject({selected:'CP',form:'full'});
  expect(studyScope(studyIntent('刚才没挑的那一项也要英文全称。',[],second))).toMatchObject({selected:'CO',form:'full'});
});

it('compares to a stable baseline after multiple replacements without consuming a partial condition',async()=>{
  const {sampleTurn}=await import('../src/utils/site_assistant_sample.js');
  const initial=sampleTurn('有一组数，22、11、9、6，平均数和中位数各是多少？');
  const updated=sampleTurn('把最前面的22改为14，重新算这两项。',initial?.scope);
  expect(updated?.scope).toMatchObject({values:[14,11,9,6],original:[22,11,9,6]});
  expect(sampleTurn('原来和现在的平均数相差多少？只给一个数字。',updated?.scope)?.answer).toBe('2');
  expect(sampleTurn('把最前面的9改为14，重新算这两项。',updated?.scope)).toBeUndefined();
});

it('restores baseline operands even when topic navigation consumes the prefix',async()=>{
  const {resumeAssistantTopic}=await import('../src/utils/site_assistant_topics.js');
  const {sampleTurn}=await import('../src/utils/site_assistant_sample.js');
  const initial=sampleTurn('我记了 30、12、9、17 这四个数，求平均数。');
  const updated=sampleTurn('将30换成22，重算。',initial?.scope);
  const now=Date.now();
  const selection=resumeAssistantTopic('切回原来数据，求总和。',{
    version:1,createdAt:new Date(now).toISOString(),expiresAt:new Date(now+60000).toISOString(),queryScope:updated!.scope,sources:[],observations:[]
  },now);
  expect(selection?.working.queryScope).toEqual(updated?.scope);
  expect(sampleTurn(selection!.question,updated!.scope)?.answer).toContain('68');
  expect(sampleTurn('记了 5、4、3 这四个数，求平均数。')).toBeUndefined();
});

it('keeps a pair-wide link variant on selection until explicitly reset',async()=>{
  const {studyAnswer}=await import('../src/utils/site_assistant_study.js');
  const read=async (url:string)=>url==='index'?{pages:['oll','pll','2-look-oll','2-look-pll'].map(slug=>({lang:'zh',href:'/alg/3x3/'+slug}))}:
    {sections:[{entries:['OLL','PLL'].map((head,id)=>({id:id+1,head,headEn:head,bodyZh:'术语解释'}))}]};
  const history=['按词典介绍 OLL 和 PLL，附入口。','换成两步版，两个链接都要。'].map(content=>({role:'user' as const,content}));
  const get=async(q:string)=>(await studyAnswer(q,history,read,'index',async()=>'OK',false))?.actions?.map(a=>a.href);
  const edit='只给第一套的入口。';
  expect(await get(edit)).toEqual(['/alg/3x3/2-look-oll']);
  history.push({role:'user',content:edit});
  expect(await get('这套换成普通版入口。')).toEqual(['/alg/3x3/oll']);
});

it('compiles the purpose and meeting constraints before drafting',async()=>{
  const {prepareWriting,focusedIssues}=await import('../src/utils/site_assistant_task.js');
  const task=prepareWriting('我想比较两种练习对记忆的影响，这个实验怎么设计才公平？',[]);
  expect(task.task.requirements).toEqual([]);
  const exposure=prepareWriting('有人看过其中一篇文章怎么办？',[
    {role:'user',content:task.task.turns[0]},
  ]);
  expect(exposure.experimentGuide).toContain('按篇幅和难度配对');
  expect(focusedIssues(exposure.task,'给受试者先试读正式材料。')).not.toEqual([]);
  expect(focusedIssues(exposure.task,'换用等长等难的新材料，避免试读。')).toEqual([]);
  const invite=prepareWriting('出发前要点名，集合提前十五分钟。',[
    {role:'user',content:'写个邀请，周六上午九点在图书馆南门集合。'},
    {role:'user',content:'集合地点移到图书馆北门。'},
  ]);
  expect(invite.task.facts).toMatchObject({time:'08:45',place:'图书馆北门'});
  expect(focusedIssues(invite.task,'周六08:45在图书馆北门集合点名，09:00出发。')).not.toEqual([]);
});

it('carries a single concrete English plan through a consent edit, without reusing it for venue changes',async()=>{
  const {focusedTask,resolvedFocusedAnswer}=await import('../src/utils/site_assistant_task.js');
  const history=[{role:'user' as const,content:'把“我明天八点去学校接你”译成英文。'},
    {role:'assistant' as const,content:"I'll pick you up at school tomorrow at 8 a.m."}];
  const text=resolvedFocusedAnswer(focusedTask('用英语问对方这个安排是否方便。',history));
  expect(text).toContain('pick you up at school tomorrow at 8 a.m.');
  expect(resolvedFocusedAnswer(focusedTask('换到车站，问对方是否方便。',history))).toBeUndefined();
});

describe('multi-turn domain edits',()=>{
  it('separates ordering from the requested field and retained format',async()=>{
    const {pairReference}=await import('../src/utils/site_assistant_turn.js');
    const pair:[string,string]=['a','b'];
    expect(pairReference('两份互换位置，按新顺序只列出',pair,false)).toMatchObject({pair:['b','a'],all:true});
    expect(pairReference('换成另外那份，格式照旧。',pair,false,'a')).toMatchObject({selected:'b'});
    expect(pairReference('另外那份，格式照旧。',pair,false)?.selected).toBeUndefined();
    expect(pairReference('不交换两行',pair,false)).toBeUndefined();
    expect(pairReference('第二行比第一行早几天',pair,false)).toBeUndefined();
  });
  it('keeps definition order for outcome codes without converting them into piece axes',()=>{
    const seed='查词典，DNF 和 DNS 分别是什么意思？';
    const users=[seed,'第一项只给英文全称。'].map(content=>({role:'user' as const,content}));
    const term=studyIntent('另一项也按上面的格式来。',users);
    expect(term?.state).toMatchObject({index:1,pair:['DNF','DNS']});
    expect(studyScope(term)).toBeUndefined();
    expect(studyIntent('我没有开始尝试，是哪种？',users)?.state).toBeUndefined();
  });
  it('edits a single appointment without losing the requested action',async()=>{
    const {focusedTask,resolvedFocusedAnswer}=await import('../src/utils/site_assistant_task.js');
    const {focusedConversation}=await import('../src/utils/site_assistant_focused.js');
    const history=[{role:'user' as const,content:'请写个通知，周一上午十点在活动楼领取奖品。'}];
    expect(focusedConversation('推迟半小时领取，记得带证件。',history)).toBe(true);
    expect(focusedTask('往前挪一刻钟。',history).facts.time).toBe('09:45');
    const draft=focusedTask('改成征求对方同意的英语问句，原安排不变。',[
      {role:'user',content:'请用英语表达“我明早六点到机场接你”。'},
      {role:'assistant',content:"I'll pick you up at 6 a.m. tomorrow at the airport."},
    ]);
    expect(resolvedFocusedAnswer(draft)).toContain('pick you up at 6 a.m. tomorrow at the airport?');
  });
  it('does not infer a replacement by value when the operand is duplicated',async()=>{
    const {sampleTurn}=await import('../src/utils/site_assistant_sample.js');
    const base=sampleTurn('给定数列 4、7、7、2，求平均数和中位数。')?.scope;
    expect(base).toBeDefined();
    expect(sampleTurn('把7更正为10，重算。',base)).toBeUndefined();
    const next=sampleTurn('第三个数更正为11，重算两个指标。',base)?.scope;
    expect(next?.values).toEqual([4,7,11,2]);
    expect(sampleTurn('用恢复后的数列，求总和，只要数字。',next)?.answer).toBe('20');
    expect(sampleTurn('平均数和极差，只报一个数字。',next)).toBeUndefined();
  });
});

describe('continuation invariants',()=>{
  it('keeps the evening period even when a location edit separates two time edits',async()=>{
    const {focusedTask}=await import('../src/utils/site_assistant_task.js');
    const history=['帮我写个通知，周五晚八点在体育馆集合。','集合地点换到东门。']
      .map(content=>({role:'user' as const,content}));
    expect(focusedTask('时间往后挪一刻钟，其他内容不动。',history).facts.time).toBe('20:15');
  });
  it('retains the formula pair for edition-only edits but drops unrelated competitions',async()=>{
    const {studyThread}=await import('../src/utils/site_assistant_study.js');
    const seed='按词典比较 PLL 和 OLL 的区别，给我公式链接。';
    const history=[{role:'user' as const,content:seed}];
    const edit='两步版，两个入口都给我。';
    expect(studyThread(history,edit)).toEqual([seed,edit]);
    expect(studyThread(history,'接下来有哪些赛事？')).toBeUndefined();
  });
  it('persists both Ao5 sequences when only the scalar should be displayed',async()=>{
    const {resolveAo5}=await import('../src/utils/site_assistant_calculation.js');
    const seed=resolveAo5('求 Ao5，依次是 9.10、10.20、11.40、DNF、9.80。',[],'zh');
    expect(seed?.scope).toBeDefined();
    const edit=resolveAo5('第三把也改记为DNF，只报结果。',[],'zh',seed?.scope);
    expect(edit).toMatchObject({answer:'DNF',scalar:true});
    expect(edit?.scope.inputs[2]).toBe('DNF');
    expect(edit?.scope.original[2]).toBe('11.40');
    const restored=resolveAo5('第三把改回原值，重算。',[],'zh',edit?.scope);
    expect(restored?.scope.inputs).toEqual(seed?.scope.inputs);
  });
});

it('tracks a displayed header by identity after a permutation and constrains the next projection',async()=>{
  const {researchScope}=await import('../src/utils/site_assistant_research.js');
  const prior={kind:'standard-pair' as const,labels:['PEP 498','PEP 557'] as [string,string]};
  const moved=researchScope(['把两行换一下次序，只列作者。'],prior);
  expect(moved?.docs.map(d=>d.label)).toEqual(['PEP 557','PEP 498']);
  const reordered={...prior,labels:['PEP 557','PEP 498'] as [string,string],reversed:true as const};
  expect(researchScope(['换位后第一项只显示标题。'],reordered)?.expanded).toBe('只给前者的标题');
  const chosen={...reordered,selected:0 as const,field:'title' as const,bare:true as const};
  expect(researchScope(['另一份用相同的格式。'],chosen)?.expanded).toBe('只给后者的标题');
  expect(researchScope(['选中的那份是什么时候创建的？'],chosen)?.expanded).toBe('前者的创建日期');
  expect(researchScope(['另一份用相同格式写一段简介。'],chosen)?.expanded).toBeUndefined();
});

it('does not mistake a translation exclusion for a negation of the required field',()=>{
  const prior={kind:'term-pair' as const,pair:['CO','EO'] as [string,string],reversed:false};
  expect(studyIntent('第二项只给全称，无需中文。',[],prior)).toMatchObject({focus:'EO',form:'full'});
  expect(studyIntent('不要给全称，给我两个例子。',[],prior)?.form).toBeUndefined();
});

it('requires the study-to-test interval for a complete time-of-day design only',async()=>{
  const {focusedIssues,prepareWriting}=await import('../src/utils/site_assistant_task.js');
  const seed='早晚背词，如何设计对照实验？';
  const plan=prepareWriting(seed,[]);
  expect(plan.experimentGuide).toContain('测验延迟');
  expect(focusedIssues(plan.task,'两组使用不同的等量等难新材料，学习时长、评分标准一致，分日轮换。')).not.toEqual([]);
  expect(focusedIssues(plan.task,'两组使用不同的等量等难新材料，学习时长、测验间隔和评分标准一致，分日轮换。')).toEqual([]);
  const edit=prepareWriting('如何平衡顺序？',[{role:'user',content:seed}]);
  expect(focusedIssues(edit.task,'两次先后顺序相反。')).toEqual([]);
  expect(prepareWriting('找论文说明早晚背词的对照实验设计。',[]).experimentGuide).toBeUndefined();
});
