import {it,expect} from 'vitest';
import {stockJournal} from '../src/utils/site_assistant_balances.js';
import {completePlainReply} from '../src/utils/site_assistant_model.js';
import {measureConversions} from '../src/utils/site_assistant_execution_plan.js';
import {revisionProblems,evidenceViolations} from '../src/utils/site_assistant_continuity.js';
import {practiceDialogueAnswer} from '../src/utils/site_assistant_practice_series.js';
import {pairedTrial,applyExerciseControls,exerciseEvidence,responsePlan,localExplanation,measurementBrief,dimensionIssue} from '../src/utils/site_assistant_response_plan.js';
import {deriveContract} from '../src/utils/site_assistant_contract.js';
import {decideTurn} from '../src/utils/site_assistant_decision.js';
import {hasExplicitReading,conversationRuling} from '../src/utils/site_assistant_regulations.js';
import {dictionaryIntent,recognitionSubject,trainingPurpose} from '../src/utils/site_assistant_capabilities.js';
import {directoryLink,destinationFrames} from '../src/utils/site_assistant_navigation.js';
import {assistantAnswerHistory} from '@cuberoot/shared/site-assistant';

it('rejects tool material, incomplete generations and undecided questions as prose',()=>{
  expect(completePlainReply('液体蒸发需要吸热。','stop')).toBe(true);
  for(const text of ['回答 {"answer":', '示例 [1]。','需要继续吗？','请打开 https://example.org。','进入 tool_call。'])
    expect(completePlainReply(text,'stop')).toBe(false);
  expect(completePlainReply('液体蒸发需要吸热。','length')).toBe(false);
});
it('separates source edits, new questions and scope changes',()=>{
  const question='请把它压缩成一句话。';
  const history=[{role:'user' as const,content:'写个公告，明早在大厅领书。'},
    {role:'assistant' as const,content:'明早在大厅领书。'}];
  const d=decideTurn(deriveContract(question,history),question);
  expect(responsePlan(d).editing).toBe(true);
  const live='请查找官方最新成绩。';
  expect(localExplanation(decideTurn(deriveContract(live,history),live))).toBeUndefined();
});
it('keeps measurements and obligations intact through changes of style',()=>{
  expect(measureConversions(['用时2分16秒'])).toContainEqual({from:'分钟',to:'秒',factor:60});
  const history=['写个通知。','由班委发放，不必自带。','沿用原稿，只把时间推迟。'];
  expect(revisionProblems(history,'由班委发放。').length).toBeGreaterThan(0);
  expect(revisionProblems(history,'由班委发放，不用自己带。')).toEqual([]);
});
it('refuses unjustified certainty while allowing a qualified mechanism',()=>{
  expect(evidenceViolations('mechanism','这两种解释互斥。')).not.toEqual([]);
  expect(evidenceViolations('mechanism','两种解释不一定互斥。')).toEqual([]);
  expect(evidenceViolations('association','这必然提高代表性。')).not.toEqual([]);
  expect(evidenceViolations('association','可能改善精度，但不一定提高代表性。')).toEqual([]);
});
it('applies stock edits atomically and rejects ambiguous amounts',()=>{
  const seed='现有86件，发出13件，调入7件。还剩多少件？';
  expect(stockJournal([seed])?.value).toBe('80件');
  expect(stockJournal([seed,'调入量改为15件。'])?.value).toBe('88件');
  expect(stockJournal([seed,'净减少多少件？'])?.value).toBe('6件');
  for(const q of ['调入量改为15套。','调入量改为1.5件。','发出量改为150件。'])
    expect(stockJournal([seed,q])).toBeUndefined();
});
it('reduces threshold, boundary, width and display edits independently',()=>{
  const first=practiceDialogueAnswer('序列6、7、DNF、6、5、5，单次不超过7秒，连续三次可重叠窗口共几个？');
  expect(first?.answer).toBe('1');
  const next=practiceDialogueAnswer('上限改到6秒，其他不动。',first?.scope);
  expect(next?.scope).toMatchObject({width:3,limit:600,inclusive:true});
  const wide=practiceDialogueAnswer('每个窗口需要2把，只看总数。',next?.scope);
  expect(wide?.answer).toBe('2');
  expect(practiceDialogueAnswer('每段起止和窗口数。',wide?.scope)?.answer).toBe('1-1:0,4-6:2');
});

it('keeps the signed measure separate from sorting and input corrections',()=>{
  const first=practiceDialogueAnswer('同组打乱，小林 13、11，小乔 9、14，按总用时小林减小乔，含符号差值？');
  expect(first?.answer).toBe('+1');
  const next=practiceDialogueAnswer('交换显示顺序，仍按刚才的方向算。',first?.scope);
  expect(next?.answer).toBe('+1');
  const inverted=practiceDialogueAnswer('反过来减，保留正负号。',next?.scope);
  expect(inverted?.answer).toBe('-1');
  expect(practiceDialogueAnswer('小乔第二把改成11，按最新方向再算。',inverted?.scope)?.answer).toBe('-4');
});


it('keeps absolute readings distinct from relative or mixed corrections',()=>{
  const reading={kind:'alignment' as const,angle:35};
  expect(hasExplicitReading('一层偏35度。',reading)).toBe(true);
  expect(hasExplicitReading('增加35度。',reading)).toBe(false);
  expect(hasExplicitReading('三阶等了35秒。',reading)).toBe(false);
  expect(hasExplicitReading('35度还是38度？',reading)).toBe(false);
  expect(conversationRuling('三阶停表时一层偏35度，怎么判？',[]).current).toEqual(reading);
});
it('distinguishes a measurement protocol from a data lookup',()=>{
  expect(measurementBrief('复习时怎么公平比较两种方法？',[])).toBeDefined();
  expect(measurementBrief('查我的记录，复习时怎么公平比较两种方法？',[])).toBeUndefined();
  expect(measurementBrief('只练识别，给十分钟训练的链接。',[])).toBeUndefined();
});
it('rechecks a scalar when the requested dimension changes',()=>{
  const log=['一共多少米？','走完需要多久？'];
  expect(dimensionIssue(log,'350米')).toBeTruthy();
  expect(dimensionIssue(log,'4分钟')).toBeUndefined();
  expect(dimensionIssue(['总计多少元？','换算后几小时，只写数字。'],'3')).toBeUndefined();
});

it('binds training operations to user refinements without importing assistant claims or unrelated history',()=>{
  const user=(content:string)=>({role:'user',content});
  const seed=user('魔方换手怎么练？');
  const log=[seed,{role:'assistant',content:'不可靠的示例'},user('它一定更快吗？')];
  const q='怎样公平比较两种握法？';
  expect(measurementBrief(q,log)).toEqual({operation:'compare',context:[seed.content,log[2].content],question:q});
  for(const boundary of ['换个话题','它的账号密码','看看这个 https://example.org','今天会下雨吗？']){
    expect(measurementBrief(q,[...log,user(boundary)])?.context).toEqual([]);
  }
  expect(measurementBrief('怎样把识别和执行分开计时？',log)?.operation).toBe('measure');
  expect(measurementBrief('如果只练识别，十分钟怎么练习？',log)?.operation).toBe('drill');
});

it('grounds lesson abbreviations in the current curriculum only in the relevant domain',()=>{
  for(const name of ['OLL','PLL','F2L','ZBLL']){
    const drill=measurementBrief('怎样把 '+name+' 练习的识别和执行分开计时？',[])!;
    expect(exerciseEvidence(drill)?.stages[0].name).toContain(name);
  }
  expect(exerciseEvidence({question:'电子电路 PLL 练习',context:[],operation:'compare'})).toBeUndefined();
});

it('recovers only contiguous known public destinations in display order',()=>{
  const log=['/sim','/timer','/sim'].flatMap(href=>{
    const action={id:'nav:'+href,title:'任意标题',href};
    return [{role:'user' as const,content:'入口'}, {role:'assistant' as const,
      content:assistantAnswerHistory({answer:'[['+action.id+']]',sources:[{...action,read:false}],actions:[action],navigation:'link'},'https://example.org')}];
  });
  expect(destinationFrames(log).flat().map(a=>a.href)).toEqual(['/sim','/timer','/sim']);
  for(const path of ['/admin/users','/fake','https://example.org']){
    expect(destinationFrames([...log.slice(0,-1),{role:'assistant',content:log.at(-1)!.content.replaceAll('/sim',path)}])).toEqual([]);
  }
});

it('resolves public directory nouns without executing commands or dropping extra obligations',()=>{
  expect(directoryLink('我想在本站看战队目录，给我链接。')?.href).toBe('/wca/teams');
  expect(directoryLink('把站内的词典入口发我')?.href).toBe('/wiki');
  expect(directoryLink('想在本站翻公开复盘，请给列表页地址，先不要跳转。')?.href).toBe('/recon');
  for(const q of ['给我本站论坛和模拟器的地址','站内后台入口','本站词典入口打不开','本站词典链接和解释']){
    expect(directoryLink(q)).toBeUndefined();
  }
  expect(trainingPurpose('/alg/3x3/2-look-oll')).toContain('定向');
  expect(trainingPurpose('/alg/3x3/pll')).toContain('排列');
  expect(trainingPurpose('/alg/3x3/unknown')).toBeUndefined();
});

it('matches a displayed recognition stage by its curriculum label and preserves ambiguity',()=>{
  const pages=[{href:'/alg/3x3/oll'},{href:'/recognize/oll'},{href:'/recognize/pll'}];
  expect(recognitionSubject('哪个是顶面定向识别？',pages)).toBe(pages[1]);
  expect(recognitionSubject('哪个练顶层排列辨认？',pages)).toBe(pages[2]);
  expect(recognitionSubject('哪个不是 OLL 识别？',pages)).toBeUndefined();
  expect(recognitionSubject('OLL 和 PLL 识别哪个更合适？',pages)).toBeUndefined();
  expect(recognitionSubject('哪个是顶层排列识别？',pages.slice(0,2))).toBeUndefined();
});

it('binds only a direct lexical projection or its consequence to the confirmed concept',()=>{
  const user=(content:string)=>({role:'user' as const,content});
  const seed=user('魔方中说的预判是什么意思？');
  const lang=user('英文怎么说？');
  expect(dictionaryIntent(lang.content,[seed])).toEqual({op:'translate',query:'预判'});
  expect(dictionaryIntent('这样就一定会更快吗？',[seed,lang])?.op).toBe('effect');
  expect(dictionaryIntent('这样就一定会更快吗？',[seed,user('我们改聊跑步')])).toBeUndefined();
  expect(dictionaryIntent('英文怎么说？',[])).toBeUndefined();
});

it('keeps controlled factors distinct from variables in a paired trial',()=>{
  const compare=(question:string)=>exerciseEvidence({operation:'compare',context:['魔方速拧训练'],question});
  const controlled=compare('怎么公平比较两种指法？');
  expect(applyExerciseControls('平衡顺序。',controlled)).toContain('同一条手顺');
  expect(applyExerciseControls('保持手顺不变。',controlled)).toBe('保持手顺不变。');
  expect(applyExerciseControls('用不同手顺。',controlled)).toBeUndefined();
  expect(applyExerciseControls('评估两套方案。',compare('如何公平比较不同手顺的指法？'))).toBe('评估两套方案。');
});

it('binds paired execution trials without overriding an explicit experimental design',()=>{
  const trial=(question:string)=>pairedTrial({operation:'compare',context:['魔方训练'],question});
  const result=trial('两套指法如何公平比较？');
  expect(result?.factor).toBe('指法');
  for(const key of ['同一条手顺','先 B 后 A','成功率','中位用时'])expect(result?.answer).toContain(key);
  expect(trial('两套指法和转速如何同时比较？')).toBeUndefined();
  expect(trial('怎么公平比较两种握姿，只测两分钟？')).toBeUndefined();
});
