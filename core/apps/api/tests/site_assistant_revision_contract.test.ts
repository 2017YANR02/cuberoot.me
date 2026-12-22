import {describe,expect,it} from 'vitest';
import {resolveAo5} from '../src/utils/site_assistant_calculation.js';
import {closedWorksheet,techniqueContext} from '../src/utils/site_assistant_capabilities.js';
import {deadlineBoundary,widenedDeadline} from '../src/utils/site_assistant_continuity.js';
import {deriveContract} from '../src/utils/site_assistant_contract.js';
import {checkTurn,decideTurn} from '../src/utils/site_assistant_decision.js';
import {calculationPacket,checkedCalculation,expressionInput,hasCalculationInputs,programGuide,renderExecution} from '../src/utils/site_assistant_execution_plan.js';
import {learningView} from '../src/utils/site_assistant_navigation.js';
import {measuredFractions,observedValues,outcomeLedger,scoreProjection,validityProjection} from '../src/utils/site_assistant_observed_values.js';
import {practiceDialogueAnswer} from '../src/utils/site_assistant_practice_series.js';
import {incompleteProjection,teachingConflicts} from '../src/utils/site_assistant_response_scope.js';
import {currentClock,omitConfirmedClock} from '../src/utils/site_assistant_revision_state.js';
import {focusedTask} from '../src/utils/site_assistant_task.js';
import {documentIssues,draftBranch,draftRoles,localDraftRequest,restoreParticipants} from '../src/utils/site_assistant_task_scope.js';
import {periodicClock} from '../src/utils/site_assistant_temporal_state.js';
import {assignmentProjection,localVersion} from '../src/utils/site_assistant_thread_scope.js';
import {projectTimedRows} from '../src/utils/site_assistant_timed_rows.js';

function replay(turns:string[]){
  const history=turns.slice(0,-1).flatMap(content=>[
    {role:'user' as const,content},{role:'assistant' as const,content:'上次算得917件。'},
  ]);
  const last=turns.at(-1)!;
  return decideTurn(deriveContract(last,history),last);
}
describe('user branch shared by decision and execution',()=>{
  const change=['有120件商品，售出36件，剩几件？','随后又退回5件，库存呢？','再发出7件，算剩余。'];
  it('accepts all dependent user revisions without prior assistant totals',()=>{
    const d=replay(change);
    expect(d.requests).toEqual(change);
    const packet=calculationPacket(expressionInput(d.requests),'件');
    expect([...packet.inputs,packet.current].map(x=>x?.text)).toEqual(change);
    expect(packet.allowed.numbers).not.toContain('917');
    expect(renderExecution(d,'{{120-36+5-7}}件')).toBe('82件');
    expect(renderExecution(d,'{{917-7}}件')).toBeUndefined();
    expect(programGuide(packet,true)).not.toContain('time(');
  });
  it('resets scope at an explicit new task and at evidence boundaries',()=>{
    const next='换个话题，袋里有46件，扣掉3件余几件？';
    expect(replay([...change,next]).requests).toEqual([next]);
    expect(replay([...change,'查一下官网的新价格','又多出6件，剩几件？']).requests).toHaveLength(1);
  });
  it('does not reapply the undone mutation',()=>{
    const d=replay([...change,'撤销上一步','那现在剩多少件？']);
    expect(d.requests).not.toContain(change[2]);
  });
  it('does not treat a comparison to the original as a rollback',()=>{
    const d=replay([...change,'与最初相比总共减少了几件？']);
    expect(d.requests.slice(0,-1)).toEqual(change);
  });
  it('keeps method questions local without swallowing a lookup',()=>{
    const context=['三阶如何练预判？','我想改慢一点。'];
    expect(techniqueContext(context,'那怎样检查预判有没有进步？')).toBe(true);
    expect(techniqueContext(context,'那给我识别训练入口')).toBe(false);
    expect(techniqueContext(context,'来一条带手顺的公式')).toBe(false);
  });
});

describe('ordered updates do not promote a model suggestion to a premise',()=>{
  it('uses contiguous user inputs only and excludes failed or unrelated turns',()=>{
    const rows=['库存42件，卖了14件，余多少？','退回3件，余多少？'];
    const history=[{role:'user' as const,content:rows[0]},{role:'assistant' as const,content:'100件'}];
    expect(closedWorksheet(rows,history)).toBe(true);
    expect(closedWorksheet([...rows,'查询官网价格'],history)).toBe(false);
    expect(closedWorksheet([rows[0],'查一下官网'],history)).toBe(false);
    expect(closedWorksheet(rows,[history[0],{role:'assistant',content:'请求失败'}])).toBe(false);
    expect(closedWorksheet(rows,[{role:'user',content:'换一项工作'},history[1]])).toBe(false);
  });
  it('distinguishes source position from ranking after a penalty and its undo',()=>{
    const seed='三人成绩冬冬8.51，山山9.60，星星9.02秒。第二名是谁？';
    const changed=[seed,'冬冬加罚2秒，现在谁排第二？'];
    expect(projectTimedRows([seed])?.value).toBe('星星');
    expect(projectTimedRows(changed)?.value).toBe('山山');
    expect(projectTimedRows([...changed,'取消罚时，原表第二行排第几名？'])?.value).toBe('山山排第3名。');
    expect(projectTimedRows([seed.replace('9.02','8.51')])).toBeUndefined();
    expect(projectTimedRows([seed.replace('9.02秒','9.02分钟')])).toBeUndefined();
  });
  it('keeps dates with duties and chooses the final actor',()=>{
    const turns=['分工如下，周一小马负责签到，周五小朱负责摄影。','两人交换工作，任务时间不变','摄影改到周日','只报谁负责摄影'];
    expect(assignmentProjection(turns)?.value).toBe('小马');
    expect(assignmentProjection(turns)?.state.rows.map(r=>r.when)).toEqual(['周一','周日']);
  });
  it('maintains the interval boundary independently from the period',()=>{
    const q=['每6分钟响一次和每10分钟响一次，12:00同时响，下次同时响几点？','到13:00，头一次不算，一共几次？'];
    expect(periodicClock(q)?.value).toBe('2次');
    expect(periodicClock([...q,'起点和终点都算进去，到13:00共几次？'])?.value).toBe('3次');
  });
  it('updates one attempt at a time, preserving an invalid solve and the initial values',()=>{
    const q=['五把用时15、11、12、13、14秒，求Ao5成绩','最慢那把换成DNF，平均变没变？','让第三把也DNF，结果如何？','仅恢复第三把并加罚两秒，平均保留两位'];
    const a=resolveAo5(q[0],[],'zh');
    const b=resolveAo5(q[1],[],'zh',a?.scope);
    const c=resolveAo5(q[2],[],'zh',b?.scope);
    const d=resolveAo5(q[3],[],'zh',c?.scope);
    expect(b?.scope?.inputs[0]).toBe('DNF');
    expect(c?.answer).toContain('Ao5 = DNF');
    expect(d?.scope?.inputs).toEqual(['DNF','11','14.00','13','14']);
    expect(d?.answer).toContain('13.67');
  });
  it('separates each run and includes runs with zero qualifying windows',()=>{
    const root=practiceDialogueAnswer('成绩6、6、7、DNF、7、6、8、6秒，每把不超过7秒，连续三把算一窗，可重叠，有几窗？');
    const edit=practiceDialogueAnswer('将正好7秒排除，有几窗？',root?.scope);
    expect(edit?.answer).toBe('0');
    expect(practiceDialogueAnswer('列出各段起止把序和窗口数',edit?.scope)?.answer).toBe('1-2:0,6-6:0,8-8:0');
  });
  it('distinguishes a virtual cube from a solver and an explanation',()=>{
    expect(learningView('想在线模拟转动魔方，发个入口',[])).toBe('/sim');
    expect(learningView('怎么用模拟器求解？',[])).toBeUndefined();
    expect(learningView('给我查魔方词汇解释的页面',[])).toBe('/wiki');
  });
});


describe('binding a rendered answer to evidence and a projection',()=>{
  it('distinguishes a local version reference from a new lookup',()=>{
    expect(localVersion('按刚才修改后的最新结果呢？')).toBe(true);
    expect(localVersion('查一下刚才那个官网的最新结果')).toBe(false);
    expect(localVersion('最新车次')).toBe(false);
    expect(incompleteProjection('跑了多少公里，用了几分钟？','35公里')).toBe(true);
    expect(incompleteProjection('平均时速多少？','10公里')).toBe(true);
    expect(incompleteProjection('平均时速多少？','10公里/小时')).toBe(false);
  });
  it('tracks the current version independently of the language of the rendered copy',()=>{
    const history=['写个公告，周二下午四点在北楼排练。','改在西楼，重写这条公告'].flatMap(content=>[
      {role:'user' as const,content},{role:'assistant' as const,content:'周二下午四点见。'}]);
    const frame=draftBranch('推迟半个小时，给英文版',history)!;
    expect(frame.source).toBe(history[0].content);
    expect(frame.changes).toEqual([history[2].content]);
    expect(currentClock(frame)).toBe('16:30');
    const log=['译成英文，下午五点之前交','现在允许压点'];
    expect(deadlineBoundary(log)).toBe(true);
    expect(widenedDeadline(log,'请在下午五点前交')).toBeTruthy();
    expect(widenedDeadline(log,'请最晚在下午五点交')).toBeFalsy();
  });
  it('calculates on original positions, including after looking at a different view',()=>{
    const series=['三次记录分别为32、28、31次，平均每轮几次？','第二轮其实是30次，平均呢？','更正后中位数是多少？'];
    expect(observedValues(series)?.value).toBe('中位数为31次。');
    expect(observedValues(['三次记录分别为5、11、8次，平均几次？','把第三轮改为10次，极差是多少？'])?.value).toBe('极差为6次。');
    expect(observedValues(['三次记录分别为5、11、8次，平均几次？','讲讲为什么要用中位数'])).toBeUndefined();
    expect(observedValues(['三位顾客各消费30元，另一位消费150元，平均是多少？'])?.value).toBe('平均数为60元。');
  });
  it('rejects unresolved rows, tied ranks and partially answered tasks',()=>{
    const root='甲12分，乙11分，丙15分，分高的在前，第二名是谁？';
    expect(scoreProjection([root])?.value).toBe('甲');
    expect(scoreProjection([root,'丙扣五分，重新排名'])?.value).toBe('甲12分、乙11分、丙10分');
    expect(scoreProjection([root,'丙扣三分，重新排名'])).toBeUndefined();
    expect(scoreProjection([root,'乙加三分，谁第一，差多少？'])).toBeUndefined();
  });
  it('keeps an Ao5 sample after a read-only index request',()=>{
    const round=resolveAo5('五把三阶单次为9、13、11、12、10秒，按Ao5求平均。',[],'zh');
    const ids=resolveAo5('只列出剔除的是哪两把',[],'zh',round?.scope);
    expect(ids?.answer).toBe('第1把和第2把');
    const next=resolveAo5('另外把第四把改成DNF，按这五把再算一次',[],'zh',ids?.scope);
    expect(next?.answer).toContain('11.33');
    expect(validityProjection(['Ao5有两把DNF，其他正常吗？'])?.value).toContain('为 DNF');
    expect(validityProjection(['Ao5第三把DNF，其他正常吗？'])).toBeUndefined();
  });
  it('resolves a previous destination through the same resolver as the original',()=>{
    const history=[{role:'user' as const,content:'能给我魔方模拟器的网址吗？'},{role:'user' as const,content:'再给术语表入口'}];
    expect(learningView('请回到最早的入口，只要网址',history)).toBe('/sim');
    expect(learningView('要魔方模拟器的手法训练入口',[])).not.toBe('/sim');
    expect(techniqueContext([],'我想练习 PLL 识别')).toBe(false);
  });
});

describe('invariants across views',()=>{
  it('keeps rates aligned with their own denominators under new totals',()=>{
    const root='第一项满分80分得60分，第二项满分120分得108分，总得分率是多少？';
    const turns=[root,'第一项改为68分，合计得分率多少？'];
    expect(measuredFractions(turns)?.value).toContain('88%');
    expect(measuredFractions([...turns,'哪项得分率更高？','相差几个百分点？'])?.value).toBe('5个百分点');
    expect(measuredFractions([...turns,'第二项满分改为100分，总得分率是多少？'])).toBeUndefined();
    expect(measuredFractions([...turns,'哪项得分率更高，给出理由'])).toBeUndefined();
  });
  it('keeps row identity for a winner across all input permutations',()=>{
    const names=['青禾','绿叶','晚风'];
    const data=names.map((n,i)=>n+(i+11)+'秒');
    for(const head of [0,1,2]){
      for(const other of [0,1,2].filter(i=>i!==head)){
        const order=[head,other,3-head-other];
        const source=order.map(i=>data[i]).join('、')+'，第二名是谁？';
        expect(projectTimedRows([source])?.value).toBe(names[1]);
        expect(projectTimedRows([source,'青禾被加罚两秒，现在谁最快？'])).toBeUndefined();
        expect(projectTimedRows([source,'青禾改为12.5秒，现在谁最快？'])?.value).toBe(names[1]);
      }
    }
  });
  it('does not substitute a number for a requested entity or sign an absolute gap',()=>{
    expect(incompleteProjection('现在谁最快？','23秒')).toBe(true);
    expect(incompleteProjection('相差多少个百分点？','-4个百分点')).toBe(true);
    expect(incompleteProjection('甲减去乙，差距带符号','-4个百分点')).toBe(false);
  });
});

describe('validated revision projections',()=>{
  it('allows complete arithmetic rows but never a fabricated intermediate or contradiction',()=>{
    const d=replay(['4份需60克，按比例10份要多少克？','手里实际有150克，最多能做几份？']);
    expect(checkedCalculation(d,'单份：60 / 4\n最多能做几份：150 / (60 / 4)')).toBe('10份');
    expect(checkedCalculation(d,'单份：60 / 4\n最多能做几份：150 / (90 / 4)')).toBeUndefined();
    expect(checkedCalculation(d,'10=15份。\n150/15=10')).toBeUndefined();
    expect(checkedCalculation(d,'10份')).toBe('10份');
  });
  it('updates both classes and compares independent snapshots',()=>{
    const turns=['测验答对一题加4分，答错一题扣3分，未答0分，答对12题答错3题未答2题共多少分？','一题没答的现在算对，其他照旧，重新计分','又把两道错题改为未答，积分是几分？'];
    expect(outcomeLedger(turns)?.state).toMatchObject({initial:39,total:49,counts:{correct:13,wrong:1,blank:3}});
    expect(outcomeLedger([...turns,'比最初多了几分？'])?.value).toContain('增加 10 分');
    expect(outcomeLedger([...turns,'又把两道错题改为未答'])?.value).toBeUndefined();
    expect(outcomeLedger([...turns,'换一套规则重新统计'])).toBeUndefined();
  });
  it('does not replace an artifact with the change command',()=>{
    const base='写一个提醒，周二八点去食堂取餐，带卡。';
    const edit='改到西门，其他照旧，更新提醒';
    const history=[base,edit].flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'请带卡。'}]);
    expect(draftBranch('推迟一小时，重写一次',history)).toMatchObject({source:base,changes:[edit]});
    const turns=['译成英文：最晚周一下午四点交，四点整也可以。','现在四点整也不行，再译','改到周三，其他不变'];
    expect(deadlineBoundary(turns)).toBe(false);
    expect(widenedDeadline(turns,'Please send it by Wednesday at 4 pm.')).toBeTruthy();
    expect(widenedDeadline(turns,'Please send it before 4 pm on Wednesday.')).toBeUndefined();
  });
  it('uses the same source for position edits and retained observations',()=>{
    const seed=resolveAo5('练三阶的五把成绩是15、11、14、16、12秒，求Ao5。',[],'zh');
    expect(seed?.scope?.inputs).toHaveLength(5);
    const updated=resolveAo5('第三把改判DNF，重算',[],'zh',seed?.scope);
    expect(updated?.answer).toContain('14.33');
    const kept=resolveAo5('若只看这组选的三把，分别是哪几个成绩？',[],'zh',updated?.scope);
    expect(kept?.answer).toContain('12、15、16');
    expect(kept?.scope?.inputs).toEqual(['15','11','DNF','16','12']);
  });
  it('separates diagnosis from navigation',()=>{
    expect(techniqueContext(['三盲读码后经常记乱，如何单测回忆顺序？','怎么独立查执行？','照着编码执行也出错能说明什么？'],'想定位具体从哪里开始错，应该记录什么？')).toBe(true);
    expect(techniqueContext(['三盲读码练习怎么做'],'训练器在哪里打开？')).toBe(false);
  });
});

it('binds an explicit proportion with its own operation and keeps the prior base',()=>{
  const requests=['一件商品原价200元打七折，支付多少？','折后再涨三成，售价呢？'];
  const d=replay(requests);
  expect(d.quantitative).toBe(true);
  expect(d.requests).toEqual(requests);
  expect(renderExecution(d,'{{200*0.7*1.3}}元')).toBe('182元');
  expect(hasCalculationInputs('成本降两成后变成50元')).toBe(true);
  expect(hasCalculationInputs('降低一成本项，只有20元')).toBe(false);
  expect(hasCalculationInputs('课本40元，成绩提升')).toBe(false);
});
describe('preserve operation and date semantics through view changes',()=>{
  it('keeps timer trimming and a penalty through a later invalid solve',()=>{
    const seed=resolveAo5('三阶练习五把分别是9、12、10、11、15秒，计算五次平均',[],'zh');
    const plus=resolveAo5('第二把加罚2秒，平均变成多少？',[],'zh',seed?.scope);
    const dnf=resolveAo5('第五把改成DNF，保留前面的加罚再算',[],'zh',plus?.scope);
    expect(dnf?.scope?.inputs).toEqual(['9','14.00','10','11','DNF']);
    expect(dnf?.answer).toContain('11.67');
    expect(resolveAo5('若第一把也没完成，平均还有效吗？',[],'zh',dnf?.scope)?.answer).toContain('Ao5 = DNF');
    expect(resolveAo5('五把分别是9、12、10、11、15秒，求普通算术平均',[],'zh')?.scope?.metric).not.toBe('trimmed');
  });
  it('evaluates one sheet for count, longest and ranges without counting across failures',()=>{
    const q=practiceDialogueAnswer('训练成绩8、9、DNF、8、8、10秒，严格快于9秒的有几把？');
    expect(q?.answer).toBe('3');
    const eq=practiceDialogueAnswer('九秒也算，有几把？',q?.scope);
    expect(eq?.answer).toBe('4');
    const longest=practiceDialogueAnswer('按刚才含等号的标准，最长连续达标几把？DNF算中断',eq?.scope);
    expect(longest?.answer).toBe('2');
    expect(practiceDialogueAnswer('每段达标对应第几把到第几把？',longest?.scope)?.answer).toBe('1-2,4-5');
  });
  it('maintains a relative week and applies a multi-digit clock delta once',()=>{
    const log=['翻成英文：周五中午十二点整不收，请提前送来','改到下周二，其他不变','再换成中文复述'];
    expect(widenedDeadline(log,'周二中午十二点之前提交。')).toBeTruthy();
    expect(widenedDeadline(log,'下周二中午十二点之前提交。')).toBeUndefined();
    expect(currentClock({source:'早上七点集合',changes:['提前二十五分钟'],question:'改成英文'})).toBe('06:35');
  });
});

describe('user facts survive rendering and changes of medium',()=>{
  const messages=(...rows:string[])=>rows.flatMap(content=>[
    {role:'user' as const,content},{role:'assistant' as const,content:'已整理。'}]);
  it('anchors a latest-version reference to edits but leaves external evidence requests alone',()=>{
    const history=messages('写通知，周三晚上六点到花园集合。','延后半小时，其余不改');
    const q='把最新的这份翻成英文';
    expect(localDraftRequest(q,history)).toBeDefined();
    expect(localDraftRequest(q,[])).toBeUndefined();
    expect(localDraftRequest('查询官网最新的这份公告并翻译',history)).toBeUndefined();
    const frame=draftBranch(q,history)!;
    expect(currentClock(frame)).toBe('18:30');
    expect(documentIssues(frame,q).length).toBeGreaterThan(0);
    expect(omitConfirmedClock('6:30 pm, 30 people, 6:30 am','18:30').trim()).toBe(', 30 people, 6:30 am');
    expect(omitConfirmedClock('118:30','18:30')).toBe('118:30');
  });
  it('uses the last explicit actor, not the translated draft, and applies an explicit reversal',()=>{
    const frame={source:'把“我接你”翻译成英语',changes:['更正，明早你接我'],question:'请翻回中文'};
    expect(documentIssues(frame,'明早我接你。').join('')).toContain('颠倒');
    expect(documentIssues(frame,'明早你接我。')).toEqual([]);
    expect(draftRoles([...frame.changes,'双方对调'])).toMatchObject({actor:'我',action:'接',recipient:'你'});
    expect(draftRoles([...frame.changes,'对调时间和地点的顺序'])).toBeUndefined();
  });
  it('changes both bins on a rescore and compares to the immutable first total',()=>{
    const rows=['知识竞答答对一题得4分，答错一题扣2分，未答0分，答对10题答错4题得几分？',
      '三道错题现在判为答对，重算得分。','有两道原本答对的又改成了未答，现在多少分？'];
    expect(outcomeLedger(rows)?.state).toMatchObject({initial:32,total:42,counts:{correct:11,wrong:1}});
    expect(outcomeLedger([...rows,'和第一次统计的总分相比提升多少分？'])?.value).toContain('增加 10 分');
  });
  it('resolves a purpose plus a destination and keeps requests for actual explanations distinct',()=>{
    expect(learningView('我查词汇解释，只贴词典链接。',[])).toBe('/wiki');
    expect(learningView('解释 CFOP 的含义并给我词典链接',[])).toBeUndefined();
    expect(learningView('还是要前一个查词的，只给链接。',messages('打开词典','打开模拟器'))).toBe('/wiki');
    expect(techniqueContext(['我的十字侧色错了，算完成吗？'],'如何检验自己是不是按计划转的？')).toBeTruthy();
  });
});

it('carries a replacement into the generic writer and validates the final requested language',()=>{
  const prior=[{role:'user' as const,content:'写一则通知，周六下午三点在体育馆集合。'},
    {role:'assistant' as const,content:'周六下午三点在体育馆集合。'}];
  expect(focusedTask('请把体育馆改为舞蹈室，其他照旧。',prior).facts.place).toBe('舞蹈室');
  expect(focusedTask('请把球拍改为手套，其他照旧。',prior).facts.place).toBe('体育馆');
  expect(focusedTask('不要把体育馆改为舞蹈室。',prior).facts.place).toBe('体育馆');
  const edit='改为周日早上八点，还是我接你，给英文。';
  const frame={source:'翻译成英文“我接你”',changes:[],question:edit};
  expect(currentClock(frame)).toBe('08:00');
  expect(checkTurn(undefined,'请翻回中文','See you there.',[...prior,{role:'user',content:'翻成英文'},{role:'assistant',content:'See you there.'}]).join('')).toContain('中文');
  expect(techniqueContext(['三阶魔方慢拧练预判，换手太多怎么办？'],'入槽前应该看哪里？')).toBeTruthy();
  expect(techniqueContext([],'不要链接，魔方训练虚拟和实物的握持差异有哪些？')).toBeTruthy();
});

it('rejects contradictory teaching claims across answer paths without rejecting caveats',()=>{
  const topic=['练习OLL识别时如何避免认错？'];
  expect(teachingConflicts(topic,'怎么判断？','仅看顶面图案就能唯一确定。')).toHaveLength(1);
  expect(teachingConflicts(topic,'怎么判断？','仅看顶面图案不足以唯一确定，还要看顶色在角块侧贴上的分布。')).toEqual([]);
  expect(teachingConflicts(topic,'怎么判断？','需要检查侧贴与中心是否匹配。')).toHaveLength(1);
  expect(teachingConflicts([],'今天背诵会了就算学会吗？','明天会遗忘一半。')).toHaveLength(1);
  expect(teachingConflicts([],'记录的遗忘比例是多少？','遗忘一半。')).toEqual([]);
});

describe('ordered input stays distinct from the trimmed sample',()=>{
  it('replays cumulative penalties and invalid attempts on original indices',()=>{
    const a=resolveAo5('三阶一组五把分别为9秒、12秒、11秒、14秒、8秒，Ao5是多少秒？',[],'zh');
    expect(a?.answer).toContain('10.67');
    const b=resolveAo5('第四把改成未完成DNF，其他照抄，新的Ao5？',[],'zh',a?.scope);
    expect(b?.scope.inputs).toEqual(['9','12','11','DNF','8']);
    const c=resolveAo5('在此基础上第三把再加两秒罚时，这组平均多少？',[],'zh',b?.scope);
    expect(c?.scope.inputs).toEqual(['9','12','13.00','DNF','8']);
    expect(c?.answer).toContain('11.33');
    const d=resolveAo5('第一把也判DNF的话，这组平均结果怎么记？',[],'zh',c?.scope);
    expect(d?.answer).toContain('Ao5 = DNF');
    expect(d?.scope.original).toEqual(a?.scope.inputs);
  });
  it('agrees with a separate sorted reference under all permutations and a repeated extreme',()=>{
    function permutations(data:number[]):number[][]{
      return data.length?data.flatMap((x,i)=>permutations(data.filter((_,j)=>i!==j)).map(row=>[x,...row])):[[]];
    }
    for(const row of permutations([6,8,9,10,18])){
      const a=resolveAo5('一轮五把用时'+row.join('秒，')+'秒，按Ao5计算。',[],'zh');
      expect(a?.scope.inputs.map(Number)).toEqual(row);
      const b=resolveAo5('第二把再加两秒罚时，平均多少？',[],'zh',a?.scope);
      const updated=row.map((v,i)=>i===1?v+2:v);
      expect(b?.scope.inputs.map(Number)).toEqual(updated);
      const mean=updated.sort((x,y)=>x-y).slice(1,4).reduce((x,y)=>x+y)/3;
      expect(b?.answer).toContain(mean.toFixed(2));
    }
  });
});

it('applies a participant swap once and verifies pronouns separated by time and place',()=>{
  const source='翻译成英文“我在周一晚七点去图书馆接你”。';
  const changes=['把双方角色互换，重译','改成星期二，地点不变'];
  const frame={source,changes,question:'将这段翻回中文。'};
  expect(draftRoles([source,...changes])?.actor).toBe('你');
  expect(documentIssues(frame,'我在星期二晚七点去图书馆接你。').join('')).toContain('颠倒');
  expect(documentIssues(frame,'你在星期二晚七点去图书馆接我。').join('')).not.toContain('颠倒');
  expect(draftRoles([source,...changes,'换回最初的视角'])).toBeUndefined();
  expect(draftRoles(['我请他代我去接你'])).toBeUndefined();
});

it('restores only verified reversed participants in a single translated clause',()=>{
  const log=['你明早来联系我','翻回中文'];
  expect(restoreParticipants(log,'我明早来联系你。')).toBe('你明早来联系我。');
  for(const s of ['你明早来联系我。','我明早来联系你吗？','我明早来联系你，然后你联系他。','我明早来找你。','我被要求去联系你。'])
    expect(restoreParticipants(log,s)).toBe(s);
  expect(restoreParticipants([...log,'改成不同人称'],'我明早来联系你。')).toBe('我明早来联系你。');
});
