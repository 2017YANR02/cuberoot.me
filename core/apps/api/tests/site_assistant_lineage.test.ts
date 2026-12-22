import {describe,it,expect} from 'vitest';
import {taskSource,factFrame} from '../src/utils/site_assistant_task_lineage.js';
import {measuredOrder} from '../src/utils/site_assistant_order_state.js';
import {resolveDialogue,projectReply} from '../src/utils/site_assistant_turn_authority.js';
import {revisionIssues} from '../src/utils/site_assistant_revision_state.js';

describe('scope of inferred evidence',()=>{
  const comparison=['换了花盆和光源，能归因于光照吗？','只改变光照，土壤应该相同吗？','两组分别放在不同高度，这样公平吗？'];
  it('binds a full experiment and rejects external or disconnected intervening turns',()=>{
    expect(taskSource(comparison)).toEqual(comparison);
    for(const next of ['重新开始','搜索网页比较两组','写首诗','帮我查最新天气']){
      expect(taskSource([comparison[0],next,comparison[2]])).toBeUndefined();
    }
    expect(factFrame(comparison)?.accept('其中一组高20厘米。')).toBe(false);
  });
  it('does not promote prior replies to new facts',()=>{
    const {authority}=resolveDialogue(comparison[2],comparison.slice(0,2).flatMap(content=>[
      {role:'user' as const,content},{role:'assistant' as const,content:'我猜温差为20度。'}]));
    expect(authority.execution()).toEqual(comparison);
  });
  it('keeps live evidence distinct from a reference to a user supplied revision',()=>{
    expect(resolveDialogue('查一下最新的交通信息',[]).contract.meaning.requiresEvidence).toBe(true);
    expect(resolveDialogue('按最新值，平均数是多少？',[{role:'user',content:'把第一个数改成32。'},{role:'assistant',content:'已修改。'}]).contract.meaning.requiresEvidence).toBe(false);
  });
  it('projects only ordinary numeric prose and leaves user literals alone',()=>{
    const raw='(6\\times8\\div3=16)';
    expect(projectReply(['算平均'],raw)).toBe('(6×8÷3=16)');
    expect(projectReply(['照抄原文'],raw)).toBe(raw);
  });
});

describe('field provenance',()=>{
  const rows=['写条通知，周五14点排练，场地待定。','推迟一刻钟，其他照旧。'];
  it('can update a clock without resolving a pending field or promising a future action',()=>{
    const frame=factFrame(rows);
    expect(frame?.accept('周五14:15排练，场地待定。')).toBe(true);
    for(const answer of ['周五14:00排练，场地待定。','周五14:15排练。','周五14:15排练，场地待定，会另行通知。'])
      expect(frame?.accept(answer)).toBe(false);
  });
  it('rejects stale uncertainty about the resolved field',()=>{
    expect(revisionIssues({source:'活动时间待定',changes:[],question:'定在12点。'},'12:00，时间待定。')).not.toEqual([]);
  });
});

describe('named metric projections',()=>{
  const rows=['原表：A42票、B12票、C19票，按票数从高到低，第二名是谁？','将展示的第二行加上40票，榜首是谁？','A减B','AB两行互换，结果是否改变？'];
  it('keeps row identity across projections and direction changes',()=>{
    expect(measuredOrder(rows.slice(0,1))?.answer).toContain('C');
    expect(measuredOrder(rows.slice(0,2))?.answer).toContain('B');
    expect(measuredOrder(rows)?.state).toMatchObject({values:{A:42,B:52,C:19},display:['B','A','C'],ranking:['B','A','C']});
    expect(measuredOrder(rows)?.answer).toContain('-10票');
    expect(measuredOrder([...rows,'反过来算'])?.answer).toContain('+10票');
  });
  it('resolves explicit rank against a sorted view',()=>{
    expect(measuredOrder([rows[0],'第二名加上40票，榜首是谁？'])?.state.values.C).toBe(59);
  });
  it('abstains on partial edits, ties and unit mismatches',()=>{
    for(const q of ['第二位减去5票，榜首是谁？','第八行加上10票，榜首是谁？','第二行加上30票，榜首是谁？','第二行减5次，榜首是谁？','A减B，顺便再解释一下']){
      expect(measuredOrder([rows[0],q])).toBeUndefined();
    }
  });
});

import {proportionalProjection} from '../src/utils/site_assistant_projections.js';
describe('rate calibration and later applications',()=>{
  const rows=['效率不变，打印300页用了15分钟，每分钟几页？','改用时改成20分钟','按第二轮的效率，打印120页要几分钟？','还按该效率，工作量减半后少用几分钟？'];
  it('does not replace the calibration quantity with an application',()=>{
    const current=[rows[0],'时间改为20分钟',...rows.slice(2)];
    expect(proportionalProjection(current)?.value).toBe('少用4分钟。');
    expect(proportionalProjection(current)?.state).toMatchObject({quantity:300,work:120,next:60,minutes:20});
    expect(proportionalProjection(current.map(q=>q.replace('第二','第一')))).toBeUndefined();
    expect(proportionalProjection(current.map(q=>q.replace('120页','120米')))).toBeUndefined();
    expect(proportionalProjection(rows)).toBeUndefined();
  });
});

it('distinguishes the only evidence in hand from an earlier hypothetical permission',()=>{
  const frame=factFrame(['报名可以听讲座，能证明昨天去过吗？','目前只有下周的预约，能证明吗？','现有材料能说明什么？']);
  expect(frame?.accept('昨天已获准入场，下周有预约。')).toBe(false);
  expect(frame?.accept('只能说明下周有预约，不能证明昨天实际出席。')).toBe(true);
});

it('requires both axes when a trial is stratified after comparing versions',()=>{
  const frame=factFrame(['两组测试新款比旧款轻，能认定新款更结实吗？','怎么设计测试，把干燥和潮湿分开？']);
  expect(frame?.accept('只比较干湿两种环境。')).toBe(false);
  expect(frame?.accept('新旧两款都在干燥和潮湿两种环境测试，分别比较。')).toBe(true);
});

import {capacityProjection} from '../src/utils/site_assistant_partition_budget.js';
import {unresolvedFields} from '../src/utils/site_assistant_revision_state.js';
import {exclusiveDeadline} from '../src/utils/site_assistant_continuity.js';
import {contradictsConclusion} from '../src/utils/site_assistant_operand_frame.js';
describe('independent constraints survive revisions',()=>{
  it('keeps unrelated fields open, even if another one was resolved',()=>{
    const rows=['时间待定，教室未定','时间确定为16点'];
    expect([...unresolvedFields(rows)]).toEqual(['教室']);
    expect(unresolvedFields([...rows,'教室敲定在一楼']).size).toBe(0);
  });
  it('applies a deadline shift before validating translated weekdays',()=>{
    expect(exclusiveDeadline(['请把周一之前翻成英文','截止时间顺延两天'])).toBe('Wednesday');
  });
  it('does not hold logical entailment to the literal-copy contract',()=>{
    const q='通知写着“超过十人才安排车辆”，已经十一人了，一定能安排吗？';
    expect(resolveDialogue(q,[]).decision?.closed).toBe(false);
  });
  it('recomputes whole units including boundary crossings',()=>{
    const rows=['共有32人，每组8人，最少几组？','又增加两人，组数要加吗？'];
    expect(capacityProjection(rows)?.state).toMatchObject({previous:4,total:34,groups:5,empty:6});
    expect(capacityProjection([...rows,'每组改成9人，最少几组？'])?.state.groups).toBe(4);
    expect(capacityProjection([...rows,'另一个问题'])).toBeUndefined();
  });
  it('checks that a binary conclusion agrees with the opening',()=>{
    expect(contradictsConclusion('一样。两边转动量不一致，所以两者结果不同。')).toBe(true);
    expect(contradictsConclusion('一样。写法不同，但两者结果相同。')).toBe(false);
  });
});

import {facePowers,pieceContrast} from '../src/utils/site_assistant_notation_reading.js';
import {relativeFinish} from '../src/utils/site_assistant_projections.js';
describe('revision invariants across evidence types',()=>{
  it('distinguishes a control variable from a new measurement',()=>{
    const experiment=['两组换了灯和土壤，能归因于灯吗？','只评估灯的作用，水量怎么处理？','只说一个消除影响的方法。'];
    expect(taskSource(experiment)).toEqual(experiment);
    expect(factFrame(experiment)?.accept('可以匹配或采用随机分组。')).toBe(false);
    expect(factFrame([...experiment,'搜索实验数据'])).toBeUndefined();
  });
  it('keeps rate, workload and output precision independent',()=>{
    const rows=['匀速处理120件用了8分钟，每分钟多少件？','件数不变，实际用了10分钟','按更正后的效率处理300件需要多久？','若本批件数减半，一共要多少分多少秒？'];
    expect(proportionalProjection(rows)?.value).toBe('一共要12分30秒。');
    expect(proportionalProjection([...rows.slice(0,-1),'若本批张数减半，一共要多少分多少秒？'])).toBeUndefined();
  });
  it('preserves the sign even when only one endpoint falls on the next day',()=>{
    const seq=['23:15开始练琴，练50分钟，几点结束？','开始时间提前18分钟','中途休息5分钟，之后补足练琴时长，几点结束？','和原定计划相差几分钟？'];
    expect(relativeFinish(seq)?.state).toMatchObject({change:-13});
    expect(relativeFinish([...seq.slice(0,2),'时间不变，换个问题',seq[3]])).toBeUndefined();
  });
  it('computes full turns without treating combinations as powers',()=>{
    expect(facePowers("只做四次 L'能回到操作前吗？" )).toMatch(/^能/);
    expect(facePowers('连续三次 B 能恢复到转动前的状态吗？')).toMatch(/^不能/);
    expect(facePowers("三次 LU 能回到操作前吗？")).toBeUndefined();
    expect(pieceContrast('三阶角块和中心块的位置和颜色有什么区别？')).toContain('三种颜色');
    expect(pieceContrast('四阶角块和中心块的位置和颜色有什么区别？')).toBeUndefined();
  });
  it('preserves changes to capacity across later demand updates',()=>{
    const rows=['一共50人，每车6人，至少几车？','每车改成八个人，最少几车？','有三人退出，最少车数和空位数各多少？'];
    expect(capacityProjection(rows)?.state).toMatchObject({total:47,size:8,groups:6,empty:1});
  });
});

it('does not upgrade predictive information into a cause of the predicted event',()=>{
  const frame=factFrame(['收到通知后出门就下雪，所以通知引起降雪，问题在哪？','看到预警，这种现象怎么解释？']);
  expect(frame?.accept('预警可能是出门与降雪的共同原因。')).toBe(false);
  expect(frame?.accept('预警不是共同原因，可能影响出门的选择。')).toBe(true);
});

it('validates polarity at the individual predicate, without re-planning a valid denial',()=>{
  for(const [rule,correct,wrong] of [['持票才可进场','必要','充分'],['持票就可进场','充分','必要']]){
    const frame=factFrame(['“'+rule+'”，能确定吗？']);
    expect(frame?.accept('这是'+correct+'条件，并不是'+wrong+'条件。')).toBe(true);
    expect(frame?.accept('不确定其他情况，但这是'+wrong+'条件。')).toBe(false);
  }
});

it('distinguishes a bare association from a mechanism added in a follow-up',()=>{
  const q='每次涨潮时都响铃，所以响铃导致涨潮，问题在哪？';
  expect(factFrame([q])?.accept('响铃是因为收到了预报。')).toBe(false);
  expect(factFrame([q,'如果铃声来自预警，怎么解释？'])?.accept('预警可能促使人响铃，不会造成涨潮。')).toBe(true);
});

import {supportedExplanation} from '../src/utils/site_assistant_task_lineage.js';
it('will only retain a complete supported explanation for a single request',()=>{
  const q='如果有预测，现象怎么解释？';
  const answer='根据预测调整行动，就可能让行动与结果相关。预测是共同原因。';
  expect(supportedExplanation(q,answer)).toContain('可能影响');
  expect(supportedExplanation(q+'并设计实验',answer)).toBeUndefined();
  expect(supportedExplanation(q,'预测是共同原因。')).toBeUndefined();
});

import {requestedScope} from '../src/utils/site_assistant_task_lineage.js';
it('selects one complete proposal, retaining every step and conditional fallback',()=>{
  const q='仅提供一种改进的方案。';
  expect(requestedScope(q,'按光照分层，在每层内比较，或将亮度作为协变量。')).toBe('按光照分层，在每层内比较。');
  for(const a of ['如果有记录，按位置分组，或用楼层标签。','先选择一种材质，然后逐批比较。']){
    expect(requestedScope(q,a)).toBe(a);
  }
  const open='按光照分层，在每层内比较，或将亮度作为协变量。';
  expect(requestedScope('提供几种方案',open)).toBe(open);
});
it('does not confuse an application with evidence of performance',()=>{
  const seq=['有预约能证明参加过吗？','只知道申请过，足够吗？'];
  expect(factFrame(seq)?.accept('不够，还需要获准或出席记录。')).toBe(false);
  expect(factFrame(seq)?.accept('不够，申请不能证明已参加。')).toBe(true);
});

import {displacement} from '../src/utils/site_assistant_projections.js';
it('replaces one signed leg without converting the result to absolute distance',()=>{
  const r=['先向东走9米，再向西走4米，位移和路程是多少？'];
  const edit='第二段改成向西走11米，位移方向和大小呢？';
  expect(displacement([...r,edit])?.value).toContain('向西，大小为2米');
  expect(displacement([...r,edit.replace('11','9')])?.value).toContain('没有方向');
  expect(displacement([...r,edit.replace('西','南')])).toBeUndefined();
});
