import {describe,expect,it,vi} from 'vitest';
import {bindingHistory} from '../src/utils/site_assistant_condition_frame.js';
import {boundInquiry} from '../src/utils/site_assistant_evidence_scope.js';
import {readTransaction} from '../src/utils/site_assistant_turn_transaction.js';

describe('scope shared by follow-up readers',()=>{
  it('retains separate edits across a read but does not apply an unconfirmed choice',()=>{
    const rows=['会议是周三','地点改为东楼，日期改到周日。','能否把地点改成体育馆？','只把日期改为周二，给出安排。'];
    expect(bindingHistory(rows)).toEqual({assigned:{地点:{at:1,value:'东楼'},日期:{at:3,value:'周二'}},probes:[]});
    expect(bindingHistory([...rows,'改回原版'])).toBeUndefined();
    expect(bindingHistory(['名字改成甲','新问题，怎么写？'])).toBeUndefined();
  });
  it('links across a read only on matching evidence and stays within a topic boundary',()=>{
    const a='调查只发给早班员工，能代表全公司吗？',b='为什么呢？',c='那改为随机访问早班员工呢？';
    expect(boundInquiry([c],[a,b,c])).toEqual([a,b,c]);
    expect(boundInquiry([c],[a,'换个问题，为什么呢？',c])).not.toContain(a);
    expect(boundInquiry([c],[a,'请打开链接',c])).not.toContain(a);
  });
  it('shares the same projected state during validation and records only outstanding issues for recovery',async()=>{
    const prior=['准备一份说明','名称改为春游','现在可以吗？'],question='最新叫什么？';
    const writer=vi.fn().mockResolvedValueOnce('冬游').mockResolvedValueOnce('夏游');
    const tx=readTransaction(writer,(s)=>[s==='冬游'?'wrong season':'not the new name'],()=>true);
    const job={type:'observation',guide:'只用原文',rows:[...prior,question],input:{prior,question}};
    await Promise.all([tx.run(job),tx.run(job)]);
    expect(writer).toHaveBeenCalledTimes(2);
    expect(writer.mock.calls[0][1].timeline).toEqual({assigned:{名称:{at:1,value:'春游'}},probes:[2]});
    expect(writer.mock.calls[1][1].timeline).toEqual(writer.mock.calls[0][1].timeline);
    expect(tx.recovery).toEqual({rows:job.rows,guide:job.guide,issues:['not the new name']});
    tx.recovery?.rows.splice(0);
    expect(tx.recovery?.rows).toEqual(job.rows);
  });
  it('does not reconstruct removed inputs or suppress a request for evidence',async()=>{
    for(const reply of ['NEED_TOOLS','答复']){
      const tx=readTransaction(async()=>reply,()=>['missing'],()=>false);
      await tx.run({type:'inference',rows:['名称改成春游','怎么验证？'],input:{prior:[]},guide:''});
      expect(tx.recovery).toBeUndefined();
    }
  });
});

import {groupedRate} from '../src/utils/site_assistant_observed_values.js';
import {currentClock,revisionIssues} from '../src/utils/site_assistant_revision_state.js';
import {faceSequence,sampleSummary} from '../src/utils/site_assistant_turn_projection.js';
import {planeMeasurement} from '../src/utils/site_assistant_dimension_projection.js';
import {evidenceMethod} from '../src/utils/site_assistant_evidence_scope.js';

describe('edits and reads share the same committed operands',()=>{
  it('keeps the period through a minute edit and respects explicit replacement',()=>{
    const frame={source:'周三晚间七点见',changes:[],question:'改到八点二十五'};
    expect(currentClock(frame)).toBe('20:25');
    expect(revisionIssues(frame,'周三晚上8:25见')).toEqual([]);
    expect(revisionIssues(frame,'周三上午8:25见')).not.toEqual([]);
    expect(currentClock({...frame,question:'改到08:25'})).toBe('08:25');
    expect(currentClock({...frame,question:'改到上午八点二十五'})).toBe('08:25');
  });
  it('does not infer facts or skip external source requests',()=>{
    const a='同一篇采访有多个转载，这些报道独立吗？';
    expect(evidenceMethod([a,'其中一家只换了标题呢？'])).toBeTruthy();
    expect(evidenceMethod([a,'帮我查一下原始信源的网址？'])).toBeUndefined();
    expect(evidenceMethod([a,'换个话题，标题如何拟？'])).toBeUndefined();
    expect(evidenceMethod(['班级只在操场征集意见，可信吗？'])).toBeTruthy();
  });
  it('separates orientation questions from operations and replays the revised sequence',()=>{
    for(const [face,side] of [['L','左'],['F','前'],['U','上']]){
      const rows=[face+' 和 '+face+"' 哪个是正对"+side+'面看顺时针？','先做 '+face+' 再做 '+face+"'，能抵消吗？"];
      expect(faceSequence(rows)?.state.turns).toBe(0);
      rows.push('第一步改为 '+face+"'，怎么简写？");
      expect(faceSequence(rows)?.state.turns).toBe(2);
      expect(faceSequence([...rows,'再做一次 '+face+'2，回到起点吗？'])?.state.turns).toBe(0);
      expect(faceSequence([...rows,'再做三次 '+face+'2，回到起点吗？'])).toBeUndefined();
    }
  });
  it('preserves denominators across queries and checks corrected hits',()=>{
    const rows=['甲组20人中10人达标，乙组80人中20人达标，总体达标率多少？','各组达标率算术平均是多少？','为何两种结果不同？'];
    expect(groupedRate(rows)?.value).toContain('37.5%');
    expect(groupedRate([...rows,'甲组达标人数改为15人，按总人数统计。'])?.value).toContain('35%');
    expect(groupedRate([...rows,'甲组达标人数改为25人，按总人数统计。'])).toBeUndefined();
  });
  it('uses the current vector even after a change of measure',()=>{
    const shape=['长方形长12米宽7米，求面积。','宽增加1米，周长多少？','长宽都变为原来的三倍，求最新面积。'];
    expect(planeMeasurement(shape)?.value).toBe('864平方米');
    const a=['2、3、8、7，求均值和中位数。','第二个数更正为9，均值多少？','中位数还会变吗？'];
    expect(sampleSummary(a)?.median).toBe(7.5);
    expect(sampleSummary([...a,'求极差。'])?.answer).toContain('7');
    expect(sampleSummary([...a,'换另一组求极差。'])).toBeUndefined();
  });
});

import {lessonCursor} from '../src/utils/site_assistant_turn_projection.js';
import {unsupportedClaims} from '../src/utils/site_assistant_dialogue_frame.js';

it('tracks references and conjunctions without assuming a new task',()=>{
  const seq=['CFOP 十字做好，这个十字算完成吗？','从这里往后是哪一步？','这一阶段呢？'];
  expect(lessonCursor(seq)).toBe('F2L');
  expect(lessonCursor([...seq,'改用桥式呢？'])).toBeUndefined();
  const a='假定只有登记者才能入场。有人登记就能入场吗？';
  expect(evidenceMethod([a,'再增加条件，所有登记者都能入场。不登记能进吗？'])).toBeTruthy();
  expect(evidenceMethod([a,'改成所有登记者能入场，不登记能进吗？'])).toBeUndefined();
  expect(unsupportedClaims(['仅在公园征集意见，靠谱吗？'],'受访者大概率偏爱运动。')).toHaveLength(1);
  expect(unsupportedClaims(['仅在公园征集意见，靠谱吗？'],'不能认定受访者大概率偏爱运动。')).toHaveLength(0);
});

import {noticeRevision,conservedTransfer,restrictedSample} from '../src/utils/site_assistant_closed_read.js';
import {durationLedger} from '../src/utils/site_assistant_revision_state.js';
import {competitionRehearsal} from '../src/utils/site_assistant_wca_faq.js';

describe('complete evidence before dispatch',()=>{
  it('carries unchanged material but refuses unknown edits',()=>{
    const rows=['请写一条通知，周三下午三点在西楼集合，带好尺子。','时间改到下午四点半。','把西楼换成操场。'];
    expect(noticeRevision(rows)?.value).toBe('周三16:30在操场集合，带好尺子。');
    expect(noticeRevision([...rows,'再加上集合人数。'])).toBeUndefined();
    expect(noticeRevision([...rows,'把铅笔改成钢笔。'])).toBeUndefined();
  });
  it('keeps sampling uncertainty local to the observed design',()=>{
    const root='只在食堂发问卷，能代表全校吗？';
    expect(restrictedSample([root])?.value).toContain('不能保证');
    expect(restrictedSample([root,'改用随机抽样呢？'])).toBeUndefined();
    expect(restrictedSample([root,'请搜索可靠的样本量建议？'])).toBeUndefined();
  });
  it('distinguishes between setting an absolute duration and subtracting a delta',()=>{
    const rows=['9:50开始开会，讨论15分钟，总结10分钟，几点结束？','在两个环节之间加入5分钟休息，几点结束？'];
    expect(durationLedger(rows)?.value).toBe('10:20');
    expect(durationLedger([...rows,'讨论缩短到6分钟，几点结束？'])?.value).toBe('10:11');
    expect(durationLedger([...rows,'讨论缩短6分钟，几点结束？'])?.value).toBe('10:14');
  });
  it('conserves stock and refuses unit or party mismatch',()=>{
    expect(conservedTransfer(['B组有30本，A组有10本，B给A10本，两组谁多？'])).toBeUndefined();
    const s='B组有30本，A组有10本，B转出10本给A，两组谁多？';
    expect(conservedTransfer([s])?.state.after).toEqual({A:20,B:20});
    expect(conservedTransfer([s.replace('给A','给C')])).toBeUndefined();
    expect(conservedTransfer([s.replace('转出10本','转出10张')])).toBeUndefined();
  });
  it('preserves the rehearsal subject across actions without answering a penalty question',()=>{
    const a='同伴扮演裁判，怎么模拟一次速拧赛？';
    expect(competitionRehearsal('停好后可以不等裁判检查吗？','zh',[a])?.sources).toHaveLength(2);
    expect(competitionRehearsal('按停有争议，怎么判罚？','zh',[a])).toBeUndefined();
  });
});

import {requestedAssistantEvidence} from '../src/utils/site_assistant_routing.js';
import {reasoningScope} from '../src/utils/site_assistant_evidence_scope.js';
it('keeps physical practice out of the site feature router but respects explicit lookup',()=>{
  expect(requestedAssistantEvidence('双手按停计时器时可以碰到魔方吗？')).toBe('auto');
  expect(requestedAssistantEvidence('本站计时器是否支持双手按停？')).toBe('pages');
  expect(requestedAssistantEvidence('请根据规则说明，双手按停计时器时能否碰到魔方？')).toBe('pages');
});
it('carries premise status between readers but not across a reset',()=>{
  const rows=['开机需要通电，这和通电一定开机一样吗？','没开机能断定没有电吗？'];
  expect(reasoningScope(rows)).toContain('待辨别');
  expect(reasoningScope([...rows,'换个问题，能断定吗？'])).toBe('');
});
it('distinguishes checking a claim from designing a controlled test',()=>{
  expect(reasoningScope(['走廊里声音更响，就说明音箱功率变了吗？'])).toContain('仅评估证据');
  expect(reasoningScope(['该如何单独验证功率变化？'])).toContain('作对照');
  expect(reasoningScope(['按格式回答，怎么验证？'])).toBe('');
});
it('answers contact ordering explicitly in the grounded practice instructions',()=>{
  const a=competitionRehearsal('双手起表时可以拿住魔方吗？','zh',['准备参加比赛，想练习起表']);
  expect(a?.answer).toContain('不能先拿住');
  expect(a?.sources.map(s=>s.id)).toEqual(['wca:clause:A4b','wca:clause:A4d']);
});
import {inquiryContinuity} from '../src/utils/site_assistant_evidence_scope.js';
import {faceOperands,timedObservations as sampleLedger} from '../src/utils/site_assistant_turn_projection.js';
import {deadlineBoundary} from '../src/utils/site_assistant_continuity.js';

describe('read-only projections',()=>{
  it('preserves sample order when changing measures and rejects an old-value mismatch',()=>{
    const head=['练习用时12、18、9、5秒，普通算术平均是多少？','同一组中位数呢？'];
    expect(sampleLedger(head)?.answer).toContain('10.5');
    expect(sampleLedger([...head,'把第二次的18秒改为10秒，再求中位数。','极差是多少？'])?.answer).toContain('7.00');
    expect(sampleLedger([...head,'把第二次的12秒改为10秒，再求中位数。'])).toBeUndefined();
  });
  it('applies corrections to operands, not earlier explanatory prose',()=>{
    expect(faceOperands(['U和U2是一样的动作吗？',"将第二个改为 U' 再跟第一个做，能抵消吗？"])?.state).toMatchObject({turns:0});
    expect(faceOperands(['U和R是一样的动作吗？'])).toBeUndefined();
  });
  it('does not infer inclusion from a question',()=>{
    const base=['请翻译：周二之前交'];
    expect(deadlineBoundary([...base,'周二当天交也可以吗？'])).toBe(false);
    expect(deadlineBoundary([...base,'改为周二当天交也可以','截止改为周三'])).toBe(true);
  });
  it('stops inference after a change of context',()=>{
    const a=['两台仪器存在差异，如何控制变量？','先用左边的有什么影响？'];
    expect(inquiryContinuity(a)).toBeTruthy();
    expect(inquiryContinuity([...a,'查一下本周的赛程'])).toBeUndefined();
  });
});
import {intervalState} from '../src/utils/site_assistant_revision_state.js';
import {draftCommitments} from '../src/utils/site_assistant_task_scope.js';

it('keeps extensions through a change in wall time',()=>{
  const log=['开场时间是下午三点十五分，时长50分钟，何时结束？','追加10分钟','整体推迟20分钟'];
  expect(intervalState(log)?.value).toBe('16:35结束。');
  expect(intervalState([...log,'全程多少分钟？'])?.value).toBe('合计60分钟。');
  expect(intervalState([...log,'同时加一段练习'])?.value).toBeUndefined();
});
it('retains non-clock document constraints across changes of language',()=>{
  expect(draftCommitments(['把请发给我资料译成英文','请每人交一份','周四截止'])).toContain('each');
  expect(draftCommitments(['翻译姐姐借给弟弟一本书','双方互换','改为明天'])).toContain('主语为弟弟');
});
import {applyDraftBindings} from '../src/utils/site_assistant_task_scope.js';
it('treats an anonymous participant as a control but preserves explicit person lookups',()=>{
  const a=['两次实验的差异怎么控制？','同一名参与者的顺序如何安排？'];
  expect(inquiryContinuity([a[0],'同一位选手先做会有什么影响？'])).toBeTruthy();
  expect(inquiryContinuity([...a,'查询选手的成绩'])).toBeUndefined();
});
it('applies a distributive constraint once and keeps personal source material intact',()=>{
  const log=['翻译请带一份文件','现在每人一份'];
  const once=applyDraftBindings(log,'Please bring a file.');
  expect(once).toContain('each');
  expect(applyDraftBindings(log,once)).toEqual(once);
  expect(applyDraftBindings(['翻译我的妹妹和哥哥'],'My younger sister and my older brother.')).toMatch(/^My/);
});
import {sharedCollection,crossoverDesign} from '../src/utils/site_assistant_closed_read.js';
it('does not count reposts as independent studies or infer sampling coverage from a publisher',()=>{
  const source='两个平台引用同一项调查，算两次独立调查吗？';
  expect(sharedCollection([source])?.state.collections).toBe(1);
  expect(sharedCollection([source,'只拿原来的信息可以推断总体吗？'])?.state.coverage).toBe('未知');
  expect(sharedCollection([source.replace('同一项','不同的')])).toBeUndefined();
});
it('balances repeated observations without making a causal claim',()=>{
  const design=['同一名受试者先试甲再试乙，顺序固定。','两种条件如何安排先后能降低干扰？'];
  expect(crossoverDesign(design)?.state.sameSubject).toBe(true);
  expect(crossoverDesign(['不同人先后测两组',design[1]])).toBeUndefined();
});
it('routes a self-contained before/after question without claiming causality or doing discovery',()=>{
  const s='更换灯具后平均用电量下降，完全是灯具造成的吗？';
  expect(inquiryContinuity([s])).toContain('归因');
  expect(inquiryContinuity(['请上网核实，'+s])).toBeUndefined();
});
