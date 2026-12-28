import {describe,expect,it} from 'vitest';
import {premiseRoles,premisePolicy} from '../src/utils/site_assistant_premise_roles.js';
import {milestoneConflict} from '../src/utils/site_assistant_semantic_roles.js';
import {outerFaceRelation,outerLayerProof} from '../src/utils/site_assistant_cube_evidence.js';
import {contradictsConclusion} from '../src/utils/site_assistant_operand_frame.js';

describe('premise provenance and scoped inference',()=>{
  it('separates edits, observations and probes without importing other drafts',()=>{
    const rows=['实际访谈了7位，能证明全校一致吗','把人数增加到50呢','你怎么看','列出目前已确认的事实'];
    expect(premiseRoles(rows)).toMatchObject({claims:['1'],trials:['2'],report:true});
    expect(premisePolicy([...rows,'翻译成德语'])).toBeUndefined();
    expect(premiseRoles([rows[0],'已经增加到30人，怎么判断'])).toMatchObject({claims:['1','2'],trials:[]});
  });
  it('validates each proposed source separately',()=>{
    const rows=['预计参加100人，能证明出席了吗'];
    expect(milestoneConflict(rows,'不一定，以录取名单或现场检录为准。')).toBe(true);
    expect(milestoneConflict(rows,'不能以录取名单为准。要核对签到。')).toBe(false);
    expect(milestoneConflict(rows,'出席应以现场核验的签到名单为准。')).toBe(false);
    expect(contradictsConclusion('不同。双方均有一半通过，两组比例一样。')).toBe(true);
    expect(contradictsConclusion('不同。分布不同，但两组比例一样。')).toBe(false);
  });
  it('checks the physical layer binding against the puzzle, including a retained subject',async()=>{
    for(const [a,b,opposite] of [['前','后',true],['左','右',true],['顶','前',false],['下','左',false]] as const){
      const rows=['普通三阶转'+a+'层会带动'+b+'层吗','再转'+b+'层，两步能交换吗'];
      const pair=outerFaceRelation(rows);
      expect(pair?.adjacent).toBe(!opposite);
      expect((await outerLayerProof(rows,pair!))?.state.commutes).toBe(opposite);
      expect(outerFaceRelation([...rows,'同样的操作给我一个公式链接'])).toBeUndefined();
    }
  });
});

import {inferenceEvents} from '../src/utils/site_assistant_premise_roles.js';
import {populationBounds} from '../src/utils/site_assistant_inference_basis.js';
import {resolveDialogue} from '../src/utils/site_assistant_turn_authority.js';

it('projects predicates separately, without mutating or widening the selected context',()=>{
  const rows=['只知道昨天登记，能证明今天参加吗','再看今天的现场情况呢'];
  const context={question:rows[1],prior:rows.slice(0,1),facts:['条件']};
  expect(inferenceEvents(context,rows)).toMatchObject({facts:context.facts,
    events:[[['输入','只知道昨天登记'],['旧问题','能证明今天参加吗']]],operation:expect.any(String)});
  expect(inferenceEvents(context,['其他内容',rows[1]])).toBe(context);
  expect(context.prior).toEqual([rows[0]]);
});

it('retains a supplied implication through subject changes without swallowing a lookup',()=>{
  const history=['只有参加过讲座的人才可以领训练券，小李听了讲座，能肯定领券了吗','小马领券了，能确定参加了吗']
    .flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'前一轮完成。'}]);
  const change='假设现在大家都能领，刚才推断还成立吗';
  expect(resolveDialogue(change,history).authority.rows()).toEqual([history[0].content,history[2].content,change]);
  expect(resolveDialogue('新问题，查我最近的训练记录',history).authority.rows()).toHaveLength(1);
});
it('respects cardinality bounds and refuses to invent a denominator',()=>{
  expect(populationBounds(['共有32人，17人选甲，21人选乙','人人至少选一项呢']).join('')).toContain('仅属第一组 11，仅属第二组 15');
  expect(populationBounds(['甲组有21人，乙组有17人，丙组有32人'])).toEqual([]);
  expect(contradictsConclusion('不一样。等一下，两者其实相同，都是四分之一。')).toBe(true);
});

import {unsupportedClaims} from '../src/utils/site_assistant_dialogue_frame.js';
import {comparisonScope,observationSpan} from '../src/utils/site_assistant_premise_roles.js';

it('binds a requested measure to both snapshots, preserving edits and the original constraint',()=>{
  for (const filter of ['只记复原时间','仅算正式样本','不含税款','排除试拍']){
    const rows=[filter+'，初值是27','把总数减3','切回最初范围，相差多少'];
    expect(comparisonScope(rows)?.filters).toEqual([{turn:1,filter}]);
    expect(comparisonScope([...rows,'分别按两个口径相差多少'])).toBeUndefined();
  }
});

it('keeps the premise but does not promote a conditional probe to evidence',()=>{
  const rows=['若收到上周的出席记录能证明本周出席吗','这次呢'];
  const context={question:rows[1],prior:[rows[0]]};
  expect(inferenceEvents(context,rows)).toMatchObject({
    events:[[['假设','若收到上周的出席记录'],['旧问题','能证明本周出席吗']]]});
  expect(observationSpan(rows[0])).toMatchObject({observed:'上周',target:'本周'});
  expect(unsupportedClaims(rows,'不能。它只能说明上周出席，不能证明本周出席。').length).toBeGreaterThan(0);
  expect(unsupportedClaims([rows[0]],'不能。它只能说明上周出席，不能证明本周出席。')).toEqual([]);
  expect(unsupportedClaims([rows[0]],'不能。它只能说明上周故意迟到，不能证明本周出席。').length).toBeGreaterThan(0);
  expect(observationSpan('收到本月报告证明本月成功了吗')).toBeUndefined();
  expect(observationSpan('只收到上月记录能证明今年出席吗')).toBeUndefined();
  expect(observationSpan('收到上周预告能证明这周出席吗')).toBeUndefined();
});
