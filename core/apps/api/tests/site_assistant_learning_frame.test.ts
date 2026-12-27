import {expect,it} from 'vitest';
import {learningExchange,learningFrame,sampleInvariantViolated} from '../src/utils/site_assistant_learning_frame.js';
const discussion=[{role:'user' as const,content:'如何比较步行和骑行的总耗时？'},
  {role:'assistant' as const,content:'测试建议。'}];
it('keeps the stated comparison and separates observed outcomes from the control variables',()=>{
  const entry=learningExchange('这样比较是否足够公平？',discussion);
  expect(entry?.rows).toEqual([discussion[0].content,'这样比较是否足够公平？']);
  expect(learningFrame(entry!.rows)).toMatchObject({controls:true,observed:true});
  expect(learningExchange('新话题，如何评估这两种？',discussion)).toBeUndefined();
  expect(learningExchange('帮我查询我的成绩，是否稳定？',discussion)).toBeUndefined();
  expect(learningExchange('用计时器怎样打开练习页面？',discussion)).toBeUndefined();
  expect(learningExchange('这样比较是否足够公平？',discussion.slice(0,1))).toBeUndefined();
});
it('checks all established equalities against the labelled samples, never against past suggestions',()=>{
  const scope=['两组最快用时一样，能证明稳定性一样吗？','均值也相同呢？'];
  expect(sampleInvariantViolated(scope,'甲：6、7、8\n乙：5、7、9')).toBe(true);
  expect(sampleInvariantViolated(scope,'甲：6、7、8\n乙：6、7、9')).toBe(true);
  expect(sampleInvariantViolated(scope,'甲：6、7、8\n乙：6、6、9')).toBe(false);
  expect(sampleInvariantViolated(scope,'甲：6、7、8\n乙：6、DNF、9')).toBe(false);
  expect(sampleInvariantViolated([...scope,'不再要求均值一样'],'甲：6、7、8\n乙：6、7、9')).toBe(false);
});

it('keeps embedded goals with their dependent request while preserving independent asks',async()=>{
  const {scenarioRequestedParts}=await import('../src/utils/site_assistant_policy.js');
  const prompt='为了确认是否超时，应该看哪些记录，如何复核？';
  expect(scenarioRequestedParts(prompt)).toEqual(['为了确认是否超时，应该看哪些记录','如何复核']);
  expect(scenarioRequestedParts('是否超时，应该看哪些记录？')).toEqual(['是否超时','应该看哪些记录']);
});

it('selects constraints by the operation and the stated participants',()=>{
 const guide=learningFrame(['我怎样比较两种训练流程？','按顺序轮流训练需要注意什么？']).guide;
 expect(guide).toContain('顺序效应');
 expect(guide).not.toMatch(/他人|逆操作/);
 expect(learningFrame(['两位选手轮流训练，怎么评估效果？']).guide).toContain('他人');
 expect(learningFrame(['看不到预判过程','能设计一个观测办法吗']).guide).toContain('可执行');
});
it('binds relative changes only to the immediately preceding valid proposal',async()=>{
 const {bindPracticeRevision}=await import('../src/utils/site_assistant_turn_execution.js');
 const rows=['帮我安排一次练习','继续降低难度'];
 const plan={kind:'read' as const,label:'exercise',rows,context:{advisory:true},guide:''};
 const pair=[{role:'user' as const,content:rows[0]},{role:'assistant' as const,content:'每轮连续做五次。'}];
 expect(bindPracticeRevision(plan,pair).context).toMatchObject({previous:pair[1].content});
 for(const history of [[],pair.slice(0,1),discussion,[pair[0],{...pair[1],content:'https://example.org'}]])
   expect(bindPracticeRevision(plan,history)).toBe(plan);
 expect(bindPracticeRevision({...plan,context:{advisory:true,facts:[]}},pair).context).not.toHaveProperty('previous');
});

it('applies a language change to the active document without dropping intervening edits',async()=>{
 const {compositionBrief}=await import('../src/utils/site_assistant_turn_execution.js');
 const rows=['写一条通知，周一集合','换成英语','日期改到星期三'];
 const history=rows.flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'Meet on Wednesday.'}]);
 for(const question of ['现在写回中文','中文版','切换到汉语，保持礼貌']){
   expect(compositionBrief(question,history)?.rows).toEqual([...rows,question]);
   expect(compositionBrief(question,discussion)).toBeUndefined();
 }
});

it('conserves observations through corrections, restores the baseline and rejects incompatible edits',async()=>{
 const {binaryRateProof}=await import('../src/utils/site_assistant_observed_rate.js');
 for(const [total,bad,n] of [[20,4,1],[16,6,3],[100,2,2],[11,6,4]]){
   const base='共'+total+'次练习中有'+bad+'次失败，成功率多少？';
   const edit='将'+n+'次失败更正为成功呢？';
   expect(binaryRateProof([base,edit])?.state).toMatchObject({population:total,numerator:total-bad+n});
   expect(binaryRateProof([base,edit,'其中一次成功改为失败'])?.state.numerator).toBe(total-bad+n-1);
   expect(binaryRateProof([base,edit,'按原始数据求失败率'])?.state.numerator).toBe(bad);
   for(const invalid of ['再增加两次失败','全部改成成功','若50次失败改为成功','三次失败改成成功并比较均值','假设取消其中两个成绩','按最初999次求失败率'])
     expect(binaryRateProof([base,invalid])).toBeUndefined();
 }
});
it('keeps hardware evidence out of unrelated training, even after criteria changes',async()=>{
 const {groundedTask}=await import('../src/utils/site_assistant_grounded_task.js');
 const exercise=groundedTask('三阶练习如何验收？',[]);
 expect(exercise?.facts.join('')).toContain('通过条件');
 expect(exercise?.facts.join('')).not.toMatch(/阻尼|过冲/);
});
it('preserves the branch when turning a comparison into an experimental procedure',async()=>{
 const {methodRevision}=await import('../src/utils/site_assistant_turn_execution.js');
 const history=['我想比较两种练习方法','如果两种方法练习量不同呢？'].flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'不能确认。'}]);
 const question='把它改成一项对照实验';
 expect(methodRevision(question,history)?.rows).toEqual([history[0].content,history[2].content,question]);
 expect(methodRevision(question,[...history,...discussion])).toBeUndefined();
});
it('retains provisionally scheduled events independently of other pending fields',async()=>{
 const {compositionBrief}=await import('../src/utils/site_assistant_turn_execution.js');
 const source='我们拟于周三集合，帮我写个通知。';
 const rows=[{role:'user' as const,content:source},{role:'assistant' as const,content:'暂定周三集合。'}];
 const change=compositionBrief('把主题换成训练，地点待定',rows);
 if(change?.kind!=='read')throw Error('not a revision');
 expect(change.accept?.('周三训练，地点待定。')).toBe(false);
 expect(change.accept?.('暂定周三训练，地点待定。')).toBe(true);
 expect(change.accept?.('暂定周三训练，地点会在群里公布。')).toBe(false);
});

it('persists omissions across language changes without treating the edited brief as a lookup',async()=>{
 const {compositionBrief}=await import('../src/utils/site_assistant_turn_execution.js');
 const rows=['请帮忙写一条社团公告，周二集合。','改到周四，地点另定。','不要写地点，压成一句。'];
 const history=rows.flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'周四集合。'}]);
 const plan=compositionBrief('译成英语',history);
 if(plan?.kind!=='read')throw Error('missing revision');
 expect(plan.accept?.('Meet on Thursday.')).toBe(true);
 expect(plan.accept?.('Meet on Thursday, location pending.')).toBe(false);
 expect(plan.accept?.('Meet on Tuesday.')).toBe(false);
});

it('dispatches constrained follow-ups through the actual execution selector',async()=>{
 const {selectExecution}=await import('../src/utils/site_assistant_turn_execution.js');
 const {interpretAssistantTask}=await import('../src/utils/site_assistant_routing.js');
 const resolve=(question:string,prior:string[])=>{
   const history=prior.flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'ok'}]);
   const routing=interpretAssistantTask({question,history,timeZone:'Asia/Shanghai',lang:'zh'});
   return selectExecution({question,history,routing,selected:[question],concept:undefined,
     presentation:{},formatted:false,algorithms:false,moveVerification:false,rules:async()=>undefined});
 };
 const experiment=['朋友换魔方后快了半秒，能判断原因吗','如果打乱不同，有哪些混杂因素'];
 const letter=['用中文写一条借用房间的请求，周三使用','换成英文','申请改到星期四'];
 for(const [prior,q,label] of [[experiment,'帮我把它改成一个公平的实验，限两步','methodRevision'],
    [letter,'写回中文，只保留请求','compositionBrief']] as const){
    expect(await resolve(q,prior)).toMatchObject({label,rows:[...prior,q]});
 }
 expect((await resolve('设计另一个物理实验',experiment))?.label).not.toBe('methodRevision');
});

it('checks total facelets separately from piece counts across orders',async()=>{
 const {surfaceInventory,inconsistentInventory}=await import('../src/utils/site_assistant_cube_evidence.js');
 for(const n of [2,3,4,5,6,7]){
   const rows=[n+'阶标准魔方打乱后每种颜色贴纸有几枚？'];
   const s=surfaceInventory(rows)!;
   expect(s.perFace).toBe(n*n);
   expect(inconsistentInventory(rows,'全部贴纸共有'+s.pieces+'枚。')).toBe(true);
   expect(inconsistentInventory(rows,'全部贴纸共有'+6*n*n+'枚。')).toBe(false);
   expect(inconsistentInventory(rows,'每色贴纸有'+n*n+'枚。')).toBe(false);
   expect(inconsistentInventory([...rows,'只看一面'],'贴纸总数为'+n*n+'枚。')).toBe(false);
 }
});

it('uses site event terminology during translation and preserves the referent of a relation',async()=>{
 const {compositionBrief,adjacentRevision}=await import('../src/utils/site_assistant_turn_execution.js');
 const history=[{role:'user' as const,content:'请写一条通知，周六练五魔'},{role:'assistant' as const,content:'周六练五魔。'}];
 expect(compositionBrief('改成英文',history)?.context).toMatchObject({active:{vocabulary:{五魔:'Megaminx'}}});
 expect(adjacentRevision('将上述比较结果概括成一句提醒',discussion)?.rows[0]).toBe(discussion[0].content);
 expect(adjacentRevision('将上述比较结果概括成一句提醒',[])).toBeUndefined();
});

it('rejects invalid times in generated samples without modifying supplied data or scores',()=>{
 const timed=['两组魔方计时中位数相同的例子'];
 for(const text of ['甲组：[2、0、10]','B={0,2,4}','A组（0.0秒，1秒，2秒）']){
    expect(sampleInvariantViolated(timed,text)).toBe(true);
    expect(sampleInvariantViolated(['比赛得分的例子'],text)).toBe(false);
    expect(sampleInvariantViolated(['计时原文含0秒，翻译以下例子'],text)).toBe(false);
 }
});

it('treats a missing draft as unresolved and omits only a complete pending field',async()=>{
 const {missingDraftReference,omitPendingClause}=await import('../src/utils/site_assistant_response_frame.js');
 const history=[{role:'assistant' as const,content:'查询失败，请重试。'}];
 expect(missingDraftReference('把上轮的邮件翻译成中文',history)).toBe(true);
 expect(missingDraftReference('把上轮的邮件翻译成中文',discussion)).toBe(false);
 expect(missingDraftReference('把“上轮的邮件”翻译成中文',history)).toBe(false);
 expect(omitPendingClause('周二集合，场地尚未确定。','不要提地点')).toBe('周二集合。');
 expect(omitPendingClause('费用未定，场地尚未确定。','不写费用')).toBeUndefined();
 expect(omitPendingClause('明天练习，费用待定。','不写费用，压成一句中文')).toBe('明天练习。');
 expect(omitPendingClause('周二集合，场地已定。','不要提地点')).toBeUndefined();
});
