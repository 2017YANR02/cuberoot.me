import {groundedTask,publishedSequenceProof} from '../src/utils/site_assistant_grounded_task.js';
import {combinedInputs,formulaConversationRequest} from '../src/utils/site_assistant_moves.js';
import {sameFaceProof,turnMeasure,rotationMap,cubeSurface,geometryEvidence,surfaceProof} from '../src/utils/site_assistant_cube_evidence.js';
import {premiseScope} from '../src/utils/site_assistant_premise_scope.js';
import {outcomeRateProof,measurementProof} from '../src/utils/site_assistant_measurement_proof.js';
import {cubeFacts,mechanicalProof} from '../src/utils/site_assistant_cube_facts.js';
import {libraryProjection} from '../src/utils/site_assistant_navigation.js';
import { describe, it, expect } from 'vitest';
import { completedTransition,taskJournal } from '../src/utils/site_assistant_semantic_state.js';
import { currentPublication } from '../src/utils/site_assistant_transition.js';
import { resolveDialogue } from '../src/utils/site_assistant_turn_authority.js';
import { shiftedWeekday } from '../src/utils/site_assistant_turn_brief.js';
import { renderExecution } from '../src/utils/site_assistant_execution_plan.js';
import { referencedPremises } from '../src/utils/site_assistant_semantic_thread.js';
import { semanticPolicy } from '../src/utils/site_assistant_semantic_plan.js';
import { understandTurn } from '../src/utils/site_assistant_contract.js';

const pair=(q:string,a:string)=>[{role:'user' as const,content:q},{role:'assistant' as const,content:a}];
const policy=(q:string)=>semanticPolicy({intent:'unknown',level:'fallback',basis:'fallback'},understandTurn(q));
describe('transitions shared across executors',()=>{
  const a='有46件产品，卖出14件，余多少';
  const b='再卖出6件呢';
  const c='如果最初有55件，其余保持不变，现有多少';
  const history=[...pair(a,'32件'),...pair(b,'26件')];
  it('keeps operations after a change of base value and resumes a validated execution',()=>{
    const rows=resolveDialogue(c,history).authority.rows();
    expect(rows).toEqual([a,b,c]);
    const checkpoint=completedTransition(history,rows,policy(c));
    expect(checkpoint).toHaveLength(3);
    const q='减去两件后呢';
    expect(taskJournal([...history,...pair(c,'35件')],q,[...rows,q],policy(q),checkpoint)?.resumed).toBe(true);
    expect(completedTransition(history,[a,c],policy(c))).toBeUndefined();
    expect(completedTransition(history,[a,b,c],{...policy(c),owner:'grounded'})).toBeUndefined();
    expect(completedTransition(history,[a,b,c],{...policy(c),reset:true})).toBeUndefined();
  });
  it('keeps both endpoints unless navigating to an earlier version',()=>{
    expect(policy('距离起初相差多少').anchor).toBe('current');
    expect(policy('回到最初那一版').anchor).toBe('original');
  });
  it('follows an earlier premise across a read only turn without crossing resets',()=>{
    const rows=['参加了调研的人都满意，能否代表总体','如何改进抽样','假设调研了12人，全组50人','已有满意人数在50人中占几成'];
    expect(referencedPremises(rows,rows.slice(-2))).toEqual(rows);
    expect(referencedPremises(rows,rows.slice(-2).reverse())).toBeUndefined();
    expect(referencedPremises([rows[0],'查询官方网站',...rows.slice(2)],rows.slice(-2))).toBeUndefined();
    expect(referencedPremises([...rows.slice(0,-1),'已有满意人数在60人中占几成'],[rows[2],'已有满意人数在60人中占几成'])).toBeUndefined();
  });
  it('binds only a safe and aligned draft, never an older version or unrelated reply',()=>{
    const rows=['发一份开会通知','改成线上会议','改为英文'];
    const h=[...pair(rows[0],'明天开会'),...pair(rows[1],'明天在线上开会')];
    expect(currentPublication(rows,h)).toBe('明天在线上开会');
    expect(currentPublication([rows[0],rows[2]],h)).toBeUndefined();
    expect(currentPublication([...rows.slice(0,-1),'恢复原稿'],h)).toBeUndefined();
    expect(currentPublication(rows,[...h.slice(0,-1),{role:'assistant',content:'https://example.org'}])).toBeUndefined();
  });
  it('computes relative dates consistently across week boundaries',()=>{
    expect(shiftedWeekday(['周六发出','往后移三天','调早一天'])?.en).toBe('Monday');
    expect(shiftedWeekday(['周日','挪晚15天'])?.en).toBe('Monday');
    expect(shiftedWeekday(['周二','不要推迟两天'])).toBeUndefined();
  });
  it('derives a repeated scalar from a checked expression, without removing a second field',()=>{
    const turn={requests:['原来9升，取出500毫升，还剩多少毫升'],signed:false};
    const run=(value:string)=>renderExecution(turn,value);
    expect(run('{{9*1000-500}}毫升，即7300毫升。')).toBe('8500毫升');
    expect(run('{{8*1000-500}}毫升，即7500毫升')).toBeUndefined();
    expect(run('{{9*1000-500}}毫升，即7.3升')).toBeUndefined();
  });
});

import { unresolvedFields } from '../src/utils/site_assistant_revision_state.js';
import { inconsistentExtremum } from '../src/utils/site_assistant_operand_frame.js';
import { clarifiedBlindPractice } from '../src/utils/site_assistant_clarified_practice.js';

describe('independent delivery checks',()=>{
  it('resolves only the named attribute and only after an assertion',()=>{
    const root='编号待定，批号还没定';
    expect([...unresolvedFields([root,'批号现在定了是514'])]).toEqual(['编号']);
    expect(unresolvedFields([root,"是否把编号定为60？"]).size).toBe(2);
  });
  it('requires the requested conversion, not a guessed factor or another dimension',()=>{
    const run=(s:string)=>renderExecution({requests:['原来6千克，拿走350克','剩下多少克'],signed:false},s);
    expect(run('{{6000-350}}克')).toEqual('5650克');
    expect(run('{{60000-350}}克')).toBeUndefined();
  });
  it('checks named extrema independently while respecting ties and dimensions',()=>{
    expect(inconsistentExtremum('云用时最短：星 16 秒、云 19 秒。')).toBe(true);
    expect(inconsistentExtremum('云得分最高：星3分，云2分。')).toBe(true);
    expect(inconsistentExtremum('云用时最短：星19秒，云19秒。')).toBe(false);
    expect(inconsistentExtremum('云用时最短：星2分钟，云19秒。')).toBe(false);
    expect(inconsistentExtremum('云最快：星1米、云3米。')).toBe(false);
  });
  it('does not substitute a definition for a diagnostic task',()=>{
    expect(clarifiedBlindPractice('三盲如何排查记忆与执行错误',[])).toBeUndefined();
    expect(clarifiedBlindPractice('三盲的记忆和执行分别指什么',[])).toBeDefined();
  });
});

import { projectRecords,recordProjection,type RecordAction } from '../src/utils/site_assistant_relation.js';
import { executionRead } from '../src/utils/site_assistant_bound_turn.js';

describe('immutable record projections',()=>{
  it.each(['asc','desc'] as const)('separates %s competition rank, stable row and original index',direction=>{
    const acts:RecordAction[]=[{kind:'sort',direction}];
    for(const [i,value] of [9,7,7,8,9].entries())acts.push({kind:'append',key:String(i),value});
    const initial=projectRecords(acts)!;
    expect(initial.rows.map(r=>r.rank)).toEqual([1,1,3,4,4]);
    expect(initial.rows.map(r=>r.position)).toEqual([1,2,3,4,5]);
    expect(initial.rows.map(r=>r.id)).toEqual(direction==='asc'?[2,3,4,1,5]:[1,5,4,2,3]);
    expect(projectRecords([...acts,{kind:'assign',key:'1',value:6}])?.records[1].value).toBe(6);
    expect(initial.records[1].value).toBe(7);
    expect(projectRecords([...acts,{kind:'assign',key:'missing',value:6}])).toBeUndefined();
  });
  it('keeps duplicates for later edits and counts after a distinct view',()=>{
    const rows=['编号为AB、CD、EF、CD、AB，按末次出现顺序去重','在列表末尾追加EF，保留首次','当前列表中EF出现多少次'];
    expect(recordProjection(rows.slice(0,1))?.answer).toBe('EF、CD、AB');
    expect(recordProjection(rows.slice(0,2))?.answer).toBe('AB、CD、EF');
    expect(recordProjection(rows)?.answer).toBe('2');
    expect(recordProjection([rows[0],'把不在清单的去掉',rows[2]])).toBeUndefined();
  });
  it('shares the proof with the router without intercepting compound or external tasks',()=>{
    const q='耗时：A2.8秒、B2.4秒、C2.4秒，按竞赛排名';
    expect(executionRead([],q,[q])?.proof?.answer).toEqual('第1名 B，第1名 C，第3名 A');
    expect(recordProjection([q,'按官方规则重新排名'])).toBeUndefined();
    expect(recordProjection([q,'第二行是谁，另给建议'])).toBeUndefined();
    expect(recordProjection(['不要按用时，A1秒、B2秒，按竞赛排名'])).toBeUndefined();
  });
  it('accepts folded units only inside an expression grounded in the named dimensions',()=>{
    const turn={requests:['共有9升，每份125毫升','取走6份后余多少毫升'],signed:false};
    expect(renderExecution(turn,'{{9000-125*6}}毫升')).toBe('8250毫升');
    expect(renderExecution(turn,'{{9001-125*6}}毫升')).toBeUndefined();
  });
});

import { publicationSelection } from '../src/utils/site_assistant_bound_turn.js';
it('resolves narrow transformations against an aligned output without authorizing unrelated tasks',()=>{
  const h=pair('描述旅游行程','上午游览公园，下午参观美术馆。');
  const view=publicationSelection(h,'只把下午那项翻译成英文');
  expect(view?.context.source).toBe(h[1].content);
  expect(view?.accept('Visit the art museum in the afternoon.')).toBe(true);
  expect(view?.accept('下午参观美术馆。')).toBe(false);
  expect(publicationSelection(h,'只保留和预算有关的部分')).toBeUndefined();
  expect(publicationSelection(h,'只把下午那项翻译成英文，同时查找链接')).toBeUndefined();
  expect(publicationSelection(pair('旧请求','现有证据未能支持可靠结论'),'只保留和证据有关的部分')).toBeUndefined();
});

import { deliveryContract } from '../src/utils/site_assistant_transition.js';
it('preserves delivery constraints across writers without copying draft data into policy',()=>{
  expect(deliveryContract(['安排周末的阅读课，每次40分钟'])).toContain('逐次预算');
  expect(deliveryContract(['安排周末的阅读课，每次40分钟，详细展开'])).toBe('');
  const guide=deliveryContract(['代发给图书馆的消息','换成“展厅”发给老师的通知']);
  expect(guide).toContain('发信人');
  expect(guide).not.toContain('展厅');
  expect(deliveryContract(['帮我写通知','是否确定日期了？'])).toBe('');
});
it('gives a verifier a single complete base rather than a second copy of filtered rows',()=>{
  const read=recordProjection(['编号为L、N、L，保留首次去重','原列表末尾补L，保留末次','列表中L有几次']);
  expect(read).toBeUndefined();
  const valid=recordProjection(['编号为L、N、L，保留首次去重','原列表末尾补L，保留末次','列表中L出现几次']);
  expect(valid?.state).toEqual({base:['L','N','L','L'],readout:'count'});
  expect(valid?.answer).toEqual('3');
});

import { precedenceRead } from '../src/utils/site_assistant_measures.js';
it('projects partial order constraints using one graph for queries, additions and removal',()=>{
  const log=['黄早于绿，蓝比绿早，谁最先','加一个条件，蓝晚于黄，列出顺序','撤回最后一条约束，谁最晚','有几种排序'];
  expect(precedenceRead(log.slice(0,1))?.answer).toContain('无法唯一确定');
  expect(precedenceRead(log.slice(0,2))?.answer).toBe('黄、蓝、绿');
  expect(precedenceRead(log.slice(0,3))?.answer).toBe('绿');
  expect(precedenceRead(log)?.answer).toMatch(/^2 /);
  for(const change of ['绿早于黄，谁最先','绿晚于紫，谁最先','撤回上次条件，谁最先','谁最先，同时查一下排名'])
    expect(precedenceRead([log[0],change])).toBeUndefined();
});
it('keeps participants distinct from the current speaker and tentative fields distinct from missing ones',()=>{
  const h=pair('蓝把书借给红，写一条红给蓝的消息','蓝，我周三还书。');
  const message=publicationSelection(h,'换成蓝写给红的留言');
  expect(message?.context).toMatchObject({sender:'蓝',recipient:'红'});
  expect(message?.accept('蓝，周三还书。')).toBe(false);
  expect(publicationSelection(h,'换成蓝写给黄的留言')).toBeUndefined();
  const draft=pair('请写星期二试演的通知','初步预计星期二试演，场地待定。');
  expect(publicationSelection(draft,'场地确定了，日期待定，修改一下')?.context).toMatchObject({candidate:'星期二'});
  expect(publicationSelection(draft,'删除原日期，日期待定，修改一下')).toBeUndefined();
});

import { relativeDayEdit } from '../src/utils/site_assistant_turn_brief.js';
import { publicationGuide } from '../src/utils/site_assistant_bound_turn.js';
it('applies a relative shift exactly once and preserves the delivery roles',()=>{
  expect(relativeDayEdit('今天收货','顺延三天')).toBe('大后天');
  expect(relativeDayEdit('后天交稿','提前两天')).toBe('今天');
  expect(relativeDayEdit('明天到后天','提前一天')).toBeUndefined();
  expect(relativeDayEdit('明天交货','不要顺延一天')).toBeUndefined();
  const h=[...pair('红给蓝写消息说今天发货','蓝，今天发货。'),...pair('换成蓝发给红的回复','红，我今天等你发货。')];
  const bound=publicationSelection(h,'时间推迟两天，仍由蓝回复');
  expect(bound?.context).toMatchObject({due:'后天',sender:'蓝',recipient:'红'});
  expect(bound?.accept('红，我今天等你发货。')).toBe(false);
});
it('keeps a quoted source over failed inspections only, never a failed rewrite',()=>{
  const seed=pair('材料为「这里或许会下雨」，写一句摘要','这里可能下雨。');
  const check='能否改成一定会下雨';
  const q='删除地名再重写';
  const reading=executionRead(seed,check,[check])?.publication;
  expect(reading && publicationGuide(reading)).toContain('评估');
  const failure='现有证据未能支持可靠结论，暂时无法确认。';
  const h=[...seed,...pair(check,failure)];
  expect(executionRead(h,q,[q])?.publication?.context.source).toBe('这里或许会下雨');
  expect(executionRead([...h,...pair('再写一版',failure)],q,[q])?.publication).toBeUndefined();
});
it('projects away explicit attribution layers without stripping negation or certainty',()=>{
  const h=pair('原文是“陈表示她听班长提到活动暂定周五”，忠实概述','陈转述班长的说法。');
  const q='去除信息来源，重写一句';
  const read=executionRead(h,q,[q])?.publication;
  expect(read?.context.source).toBe('活动暂定周五');
  expect(read?.accept('活动确定周五。')).toBe(false);
  expect(read?.accept('活动暂定周五。')).toBe(true);
  const denied=pair('原文是“陈没说活动暂定周五”，写个摘要','她没这么说。');
  expect(executionRead(denied,q,[q])?.publication?.context.source).toBe('陈没说活动暂定周五');
});

import { competitionRehearsal } from '../src/utils/site_assistant_wca_faq.js';
it('narrows a referenced routine to grounded sections without inheriting unrelated tasks',()=>{
  const prior=['比赛流程怎么模拟一遍'];
  const q='仅留下计时器的动作';
  const answer=competitionRehearsal(q,'zh',prior);
  expect(answer?.sources).toHaveLength(4);
  expect(answer?.answer).not.toContain('叫号');
  expect(competitionRehearsal('只练起表','zh',prior)?.sources).toHaveLength(2);
  for(const turns of [[],['比赛规则怎么判罚'],[...prior,'换个话题']])
    expect(competitionRehearsal(q,'zh',turns)).toBeUndefined();
});

import { verificationInput } from '../src/utils/site_assistant_capabilities.js';
it('presents one active action to the reasoning checker, retaining intentionally repeated operations',()=>{
  const context={requests:['set 7','increase by one','increase by one'],question:'increase by one',answer:'9'};
  expect(verificationInput(context)).toEqual({prior:['set 7','increase by one'],question:'increase by one',answer:'9'});
  expect(context.requests).toHaveLength(3);
  const independent={...context,question:'different request'};
  expect(verificationInput(independent)).toBe(independent);
});

import { evidenceObligations } from '../src/utils/site_assistant_semantic_roles.js';
it('preserves the evidence boundary when a quantitative response is shortened',()=>{
  const rows=['费用已报销300元，填报400元'];
  expect(evidenceObligations([...rows,'简短比较两者'])).toContain('数值');
  expect(evidenceObligations([...rows,'只讲概念区别'])).toBe('');
  expect(evidenceObligations(['两个实验班的成绩','补哪项观测？'])).toContain('时点');
  expect(evidenceObligations(['比较不同材质'])).toBe('');
});

describe('separate observations and simulated amendments',()=>{
  const projection=(a:string,b:string,c:string)=>resolveDialogue(c,[...pair(a,'合计已核对'),...pair(b,'这只是假设')]).authority.premise;
  it('keeps an amended shared target distinct from a possible event',()=>{
    const result=projection('计划取80支，已经发出40支，还差多少','假如再发出12支呢','目标下调为70支，目前差多少');
    expect(result?.target).toBe('both');
    expect(result?.log.find(x=>x.text.includes('70支'))?.scope).toBe('both');
    expect(result?.log.find(x=>x.text.includes('12支'))?.scope).toBe('whatIf');
  });
  it('leaves hypothetical changes behind on return to observations',()=>{
    const result=projection('已记录12把，还要几把到20把','若今晚补练5把呢','回到现实，还差几把');
    expect(result?.target).toBe('base');
  });
  it('preserves the measured task across a shared stimulus without swallowing a lookup',()=>{
    const q='两班用相同的手顺，甲只测一次，乙有前后测，怎么比较进步';
    const turns=pair(q,'缺一次观察。');
    expect(resolveDialogue('给甲补哪次测量',turns).authority.rows()).toEqual([q,'给甲补哪次测量']);
    expect(resolveDialogue('打开该手顺的训练入口',turns).authority.premise).toBeUndefined();
  });
});

describe('bounded measurement state',()=>{
  const transcript=(...qs:string[])=>qs.flatMap(q=>pair(q,'历史回复不作为数值来源'));
  it('keeps signed operands stable through a presentation change and a reversal',()=>{
    const start='阿星用了12.18秒，小冬12.46秒，求阿星减小冬的带符号差';
    const swap='两行互换，减法照旧';
    const reverse='减法方向反转';
    expect(measurementProof(swap,transcript(start))?.answer).toBe('-0.28秒');
    expect(measurementProof(reverse,transcript(start,swap))?.answer).toBe('+0.28秒');
    expect(measurementProof('假设给小冬加罚2秒，保持相减方向',transcript(start,swap,reverse))?.answer).toBe('+2.28秒');
    expect(measurementProof('保持减法方向不要反转，列出过程',transcript(start))).toBeUndefined();
  });
  it('separates denomination from population and ignores uncommitted changes',()=>{
    const start='共发了70份，18份未交，上交率多少';
    const trial='若再交8份，上交率呢';
    expect(measurementProof(trial,transcript(start))?.answer).toContain('60/70');
    expect(measurementProof('实际补交了5份，上交率多少',transcript(start,trial))?.answer).toContain('57/70');
    expect(measurementProof('实际补交了8件，上交率呢',transcript(start,trial))).toBeUndefined();
  });
  it('keeps the original stock when a projection is withdrawn',()=>{
    const start='现有60件，每箱4件，可以装多少箱';
    const trial='假设新添12件呢';
    const reset='实际没有新增，每箱改为6件，能装满几箱';
    expect(measurementProof(reset,transcript(start,trial))?.answer).toBe('10箱。');
    expect(measurementProof('按实际拿走2箱还剩几件',transcript(start,trial,reset))?.answer).toContain('48件');
  });
  it('replays duration edits before dividing an allocation',()=>{
    const rows=transcript('总长90分钟，准备10分钟，讲解20分钟，剩下多久','假设不讲解呢','现实把准备改为16分钟，剩多少');
    expect(measurementProof('这段均分给甲和乙，各多少分钟',rows)?.answer).toContain('27分钟');
  });
  it('does not invent units or resolve context that never completed',()=>{
    expect(measurementProof('把5改为8，中位数相同吗',transcript('3、4、5，求中位数'))).toBeUndefined();
    expect(measurementProof('把5改为8，中位数相同吗',pair('3、4、5秒，求中位数','请求失败'))).toBeUndefined();
  });
  it('composes simultaneous edits without treating replacements as additions',()=>{
    const history=transcript('普通三阶只交换一对棱块，其他不变能实现吗');
    const additive=cubeFacts('若同时交换两个角且朝向都正确呢',history);
    expect(additive && mechanicalProof(additive)?.state).toMatchObject({cornerParity:1,edgeParity:1});
    const replacement=cubeFacts('改为交换两个角且朝向都正确呢',history);
    expect(replacement && mechanicalProof(replacement)).toBeUndefined();
    expect(cubeFacts('请查询四阶官方规则',history)).toBeUndefined();
  });
  it('keeps learning and drills separate',()=>{
    expect(libraryProjection('我想找站内OLL公式页面',[],'zh')?.actions?.[0].href).toBe('/alg/3x3/oll');
    expect(libraryProjection('我想找站内OLL识别训练入口',[],'zh')).toBeUndefined();
  });
});

describe('evidence boundaries for closed reads',()=>{
  it('counts missing observations in both numerator and denominator',()=>{
    const source='采样21次，其中6次超时，占比多少';
    const history=[...pair(source,'2/7'),...pair('假设以后都不超时呢','需知道次数')];
    expect(measurementProof('回到实际，漏记了两次超时，修正后呢',history)?.answer).toContain('8/23');
    expect(measurementProof('回到实际，漏记了两次成功，修正后呢',history)).toBeUndefined();
  });
  it('preserves a shared amended target even when a simulation ends',()=>{
    const history=[...pair('已承诺捐80件，实际只到30件，多少未到','50件'),
      ...pair('其余到齐后呢','80件'),...pair('原承诺下调为72件，目前缺几件','还缺42件')];
    const p=resolveDialogue('区分实际到货和承诺数',history).authority.premise;
    expect(p?.target).toBe('base');
    expect(p?.log.map(r=>r.text).join(' ')).toContain('30件');
    expect(p?.log.map(r=>r.text).join(' ')).not.toContain('80件');
  });
  it('does not carry a sign across viewpoints',()=>{
    const q="普通三阶正对着B面做B'，是顺时针还是逆时针";
    const result=cubeFacts(q,[]);
    expect(result && mechanicalProof(result)?.answer).toMatch(/^逆时针/);
    const reverse=cubeFacts(q+'，从背面看呢',[]);
    expect(reverse && mechanicalProof(reverse)).toBeUndefined();
  });
  it('continues with a presentation-only reference after a concept question',()=>{
    const history=[...pair('我想找站内PLL公式页面','PLL'),...pair('这套PLL处理的是位置吗','是')];
    expect(libraryProjection('再给第一个学习页面，直接给链接',history,'zh')?.actions?.[0].href).toBe('/alg/3x3/pll');
  });
});

describe('constraints independent of the example and the selected mode',()=>{
  it.each([['最慢','不高于'],['最快','不低于']])('computes the direction of selection bias for %s', (extreme,direction)=>{
    const f=cubeFacts('三阶删掉'+extreme+'的一把后，均值能代表整组吗',[]);
    expect(f && mechanicalProof(f)?.answer).toContain(direction);
  });
  it('leaves a two-sided trimmed mean to a different calculation',()=>{
    expect(cubeFacts('三阶删掉最快和最慢，均值能代表整组吗',[])).toBeUndefined();
  });
  it('accounts for the turn already made and for an initial offset',()=>{
    const history=[...pair('三阶底层整体差半圈，其他全对，怎么收尾','D2'),...pair('只做一次D能对齐吗','不能')];
    const f=cubeFacts('再做一次同向D呢',history);
    expect(f && mechanicalProof(f)?.answer).toMatch(/^能/);
  });
});

describe('evidence projection on closed requests',()=>{
  it('distinguishes components from facelets in every supported order',()=>{
    for(let n=2;n<=9;n++){
      const counts=cubeSurface(n)!;
      expect(counts.pieces).toBe(n**3-(n-2)**3);
      expect(counts.cornerStickers+counts.edgeStickers+counts.center).toBe(counts.facelets);
      const frame=geometryEvidence(n+'阶魔方有几个中心块',[])!;
      expect(surfaceProof(frame)?.state.center).toBe(6*(n-2)**2);
    }
  });
  it('keeps comparison operands and avoids turning extra conditions into scalar answers',()=>{
    const frame=geometryEvidence('那换成六阶魔方有多少个棱块',['四阶魔方的棱块有多少'])!;
    expect(frame.tables.map(t=>t.order)).toEqual([4,6]);
    expect(surfaceProof(geometryEvidence('五阶魔方有多少角块和棱块',[])!)).toBeUndefined();
    expect(geometryEvidence('请查询四阶比赛中使用的角块数量',[])).toBeUndefined();
  });
  it('distinguishes a retraction from the assumption that it mentions',()=>{
    const base='记录了35把练习，超时4把，占比多少';
    for(const exit of ['上次假设作废','先不考虑那个假设','切回原始数据']){
      const scope=premiseScope([base,'如果又练了9把呢',exit+'，补录1把，合计呢']);
      expect(scope?.target).toBe('base');
      expect(scope?.log.map(e=>e.text).join('')).not.toContain('9把');
    }
  });
});

describe('evidence selection and closed operations',()=>{
  it('uses the sampling process, not possible meanings of the labels',()=>{
    for(const label of ['F2L','OLL','十字']){
      const old='练习有9张卡，3张'+label+'。抽到它概率多大';
      const task=groundedTask('已经取走一张，再抽的概率呢',pair(old,'1/3'));
      expect(task?.facts.join()).toContain('抽样');
      expect(task?.facts.join()).not.toContain('转动');
      expect(task?.prior).toEqual([old]);
      expect(groundedTask('先发我站内入口',pair(old,'1/3'))).toBeUndefined();
    }
  });
  it('requires relevant clauses for actual events and separates offline practice',()=>{
    const history=pair('正式比赛魔方观察可以交流吗','不可以');
    expect(groundedTask('能不能给他提示',history)?.ids).toContain('A5b');
    expect(groundedTask('家里训练能给提示吗',history)?.ids??[]).toHaveLength(0);
    expect(groundedTask('比赛三阶签字要注意什么',[])?.ids).toContain('A7c');
  });
  it('projects operators independently of generic vocabulary',()=>{
    expect(groundedTask('四阶 Uw 表示宽转吗',[])?.facts.join()).toContain('宽转');
    expect(groundedTask('电路里 Uw 指什么电压',[])).toBeUndefined();
    expect(groundedTask("从上侧看 D' 是什么方向",[])?.facts.join()).toContain('"apparent":"顺时针"');
    expect(groundedTask('请打开三阶复盘页面',[])).toBeUndefined();
  });
  it('separates time components from decimal digits',()=>{
    for(const [display,value] of [['0:08.09','8.09'],['2:31.2','151.2'],['1:02:03.04','3723.04']]){
      expect(measurementProof('计时器显示'+display+'等于多少秒',[])?.answer).toBe(value+' 秒。');
    }
    expect(measurementProof('1:67.05 是几秒',[])).toBeUndefined();
    expect(measurementProof('1:35.02 还差几秒破纪录',[])).toBeUndefined();
  });
  it('rebuilds aggregate operands in transcript order without using output text',()=>{
    const history=[...pair('单步 F 左右镜像',"左右镜像 → F'"),...pair('那 U2 呢','左右镜像 → U2')];
    const scope=formulaConversationRequest('单步 U2 左右镜像');
    expect(combinedInputs('把这两个输入拼成一条再镜像',history,scope)?.alg).toBe('F U2');
    expect(combinedInputs('把这三个输入拼成一条再镜像',history,scope)).toBeUndefined();
    expect(combinedInputs('把这两个输入倒序拼成一条再镜像',history,scope)).toBeUndefined();
  });
  it('leaves projections when an actual observation supersedes them',()=>{
    const rows=['一共30次，成功15次，成功率多少','若又成功6次呢','实测只额外成功1次，现在多少'];
    expect(premiseScope(rows)?.target).toBe('base');
    expect(premiseScope(rows)?.log.map(x=>x.turn)).not.toContain(2);
  });
});

describe('model-independent move constraints',()=>{
  it('preserves step counts independently of transformations',()=>{
    for(const face of 'URFDLB'){
      expect(turnMeasure([face+'2'])).toMatchObject({htm:1,qtm:2,residue:2});
      expect(turnMeasure([face+"'",face+"'"])).toMatchObject({htm:2,qtm:2,residue:2});
      expect(turnMeasure([face+"'",face+'2',face+"'"])).toMatchObject({htm:3,qtm:4,residue:0});
    }
    expect(turnMeasure(['U','F'])).toBeUndefined();
  });
  it('maps opposite viewpoints and composes both rotation signs',()=>{
    for(const axis of ['x','y','z'] as const){
      const one=rotationMap(axis,1),two=rotationMap(axis,2),undo=rotationMap(axis,-1);
      expect(new Set(Object.values(one)).size).toBe(6);
      for(const face of '上下左右前后'){
        expect(undo[one[face]]).toBe(face);
        expect(one[one[face]]).toBe(two[face]);
        expect(two[two[face]]).toBe(face);
      }
    }
    expect(rotationMap('y',1)['左']).toBe('后');
    expect(rotationMap('z',1)['下']).toBe('左');
  });
  it('keeps Chinese count labels distinct from physical units',()=>{
    const context=pair('盲拧成功六把，还有三把DNF，成功率多少','三分之二');
    expect(groundedTask('增加一把DNS，按总次数重算成功率',context)?.facts.join()).toContain('未尝试');
    expect(groundedTask('电路总功率怎么计算',context)).toBeUndefined();
  });
});

describe('executable evidence with explicit populations and operations',()=>{
  it('changes the denominator without overwriting the observations',()=>{
    for(const tag of ['成功3次，DNS2次，DNF4次','DNF四把 成功三把 DNS两把']){
      const rows=[tag,'只按实际尝试算成功率','把未出发也计入分母'];
      expect(outcomeRateProof(rows)?.answer).toContain('3/9');
      expect(outcomeRateProof([...rows,'切回原始分母报失败率'])?.answer).toContain('4/7');
      for(const edit of ['DNF改判成功','DNS也算失败','加2次','改为实际次数，和之前相差多少','换成四阶']){
        expect(outcomeRateProof([...rows,edit])).toBeUndefined();
      }
    }
  });
  it('keeps labels and draw size separate from source quantities',()=>{
    expect(groundedTask('抽一张魔方卡，三张十字八张顶层，抽中顶层概率多少',[])?.facts.join()).toContain('起始总数为 11');
  });
  it('retains both sequences on metric changes and rejects edits',()=>{
    for(const face of 'URFDLB'){
      const base=[face+" 和 "+face+"2 "+face+"' 最终效果相同吗"];
      expect(sameFaceProof(base)?.answer).toContain('效果相同');
      expect(sameFaceProof([...base,'按 QTM 呢'])?.answer).toContain('3 步');
      expect(sameFaceProof([...base,'把两种连做能复原吗'])?.answer).toContain('不会');
      expect(sameFaceProof([...base,'换成 D2 再按 HTM'])?.answer).toBeUndefined();
    }
    expect(sameFaceProof(['F U 和 U F 最终效果一样吗'])).toBeUndefined();
  });
});

it('preserves the rate target through punctuation and population-only changes',()=>{
  const start='昨日训练成功8次，DNF三次，DNS两次，实际尝试几次';
  const prior=[...pair(start,'11 次'),...pair('只用实际尝试作分母，成功率是多少？','8/11')];
  const update='如果把未出发也计入分母呢';
  const proof=groundedTask(update,prior)?.proof;
  expect(proof?.answer).toContain('8/13');
  expect(groundedTask('按原始分母报失败率',[...prior,...pair(update,proof!.answer)])?.proof?.answer).toContain('3/11');
  expect(groundedTask('算上未出发，额外报出场次数',prior)?.proof).toBeUndefined();
});

it('uses a published move sequence only as an operand and computes its order',async()=>{
  const question='刚才这段再做一次能回到起点吗';
  const source='给出普通三阶的手顺';
  const ask=(moves:string)=>publishedSequenceProof(question,pair(source,moves));
  expect((await ask('F2 B2'))?.state.order).toBe(2);
  expect((await ask("R U R' U'"))?.state.order).toBe(6);
  expect(await ask('R U 或 U R')).toBeUndefined();
  expect(await ask('R U [F,B]')).toBeUndefined();
  expect(await publishedSequenceProof('原样再做两遍能复原吗',pair(source,'R U'))).toBeUndefined();
});
