import {studyIntent} from '../src/utils/site_assistant_study.js';
import {resolvedFocusedAnswer,focusedTask,focusedIssues} from '../src/utils/site_assistant_task.js';
import {researchScope} from '../src/utils/site_assistant_research.js';
import {assistantAnswerRequirements} from '../src/utils/site_assistant_answer_check.js';
import {expect,it,vi} from 'vitest';
import {answerSiteQuestion} from '../src/utils/site_assistant.js';
import {assistantAnswerContext,parseAssistantContext,type AssistantContext,type QueryScope} from '../src/utils/site_assistant_context.js';
import {interpretAssistantTask} from '../src/utils/site_assistant_routing.js';
import {resolveTurnEdit} from '../src/utils/site_assistant_semantics.js';

const ask=(q:string,prior?:AssistantContext)=>answerSiteQuestion(q,'zh',null,AbortSignal.timeout(3000),
  vi.fn(),[],undefined,undefined,'UTC',[],'auto',{},prior);
const resume=(a:Awaited<ReturnType<typeof ask>>)=>parseAssistantContext(JSON.parse(JSON.stringify(assistantAnswerContext(a)??null)));
const docs:QueryScope={kind:'standard-pair',labels:['PEP 498','PEP 557'],field:'title'};
const snapshot=(queryScope:QueryScope):AssistantContext=>({version:1,createdAt:new Date().toISOString(),
  expiresAt:new Date(Date.now()+60000).toISOString(),observations:[],sources:[],queryScope});
it('keeps ambiguous sample edits uncommitted and maps option ordinals to source positions',async()=>{
  const initial=await ask('数据：1、9、4、9，求总和和极差。');
  const pending=await ask('把9改成13，重算',resume(initial));
  expect(pending.clarificationOptions?.slice(0,2).map(x=>x.label)).toEqual(['第 2 个数','第 4 个数']);
  const prior=resume(pending);
  expect(prior?.queryScope).toMatchObject({values:[1,9,4,9],pending:{old:9,next:13}});
  for(const [q,values] of [['第二个',[1,9,4,13]],['第 2 个数',[1,13,4,9]]] as const){
    const result=await ask(q,prior);
    expect(result.answer).toContain('27');
    expect(resume(result)?.queryScope).toEqual({kind:'sample',original:[1,9,4,9],measures:['sum','range'],values});
  }
  expect(resume(await ask('第1个数',prior))?.queryScope).toEqual(prior?.queryScope);
  expect(resume(await ask('求总和',prior))?.queryScope).not.toHaveProperty('pending');
});
it('keeps the field and order when a document selection is deferred',async()=>{
  const result=await ask('只要它的作者',snapshot(docs));
  const prior=resume(result);
  expect(prior?.queryScope).toMatchObject({choosing:true,field:'authors',bare:true});
  for(const question of ['第二项','PEP 557']){
    const task=interpretAssistantTask({question,lang:'zh',timeZone:'UTC',history:[],priorContext:prior});
    expect(task.research).toMatchObject({selected:1,field:'authors',bare:true});
  }
});
it.each(['请别换第一篇的标题','第一项的作者和标题','第二名的版本','另一个的摘要','另一个，附上发布日期和链接','第二项，另外求和'])('leaves compound or unrelated inputs untouched: %s',q=>{
  expect(resolveTurnEdit(q,docs)).toBeUndefined();
});
it('uses a shared edit for term and document references while preserving rejection of missing fields',()=>{
  expect(resolveTurnEdit('没选中的那一条也按刚才的格式来',{kind:'term-pair',pair:['EP','CO'],form:'short',selected:'EP',reversed:true})).toMatchObject({question:'后者的缩写'});
  expect(resolveTurnEdit('剩下的那一份也按上次的格式来',{...docs,selected:1,bare:true})).toMatchObject({question:'只给前者的标题'});
});

it('does not promote a pending mutation from an archived topic',async()=>{
  const first=await ask('数据：3、4、3、2，求总和。');
  const pick=await ask('把3换成8',resume(first));
  const other=await ask('五把成绩为5、6、7、8、9，求Ao5',resume(pick));
  const context=resume(other);
  const prior=context?.topics?.find(t=>t.scope.kind==='sample')?.scope;
  expect(prior).toMatchObject({values:[3,4,3,2]});
  expect(prior).not.toHaveProperty('pending');
  expect(resolveTurnEdit('第二个',prior)).toBeUndefined();
  const answer=await ask('接着之前的那组数，求平均数。',context);
  expect(answer.answer).toContain('= 3');
});

it('preserves the requested numeric-only format through Ao5 confirmation',async()=>{
  const first=await ask('五把成绩为4、7、10、7、8，求Ao5');
  const pick=await ask('把7改为DNF，只给数字。',resume(first));
  const prior=resume(pick);
  expect(prior?.queryScope).toMatchObject({pending:{old:'7',next:'DNF',scalar:true}});
  const result=await ask('改的是第二把',prior);
  expect(result.answer).toBe('8.33');
  expect(resume(result)?.queryScope).toMatchObject({inputs:['4','DNF','10','7','8']});
});

it('rejects impossible document choices at the persistence boundary',()=>{
  expect(parseAssistantContext(snapshot({...docs,choosing:true,selected:0}))).toBeUndefined();
  expect(parseAssistantContext(snapshot({...docs,choosing:true,field:undefined}))).toBeUndefined();
});

it('expands shared document families without consuming years or mixing publishers',()=>{
  expect(researchScope(['查RFC 1122 与 1123 的标题'])?.docs.map(d=>d.label)).toEqual(['RFC 1122','RFC 1123']);
  expect(researchScope(['查PEP 10 和 2023 年的标题'])?.docs).toBeUndefined();
  expect(researchScope(['查PEP 10 和 RFC 20 的标题'])?.docs.map(d=>d.label)).toEqual(['PEP 10','RFC 20']);
});
it('retains factual commitments across style edits, with explicit reversal',()=>{
  const turns=['把明天可能来不了译成英文','改成确定会缺席'].map(content=>({role:'user' as const,content}));
  const task=focusedTask('语气礼貌一些',turns);
  expect(task.facts.modality).toBe('definite');
  expect(focusedIssues(task,'I might be absent tomorrow.')).toContainEqual(expect.stringMatching(/definite/));
  expect(focusedTask('换成也许会缺席',turns).facts.modality).toBe('tentative');
});
it('keeps a learning subject distinct from the output language',()=>{
  expect(focusedTask('推荐两个英语词汇活动',[]).format.language).not.toBe('en');
  expect(focusedTask('用英语写两个英语词汇活动',[]).format.language).toBe('en');
});
it('treats a metric as a format for a measurement without dropping independent tasks',()=>{
  expect(assistantAnswerRequirements('如何衡量进步？给一个指标。')).toEqual([]);
  expect(assistantAnswerRequirements('如何衡量进步？请给三个练习方法。')).toHaveLength(2);
});

it('keeps the original catalogue slots during variant switches without replaying text',()=>{
  const start=studyIntent('请给我站内两步 OLL 和两步 PLL 的链接',[])?.catalogue;
  expect(start).toMatchObject({pair:['OLL','PLL'],reduced:true});
  const first=studyIntent('第一项的常规版本链接',[],start)?.catalogue;
  expect(first).toMatchObject({selected:'OLL',reduced:false});
  const second=studyIntent('另一套也给常规版入口',[],first)?.catalogue;
  expect(second).toMatchObject({selected:'PLL',reduced:false});
  expect(studyIntent('两个都换回两步版',[],second)?.catalogue).toEqual(start);
  expect(studyIntent('想练单手，给两个入口',[],second)?.catalogue).toBeUndefined();
});
it('only deletes a complete, independent packing reminder from the latest draft',()=>{
  const edit=(content:string)=>resolvedFocusedAnswer(focusedTask('英文版去掉带笔的提醒，其他不变',[
    {role:'user',content:'写英文通知'},{role:'assistant',content},
  ]));
  expect(edit('Meet at noon. Please pack a pen.')).toBe('Meet at noon.');
  expect(edit('Meet at noon. Please pack a pen and an eraser.')).toBeUndefined();
  expect(edit('Bring a pen. Pack a pen.')).toBeUndefined();
});

it('requires the control and the comparison group, not just words related to them',()=>{
  const lesson=(seed:string,q:string)=>focusedTask(q,[{role:'user',content:seed}]);
  const slide=lesson('用纸张和橡皮做个公平的小实验','如何控制压力？');
  expect(focusedIssues(slide,'细线吊着砝码，让水平拉力相等。')).toContainEqual(expect.stringContaining('normal force'));
  const comparison=lesson('解释抽样偏差，用比赛举例','比较练半小时是否更容易获奖，要补看什么？');
  expect(focusedIssues(comparison,'补看练半小时未获奖的人。')).toContainEqual(expect.stringContaining('duration'));
});

it('checks trailing exact sentence counts only for the requested draft and distinguishes a subordinate pronoun',()=>{
  const seed='给同学介绍间隔复习，两句话。';
  expect(focusedIssues(focusedTask(seed,[]),'它能帮助记忆。')).toContainEqual(expect.stringContaining('exactly 2'));
  const follow=focusedTask('英语那句换成我们作主语。',[{role:'user',content:seed}]);
  expect(focusedIssues(follow,'The idea is that we review.')).toContainEqual(expect.stringContaining('MAIN clause'));
  expect(focusedIssues(follow,'We review regularly.').join(' ')).not.toMatch(/MAIN clause|exactly 2/);
  expect(focusedIssues(focusedTask('给孩子解释，每个例子最多两句话。',[]),'举一个例子。').join(' ')).not.toContain('exactly 2');
});

it('preserves a hypothetical when only changing the English subject',()=>{
  const task=focusedTask('改用我们作主语，意思别变。',[
    {role:'user',content:'翻译成英文。'},{role:'assistant',content:'If you run, you will arrive early.'},
  ]);
  expect(focusedIssues(task,'We arrived early.').join(' ')).toContain('hypothetical');
  expect(focusedIssues(task,'If we run, we will arrive early.').join(' ')).not.toMatch(/MAIN clause|hypothetical/);
});
