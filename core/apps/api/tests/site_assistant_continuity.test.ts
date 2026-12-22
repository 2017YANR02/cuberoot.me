import {replayMeasures} from '../src/utils/site_assistant_measures.js';
import {expect,it} from 'vitest';
import {deriveContract} from '../src/utils/site_assistant_contract.js';
import {activePremises} from '../src/utils/site_assistant_turn_state.js';
import {comparisonGraph} from '../src/utils/site_assistant_task_frame.js';
import {inquiryOf} from '../src/utils/site_assistant_inference.js';
import {knowledgeGeneration,validatedPublication} from '../src/utils/site_assistant_knowledge.js';
import {evidenceViolations,draftLanguage,revisionProblems} from '../src/utils/site_assistant_continuity.js';
import {turnComposer,focusedSelection} from '../src/utils/site_assistant_latency.js';
import {decideTurn} from '../src/utils/site_assistant_decision.js';
import {practiceDialogueAnswer} from '../src/utils/site_assistant_practice_series.js';
import {orderOperand,directOrderAnswer} from '../src/utils/site_assistant_mechanics.js';
import {resolveAo5} from '../src/utils/site_assistant_calculation.js';
import {conversationRuling} from '../src/utils/site_assistant_regulations.js';
import {assistantNavigationRequest} from '../src/utils/site_assistant_navigation.js';
import {publisherTarget,excerpts} from '../src/utils/site_assistant_public_document.js';

const history=(...questions:string[])=>questions.flatMap(q=>[{role:'user' as const,content:q},{role:'assistant' as const,content:'旧文本'}]);
it('tracks additions without crossing a task reset',()=>{
 const h=history('凡读者都持证，小陈没证能排除什么？','另外访客也都持证，还能排除谁？');
 const c=deriveContract('把新增的规定撤掉，只保留原来那条。',h);
 expect(c.versions?.branch.log.map(x=>x.op)).toEqual(['source','extend']);
 expect(activePremises(c.versions!.requests)).toEqual(['凡读者都持证','访客都持证']);
 expect(activePremises([...c.versions!.requests,c.meaning.text])).toEqual(['凡读者都持证']);
 expect(deriveContract('另外问一个问题，什么是浮力？',h).versions).toBeUndefined();
});
it('binds a previous example as material only',()=>{
 const h=history('什么是惯性？','请举一个例子。');
 const state=deriveContract('用同一个例子给孩子说明。',h).versions?.branch;
 expect(state?.draft?.content).toBe('旧文本');
 expect(JSON.stringify(state?.log)).not.toContain('旧文本');
 expect(deriveContract('请查当前 WCA 比赛',h).versions).toBeUndefined();
});

it('checks the partial order before and after adding a new edge',()=>{
 const a=['小马比小吕早到，小郑比小马先到，谁先到？','小苏也比小吕早，第一名还唯一吗？'];
 expect(comparisonGraph(a)?.state.sources).toEqual(['小郑','小苏']);
 expect(comparisonGraph([...a,'补充条件小苏在小马之后，按早到晚顺序。'])?.value).toBe('小郑、小马、小苏、小吕');
 expect(comparisonGraph([...a,'小吕比小马早，谁最早？'])).toBeUndefined();
});
it('keeps a local association apart from a request for real data',()=>{
 const q='预习时间长的学生成绩好，是预习导致的吗？';
 expect(inquiryOf(q)).toBe('association');
 expect(deriveContract(q,[]).meaning.bounded).toBe(true);
 expect(deriveContract('请查询我的比赛成绩，能证明这件事吗？',history(q)).meaning.bounded).toBe(false);
});

it('revalidates a reused publication envelope on release change or page replacement',()=>{
 const file={updated:'2026-01-01T00:00:00Z',releaseId:'v1',pages:[{lang:'zh',href:'/wiki',title:'资料',text:'甲'}]};
 const first=validatedPublication(file);
 file.releaseId='v2';
 file.pages[0].text='乙';
 const second=validatedPublication(file);
 expect(knowledgeGeneration(first)).not.toEqual(knowledgeGeneration(second));
 expect(first.pages[0].text).toEqual('甲');
 file.pages=[];
 expect(validatedPublication(file).pages).toEqual([]);
 file.pages=[{lang:'zh',href:'/account',title:'资料',text:'丙'}];
 expect(()=>validatedPublication(file)).toThrow();
});

it('keeps an unsupported assertion separate from a later caveat',()=>{
 expect(evidenceViolations('coverage','存在无应答偏差。无法知道程度。')).toHaveLength(1);
 expect(evidenceViolations('coverage','存在无应答偏差的风险。')).toEqual([]);
 expect(evidenceViolations('association','可能还有共同原因。')).toEqual([]);
});

it('shares matching work across stages, isolating reviewers, deadlines, and later requests',async()=>{
 let calls=0;
 const signal=new AbortController().signal;
 const request=()=>turnComposer(signal,async()=>++calls);
 const run=request();
 expect(await Promise.all([run('p',{n:1}),run('p',{n:1})])).toEqual([1,1]);
 expect(await run('p',{n:1},true)).toBe(2);
 expect(await run('p',{n:1},false,new AbortController().signal)).toBe(3);
 expect(await run('p',{n:2})).toBe(4);
 expect(await request()('p',{n:1})).toBe(5);
});
it('does not turn a rejected generation into a sticky reply',async()=>{
 let calls=0;
 const run=turnComposer(new AbortController().signal,async()=>{
   if(++calls===1)throw Error('network');
   return 'ok';
 });
 await expect(run('p',{})).rejects.toThrow('network');
 expect(await run('p',{})).toBe('ok');
});

it('preserves the active draft and context at a change of responsibility',()=>{
 const h=history('拟一份活动通知，周二到大厅，自己带雨衣。','只换成西门。');
 const q='雨衣由工作人员提供，请给最终稿。';
 const d=decideTurn(deriveContract(q,h),q);
 expect(d.closed).toBe(true);
 expect(d.requests).toHaveLength(3);
});
it('preserves ambiguity even when the introduction describes a shared setting',()=>{
 const a=['同一场地，丁比甲早到，甲比乙先到，谁先到？','丙也比甲早，第一还唯一吗？'];
 expect(comparisonGraph(a)?.state.sources).toEqual(['丁','丙']);
});


it('keeps per-attempt conditions separate from run lengths and includes short segments',()=>{
  const a=practiceDialogueAnswer('用时8、DNF、9、8、8、8，低于9，连续3把算一窗可重叠，只报窗数。');
  expect(a?.answer).toBe('1');
  const b=practiceDialogueAnswer('门槛把9本身包含进去，只报总数。',a?.scope);
  expect(b?.answer).toBe('2');
  const c=practiceDialogueAnswer('窗宽缩到2，等号保持，报总数。',b?.scope);
  expect(c?.scope).toMatchObject({width:2,limit:900,inclusive:true});
  expect(practiceDialogueAnswer('每段给起止把序和窗数。',c?.scope)?.answer).toBe('1-1:0,3-6:3');
  expect(practiceDialogueAnswer('窗宽改为3只看前4把',c?.scope)).toBeUndefined();
});
it('keeps input order even when filtering duplicate times',()=>{
  const a=practiceDialogueAnswer('用时是9.11、DNF、9.12、9.11，低于9.12有几把？');
  expect(a?.answer).toBe('2');
  expect(practiceDialogueAnswer('给出符合的编号',a?.scope)?.answer).toBe('1,4');
});
it('updates only the named row without mutating its previous version',()=>{
  const a=practiceDialogueAnswer('青山 7、8、7，白云 9、8、8。按总用时青山减白云是多少秒？');
  expect(a?.answer).toBe('-3');
  const b=practiceDialogueAnswer('把白云那行排在前面，原来的减法继续用。',a?.scope);
  expect(b?.answer).toBe('-3');
  expect(practiceDialogueAnswer('青山第1把更正为9，仍按刚才方向。',b?.scope)?.answer).toBe('-1');
  expect(a?.scope).toMatchObject({rows:[{times:[700,800,700]},{times:[900,800,800]}]});
});
it('streaks ignore ties only after the user changes the rule',()=>{
  const a=practiceDialogueAnswer('小松 6、7、5，对手小林 8、7、9。用时小赢，平手中断，小松最长连赢几把？');
  expect(a?.answer).toBe('1');
  expect(practiceDialogueAnswer('平手跳过，重新看最长连胜。',a?.scope)?.answer).toBe('2');
});
it('projects the requested rank after changing the direction of a partial order',()=>{
  expect(comparisonGraph(['小光比小雪高，小风比小光高，谁最高？','补充小雨比小光高，最高的人还能确定吗？','小雨还比小风高，从高到矮给顺序。','改由矮到高，第三位的名字单列。'])?.value).toBe('小风');
});
it('uses a replacement operand and computes the exact period',async()=>{
  const q='三阶手顺 L2 D2 反复做多少次首次还原？';
  expect(orderOperand(q)).toBe('L2 D2');
  expect(orderOperand("换成 F' 重新算这个周期。",true)).toBe("F'");
  expect(orderOperand('换成 F2，周期和角块移位数？',true)).toBeUndefined();
  expect(await directOrderAnswer("三阶 F' 的周期",'zh')).toContain('4');
});
it('resolves complete lists only, including explicit trimming',()=>{
  expect(resolveAo5('五把三阶是6.20、6.21、6.28、6.33、6.70秒，去最快最慢算Ao5。',[],'zh')?.answer).toContain('6.27');
});
it('binds a corrected inspection measurement to the original scenario',()=>{
  const q='正常三阶比赛观察耗时12.80秒才启动，观察有罚吗？';
  expect(conversationRuling(q,[]).current).toEqual({kind:'standard',times:[12.8]});
  expect(conversationRuling('把这个时间改到16.1秒，其他无违规呢？',history(q)).current).toEqual({kind:'standard',times:[16.1]});
  expect(conversationRuling('观察15秒后计时器故障，怎么判？',[]).current).toBeUndefined();
});
it('keeps source selection bounded and retrieves a numbered field beyond the lead',()=>{
  const url='https://www.rfc-editor.org/rfc/rfc9110.html';
  expect(publisherTarget('换成 503 的名称，仍按同份文档。',[],url)?.href).toBe(url);
  expect(excerpts('X'.repeat(12000)+'503 Service Unavailable','HTTP 状态码 503 的名称')).toContain('503 Service');
  expect(publisherTarget('换个话题，查成绩',[],url)).toBeUndefined();
});
it('distinguishes source and language changes from a request for new content',()=>{
  expect(draftLanguage('只翻回最近一句。')).toBe('zh');
  expect(draftLanguage('怎么翻译这条术语？')).toBeUndefined();
  expect(revisionProblems(['公告原时间未定','恢复时间确定为下周六。','把绘画换成手工'],'手工恢复时间待定。')).toHaveLength(1);
});
it('resolves explicit site links without auto-opening',()=>{
  const q='本站可不可以在线模拟拧魔方？给我入口。';
  const t='不想跳转，计时器在哪里？';
  expect(assistantNavigationRequest(q,[],'zh')?.actions?.[0].href).toBe('/sim');
  expect(assistantNavigationRequest(t,history(q),'zh')?.actions?.[0].href).toBe('/timer');
  expect(assistantNavigationRequest('把第一项的链接再给我',history(q,t),'zh')?.actions?.[0].href).toBe('/sim');
});
it('only focuses an initial bounded selection',()=>{
  const route={first:true,thinking:true,plain:true,focused:true,grounded:false,longForm:false,external:false};
  expect(focusedSelection(route)).toBe(true);
  for(const key of ['grounded','longForm','external'])expect(focusedSelection({...route,[key]:true})).toBe(false);
});

it('conserves the revised amount across a change of divisor',()=>{
  const input=['180本书平均分到9组，每组多少本？','改成总共216本，组数不变。','每组比刚才多放3本，总量不变，需要几组？只报数字。'];
  const answer=(requests:string[])=>{
    const q=requests.at(-1)!;
    return replayMeasures(decideTurn(deriveContract(q,history(...requests.slice(0,-1))),q));
  };
  expect(answer(input)?.value).toBe('8');
  expect(answer([...input,'新组数比开始时少多少？'])?.value).toBe('1组');
  for(const wrong of ['多放1本','多放3件','多放3本再多放1本'])
    expect(answer([...input.slice(0,2),input[2].replace('多放3本',wrong)])).toBeUndefined();
});
it('preserves an explicit waiver independently from a resource assignment',()=>{
  const edits=['请写入场通知','票由领队发放，不用自备。'];
  expect(revisionProblems(edits,'票由领队发放。')).toHaveLength(1);
  expect(revisionProblems(edits,'由领队发票，无需自行准备。')).toHaveLength(0);
  expect(revisionProblems(['请写通知，不用带标题。'],'明天停课。')).toHaveLength(0);
});
it('does not silently widen an exclusive deadline across edits',()=>{
  const q='请把“周四之前交材料”译成英文。';
  expect(revisionProblems([q,'材料换成收据，时间不变。'],'Submit your receipt by Thursday.')).toHaveLength(1);
  expect(revisionProblems([q,'改为周六前。'],'Submit before Saturday.')).toHaveLength(0);
  expect(revisionProblems([q,'最迟周六。'],'Submit by Saturday.')).toHaveLength(0);
});
it('rebuilds a sheet without requiring a second set of edit keywords',()=>{
  const source='用时6、8、DNF、6、6、7，低于8，连续3把算一窗可重叠，只报窗数。';
  const edit='门槛把8本身包含进去，只报总数。';
  const q='窗宽改为2，等号保持，报总数。';
  expect(practiceDialogueAnswer(q,undefined,history(source,edit))?.answer).toBe('3');
  expect(practiceDialogueAnswer(q,undefined,history(source,edit,'换个话题，讲解浮力。'))).toBeUndefined();
});
