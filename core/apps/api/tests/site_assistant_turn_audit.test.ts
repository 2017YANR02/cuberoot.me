import {it,expect} from 'vitest';
import {observationsBefore} from '../src/utils/site_assistant_inference.js';
import {activePremises} from '../src/utils/site_assistant_turn_state.js';
import {checkTurn,decideTurn} from '../src/utils/site_assistant_decision.js';
import {deriveContract} from '../src/utils/site_assistant_contract.js';
import {renderExecution} from '../src/utils/site_assistant_execution_plan.js';
import {documentIssues} from '../src/utils/site_assistant_task_scope.js';
import {orderProjection,replayMeasures} from '../src/utils/site_assistant_measures.js';
import {timelineReview,versionedProjection} from '../src/utils/site_assistant_versions.js';
import {measuredBranch} from '../src/utils/site_assistant_response_plan.js';

it('updates observations without changing the other subject or rule',()=>{
  const turns=['只要有电，灯就亮。现在灯在亮，门没锁，能确定有电吗？','改成灯没亮，能确定吗？','再增加一条，设备启动也会让灯亮。设备启动了吗？'];
  expect(observationsBefore(turns)).toEqual(['灯没亮','门没锁']);
  expect(activePremises(turns)).toEqual(['只要有电，灯就亮','设备启动也会让灯亮']);
});
it('does not apply a question, hypothetical, or ambiguous revision as a fact',()=>{
  for(const edit of ['灯没亮吗？','如果灯没亮，能推断什么？','改成灯没亮吗？']){
    const facts=observationsBefore(['现在灯在亮，是否通电？',edit,'然后呢？']);
    expect(facts).toContain('现在灯在亮');
  }
});
it('can restore only a missing explicit display unit',()=>{
  const result=(q:string)=>renderExecution(decideTurn(deriveContract(q,[]),q),'{{15*3}}');
  expect(result('每包15元，3包多少元？')).toBe('45元');
  expect(result('每包15元，3包多少元？只给数字')).toBe('45');
  expect(result('每段15米，3段多少厘米？')).not.toBe('45厘米');
});
it('does not approve contradictory conclusions',()=>{
  expect(checkTurn(undefined,'同时发生可能吗？','可能。计算有误。答案：不可能。',[]).length).toBeGreaterThan(0);
  expect(checkTurn(undefined,'同时发生可能吗？','不可能。条件互斥。',[])).toEqual([]);
});
it('does not let an edit turn the afternoon into noon',()=>{
  const frame={source:'写公告，明天下午发货',changes:[],question:'缩成一句'};
  expect(documentIssues(frame,'明午发货')).not.toEqual([]);
  expect(documentIssues(frame,'明天下午发货')).toEqual([]);
});


function project(...requests:string[]){
  const question=requests.at(-1)!;
  const d=decideTurn(deriveContract(question,[]),question);
  return replayMeasures({...d,requests})?.value;
}
it('treats the display location as a projection independent of elapsed time',()=>{
  const root='乙地比甲地快3小时，甲地周六23:50，乙地几点星期几？';
  expect(project(root,'再过20分钟，报乙地钟点和星期。','再等50分钟，换成甲地时间和星期。')).toBe('甲地周日01:00');
});
it('preserves duration changes when binding a clock or zeroing one interval',()=>{
  const root='步行15分钟，候车10分钟，坐车50分钟，总共几分钟？';
  const edits=[root,'步行多2分钟，候车缩短3分钟，合计呢？','早上8:10出门，几点到？'];
  expect(project(...edits)).toBe('09:24');
  expect(project(...edits,'候车改为零，到达时间是几点？')).toBe('09:17');
  expect(project(root,'步行多2分钟，候车少12分钟，合计呢？')).toBeUndefined();
});
it('uses the initial calendar anchor independently of length',()=>{
  const root='从周一算第1天，连续工作7天最后星期几？';
  expect(project(root,'延后两天开始','增加到8天呢？')).toBe('周三');
  expect(project(root,'延后两天开始','增加到8天呢？','回到原来开始日')).toBe('周一');
});
it('distinguishes position from new order and can undo the last swap',()=>{
  const first='顺序为青、红、蓝。对调第1位和第2位，给完整次序。';
  const second='交换第一和第三，谁排第二？';
  expect(project(first,second)).toBe('青');
  expect(project(first,second,'撤销上一次交换，给完整顺序。')).toBe('红、青、蓝');
  expect(versionedProjection([first,'交换第三和第四，给完整顺序。'])).toBeUndefined();
});
it('keeps the real distance invariant on resize',()=>{
  const root='图上4厘米对应100米，图上12厘米是几米？';
  const resize='图纸缩小为一半，图上多长？';
  expect(project(root,resize)).toBe('6厘米');
  expect(project(root,resize,'新图上3厘米是多少米？')).toBe('150米');
  expect(project(root,resize,'原图3厘米是多少米？')).toBe('75米');
  expect(versionedProjection([root,'面积缩小为一半，图上多长？'])).toBeUndefined();
});

it('rolls back just the added edge and projects a particular rank or subject',()=>{
  const source='四位同学排队，林在竹前，竹在梅前，兰也在竹前。谁最后？';
  const edit='再加兰晚于林，写全顺序。';
  expect(orderProjection([source,edit])?.value).toBe('林、兰、竹、梅');
  expect(orderProjection([source,edit,'撤销最后一条条件，第三位是谁？'])?.value).toBe('第三是竹。');
  expect(orderProjection([source,edit,'撤掉新增的那条，竹的位置能确定吗？'])?.value).toBe('竹排在第三。');
  expect(orderProjection([source,'撤销最后一条条件，第三位是谁？'])).toBeUndefined();
});

it('reopens only dependent user-supplied arithmetic, without implicit external lookups',()=>{
  const source= '两袋糖每袋8元，两包饼每包9元，哪个贵？';
  const edit='饼每包降到6元，其余不变。';
  const target='按最新单价买3包能省多少元？';
  expect(measuredBranch([source,edit,target])).toEqual([source,edit,target]);
  for(const q of ['查一下最新消息','改用今天的汇率，多少元？','换个话题，几元？','按最新单价要查哪个网站？']){
    expect(measuredBranch([source,edit,q])).toBeUndefined();
  }
});

it('computes the complementary count on the same duplicate ledger',()=>{
  const turns=['表格共100行，其中10人各提交三次，其他人只提交一次，有几人？','其中2位实际交了四次，总数不变，重算人数。'];
  expect(project(...turns)).toBe('78人');
  expect(project(...turns,'每人保留一行，应删几行？')).toBe('22行');
  expect(versionedProjection([...turns,'到场几人？'])).toBeUndefined();
});

it('keeps the full clock and includes the gap when only the clock is requested',()=>{
  const root='培训08:40开始，上课20分钟，休息5分钟，再上课30分钟，几点结束？';
  const edit='第一节多上5分钟，第二节少上5分钟。';
  expect(project(root,edit,'把休息改为10分钟。')).toBe('09:40');
  expect(project(root,edit,'不算休息，上课几分钟？')).toBe('50分钟');
});
it('compares actual completions separately from proportions',()=>{
  const first='乙练8把成功6把，甲练10把成功7把，谁成功率高？';
  expect(project(first)).toContain('乙更高');
  expect(project(first,'改看成功次数，谁更多？')).toContain('甲多1次');
  expect(project(first,'乙再练两把全成功，改看成功次数。')).toContain('乙多1次');
});

it('verifies the shifted day and keeps both day offsets when comparing end times',()=>{
  const days=['从周日算第1天，连续签到15天最后是周几？','顺延两天开始','改为8天。'];
  expect(timelineReview(days,'周二')?.proposed).toEqual({第一天:'周二',连续天数:8});
  expect(timelineReview(days,'周日')).toBeUndefined();
  const shows=['讲座23:10开始，讲座65分钟，何时结束？','开始改到23:00','再加5分钟中场，会跨日吗？','比最初早还是晚几分钟？'];
  expect(project(...shows)).toBe('早5分钟');
  expect(timelineReview(shows,'早5分钟')).toBeDefined();
  expect(timelineReview(shows,'晚5分钟')).toBeUndefined();
});
it('uses one ledger for fixed reservations, slot count and display units',()=>{
  const list=['培训共计2小时，热身用时15分钟，放松15分钟，其余均分3段，每段几分钟？','热身改为10分钟，放松不变，每段多久？'];
  expect(project(...list,'改为均分四段，每段几分几秒？')).toBe('23分45秒');
  expect(project(...list,'每段几秒？')).toBe('1900秒');
  expect(versionedProjection([...list,'休息改为30分钟'])).toBeUndefined();
  expect(versionedProjection([...list,'热身改为2小时'])).toBeUndefined();
});
it('guards against contradictory amounts and dropped duration units',()=>{
  const check=(q:string,a:string)=>checkTurn(undefined,q,a,[]);
  expect(check('路程共多少米？','500米（路程：500＋20＝520米）')).not.toEqual([]);
  expect(check('路程共多少米？','520米（路程：500＋20＝520米）')).toEqual([]);
  expect(check('每段几分几秒？','23.75')).not.toEqual([]);
  expect(check('每段几分几秒？','23分45秒')).toEqual([]);
});
it('only binds a shortened reservation to a unique phase',()=>{
  const root='课程总共50分钟，课前热身10分钟，课后拉伸10分钟，剩余均分三段，每段几分钟？';
  expect(project(root,'热身改为7分钟，拉伸不变。')).toBe('11分钟');
  expect(versionedProjection([root.replace('拉伸','热身'),'热身改为7分钟。'])).toBeUndefined();
});
