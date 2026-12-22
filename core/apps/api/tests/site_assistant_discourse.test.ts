import {populationTurn,populationAnswer} from '../src/utils/site_assistant_population.js';
import {it,expect} from 'vitest';
import {focusedConversation} from '../src/utils/site_assistant_focused.js';
import {focusedTask,focusedIssues} from '../src/utils/site_assistant_task.js';
import {resolveAo5} from '../src/utils/site_assistant_calculation.js';
import {translationLine} from '../src/utils/site_assistant_focused.js';
import {resolveTurnEdit} from '../src/utils/site_assistant_semantics.js';
import {researchScope} from '../src/utils/site_assistant_research.js';
import {lessonFrame,lessonIssues,lessonLayout,balancedOrders,steadyTravel,shiftPlan} from '../src/utils/site_assistant_discourse.js';
import {faceTurnMetric} from '../src/utils/site_assistant_study.js';
import {scalar} from '../src/utils/site_assistant_delivery.js';

const history=[
  {role:'user' as const,content:'写两条适合校刊的标语。'},
  {role:'assistant' as const,content:'一起读书\n一起思考'},
  {role:'user' as const,content:'你更喜欢后者吗？'},
  {role:'assistant' as const,content:'喜欢，因为它更有启发性。'}
];

it('recovers a referenced earlier list without importing unrelated replies',()=>{
  expect(focusedTask('第一条改成英文。',history).discourse?.priorExamples).toEqual([{turn:1,answer:history[1].content}]);
  expect(focusedTask('第一条改成英文。',history.slice(0,2)).discourse?.priorExamples).toBeUndefined();
  expect(focusedTask('写一封信。',history).discourse).toBeUndefined();
});

it('recognizes self contained tasks while letting lookups and site actions escape',()=>{
  expect(focusedConversation('初学者怎么理解比例？用生活比方。',[])).toBe(true);
  expect(focusedConversation('两项换个顺序。',history)).toBe(true);
  for(const q of ['查查最近的论文','打开训练页面','查询我的成绩','官网在哪','换成本站课程的例子'])
    expect(focusedConversation(q,history)).toBe(false);
});

it('keeps a verbatim constraint active until an explicit revocation',()=>{
  const prior=[{role:'user' as const,content:'写一条标语，原封不动保留“我在这里”，禁止出现“永远”。'}];
  expect(focusedIssues(focusedTask('换个口吻。',prior),'永远不走。').length).toBeGreaterThanOrEqual(2);
  expect(focusedIssues(focusedTask('取消限制“我在这里”。',prior),'共同努力。')).toEqual([]);
});


it('edits a display projection without losing order, selection or bare output',()=>{
  const prior={kind:'standard-pair' as const,labels:['RFC 7230','RFC 7231'] as [string,string]};
  const q='把这两行的顺序反一下，只展示标题。';
  const edit=resolveTurnEdit(q,prior);
  const result=researchScope([edit?.kind==='edit'?edit.question:q],prior);
  expect(result).toMatchObject({bare:true,field:'title',reversed:true});
  const reversed={...prior,labels:['RFC 7231','RFC 7230'] as [string,string],reversed:true};
  expect(researchScope(['按当前行序，第二条对应几号文档？'],reversed)?.selected).toBe(1);
  expect(researchScope(['另一份的链接'],{...reversed,selected:1})?.selected).toBe(0);
});

it('keeps motion duration separate from stop time and guards unrelated requests',()=>{
  const turns=['匀速每小时12公里，15分钟走几公里？','再走5分钟，共多少？','另外停车10分钟，求平均速度。'];
  expect(steadyTravel(turns)?.answer).toContain('8 公里/小时');
  expect(steadyTravel([...turns,'去掉停车，只报数字'])?.answer).toBe('12');
  expect(steadyTravel([...turns,'改成双人相向而行'])).toBeUndefined();
  expect(shiftPlan(['平均数和中位数怎么求？','每人都减4，两项各自减少多少？'])?.answer).toContain('都减少4');
});

it('rebuilds the solve order and restores a prior trimmed mean with its initial penalties',()=>{
  const original=resolveAo5('三阶五把是 8.11、9.00、7.00、9.22、10.00 秒，求Ao5，告诉我最快和最慢哪把不算。',[],'zh');
  expect(original?.answer).toContain('8.78');
  expect(original?.answer).toContain('第 3 把和第 5 把');
  const one=resolveAo5('第5把我记错了，是DNF，这个平均会变吗？',[],'zh',original?.scope);
  expect(one?.answer).toContain('不变');
  const two=resolveAo5('再把第3把也判成 DNF，结果呢？',[],'zh',one?.scope);
  expect(two?.answer).toContain('Ao5 = DNF');
  expect(resolveAo5('切回原来那组成绩，只报平均值，保留两位小数。',[],'zh',two?.scope)?.answer).toBe('8.78');
});

it('counts a single supported face algorithm and refuses partial parses',()=>{
  const turns=['QTM 怎么数，拿 R2 示范。',"算 U2 L' F 的步数",'把最后的 F 改成 F2'];
  expect(faceTurnMetric(turns)?.answer).toContain('2 + 1 + 2 = 5');
  expect(faceTurnMetric([...turns,'那 HTM 呢？只给数字'])?.answer).toBe('3');
  for(const q of ['QTM 怎么数 Rw U','QTM 怎么数 R2 M','算 QTM 和 HTM 的 U','QTM 怎么数 (R U)2'])
    expect(faceTurnMetric([q])).toBeUndefined();
});

it('separates question lines from their positions and refuses ambiguous selection',()=>{
  const q='只要那个问句的英文版。';
  const prior=(content:string)=>[{role:'assistant' as const,content}];
  expect(translationLine(q,prior('一同读书。\n记下灵感，一起讨论？'))).toBe('记下灵感，一起讨论？');
  expect(translationLine(q,prior('去读书？\n去哪？'))).toBeUndefined();
  expect(scalar('改为八人，数字即可。','4 人。')).toBe('4');
});

it('requires an independent reference for tempo feedback and leaves searches to the planner',()=>{
  const start='如何拍手练习节奏？';
  const task=lessonFrame([start,'怎么判断速度没变？'],[]);
  expect(task?.topic).toBe('tempo');
  expect(lessonIssues(task!,'跟我拍就好。')).not.toEqual([]);
  expect(lessonIssues(task!,'听节拍器，检查拍手是否一直与提示音重合。')).toEqual([]);
  for(const q of ['查一下最新论文','打开网站的节拍器','查询比赛成绩'])
    expect(lessonFrame([start,q],[])).toBeUndefined();
});

it('routes navigation and topic changes out of a lesson',()=>{
  for(const q of ['有十字最优解训练吗？','我想训练十字','如何练十字绣？'])
    expect(lessonFrame([q],[])).toBeUndefined();
  expect(lessonFrame(['三阶底面十字怎么练？','换个话题，如何调音？'],[])).toBeUndefined();
  expect(steadyTravel(['匀速每小时10公里，4.5分钟行几公里？'])).toBeUndefined();
  expect(shiftPlan(['求加权平均数和中位数','每个人都加1，两项多多少？'])).toBeUndefined();
});

it('binds both set labels and edits their intersection without changing group sizes',()=>{
  const group=populationTurn('社团35人，17人选择舞蹈，16人选择音乐，8人两项都选。两项都没选的有几人？');
  expect(group?.measure).toBe('neither');
  const overlap=populationTurn('现在只打听既选了音乐又选舞蹈的人数，数字即可。',group);
  expect(overlap?.measure).toBe('intersection');
  expect(populationTurn('既选了戏剧又选音乐的人数',group)).toBeUndefined();
  const updated=populationTurn('共同参加的人改成10，重算至少参加一项的有几人。',overlap);
  expect(updated?.measure).toBe('union');
  const final=populationTurn('最近这次变动后恰好参加一项的有多少人？',updated);
  expect(final && populationAnswer(final)).toBe('13 人。');
});

it('checks affordability with repeated prices, multiple options and unanswered quizzes',()=>{
  const task=focusedTask('举例解释机会成本，预算只有12元买文具，先别给答案。',[]);
  const conflicts=(s:string)=>focusedIssues(task,s).join(' ').includes('mutually exclusive');
  expect(conflicts('笔6元，尺6元，只能二选一吗？')).toBe(true);
  expect(conflicts('笔7元，尺5元，书11元，怎么选？')).toBe(true);
  expect(conflicts('笔10元，尺8元，买笔还剩2元，你选哪个？')).toBe(false);
  expect(conflicts('笔12元，尺12元，你选哪个？')).toBe(false);
});

it('restores two labelled rows without inventing content and checks the joint criterion',()=>{
  expect(lessonLayout('给我两行','小赵：先B后A；小李：先A后B')).toBe('小赵：先B后A\n小李：先A后B');
  expect(lessonLayout('两行','甲；乙')).toBe('甲；乙');
  const frame=lessonFrame(['三阶十字练法和验收标准是什么？'],[])!;
  expect(lessonIssues(frame,'底面中心同色，侧色为唯一标准。').length).toBeGreaterThan(0);
});

it('distinguishes experimental subjects from variants when changing order',()=>{
  const frame=lessonFrame(['比较两种读法怎么做才公平？','A由小明朗读，B由小吴朗读。','怎么平衡先后顺序？'],[])!;
  expect(frame.axes).toEqual({actors:['小明','小吴'],variants:['A','B'],action:'朗读'});
  expect(lessonIssues(frame,'小明先朗读A再朗读B，小吴先朗读B再朗读A。')).toEqual([]);
  expect(lessonIssues(frame,'小明先朗读A再朗读B，小吴也先朗读A再朗读B。')).not.toEqual([]);
  expect(lessonIssues(frame,'A先读小明再读小吴，B反过来。')).not.toEqual([]);
});

it('checks assumptions, fairness and certainty independently of a plausible example',()=>{
  const sample=lessonFrame(['只问学生会成员的抽样调查有什么问题？'],[])!;
  expect(lessonIssues(sample,'结果一定偏高。')).not.toEqual([]);
  const design=lessonFrame(['比较两种球谁投得远，怎么设计公平实验？'],[])!;
  expect(lessonIssues(design,'每种都投五次。')).not.toEqual([]);
  expect(lessonIssues(design,'同一人在同一投掷线用相同动作每种都投五次。')).toEqual([]);
  const task=focusedTask('解释周长与面积的区别。',[]);
  expect(focusedIssues(task,'周长和面积毫无关系。')).not.toEqual([]);
});

it('distinguishes material consistency from reuse and perimeter edges from cells',()=>{
  const frame=lessonFrame(['比较两架纸飞机哪架飞得远，怎么实验才公平？'],[])!;
  expect(lessonIssues(frame,'从同一起点使用同一张纸。')).not.toEqual([]);
  expect(lessonIssues(frame,'各用相同规格的新纸，从同一起点投。')).toEqual([]);
  const task=focusedTask('用纸讲清周长与面积。',[]);
  expect(focusedIssues(task,'数边缘格子比周长。')).not.toEqual([]);
  expect(focusedIssues(task,'周长数外露的单位边，面积数覆盖的全部方格。')).toEqual([]);
});

it('keeps the displayed crossover permutation on projection, never a guessed order',()=>{
  const q=['怎样比较两种操作才公平？','甲由姐姐测试，乙由哥哥测试。','两人都参与，怎么平衡先后影响？'];
  const f=lessonFrame(q,[])!;
  const plans=balancedOrders(f)!;
  expect(plans).toHaveLength(2);
  for(const plan of plans)expect(lessonIssues(f,plan)).toEqual([]);
  const next=[...q,'把刚才的安排改写为两行。'];
  expect(balancedOrders(lessonFrame(next,[])!)).toBeUndefined();
  const layout=lessonFrame(next,[{role:'assistant',content:plans[1]}])!;
  expect(balancedOrders(layout)).toEqual([plans[1].split('\n').slice(0,2).join('\n')]);
});
