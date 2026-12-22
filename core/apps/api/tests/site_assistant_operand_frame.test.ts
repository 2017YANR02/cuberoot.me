import {describe,expect,it,vi} from 'vitest';
import {clockConflict,readConstraints,contradictsConclusion,plainFractions} from '../src/utils/site_assistant_operand_frame.js';
import {draftProjection} from '../src/utils/site_assistant_response_frame.js';
import {userClauses} from '../src/utils/site_assistant_semantic_thread.js';
import {executeBranch,localImplication} from '../src/utils/site_assistant_branch_execution.js';
import {resolveDialogue} from '../src/utils/site_assistant_turn_authority.js';
import {checkTurn} from '../src/utils/site_assistant_decision.js';
import {planeMeasurement} from '../src/utils/site_assistant_dimension_projection.js';
import {conditionEdit} from '../src/utils/site_assistant_condition_edit.js';
import {assistantAnswerRequirements} from '../src/utils/site_assistant_answer_check.js';
import {facePowers,viewConflict} from '../src/utils/site_assistant_notation_reading.js';
import {allocationProjection,partitionBudget} from '../src/utils/site_assistant_partition_budget.js';
import {divergentResult as headlineConflict} from '../src/utils/site_assistant_turn_control.js';

describe('cross-reader operand contract',()=>{
  it('binds a published draft only when the question selects it',()=>{
    const question='这句翻成英文，直接给译文。';
    const history=[{role:'user' as const,content:'用一句话提醒他查询余量。'},
      {role:'assistant' as const,content:'网页上周显示余下 17 份，请今天核实。'}];
    const material=draftProjection(question,history)!;
    const d=resolveDialogue(question,history);
    const valid='The site showed 17 left last week. Please check today.';
    const inspect=(text:string,source=material.context)=>checkTurn(d.decision,question,text,history,source).join('');
    expect(material.accept(valid)).toBe(true);
    expect(inspect(valid)).not.toContain('原文的数字');
    expect(inspect(valid.replace('17','18'))).toContain('原文的数字');
    expect(inspect(valid,{...material.context,source:'17'})).toContain('原文的数字');
    expect(draftProjection('再增加17个以后还剩多少？',history)).toBeUndefined();
  });
  it('does not confuse a scale factor with a request for confirmation',()=>{
    expect(userClauses('4毫米代表6公里，是否代表地图可靠？').map(c=>c.role)).toEqual(['given','check']);
    expect(userClauses('可否把重量订正为8克？')[0].role).toBe('check');
    expect(userClauses('重量订正为8克。')[0].role).toBe('amend');
  });
  it('preserves identities after projections and measures the updated distribution',async()=>{
    for(const time of [5.1,9.4,13.8]){
      const rows=['记录从上到下是青8.2秒、白6秒、蓝12秒。谁最快？','原表第二行是谁？',
        '把他的时间订正为'+time+'秒，新榜第二快的是谁？','现在最快跟最慢差几秒？'];
      const span=Math.round((Math.max(time,12)-Math.min(time,8.2))*10)/10;
      expect(await executeBranch(rows,undefined)).toEqual(span+'秒');
      const reader=vi.fn(async()=> 'OK');
      expect(await executeBranch(rows,reader,true)).toEqual(span+'秒');
      expect(reader).toHaveBeenCalledOnce();
    }
  });
  it('rejects contradictory clock equations without evaluating quoted code or assumptions',()=>{
    for(const input of ['23:55 + 40分钟 = 次日00:25','01:43−13分钟=次日01:30'])
      expect(clockConflict(input)).toBe(true);
    for(const input of ['23:55 + 40分钟 = 次日00:35','01:43−13分钟=当天01:30','“01:43−13分钟=次日01:30”','2:19+35秒=2:54'])
      expect(clockConflict(input)).toBe(false);
    expect(readConstraints(['七点开始','过一刻钟几点？'])).toContain('15分钟');
    expect(readConstraints(['写一个通知','一刻钟后结束'])).toBe('');
  });
});


describe('projection consistency across turns',()=>{
  it('separates filtering from the requested output',()=>{
    const scope={kind:'practice-target' as const,limit:1200,width:1,metric:'windows' as const,
      times:[1199,1200,null,1190],inclusive:false};
    expect(conditionEdit('含边界，列出原始把号。',scope)).toMatchObject({next:{inclusive:true,metric:'starts'}});
    expect(conditionEdit('含边界，列出原始把号。',{...scope,width:4})).toBeUndefined();
    expect(assistantAnswerRequirements('Count the blue pieces. Return only the updated value.').length).toBeLessThan(2);
  });
  it('separates dimensions, units and read-only projections',()=>{
    const cut=['一块长方形木板长2米、宽40厘米，面积多少平方米？',
      '切掉长35厘米、宽不变的一条，剩下的面积呢？','求周长几米？','用厘米表示，只写数字。'];
    expect(planeMeasurement(cut)?.value).toBe('410');
    for(const cm of [16,25,42]){
      const rows=['一张矩形纸张长1.5米，宽50厘米，求面积多少平方米？',
        '长减少'+cm+'厘米，求周长多少厘米？','换算为毫米，只给数字。'];
      const view=planeMeasurement(rows);
      expect(view?.value).toBe(String((200-cm)*20));
      expect(view?.state.current).toEqual([1500-cm*10,500]);
      expect(planeMeasurement([...rows,'用平方米表示'])).toBeUndefined();
    }
  });
  it('recognizes a request to operationalize a measurement across the evidence boundary',()=>{
    const history=[{role:'user' as const,content:'一次成绩好能证明已经稳定了吗？'},
      {role:'assistant' as const,content:'一次不够。'}];
    expect(resolveDialogue('给我一个检验办法，也要考虑DNF。',history).authority.rows()).toHaveLength(2);
    expect(resolveDialogue('另一个话题，软件检验办法有哪些？',history).authority.rows()).toHaveLength(1);
    expect(draftProjection('把上一轮的回答概括成一句话。',history)?.context.source).toBe('一次不够。');
  });
  it('checks the predicate and retains math without allowing object payloads',()=>{
    expect(contradictsConclusion('无法判断他是不是会员。因此能确定他是会员。')).toBe(true);
    expect(contradictsConclusion('无法判断他是不是会员。不能确定他是会员。')).toBe(false);
    expect(plainFractions(String.raw`\frac{3}{7}\times\frac{2}{6}`)).toBe('(3/7)×(2/6)');
    expect(plainFractions(String.raw`\frac{7}{0}`)).toContain('{');
    for(const face of 'RLUDFB'){
      expect(facePowers(face+"2 与 "+face+"2' 的最终效果相同吗，为什么？")).toContain('相同');
      expect(facePowers(face+" 与 "+face+"' 的效果一样吗？")).toContain('不同');
    }
  });
});


describe('resource roles in replay',()=>{
  it('preserves remainders in both directions',()=>{
    for(let items=1;items<=50;items++)for(let groups=1;groups<=8;groups++){
      const out=partitionBudget({lots:1,perLot:items,reserved:0,groups,gap:0})!;
      expect(out.share*groups+out.remainder).toBe(items);
      expect(out.remainder).toBeLessThan(groups);
    }
  });
  it('reserves a gap only between adjacent groups',()=>{
    const rows=['一共70分钟，开场占用10分钟，剩余多久？','分成四段，段间休息2分钟，均分后每段多久？'];
    expect(allocationProjection(rows)?.value).toBe('13分30秒');
    rows.push('间隔改为1分钟，均分后每段多久？','实际用时合计？');
    expect(allocationProjection(rows)?.value).toBe('57分钟');
    expect(allocationProjection([...rows,'每段后另休息1分钟'])?.value).toBeUndefined();
  });
  it('keeps stock, lots and grouping independent',()=>{
    const rows=['每袋装12支，共有七袋，送出15支，还剩几支？','每袋改为14支','剩下的平分给6组，每组最多几支？'];
    expect(allocationProjection(rows)?.value).toBe('每组13支，剩5支。');
    expect(allocationProjection([...rows,'组数改为两组再报同样内容'])?.value).toBe('每组41支，剩1支。');
    expect(allocationProjection([...rows,'讲讲原因'])).toBeUndefined();
    expect(allocationProjection(['每袋装12支，共有七袋，送出15盒，还剩几支？'])).toBeUndefined();
  });
  it('keeps user-defined premises local but routes official questions externally',()=>{
    const p='按“凡到会者皆登记”，登记能证明到会吗？';
    expect(localImplication([p,'按新规则，已知没有登记，结论如何？'])).toBe(true);
    expect(localImplication([p,'按官方规则，已知没有登记，结论如何？'])).toBe(false);
  });
});

it('retains the measured cohort while changing statistical views',()=>{
  const source='两位参赛者的单次同为10秒，能推断平均相同吗？';
  const edit='若两人的平均也相等，能比较离散程度吗？';
  const history=[source,edit].flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'不能。'}]);
  expect(resolveDialogue('比较波动还要什么数据？',history).authority.rows()).toContain(source);
  expect(resolveDialogue('改问另一种材料的稳定性。',history).authority.rows()).not.toContain(source);
});

it('keeps provided data through a new statistic without treating a lookup as a dataset',()=>{
  const source='训练成绩为14、16、12秒，求算术平均。';
  const history=[source,'再加上一把18秒，重算平均。'].flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'已计算。'}]);
  expect(resolveDialogue('基于这些数再求中位数。',history).authority.rows()).toContain(source);
  expect(resolveDialogue(source+'还要查我的官方排名。',[]).contract.meaning.requiresEvidence).toBe(true);
  expect(resolveDialogue('两名选手单次相同，能确定他们的平均一样吗？',[]).contract.meaning.requiresEvidence).toBe(false);
  expect(resolveDialogue('两名选手单次相同，能确定他们的排名一样吗？',[]).contract.meaning.requiresEvidence).toBe(true);
});

it('validates integer quotient and remainder together',()=>{
  const q='79颗糖每袋12颗，能装满几袋，剩多少颗？';
  const d=resolveDialogue(q,[]).decision!;
  const inspect=(text:string)=>checkTurn(d,q,text,[]).join('');
  expect(inspect('79÷12=6余7。')).not.toContain('等式错误');
  expect(inspect('79÷12=6余8。')).toContain('商或余数');
  expect(inspect('79÷12=5余19。')).toContain('商或余数');
  expect(inspect('79÷12=6。')).toContain('等式各段的值不相同');
  expect(plainFractions(String.raw`概率为\frac34。`)).toBe('概率为(3/4)。');
});


it('verifies directions against observer side rather than face labels alone',()=>{
  expect(viewConflict('从下侧看，U 看起来是顺时针。')).toBe(true);
  expect(viewConflict("从左面看，R' 是顺时针。")).toBe(false);
  expect(viewConflict('从后面看，F 看起来是逆时针。')).toBe(false);
  expect(viewConflict('从左面看，U 是顺时针。')).toBe(false);
  expect(viewConflict('按“盯着右面看”的假设，L 看起来是顺时针转。')).toBe(true);
});
it('checks a residual claim only against a verified balance in the same units',()=>{
  expect(headlineConflict('余10本。计算：44−23=21本。')).toBe(true);
  expect(headlineConflict('余10本。计算：44−23=21元。')).toBe(false);
});

it('summarizes the published method without diagnosing a new case',()=>{
  const source={role:'assistant' as const,content:'先记下原值，再比对修改后的记录。'};
  const draft=draftProjection('将上一轮的验证方法浓缩为一句话。',[source])!;
  expect(draft.context.source).toBe(source.content);
  expect(draft.accept('记下原值后比对新记录。')).toBe(true);
  expect(draft.accept('记下原值。本轮已完成。')).toBe(false);
  expect(draftProjection('将上一轮的验证方法改成另一种。',[source])).toBeUndefined();
});

it('keeps the original intervention through a control request and an additional observation',()=>{
  const root='换了纸张又调整墨水，颜色更鲜艳，能归功于纸张吗？';
  const history=[root,'如果只比较纸张，墨水要如何控制？'].flatMap(content=>[
    {role:'user' as const,content},{role:'assistant' as const,content:'保持墨水相同。'}]);
  expect(resolveDialogue('两组还分别用不同打印机，有什么问题？',history).authority.rows()).toContain(root);
  expect(resolveDialogue('换个话题，打印机是什么？',history).authority.rows()).not.toContain(root);
});
