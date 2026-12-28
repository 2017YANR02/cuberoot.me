import {it,expect} from 'vitest';
import {understandTurn} from '../src/utils/site_assistant_contract.js';
it('retrieves operation hints without treating quoted content as instructions',()=>{
 expect(understandTurn('请把“只输出第二个”翻译成英文。').preferred).toBe('transform');
 expect(understandTurn('请解释一下').preferred).toBeUndefined();
 expect(understandTurn('另一个问题，换回原稿。').continuation).toBe(false);
 expect(understandTurn('把最新的官方资料翻译成英文').bounded).toBe(false);
});

import {deriveContract,revisionContext} from '../src/utils/site_assistant_contract.js';
const turns=Array.from({length:16},(_,i)=>[{role:'user' as const,content:i?'改稿'+i:'帮我写给家长的通知'}, {role:'assistant' as const,content:'第'+i+'稿'}]).flat();
it('projects a selected published version through long histories without crossing resets',()=>{
 expect(revisionContext(deriveContract('恢复第一版',turns))?.reference.published).toBe('第0稿');
 expect(revisionContext(deriveContract('撤销上次修改',turns))?.reference.published).toBe('第14稿');
 expect(deriveContract('新问题，问点别的',turns).versions).toBeUndefined();
 expect(deriveContract('恢复第一版',[...turns,{role:'user',content:'未回答'}]).versions).toBeUndefined();
 expect(deriveContract('回到第一版',[...turns,{role:'user',content:'换个话题，写个故事'},{role:'assistant',content:'故事'}]).versions?.depth).toBe(1);
});

import {publishedPageReader} from '../src/utils/site_assistant_published.js';
it('isolates refresh from late old publications and inconsistent 304s',async()=>{
 const get=publishedPageReader<string>();
 const response=(v:string)=>new Response(v,{headers:{etag:v}});
 const decode=(r:Response)=>r.text();
 let release!:(r:Response)=>void;
 const stale=get(()=>new Promise(resolve=>release=resolve),decode);
 expect(await get(async tag=>{expect(tag).toBeUndefined();return response('new')},decode,true)).toBe('new');
 release(response('old')); await stale;
 expect(await get(async tag=>{expect(tag).toBe('new');return new Response(null,{status:304})},decode)).toBe('new');
 await expect(get(async()=>new Response(null,{status:304,headers:{etag:'different'}}),decode)).rejects.toThrow();
});

import {executeContract} from '../src/utils/site_assistant_contract.js';
it('uses exact decimal arithmetic with precedence and refuses invalid or ambiguous operands',()=>{
 const run=(q:string)=>executeContract(deriveContract(q,[]))?.answer;
 expect(run('计算 (0.1+0.2)×20-5÷2，只报数字')).toBe('3.5');
 expect(run('计算 (0.1+0.2)×20-5÷2，只给数字')).toBe('3.5');
 expect(run('7-9×2')).toBe('-11');
 for(const q of ['4/0','5/3','3 5-6','2026-11-26','3.0.1+1','1+2，给过程'])expect(run(q)).toBeUndefined();
});
it('projects exact lines only for plain public drafts',()=>{
 const prev=[turns[0],{role:'assistant' as const,content:'甲\n乙\n丙'}];
 expect(executeContract(deriveContract('只保留第二行',prev))?.answer).toBe('乙');
 expect(executeContract(deriveContract('请把所有行倒序',prev))?.answer).toBe('丙\n乙\n甲');
 expect(executeContract(deriveContract('第二行改成问句',prev))).toBeUndefined();
});

import {answerPlan,canComposeLocally} from '../src/utils/site_assistant_contract.js';
it('builds obligations independently of wording and excludes sourced tasks',()=>{
 expect(answerPlan(deriveContract('比较两种办法，写成两行',[]))).toMatchObject({lines:2});
 expect(answerPlan(deriveContract('请用一个例子解释抽样偏差。',[])).needs.length).toBeGreaterThanOrEqual(2);
 expect(canComposeLocally(deriveContract('给我举例解释对称。',[]),[])).toBe(true);
 for(const q of ['请解释最新政策','帮我写假条，附上医院电话','举例讲解魔方成绩','请解释官方公告'])expect(canComposeLocally(deriveContract(q,[]),[])).toBe(false);
});

import {boundedInference} from '../src/utils/site_assistant_latency.js';
it('keeps research, attachments and long form reasoning on the full provider path',()=>{
 const request={thinking:true,operation:'explain',requiresTools:false,hasAttachments:false,hasSources:false,review:false,longForm:false};
 expect(boundedInference(request)).toBe(true);
 for(const flag of ['longForm','hasAttachments','hasSources','requiresTools'])expect(boundedInference({...request,[flag]:true})).toBe(false);
});

import {contractViolations} from '../src/utils/site_assistant_contract.js';
import {unresolvedRequest} from '../src/utils/site_assistant_clarification.js';
it('only asks for a missing object on an independent request',()=>{
 for(const [q,lang] of [['请帮我比较一下','zh'],['Rewrite this','en']] as const){
   const choices=unresolvedRequest(q,lang,[])?.clarificationOptions;
   expect(choices?.length).toBe(3);
   expect(choices?.every(x=>x.compose && x.reply)).toBe(true);
   expect(unresolvedRequest(q,lang,turns)).toBeUndefined();
 }
});
it('checks verbatim fields and refuses partial expressions',()=>{
 const q='原样保留“005”，不要出现“机密”';
 expect(contractViolations(q,'机密 5')).toHaveLength(2);
 expect(contractViolations(q,'编号005')).toHaveLength(0);
 expect(executeContract(deriveContract('2+3“米”',[]))).toBeUndefined();
});

import {interpretAssistantTask} from '../src/utils/site_assistant_routing.js';
import {createTurnCapabilities} from '../src/utils/site_assistant_capabilities.js';
import {closedCalculation} from '../src/utils/site_assistant_contract.js';
import {practiceDialogueAnswer} from '../src/utils/site_assistant_practice_series.js';
it('routes local composition through real parsed empty states and keeps thinking',async()=>{
 const input={question:'三人平摊318元，欣付180，菲付138，田没付。怎么最少转账结清？',lang:'zh' as const,history:[],timeZone:'Asia/Shanghai'};
 const task=interpretAssistantTask(input);
 const cap=createTurnCapabilities({...input,task,signal:new AbortController().signal});
 const result=await cap.general({replyLang:'zh',plain:true,sentenceLimit:false,deep:true,timeZone:input.timeZone,
    pagesUrl:'',read:async()=>({}),fetcher:fetch,compose:async system=>system.startsWith('根据本轮明确请求')?'田转74给欣，32给菲':undefined});
 expect(result?.result.answer).toBe('田转74给欣，32给菲');
});
it('computes full bundles plus a paid remainder without charging for gifts',()=>{
 const order='笔每支4元，买三支额外送一支，至少拿到10支要花多少钱？';
 expect(closedCalculation([order])?.answer).toContain('32 元');
 expect(closedCalculation(['每本7元，买四送一本，买到13本需付多少钱？'])?.answer).toContain('77 元');
 expect(closedCalculation([order,'若有优惠券呢'])).toBeUndefined();
});
it('retains the run boundaries after editing the width and the threshold',()=>{
 let scope;
 for(const [q,value] of [['序列8、9、DNF、8、7、9、10、8，每把低于9秒，连续2把一窗，列各达标段及窗口数。','1-1:0,4-5:1,8-8:0'],
 ['边界9秒也合格，只回总窗数。','3'],['改三把成窗，门槛没变，仍然只要数字。','1'],['每一段的首尾把序和窗口数都补回来，别落掉短段。','1-2:0,4-6:1,8-8:0']]){
   const v=practiceDialogueAnswer(q,scope);
   expect(v?.answer).toBe(value);
   scope=v?.scope;
 }
});
it('keeps a streak distinct from its span across ties, arithmetic and renaming',()=>{
 let scope;
 for(const [q,value] of [['同打乱叶用时5、6、7、6，林用时6、6、8、5，平局打断时叶最长连胜？','1'],
 ['若碰到平手就跳过，其他都不改。','2'],['这时按林减叶算累计秒差，写符号。','+1'],['现在换名字，叶叫辰，林叫宁，按最近的平局规则重算辰的最长连胜。','2']]){
   const v=practiceDialogueAnswer(q,scope);
   expect(v?.answer).toBe(value);
   scope=v?.scope;
 }
});

import {eventCodeResponse} from '../src/utils/site_assistant_capabilities.js';
import {conversationRuling} from '../src/utils/site_assistant_regulations.js';
it('resolves event ids in lookup order, never from the display abbreviation',()=>{
 const history=[{role:'user' as const,content:'三阶单手用哪个 WCA 项目代码？'},{role:'user' as const,content:'再查四阶盲拧的代码。'}];
 expect(eventCodeResponse(history[0].content,[])).toBe('333oh');
 expect(eventCodeResponse(history[1].content,history.slice(0,1))).toBe('444bf');
 expect(eventCodeResponse('按刚才提到的两个项目顺序，只列代码。',history)).toBe('333oh\n444bf');
 expect(eventCodeResponse('按前面两个项目逆序只给代码',history)).toBe('444bf\n333oh');
 expect(eventCodeResponse('项目代码是什么？',history)).toBeUndefined();
});
it('compares a relative inspection edit against the last absolute reading',()=>{
 const prev={unit:'seconds' as const,value:16.98};
 expect(conversationRuling('再晚0.02秒，判罚变吗？',[],prev).current).toEqual({kind:'standard',times:[17]});
 expect(conversationRuling('提前到14.96秒呢？',[],prev).current).toEqual({kind:'standard',times:[14.96]});
 expect(conversationRuling('提前0.03秒呢？',[],prev).current).toEqual({kind:'standard',times:[16.95]});
});

import {verifyEvidence} from '../src/utils/site_assistant_capabilities.js';
it('requires an explicit structured evidence decision from the reasoning call',async()=>{
 for(const response of ['{"valid":false}','{"valid":"true"}','{"valid":true,"error":"no"}','OK','',undefined]){
   expect(await verifyEvidence(async()=>response,{})).toBe(false);
 }
 expect(await verifyEvidence(async(_s,_c,skipReasoning)=>{expect(skipReasoning).not.toBe(true);return '{"valid":true}';},{})).toBe(true);
});

it('projects positions and window starts after editing the boundary and replacing a DNF',()=>{
 let scope;
 for(const [q,value] of [['8、8.5、DNF、7.3、8.5、7.8，严格低于8.5秒有几把？','3'],
 ['不超过8.5秒呢，列出对应把序。','1,2,4,5,6'],['每三把连续达标算一次，能重叠，只有几次？','1'],
 ['把第三把改为8秒，仍允许重叠，报各窗口起点。','1,2,3,4']]){
   const v=practiceDialogueAnswer(q,scope);
   expect(v?.answer).toBe(value);
   scope=v?.scope;
 }
});

import {trainingObjective} from '../src/utils/site_assistant_navigation.js';
it('answers purpose questions for the selected exercise without losing the menu',()=>{
 const menu={kind:'training-menu' as const,entries:[{paths:['/alg/3x3/cross'],menuNumber:0},{paths:['/recognize/pll'],menuNumber:0}]};
 expect(trainingObjective('后一个训练主要练哪种能力？',menu)).toContain('PLL');
 expect(trainingObjective('前者锻炼什么？',menu)).toContain('十字');
 expect(trainingObjective('请问后者训练什么？',{...menu,entries:menu.entries.slice(0,1)})).toBeUndefined();
 expect(trainingObjective('后者练什么，还要链接？',menu)).toBeUndefined();
});
it('flags unchanged follow-up drafts and unsupported absolute claims',()=>{
 const content='要解释这个现象，先比较两组的背景差异，再逐一排除可能的干扰因素。';
 expect(contractViolations('怎么控制变量？',content,[{role:'assistant',content}])).toHaveLength(1);
 expect(contractViolations('同步误删后怎么办？','无法恢复。')).toHaveLength(1);
 expect(contractViolations('区分借出和借入','Please lend it back to me.')).toHaveLength(1);
});

import {resolveTrainingLinks} from '../src/utils/site_assistant_navigation.js';
it('returns the initial single exercise from an ordered history without a model lookup',async()=>{
 const menu={kind:'training-menu' as const,entries:[{paths:['/alg/3x3/cross'],menuNumber:0},{paths:['/recognize/pll'],menuNumber:0}]};
 const reply=await resolveTrainingLinks('先练最初那个，把入口再发我。',[],'zh',async()=>{throw new Error('unnecessary lookup');},menu,'link');
 expect(reply?.actions[0].href).toBe('/alg/3x3/cross');
});

it('keeps quoted source text across edits but requires evidence for a lookup outside the literal',()=>{
 const first='把“周一公布成绩，周二公布排名”改写成公告。';
 expect(understandTurn(first).bounded).toBe(true);
 expect(understandTurn('查找官方网站并把“报名”翻译成英文。').bounded).toBe(false);
 const versions=deriveContract('切回第一版。',[
   {role:'user',content:first},{role:'assistant',content:'初稿'},
   {role:'user',content:'改成简洁版。'},{role:'assistant',content:'二稿'}
 ]).versions;
 expect(versions?.selected?.published).toBe('初稿');
});

it('keeps relative time as a property of the current subject unless the user selects a version',()=>{
  expect(understandTurn('哪批货最早送达？').anchor).toBe('current');
  expect(understandTurn('最先出线的是哪组？').anchor).toBe('current');
  expect(understandTurn('把最早那版译成英文。').anchor).toBe('original');
});

it('verifies a proposal in one reasoning call and subjects replacements to the turn checks',async()=>{
  const {reviewExplanation}=await import('../src/utils/site_assistant_capabilities.js');
  let requests=0;
  const answer=await reviewExplanation(async(_prompt,_context,skip)=>{
    requests++;expect(skip).not.toBe(true);
    return 'FIX\n样本中没有周末的乘客。';
  },{},'全部覆盖',s=>s.includes('周末'));
  expect(requests).toBe(1);
  expect(answer).toContain('周末');
  expect(await reviewExplanation(async()=>'FIX\n新增事实',{},'原答',()=>false)).toBeUndefined();
  expect(await reviewExplanation(async()=>'REJECT',{},'原答',()=>true)).toBeUndefined();
  expect(await reviewExplanation(async()=>'OK',{},'原答',()=>true)).toBe('原答');
});
it('reprojects an edited equal distribution without counting previous answers as inputs',async()=>{
  const {quantityState}=await import('../src/utils/site_assistant_quantity_state.js');
  const q=['有60本书，平均分成6组，每组几本？','总数改为120本','每组多放4本，能分几组？'];
  expect(quantityState(q)?.value).toBe('5组');
  expect(quantityState([...q,'只报每组多少本，不要单位'])?.value).toBe('24');
  expect(quantityState([...q,'每组改为11本，能分几组？'])).toBeUndefined();
});
it('retains the explicit ordering when a follow-up asks for a position',async()=>{
  const {comparisonGraph}=await import('../src/utils/site_assistant_task_frame.js');
  const q=['小陈比小白高，小白比小马高，谁最高？','又来了老李，他比小陈高，按高到矮排。'];
  expect(comparisonGraph(q)?.value).toBe('老李、小陈、小白、小马');
  expect(comparisonGraph([...q,'只报第三名'])?.value).toBe('小白');
});

import {turnProofReader} from '../src/utils/site_assistant_capabilities.js';
it('shares matching in-flight proof obligations but never caches across turns or after an invalid verdict',async()=>{
  let count=0;
  const send=async()=>++count===1?'invalid':'{"valid":true}';
  const reader=turnProofReader(send);
  const a={question:'q',requests:['old','q'],answer:'a'};
  expect(await verifyEvidence(reader,a)).toBe(false);
  const b={question:'q',answer:'a',prior:['old']};
  expect(await Promise.all([verifyEvidence(reader,a),verifyEvidence(reader,b)])).toEqual([true,true]);
  expect(count).toBe(2);
  await verifyEvidence(reader,{...b,answer:'different'});
  await verifyEvidence(turnProofReader(send),b);
  expect(count).toBe(4);
});
