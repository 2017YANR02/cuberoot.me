import {expect,it,vi} from 'vitest';
import {interpretAssistantTask} from '../src/utils/site_assistant_routing.js';
import {resolveTurnEdit} from '../src/utils/site_assistant_semantics.js';
import {sampleTurn} from '../src/utils/site_assistant_sample.js';
import {resolveAo5} from '../src/utils/site_assistant_calculation.js';
import {practiceDialogueAnswer} from '../src/utils/site_assistant_practice_series.js';
import {resolveTrainingLinks,trainingMenuScope} from '../src/utils/site_assistant_navigation.js';
import {focusedTask,focusedIssues,settleFocusedLayout} from '../src/utils/site_assistant_task.js';
import {researchScope} from '../src/utils/site_assistant_research.js';
import {studyIntent,studyScope} from '../src/utils/site_assistant_study.js';

const route=(question:string)=>interpretAssistantTask({question,lang:'zh',history:[],timeZone:'Asia/Shanghai'});

it('distinguishes examples and language activities from live data and language instructions',()=>{
  expect(route('用下雨、带伞人数和路面湿度的例子讲给孩子听，什么是相关性和因果关系？').generation).toBeDefined();
  expect(route('帮我查下今天南京下雨吗？').generation).toBeUndefined();
  expect(route('给英语角设计三个口语游戏。').generation?.task.format.language).not.toBe('en');
  expect(focusedTask('用英文介绍一个英语角游戏。',[]).format.language).toBe('en');
});

it('checks strict numerical bounds as well as divisibility in a counterexample',()=>{
  const task=focusedTask('倒过来呢？给出大于三十的反例。',[
    {role:'user',content:'给小学生讲被 18 整除和被 6 整除的必要条件和充分条件。'},
  ]);
  const answer=(n:number)=>'不成立。'+n+' 能被 6 整除，但不能被 18 整除。';
  for(const n of [30,36,37])expect(focusedIssues(task,answer(n)).join(' ')).toContain('42');
  expect(focusedIssues(task,answer(42)).join(' ')).not.toContain('counterexample');
});

it('keeps the original row index separate from the clarification index and display order',()=>{
  const seed=sampleTurn('数据 17、5、36、5、8，报中位数跟极差。')!;
  const ask=resolveTurnEdit('我想把 5 换成 11，按原顺序。',seed.scope);
  if(ask?.kind!=='ask')throw Error('expected two distinct rows');
  expect(ask.result.clarificationOptions?.map(o=>o.label)).toEqual(['第 2 个数','第 4 个数']);
  const selected=resolveTurnEdit('后面那个，更新这两项。',ask.scope);
  if(selected?.kind!=='edit')throw Error('choice lost');
  const after=sampleTurn(selected.question,seed.scope)!;
  expect(after.scope.values).toEqual([17,5,36,11,8]);
  expect(sampleTurn('撤销刚才的修改，改报总和、极差。',after.scope)?.scope.values).toEqual([17,5,36,5,8]);
  expect(sampleTurn('把第三个数改为 20，再求中位数并解释方差。',seed.scope)).toBeUndefined();
});

it('restores the trimmed metric without undoing a change to the first three attempts',()=>{
  const first=resolveAo5('三阶五把 12、14、16、11、15 秒，按 Ao5 怎么算？',[],'zh')!;
  const part=resolveAo5('改成只算前三把的平均数，数字即可。',[],'zh',first.scope)!;
  expect(part.answer).toBe('14');
  const edit=resolveAo5('第一把换成 9 秒，继续只回数字。',[],'zh',part.scope)!;
  expect(edit.answer).toBe('13');
  const reset=resolveAo5('切回Ao5，只给数字。',[],'zh',edit.scope)!;
  expect(reset.answer).toBe('13.33');
  expect(reset.scope.inputs).toEqual(['9','14','16','11','15']);
});

it('preserves short runs on both sides of DNF and counts overlapping windows',()=>{
  const a=practiceDialogueAnswer('成绩为 6、7、DNF、6、7、6、7、8 秒。严格小于七秒，连续两把算一个可重叠窗口，只要总数。')!;
  expect(a.answer).toBe('0');
  const b=practiceDialogueAnswer('刚好等于七秒的也计上，仍只要总数。',a.scope)!;
  expect(b.answer).toBe('4');
  const c=practiceDialogueAnswer('窗宽换成三把，继续报总数。',b.scope)!;
  expect(c.answer).toBe('2');
  expect(practiceDialogueAnswer('把所有达标段的起止把序和段内窗口数都展开。',c.scope)?.answer).toBe('1-2:0,4-7:2');
});

it('resolves pair order independently from the field excluded by the user',()=>{
  const pair=studyScope(studyIntent('CO、EP 的英文全称是什么？',[]))!;
  expect(resolveTurnEdit('顺序交换一下，不用写字母缩写。',pair)).toMatchObject({kind:'edit',question:'交换两行，只给两份的英文全称'});
  expect(resolveTurnEdit('只给缩写，不要缩写。',pair)).toBeUndefined();
  expect(resolveTurnEdit('给英文全称，并且比较这两个术语。',pair)).toBeUndefined();
  expect(researchScope(['查 NASA 阿波罗 13 号与阿波罗 14 号发射日期。'])?.docs.map(d=>d.href))
    .toEqual(['https://www.nasa.gov/mission/apollo-13/','https://www.nasa.gov/mission/apollo-14/']);
});

it('distinguishes position, menu order and most recent training selection',async()=>{
  const first=await resolveTrainingLinks('给我普通十字训练和十字最优解训练的入口，各发一条，先不打开。',[],'zh',vi.fn());
  const menu=trainingMenuScope(first!.actions!);
  const second=await resolveTrainingLinks('最优解是第几号？',[],'zh',vi.fn(),menu,'link');
  expect(second?.answer).toContain('第 2 项');
  const next=trainingMenuScope(second!.actions!,menu);
  const other=await resolveTrainingLinks('把另一个版本的链接再发一次。',[],'zh',vi.fn(),next,'link');
  expect(other?.actions?.map(a=>a.href)).toEqual(['/cross_trainer']);
});

it('checks intent independently of the response language and ignores negated language switches',()=>{
  const task=focusedTask('改成我确定会去，不要切到中文。',[
    {role:'user',content:'给我的同桌写一条英文留言，周三可能会过去取书。'},
  ]);
  expect(task.format.language).toBe('en');
  expect(task.facts.modality).toBe('definite');
  expect(focusedIssues(task,"I'll pick up my book on Wednesday.")).toEqual([]);
  expect(focusedIssues(task,'I might pick up my book on Wednesday.')).not.toEqual([]);
  const zh=focusedTask('请换成中文。',task.turns.map(content=>({role:'user' as const,content})));
  expect(focusedIssues(zh,'我周三会过去取书。')).not.toContain('check definite');
});

it('checks one design for both controls and measurements without forcing a numbered format',()=>{
  const q='怎样设计公平实验比较两种纸巾？给出控制条件和测量方法。';
  const task=focusedTask(q,[]);
  expect(focusedIssues(task,'固定样品面积、水量、温度与浸泡时间。每种重复三次，称量前后质量差，计算均值。')).toEqual([]);
  expect(focusedIssues(task,'哪种都行。')).not.toEqual([]);
});

it('resolves original order even after a derived sort and asks on an unbound pointer',()=>{
  const scope={kind:'standard-pair' as const,labels:['PEP 604','PEP 570'] as [string,string],reversed:true};
  expect(resolveTurnEdit('依最初给的顺序，前者的版本只回数字。',scope))
    .toMatchObject({question:'交换两行，只给前者的Python 版本'});
  expect(resolveTurnEdit('那份的标题能再给我看下吗？',scope)).toMatchObject({kind:'ask'});
});

it('keeps pending attempts distinct and drops only one DNF',()=>{
  const first=resolveAo5('三阶五把 12、14、16、12、15 秒，按 Ao5 怎么算？',[],'zh')!;
  const ask=resolveAo5('把 12 改记为 DNF，再算平均。',[],'zh',first.scope)!;
  const choose=resolveAo5('选第四把，只给数字即可。',[],'zh',ask.scope)!;
  expect(choose.answer).toBe('15.00');
  expect(resolveAo5('开头那把也改为 DNF，新的 Ao5 只报结果。',[],'zh',choose.scope)?.answer).toBe('DNF');
});

it('treats a hypothetical weather example differently from a forecast',()=>{
  expect(route('解释因果关系，举个炎热天气、冷饮和游泳的例子。').focused).toBe(true);
  expect(route('查查明天南京的天气，看看适合游泳吗？').focused).toBe(false);
});

it('checks repeated measurements as part of an experimental design',()=>{
  const task=focusedTask('在教室里设计公平实验比较两种直尺画线的准确度。',[]);
  expect(focusedIssues(task,'相同纸张，用同一支笔画线，测量偏差。')).not.toEqual([]);
});

it('preserves the strength of a causal conclusion under a character limit',()=>{
  const task=focusedTask('十八个汉字内只写结论。',[{role:'user',content:'举例说明相关性与因果关系的区别。'}]);
  expect(task.format.chars).toBe(18);
  const answer=settleFocusedLayout(task,'两者同因天热，非互为因果。');
  expect(answer).toContain('不能认定');
  expect(focusedIssues(task,answer)).toEqual([]);
});

it('preserves a clock period on a language-preserving reschedule',()=>{
  const task=focusedTask('改成晚上九点，语气轻松。',[{role:'user',content:'写条英文短信，周三晚上八点来拿书。'}]);
  expect(task.facts.time).toBe('21:00');
  expect(focusedIssues(task,"I'll come by at 9 on Wednesday.")).toContain('retain time 21:00');
  expect(focusedIssues(task,"I'll come by at 9 PM on Wednesday.")).not.toContain('retain time 21:00');
});

it('normalizes a relative hour edit before applying the clock constraint',()=>{
  const task=focusedTask('晚两个小时再去。',[{role:'user',content:'写个英文消息，周四傍晚六点去拿书。'}]);
  expect(task.facts.time).toBe('20:00');
});

it('checks an explicit English pronoun against the main clause',()=>{
  const task=focusedTask('现在用 we 作主语，仍写成一个英文句子。',[{role:'user',content:'把假设翻成英语。'}]);
  expect(focusedIssues(task,'If we run, the distance grows.')).toContainEqual(expect.stringContaining('MAIN clause'));
});

it('keeps computed attempts in input order when a follow-up changes a time to DNF',()=>{
  const question='我这5把成绩是9.21、8.64、6.53、7.62、6.44秒，平均成绩是多少？';
  const first=route(question);
  expect(first.averages).toEqual([{inputs:['9.21','8.64','6.53','7.62','6.44'],trimmed:true}]);
  const next='如果这 5 把中的 9.21 秒为 DNF，平均成绩又是多少呢？';
  const revised=interpretAssistantTask({question:next,lang:'zh',timeZone:'Asia/Shanghai',
    history:[{role:'user',content:question},{role:'assistant',content:first.average!}]});
  expect(revised.averages).toEqual([{inputs:['DNF','8.64','6.53','7.62','6.44'],trimmed:true}]);
  expect(revised.average).toContain('7.60');
  expect(resolveAo5(next,[],'zh',first.round!.scope)?.scope.inputs).toEqual(revised.averages![0].inputs);
  expect(resolveAo5(next,[],'zh',{...first.round!.scope,inputs:['9.21','9.21','6.53','7.62','6.44']})?.clarificationOptions).toHaveLength(2);
  expect(route('三把成绩是8、9、10秒，求平均').averages).toEqual([{inputs:['8','9','10'],trimmed:false}]);
});

it('returns all attempts for explicitly sized training averages and rejects incomplete windows',()=>{
  const times='6.00,7.00,8.00,9.00,10.00,11.00,12.00,13.00,14.00,15.00,16.00,DNF';
  const task=route('Ao12: '+times);
  expect(task.averages).toEqual([{trimmed:true,inputs:times.split(',')}]);
  expect(task.average).toContain('11.50');
  expect(route('Ao12: '+times.slice(0,-4)).averages).toBeUndefined();
  expect(route('Mo3: 10.00,11.00,DNS').average).toContain('DNF');
});
