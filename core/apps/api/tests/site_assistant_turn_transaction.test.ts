import {describe,expect,it,vi} from 'vitest';
import {localOperation,readTransaction} from '../src/utils/site_assistant_turn_transaction.js';
import {turnAuthority} from '../src/utils/site_assistant_turn_authority.js';
import {deadlineBoundary} from '../src/utils/site_assistant_continuity.js';
import {assignmentProjection,quantityJournal} from '../src/utils/site_assistant_thread_scope.js';
import {techniqueContext,createTurnCapabilities} from '../src/utils/site_assistant_capabilities.js';
import {draftBranch} from '../src/utils/site_assistant_task_scope.js';
import {endpointProjection,deadlineTranslation,drawProjection,timedObservations,stageOrder,lessonCursor,lessonProjection} from '../src/utils/site_assistant_turn_projection.js';
import {predicateProjection,divergentResult} from '../src/utils/site_assistant_turn_control.js';
import {currentClock,durationLedger,revisionIssues} from '../src/utils/site_assistant_revision_state.js';
import {occupancy} from '../src/utils/site_assistant_balances.js';
import {facePowers} from '../src/utils/site_assistant_notation_reading.js';
import {averageSemantics,observedValues} from '../src/utils/site_assistant_observed_values.js';
import {orderState} from '../src/utils/site_assistant_order_state.js';

const prior=['仓库有72台设备，借出17台，还剩多少台？','又借出8台，现在呢？'];
const question='现在还有几台？';
const rows=[...prior,question];
const plan={type:'observation',rows,guide:'只用给出的记录。',input:{prior,question}};
describe('local evidence transaction',()=>{
  it('does not add a second generation when a different reader takes over',async()=>{
    const write=vi.fn(async()=>'47台');
    const job=readTransaction(write,()=>[],()=>true);
    const outputs=await Promise.all([job.run(plan),job.run({...plan,type:'summary'})]);
    expect(outputs).toEqual(['47台','47台']);
    expect(write).toHaveBeenCalledTimes(1);
    expect(job.owned).toBe(true);
    expect(job.repaired).toBe(false);
  });
  it('revalidates the repair with the exact same context',async()=>{
    const snapshots:unknown[]=[];
    const job=readTransaction(async(_,p)=>{snapshots.push(p);return snapshots.length===1?'55台':'47台';},
      a=>a==='47台'?[]:['漏计第二次借出'],()=>true);
    expect(await job.run(plan)).toBe('47台');
    expect(snapshots).toHaveLength(2);
    expect(snapshots[1]).toMatchObject({prior,question,draft:'55台',issues:['漏计第二次借出']});
    expect(job.repaired).toBe(true);
  });
  it('never accepts an unchecked draft on a deadline or a second failure',async()=>{
    for(const allow of [false,true]){
      const write=vi.fn(async()=>'55台');
      const job=readTransaction(write,()=>['缺记录'],()=>allow);
      expect(await job.run(plan)).toBeUndefined();
      expect(write).toHaveBeenCalledTimes(allow?2:1);
    }
  });
  it('allows discovery on missing evidence without a speculative repair',async()=>{
    const job=readTransaction(async()=>'NEED_TOOLS',()=>[],()=>true);
    expect(await job.run(plan)).toBeUndefined();
    expect(job.owned).toBe(false);
    expect(job.repaired).toBe(false);
  });
  it('preserves committed user edits but not generated numbers or another topic',()=>{
    const history=prior.flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'999台'}]);
    const t=turnAuthority(question,history);
    expect(t.rows()).toEqual(rows);
    t.adjacent().pop();
    expect(t.adjacent()).toEqual(rows);
    expect(turnAuthority('新话题，怎么检查库存？',history).adjacent()).toHaveLength(1);
    expect(quantityJournal([prior[0],'请翻译刚才的记录',question])).toBeUndefined();
    expect(quantityJournal([...prior,'一辆车有5个座位，4辆能坐几人？'])).toBeUndefined();
  });
  it('shares the ownership marker with the capability dispatcher',()=>{
    const turn=createTurnCapabilities({} as Parameters<typeof createTurnCapabilities>[0]);
    expect(turn.draftAttempted).toBe(false);
    turn.recordInterpretation(false);
    expect(turn.draftAttempted).toBe(true);
  });
});


describe('local read operations and task transitions',()=>{
  it('routes by the requested operation and preserves ordered source events',()=>{
    const events=['场地限额80人，报名41人，还剩多少？','又有三个人退出，还有多少？','再加50人还差几个？'];
    expect(localOperation(events)).toMatchObject({type:'balance',input:{prior:events.slice(0,-1),question:events[2]}});
    expect(localOperation(['靠提示能完成，如何测试独立记忆？'])?.type).toBe('learning');
    expect(localOperation(['这个实验两组成绩不同，能推出是材料造成的吗？'])?.type).toBe('inference');
    for(const text of ['想练习 OLL 识别','给我训练入口','打开课程','最近的比赛排名官网能查到吗？','有公式库吗？','联网核对资料'])
      expect(localOperation(['看图时会认错案例，该怎么练？',text])).toBeUndefined();
  });
  it('keeps relative operations separate from document creation',()=>{
    const source='请写通知，周二上午八点体育馆集合，带水。';
    const changes=['把体育馆改为图书馆，发修改后的通知。','集合延后半小时，重新写通知。'];
    const history=[source,...changes].flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'已改'}]);
    expect(draftBranch('用英语写最后一版。',history)).toMatchObject({source,changes});
  });
  it('resolves course progression independently of the previous output format',()=>{
    expect(lessonCursor(['CFOP 的十字下一步是什么？','这一阶段怎么练？','再往后呢？'])).toBe('OLL');
    expect(lessonProjection(['给我 PLL 训练链接','也要 OLL 的同类入口'],'这两种识别各自在看什么？')?.topics).toEqual(['PLL','OLL']);
    expect(lessonProjection(['PLL 训练链接','换个问题，今晚要做什么？'],'OLL 和之前这两者有区别吗？')).toBeUndefined();
  });
  it('rejects conflicting results while allowing distinct metrics',()=>{
    expect(divergentResult('还差3个名额。计算后，答案是差6个名额。')).toBe(true);
    expect(divergentResult('差3个名额。原先差6个名额。')).toBe(false);
  });
});


describe('read projections are independent of generated answers',()=>{
  it('separates edits from exclusions and rolls minutes correctly',()=>{
    const rows=['下午2点10分开始，先朗读35分钟，休息15分钟，再讨论22分钟，几点结束？',
      '朗读缩短5分钟，几点结束？','不算休息，合计几分钟？'];
    expect(durationLedger(rows.slice(0,2))?.value).toBe('15:17');
    expect(durationLedger(rows)?.value).toBe('52分钟');
    expect(durationLedger([...rows,'现在几点结束？'])?.value).toBe('15:17');
    for(const u of ['讨论延长20分钟，休息减少5分钟，几点结束？','另一段快了3分钟，几点结束？','休息缩短20分钟，几点结束？'])
      expect(durationLedger([...rows,u])).toBeUndefined();
  });
  it('changes metric without losing an edit or editing a sorted view',()=>{
    const rows=['四次实验用了14、3、9、6秒，求平均数。','中位数呢？','最后一个其实是1秒，重算中位数。'];
    expect(observedValues(rows)?.state.samples).toEqual([14,3,9,1]);
    expect(observedValues([...rows,'平均数呢？'])?.state.samples).toEqual([14,3,9,1]);
  });
  it('reorders by identity, rejects unknown targets and ambiguous labels',()=>{
    const line='从左到右是青、红、黑、紫，顺序列出来。';
    const swap='把紫挪到最左，列一下。';
    expect(orderState([line,swap,'两端交换，再列一下。'])?.value).toBe('黑、青、红、紫');
    expect(orderState([line,swap.replace('紫','白')])).toBeUndefined();
    expect(orderState([line.replace('红','黑'),swap])).toBeUndefined();
  });
});

describe('ordered reads and measurement boundaries',()=>{
  it('keeps an edited instant across reads and rejects lead-time instructions',()=>{
    const source='周四下午三点开会。';
    const query=(shift:string)=>currentClock({source,changes:[shift],question:'改在会议室。'});
    expect(query('推迟两刻钟。')).toBe('15:30');
    expect(query('提前一刻钟。')).toBe('14:45');
    expect(query('请大家提前一刻钟到场。')).toBeUndefined();
  });
  it('identifies endpoints independently of the sorted view',()=>{
    const log=['四次计时为4.50秒、6.2秒、2.3秒、4秒，最快是哪次？',
      '只把第二次改为3秒，现在最慢是哪次？'];
    expect(timedObservations(log)?.times).toEqual([450,300,230,400]);
    expect(timedObservations([...log,'首尾差多少秒？'])?.answer).toContain('0.50');
    expect(timedObservations([...log,'最慢和最快差多少秒？'])?.answer).toContain('2.20');
    expect(timedObservations([log[0].replace('6.2秒','6.2分')])).toBeUndefined();
  });
  it('distinguishes sampling policy and population edits from reads',()=>{
    const log=['箱里有3颗蓝球和5颗黄球，随机摸一颗蓝球的概率多大？',
      '取走一颗蓝球，再摸一颗蓝球概率是多少？','剩下的球连续摸两次，每次都放回，两次都蓝的概率？'];
    expect(drawProjection(log)?.answer).toContain('4/49');
    expect(drawProjection([...log,'连续摸两次不放回，都蓝的概率？'])?.answer).toContain('1/21');
    expect(drawProjection([...log,'连续摸两次不放回，每次摸两颗，都蓝的概率？'])).toBeUndefined();
  });
  it('rejects changes of dimension in an indexed edit',()=>{
    const source='来访人数为2、7、5人，求中位数。';
    expect(observedValues([source,'第一个值本应是12人，求中位数。'])?.value).toContain('7人');
    expect(observedValues([source,'第一个值本应是12秒，求中位数。'])).toBeUndefined();
  });
  it('keeps local comparisons out of page retrieval without claiming live data',()=>{
    const source='两种练法各测了三次，能确认哪种好吗？';
    expect(localOperation([source,'怎样控制测试环境的影响？'])?.type).toBe('inference');
    expect(localOperation([source,'查询最新的实验数据。'])).toBeUndefined();
  });
});

it('rejects corrected headlines but allows comparisons and matching results',()=>{
  expect(divergentResult('每人130毫升。重新计算后，答案：每人150毫升。')).toBe(true);
  expect(divergentResult('差2人。更正后，修正后的答案：差3人。核验完成。')).toBe(true);
  expect(divergentResult('差2人。修正后，答案：差2人。')).toBe(false);
  expect(divergentResult('甲得2件。修正后，答案：乙得3件。')).toBe(false);
});

describe('closed operations do not need glossary discovery',()=>{
  it('reuses the same average definition and changes only the invalid count',()=>{
    const log=['五次平均中有一把是DNF，其他都有效，还有有效平均吗？'];
    expect(averageSemantics(log)?.value).toContain('Ao5 有效');
    expect(averageSemantics([...log,'换成三次DNF还能有有效平均吗？'])?.value).toContain('为 DNF');
    expect(averageSemantics([...log,'三次平均中有一把DNF，其他都有效，还有有效平均吗？'])).toBeUndefined();
    expect(averageSemantics([...log,'请引用官方条款解释。'])).toBeUndefined();
  });
  it('distinguishes named faces even when an operand cancels',()=>{
    expect(facePowers("后面连做三次 B'，对应的单步怎么写？")).toContain('相当于B');
    expect(facePowers("后面连做三次 F'，对应的单步怎么写？")).toBeUndefined();
    expect(facePowers('D2再做一次D2会回到开始前吗？')).toContain('回到原位');
    expect(stageOrder('十字和PLL在F2L之前还是之后做？')?.answer).toContain('Cross 在 F2L 之前');
    expect(stageOrder('十字和F2L在F2L之前还是之后做？')).toBeUndefined();
  });
  it('inserts a duration in the requested position before ordinal edits',()=>{
    const seed='下午三点开会，先汇报20分钟，再投票10分钟，几点结束？';
    const revised='汇报和投票之间再休息一刻钟，几点结束？';
    expect(durationLedger([seed,revised,'第二段缩短5分钟，几点结束？'])?.value).toBe('15:40');
    expect(durationLedger([seed,revised.replace('投票','唱歌')])).toBeUndefined();
  });
  it('hypothetical demand never appears as a physical arrival',()=>{
    const log=['车上有30个座位，进来15人，还剩几个空位？','2人出去，进来4人，空几个？','如果再来17人，能坐下吗？缺几个？'];
    expect(occupancy(log)?.value).toContain('缺4个');
    expect(occupancy([...log,'实际坐了几人？'])?.value).toBe('17');
  });
});

describe('replaying edits before projections',()=>{
  it('binds duties and people at the time of the exchange',()=>{
    const plan=['部门任务：小林负责排班，小乔负责接待，小陈负责摄影。','小乔与小林交换任务','接待和摄影对调'];
    expect(assignmentProjection([...plan,'只报现在谁负责接待？'])?.value).toBe('小陈');
    expect(assignmentProjection([...plan,'只报谁负责摄影？'])?.value).toBe('小林');
    expect(assignmentProjection([...plan,'两人交换任务','只报谁负责接待？'])).toBeUndefined();
  });
  it('keeps source order and only swaps resolved positions',()=>{
    const plan=['从前到后依次为春、夏、秋、冬，谁在第三？','冬移到最前，其他相对次序不变，列一下全队','两端对调，顺序是？'];
    expect(orderState(plan)?.value).toBe('秋、春、夏、冬');
    expect(orderState([...plan,'夏右边紧挨着谁？'])?.value).toBe('冬');
    expect(orderState([...plan,'秋左边紧挨着谁？'])).toBeUndefined();
  });
  it('binds the count and the unit of a time series before an edit',()=>{
    const times=['三圈用时10.50秒、11.25秒、9.70秒，最快第几圈？','第二圈改为9.60秒，最慢第几圈？'];
    expect(timedObservations(times)?.answer).toContain('第1圈');
    expect(timedObservations([...times,'最快和最慢相差几秒？'])?.answer).toContain('0.90秒');
    expect(timedObservations([times[0],times[1].replace('圈','趟')])).toBeUndefined();
  });
  it('reads deadline inclusion independently of a translation and later questions',()=>{
    const q='把“下午4点前提交作业”翻成英文，4点整算迟到。';
    expect(deadlineTranslation([q])?.inclusive).toBe(false);
    expect(deadlineBoundary([q,'现在允许4点整提交。','4点整交算晚吗？'])).toBe(true);
    expect(deadlineBoundary([q,'不允许4点整提交。'])).toBe(false);
    const original='将“上午9点之前提交资料”译成英文。';
    const read='当前版本里9点整提交算迟到吗？';
    expect(endpointProjection([original,read])?.state.inclusive).toBe(false);
    expect(endpointProjection([original,'现在允许9点整提交，改英文措辞。',read])?.state.inclusive).toBe(true);
    expect(endpointProjection([original,read.replace('9点','10点')])).toBeUndefined();
  });
  it('removes only the uncommitted hypothetical branch from calculation input',()=>{
    const prior=['有40张纸，用了5张，余量呢？'];
    const question='不分了，分配前还剩多少张？';
    const plan=localOperation([...prior,'如果平分给七人，每人几张？',question]);
    expect(plan?.input.prior).toEqual(prior);
    expect(localOperation([...prior,'实际分给七人',question])?.type).not.toBe('rollback');
  });
  it('supports only consistent observer frames',()=>{
    expect(facePowers("L' 从左面外侧正对着看，是顺时针还是逆时针？")).toContain('逆时针');
    expect(facePowers("L' 从右面外侧正对着看，是顺时针还是逆时针？")).toBeUndefined();
    expect(lessonCursor(['在 CFOP 十字后、OLL 前做哪一步？','这一步处理什么？'])).toBe('F2L');
  });
});

describe('closed-world reads require a complete set of input clauses',()=>{
  it('preserves scoped facts when a converse rule is added or withdrawn',()=>{
    const start=['规定能入馆的都办理了登记，小林办理登记，可以肯定入馆吗？','再加一条规则，办理登记的人都能入馆，这样小林能入馆吗？'];
    expect(predicateProjection(start)?.state.models).toEqual([true]);
    const turn=[...start,'小乔没办理登记，能入馆吗？'];
    expect(predicateProjection(turn)?.state.models).toEqual([false]);
    expect(predicateProjection([...turn,'撤销新增的规则，小林能入馆吗？'])?.state.models).toEqual([false,true]);
    expect(predicateProjection([...turn,'小乔办理登记，能入馆吗？'])).toBeUndefined();
    expect(predicateProjection([...turn,'小陈能入馆吗？'])).toBeUndefined();
  });
  it('checks the time even when the translated clock uses a word',()=>{
    const frame={source:'请在中午12点前交稿',changes:[],question:'翻成英文'};
    expect(revisionIssues(frame,'Submit before noon.')).toEqual([]);
    expect(revisionIssues(frame,'Submit before midnight.')).not.toEqual([]);
    expect(revisionIssues(frame,'Submit before 2:00 noon.')).not.toEqual([]);
  });
  it('keeps viewpoint questions independent of account lookups',()=>{
    expect(techniqueContext([],'魔方整体旋转后相对于我的朝向变了吗？')).toBe(true);
    expect(techniqueContext([],'魔方整体旋转对我的比赛成绩有什么影响？')).toBe(false);
  });
});
