import {it,expect} from 'vitest';
import {inquiryFrame,inferenceChecks,qualitativeExplanation,observationsBefore,samplingProjection} from '../src/utils/site_assistant_inference.js';
import {scopeProjection} from '../src/utils/site_assistant_inference.js';
import {activePremises,presentationEdit,existentialWitness} from '../src/utils/site_assistant_turn_state.js';
import {scheduleState} from '../src/utils/site_assistant_grounding.js';
import {assignmentClauses} from '../src/utils/site_assistant_capabilities.js';
import {comparisonGraph,taskFrame} from '../src/utils/site_assistant_task_frame.js';
import {quantityState} from '../src/utils/site_assistant_quantity_state.js';

it('rebinds the goal to a new experimental design and retains the observed stimulus',()=>{
  const turns=['向阳的薄片为什么更热？太阳照射会怎样？','如果关掉了灯光呢？','想验证材质和升温的关系，设计一个公平实验。'];
  const frame=inquiryFrame(turns)!;
  expect(frame.kind).toBe('comparison');
  expect(frame.updates).toEqual([]);
  expect(inferenceChecks(turns,'各组实验独立重复，在相同初温下加热同样长时间后比较平均温升。').join()).toContain('光照');
  expect(inquiryFrame([...turns,'仅举一个控制变量。'])?.kind).toBe('comparison');
});
it('uses the scope of a removed input in the first draft as well as the audit',()=>{
  const turns=['空气中为什么能听到铃声？','如果没有空气，声音一定无法传播吗？'];
  expect(inquiryFrame(turns)?.guide).toContain('仅撤去');
  expect(inferenceChecks(turns,'没有任何介质，所以无法传播。').join()).toContain('撤去');
  expect(inquiryFrame([turns[0],'如果没有任何介质呢？'])?.guide).not.toContain('仅撤去');
});
it('distinguishes a transfer path from completed equilibrium',()=>{
  const t=['容器里的气球为什么鼓起来？','如果有排气孔就一定不会鼓起吗？'];
  expect(inferenceChecks(t,'内外气压始终平衡。').join()).toContain('通气速度');
  expect(inferenceChecks(t,'排气可能会降低压差，但不能保证内外气压始终平衡。')).toEqual([]);
});
it('does not infer group sizes or sample people by transaction first',()=>{
  const q=['全市抽样调查按区分层，每区抽五人，各区入样概率一样吗？'];
  expect(inferenceChecks(q,'各区人数不同，所以不等。').join()).toContain('规模未知');
  expect(inferenceChecks(q,'不一定，取决于各区人数。')).toEqual([]);
  expect(inferenceChecks(['全市抽样调查能代表所有人吗？','怎样保证机会相等？'],'先抽取记录后去重，就能等概率。').join()).toContain('完整记录');
});

it('limits qualitative judgements to the affected physical quantity and light source',()=>{
  const root='黑色金属板在日照下比浅色金属板热是为什么？';
  expect(scopeProjection([root,'如果没有阳光，光凭颜色能确定哪块板温度高吗？'])).toContain('不能确定');
  expect(scopeProjection([root,'如果没有日照，光凭颜色能确定哪块更重吗？'])).toBeUndefined();
  expect(scopeProjection([root,'假设照明设备功率翻倍','如果没有阳光，光凭颜色能确定谁更热吗？'])).toBeUndefined();
});

it('retains the new boundary inside a question without assuming the proposed conclusion',()=>{
  const turns=['为什么同温的两种材料摸起来不一样？','两块材料依旧同温，但都比手热，手是吸热还是放热？','此时哪个摸着更热？'];
  expect(inquiryFrame(turns)?.updates.join()).toContain('比手热');
  expect(inquiryFrame(turns)?.updates.join()).not.toContain('还是');
  expect(inferenceChecks(turns,'导热快的材料会从皮肤带走热量。').join()).toContain('最新温度');
  expect(inferenceChecks(turns,'热量由两种材料流向手。')).toEqual([]);
});
it('separates intervention, controls and readout, deferring constrained designs',async()=>{
  const {controlledHeating}=await import('../src/utils/site_assistant_inference.js');
  const root='太阳照射下的金属片为什么温度升高？';
  const task='如何设计公平实验验证厚度对温升的影响？';
  const turns=[root,task];
  const answer=controlledHeating(turns)!;
  expect(answer).toContain('只改变厚度');
  expect(answer.split('保持')[1]).not.toContain('厚度');
  expect(answer).toContain('平均温升');
  expect(inferenceChecks(turns,answer)).toEqual([]);
  expect(controlledHeating([root,'只能用一张纸。',task])).toBeUndefined();
  expect(controlledHeating([root,task.replace('厚度','厚度和材质')])).toBeUndefined();
  expect(controlledHeating([task])).toBeUndefined();
});
it('classifies the unit of observation, not the probability vocabulary alone',async()=>{
  const {inquiryOf}=await import('../src/utils/site_assistant_inference.js');
  expect(inquiryOf('从发货流水中等概率挑选样本，能代表所有买家吗？')).toBe('coverage');
  expect(inquiryOf('把所有颜色等概率抽一遍')).not.toBe('coverage');
  expect(inquiryOf('保鲜盒外侧水滴从哪来？')).toBe('mechanism');
});
it('distinguishes orientation, alignment and unresolved permutation in a thread',async()=>{
  const {alignmentOnly}=await import('../src/utils/site_assistant_turn_state.js');
  const root='解释 PLL';
  expect(alignmentOnly([root,'顶层同色就一定复原吗？'])).toContain('不一定');
  const condition='只差顶层整体偏半圈';
  expect(alignmentOnly([root,condition,'刚才这种情况要再做 PLL 吗？'])).toContain('AUF');
  expect(alignmentOnly([root,condition,'换个情况，如果还有棱交换，需要再做 PLL 吗？'])).toBeUndefined();
});

it('distinguishes selection, participation and unknown bias direction on a changed frame',async()=>{
  const {samplingProjection}=await import('../src/utils/site_assistant_inference.js');
  const root='按订单随机抽取可以代表全体买家吗？';
  const turns=[root,'改从完整名册中随机抽样，有人拒答，估计偏高还是偏低？'];
  const response=samplingProjection(turns)!;
  expect(response).toContain('不能确定');
  expect(inferenceChecks(turns,response)).toEqual([]);
  expect(samplingProjection([...turns,'给出一种补救措施。'])).toContain('前提');
  const remedy=[...turns,'请说一个应对拒答的办法。'];
  const plan=samplingProjection(remedy)!;
  expect(plan).toContain('加权');
  expect(inferenceChecks(remedy,plan)).toEqual([]);
  expect(samplingProjection([...turns,'换成在街头采访，有人拒答，请给一种补救措施。'])).toBeUndefined();
  expect(samplingProjection([...turns,'改成全部回答，给出一种补救措施。'])).toBeUndefined();
  expect(samplingProjection([root,'已知拒答者评分更高，结果偏向哪边？'])).toBeUndefined();
  expect(samplingProjection([root,'一个组全部拒答，给一个补救办法。'])).toBeUndefined();
});
it('keeps a hypothetical counterexample separate from a factual assertion',()=>{
  const t=['只要断开开关灯就灭。灯灭了一定是断开开关了吗？'];
  expect(inferenceChecks(t,'不能反推，也可能是电源故障。')).toEqual([]);
  expect(inferenceChecks(t,'电源故障导致熄灭。').join()).toContain('反推');
});
it('does not turn missing information in a strict partial order into a cycle',async()=>{
  const {decideTurn,checkTurn}=await import('../src/utils/site_assistant_decision.js');
  const {deriveContract}=await import('../src/utils/site_assistant_contract.js');
  const history=[
    {role:'user',content:'甲比乙高，乙比丙高，谁最高？'},
    {role:'assistant',content:'甲'},
    {role:'user',content:'现在丙超过甲，另外两人没变。谁最高？'},
    {role:'assistant',content:'丙'},
  ] as const;
  const question='丁比乙高，能确定谁最高吗？';
  const d=decideTurn(deriveContract(question,[...history]),question);
  expect(d.ordering?.state.sources).toEqual(['丙','丁']);
  expect(checkTurn(d,question,'条件矛盾，构成循环。',[...history]).join()).toContain('无环');
  expect(checkTurn(d,question,d.ordering!.value,[...history])).toEqual([]);
});
it('uses the same requirement for the initial draft and a presentation edit',()=>{
  const root='把瓶口套上气球再加热，为什么气球会鼓起？';
  const change='假如加热时容器有通气孔，还能保证鼓起来吗？';
  const turns=[root,change];
  const plan=inquiryFrame(turns)!;
  expect(plan.projection).toContain('压差');
  expect(inferenceChecks(turns,plan.projection!)).toEqual([]);
  expect(inquiryFrame([...turns,'换个说法，用一句话解释。'])?.target).toBe(change);
  expect(inquiryFrame([root,change.replace('通气孔','单向通气孔')])?.projection).toBeUndefined();
});
it('checks every stratum for participation after the sampling design changes',()=>{
  const root='按部门分层抽样调查，能代表全体员工吗？';
  const frame=inquiryFrame([root,'一个部门全部拒访，能保证有代表性吗？']);
  expect(frame?.projection).toContain('无应答');
  expect(inquiryFrame([root,'一个部门全部拒访，如何改进代表性？'])?.projection).toBeUndefined();
  expect(inquiryFrame([root,'一个部门全部回复，能保证代表性吗？'])?.projection).toBeUndefined();
});

it('reverses heat flow without reusing the old sensory ranking',async()=>{
  const {contactComparison}=await import('../src/utils/site_assistant_inference.js');
  const root='同温的木板和钢板，摸起来为什么不一样？';
  const query='现在谁感觉更烫？';
  const hot=[root,'两者都比手热。',query];
  expect(contactComparison(hot)).toContain('钢板通常感觉更热');
  expect(inferenceChecks(hot,contactComparison(hot)!)).toEqual([]);
  expect(contactComparison([root,'两者都比手冷。','现在谁更凉？'])).toContain('从皮肤传给物体');
  expect(contactComparison([root,'两者都比手冷。',query])).toBeUndefined();
  expect(contactComparison([root,'其中一个比手热。',query])).toBeUndefined();
  expect(contactComparison([root,'两者都比手热，但表面有涂层。',query])).toBeUndefined();
});
it('does not let a later hedge excuse an unconditional prediction',async()=>{
  const {decideTurn,checkTurn}=await import('../src/utils/site_assistant_decision.js');
  const {deriveContract}=await import('../src/utils/site_assistant_contract.js');
  const {teachingDomain}=await import('../src/utils/site_assistant_grounding.js');
  const source='请解释“滴水穿石”这个成语。';
  expect(teachingDomain(source)).toBe('illustration');
  expect(teachingDomain('“滴水穿石”出自哪里，谁说的？')).not.toBe('illustration');
  const q='是否表示只要重复练习就一定成功？';
  const h=[{role:'user' as const,content:source}];
  const decision=decideTurn(deriveContract(q,h),q);
  expect(checkTurn(decision,q,'只要反复练习就会成功。时间可能不同。',h).join()).toContain('固定时间');
  expect(checkTurn(decision,q,'不一定。缺少反馈时，重复练习可能巩固错误。',h)).toEqual([]);
});

it('distinguishes a condensable component from the surrounding gas without rewriting quotes',()=>{
  const turns=['冷窗上为什么有水珠？','降低湿度会怎样？'];
  const answer=qualitativeExplanation(turns,'露点下降，空气更难在玻璃表面凝结。');
  expect(answer).toBe('露点下降，空气中的水蒸气更难在玻璃表面凝结。');
  expect(qualitativeExplanation(turns,answer)).toBe(answer);
  for(const unchanged of ['不是空气凝结，而是水汽凝结。','“空气会凝结”不够准确。','空气中的水汽会在玻璃上凝结。'])
    expect(qualitativeExplanation(turns,unchanged)).toBe(unchanged);
  expect(qualitativeExplanation(['什么是深冷分离？'],'空气开始冷凝。')).toBe('空气开始冷凝。');
});

it('isolates the asserted condition from the disputed conclusion across questions',async()=>{
  const {assertedPart}=await import('../src/utils/site_assistant_task_frame.js');
  expect(assertedPart('若样本翻倍，抽样框不变，偏差会减少吗？')).toBe('若样本翻倍，抽样框不变，');
  expect(assertedPart('有一组未回应。能否推断偏差更大？为什么？')).toBe('有一组未回应。');
  expect(assertedPart('是否能说影响增加了一倍？')).toBe('');
});


it('keeps independent rules when correcting a subject and retracts only the named rule',()=>{
  const turns=['所有获奖的人都能进馆。小何进馆了，可以反推吗？','改为小何没进馆呢？','再加一条，教练也都能进馆。没进馆能排除谁？'];
  expect(activePremises(turns)).toEqual(['所有获奖的人都能进馆','教练也都能进馆']);
  const undo=[...turns,'撤销教练那条，再判断。'];
  expect(activePremises(undo)).toEqual(['所有获奖的人都能进馆']);
  expect(observationsBefore(undo)).toEqual(['小何没进馆']);
  expect(activePremises([...turns,'撤回进馆那条'])).toBeUndefined();
});
it('keeps example references and folds date status changes without leaking old conditions',()=>{
  expect(presentationEdit('将上一个回答改成小朋友听得懂的话，还是只写一个。')).toBe(true);
  expect(presentationEdit('把上个回答换成另一个原因。')).toBe(false);
  const changes=['发公告，周一上午画展取消。','实际是推迟，新日期未定。'];
  expect(scheduleState(changes)?.original).toBe('周一上午');
  expect(scheduleState([...changes,'周四恢复。'])).toBeUndefined();
});
it('distinguishes changes to the sampling frame from changes to the allocation',()=>{
  const initial='各小区抽十户做调查，每户入样概率相等吗？';
  expect(samplingProjection([initial,'只在公园入口问同样多的人','如何改进抽样办法？'])).toContain('按户');
  expect(samplingProjection([initial,'按不同小区的人数分配名额','如何改进抽样办法？'])).toBeUndefined();
});


it('keeps assignments across a translation but clears superseded work',()=>{
  const t=['写个通知大家自备茶点','现在茶点由老师统一提供','换成英文发给大家'];
  expect(assignmentClauses(t)).toEqual([{actor:'老师',action:'提供茶点'}]);
  expect(assignmentClauses([...t,'取消分工，只要日期'])).toEqual([]);
});
it('selects the most recent substantive target and respects weights across projections',()=>{
  expect(taskFrame(['怎样烧水？','盖上盖子呢？','只用一句浅显的话解释最后这一点。']).target).toBe('盖上盖子呢？');
  expect(quantityState(['米和水按重量2比5配,水50克,需要米多少克','只报米的数字','总量改成140克，同时报两样'])?.value).toBe('米40克，水100克');
});
it('updates temporal ordering when a previously ambiguous participant is constrained',()=>{
  const t=['小强比小玉早，小玉比小琴早，谁到得最迟？','反过来问，谁最先到？','只补充小刚到得比小玉早。最先到的能唯一确定吗？'];
  expect(comparisonGraph(t)?.value).toContain('小刚');
  expect(comparisonGraph([...t,'再补充小刚比小强晚到，按到达顺序列全员。'])?.value).toBe('小强、小刚、小玉、小琴');
});
it('constructs distinct witnesses only for a weakened rule and matching observation',()=>{
  const facts=['所有学员都领取证书。','如果小林没领取证书，能排除什么？','修正前提，部分学员领取证书。'];
  const q='能举一个无法排除的例子吗？';
  expect(existentialWitness([...facts,q])).toContain('乙没领取证书');
  expect(existentialWitness([...facts.slice(0,2),q])).toBeUndefined();
  expect(existentialWitness([...facts,'若小林未提交材料，能否排除？',q])).toBeUndefined();
});

it('replaces the sampling frame instead of carrying across former response status',()=>{
  const base='只问发过评论的用户，能代表所有用户吗？';
  const q='改从所有订单中随机抽订单，每个人的机会一样吗？';
  expect(samplingProjection([base,q])).toContain('记录');
  expect(samplingProjection([base,q.replace('随机抽','按金额随机抽')])).toBeUndefined();
});
it('keeps the physical mechanism intact when simplifying an updated condition',()=>{
  const root='冰杯上结露，水从哪里来？';
  const target='室温和杯温不变，换到更潮湿的地方更容易起雾吗？';
  const s=inquiryFrame([root,target,'用小朋友听得懂的话说一遍。']);
  expect(s?.projection).toContain('水蒸气变多');
  expect(inquiryFrame([root,target,'换成英文。'])?.projection).toBeUndefined();
});
