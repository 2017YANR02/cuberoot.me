import {expect,it} from 'vitest';
import {literalRoundList,resolveAo5} from '../src/utils/site_assistant_calculation.js';
import {quantityProjection} from '../src/utils/site_assistant_quantity_projection.js';
import {executionRead} from '../src/utils/site_assistant_bound_turn.js';

it('isolates only literal five-attempt input for independent transcription',()=>{
  const list='18.20、17.35、DNF、19.50、17.47';
  expect(literalRoundList('五次用时为'+list+'秒，算Ao5。')).toBe(list);
  expect(literalRoundList('Ao5：10, 11, DNS, 13, 14')).toBe('10, 11, DNS, 13, 14');
  for(const q of [list+'(+2)',list+'，第二把改成DNF',list+'、18', '1:02.11,10,11,12,13','9,10,11,12'])
    expect(literalRoundList(q)).toBeUndefined();
});

it('keeps original solve positions through a penalty, DNF and cancellation',()=>{
  const seed='我训练的五次秒数是 13.91 11.29 15.62 10.75 12.58，Ao5 是多少？';
  const history:{role:string,content:string}[]=[];
  let scope:NonNullable<ReturnType<typeof resolveAo5>>['scope']|undefined;
  const step=(content:string)=>{
    const result=resolveAo5(content,history,'zh',scope)!;
    scope=result.scope;
    history.push({role:'user',content});
    return result.answer;
  };
  expect(step(seed)).toContain('12.59');
  expect(step('第三把打了加二，重新算下')).toContain('12.59');
  expect(step('原本最快的那把改判 DNF 会怎样？')).toContain('14.70');
  const undo='最慢那把的加二撤销，其他判罚保留，结果多少？';
  expect(resolveAo5(undo,[],'zh',scope)).toBeUndefined();
  expect(step(undo)).toContain('14.04');
  expect(scope?.inputs).toEqual(['13.91','11.29','15.62','DNF','12.58']);
  expect(resolveAo5(seed.replace('12.58','12.58 13.88'),[],'zh')).toBeUndefined();
});

it('transfers a fixed duration without counting the same adjustment twice',()=>{
  const rows=['把47分钟训练时间拆成7分钟准备和时长相同的5轮，每轮有几分钟？',
    '最后一轮想多练四分钟，前四轮都得各少练几分钟？',
    '如果我只压缩前两轮来给最后一轮腾时间，前两轮现在每轮练多久？',
    '恢复到最初的等长安排，但准备环节缩短五分钟，每轮变成几分钟？'];
  expect(rows.map((_,i)=>quantityProjection(rows.slice(0,i+1))?.value)).toEqual(['8 分钟。','1 分钟。','6 分钟。','9 分钟。']);
  expect(quantityProjection([rows[0],rows[1].replace('前四','前五')])).toBeUndefined();
  expect(quantityProjection([rows[0],rows[3].replace('五分钟','八分钟')])).toBeUndefined();
});

it('binds a project label or a single orientation invariant only in scope',()=>{
  const check=(q:string)=>executionRead([],q,[q])?.proof?.answer;
  expect(check('比赛说的 FMC 是指哪个项目，中文名叫什么？')).toContain('最少步');
  expect(check('三阶魔方正常转动能单独翻转一个棱块且其余块不变吗？')).toContain('偶数');
  expect(check('二阶魔方正常转动能单独翻转一个棱块且其余块不变吗？')).toBeUndefined();
  expect(check('FMC 是什么项目，最新世界纪录是多少？')).toBeUndefined();
});

it('preserves unedited group counts through subset and remainder views',()=>{
  const rows=['某次训练共有6轮，每轮要做10次，一共几次？',
    '两轮的次数改成了各15次，其他照旧，合计多少？',
    '其中7次是左手单手，按新总数算占比百分之几？','剩下的那些平均拆成9段，一段多少把？'];
  expect([2,3,4].map(n=>quantityProjection(rows.slice(0,n))?.value)).toEqual(['70 次。','10%。','7 把。']);
  expect(quantityProjection([rows[0],rows[1].replace('两轮','七轮')])).toBeUndefined();
  expect(quantityProjection([...rows.slice(0,3),rows[3].replace('9段','10段')])).toBeUndefined();
});

it('recomputes same-item purchases with a single threshold discount before cash change',()=>{
  const rows=['我买了3套贴纸，每套11元。实际应付多少钱？','又加购两套同款，现在账单一共多少元？',
    '这时用了满五十减五的券，实际支付多少元？','最后拿一百元现金结账，要找回多少钱？'];
  expect([2,3,4].map(n=>quantityProjection(rows.slice(0,n))?.value)).toEqual(['55 元。','50 元。','50 元。']);
  expect(quantityProjection([rows[0],rows[2]])).toBeUndefined();
  expect(quantityProjection([...rows.slice(0,3),rows[2]])).toBeUndefined();
});

it('distinguishes an existing schedule total from a request for a new plan',async()=>{
  const {assistantPlanShape}=await import('../src/utils/site_assistant_plan.js');
  const rows=['训练分三项，十字练14分钟，配对练23分钟，最后层练16分钟，总共多久？',
    '最后层改为19分钟，另外两项照旧，更新后的总用时？',
    '如果要把训练压进50分钟，还需削减多少分钟？','这部分从三个项目各减一样多，每项需减几分钟？'];
  expect(assistantPlanShape(rows[0])).toBeUndefined();
  expect(rows.map((_,i)=>quantityProjection(rows.slice(0,i+1))?.value)).toEqual(['53 分钟。','56 分钟。','6 分钟。','2 分钟。']);
  expect(quantityProjection([rows[0].replace('三项','四项')])).toBeUndefined();
  expect(quantityProjection([rows[0],rows[1].replace('两项','三项')])).toBeUndefined();
  expect(quantityProjection([...rows.slice(0,3),rows[3].replace('三个','四个')])).toBeUndefined();
});

it('consults exactly the named glossary term and keeps unrelated text out of the term', async()=>{
  const {glossaryTranslation}=await import('../src/utils/site_assistant_tools.js');
  expect(glossaryTranslation('在本站术语里 regrip 的常用译法是？')).toEqual({term:'regrip',english:false});
  expect(glossaryTranslation('不要在本站术语里查 regrip 的译法')).toBeUndefined();
  expect(glossaryTranslation('在本站术语里 regrip 的译法是什么？顺便查成绩')).toBeUndefined();
});

it('distinguishes the observed group from the requested complement',()=>{
  expect(quantityProjection(['一组十二次中有九次成功，求失败率。'])?.value).toBe('25%。');
  expect(quantityProjection(['本组20次有6次失败，求成功率。'])?.value).toBe('70%。');
  expect(quantityProjection(['本组20次有6次失败，求失败率。'])?.value).toBe('30%。');
  expect(quantityProjection(['本组3次有6次失败，求失败率。'])).toBeUndefined();
  expect(quantityProjection(['本组3次有1次失败，求失败率。'])).toBeUndefined();
});

it('validates Chinese counts and does not authorize other percentages',async()=>{
  const {observedRateCheck}=await import('../src/utils/site_assistant_observed_rate.js');
  const rows=['本组二十把中有十六把成功，求失败率。'];
  expect(observedRateCheck(rows,'20%。')).toBe(true);
  expect(observedRateCheck(rows,'80%。')).toBe(false);
  expect(observedRateCheck(['我的失败率高吗？'],'20%。')).toBeUndefined();
  expect(executionRead([],'比赛里说的 444bf 指哪个项目？',[])?.proof?.answer).toContain('四盲');
});

it('tracks material removed before a partition and never joins more pieces than remain',()=>{
  const rows=['一条长180厘米的绳子剪掉三分之一，还剩多少厘米？','再剪掉40厘米后，还剩多少厘米？',
    '把剩下的部分等分成四段，每段多长？','其中三段拼在一起，不计损耗，共多少厘米？'];
  expect(rows.map((_,i)=>quantityProjection(rows.slice(0,i+1))?.value)).toEqual(['120 厘米。','80 厘米。','20 厘米。','60 厘米。']);
  expect(quantityProjection([rows[0],'再剪下40厘米后，余下长度为多少？',...rows.slice(2)])?.value).toBe('60 厘米。');
  for(const q of [rows[3].replace('三段','五段'),rows[3].replace('厘米','米'),rows[3].replace('不计损耗','损耗2厘米')])
    expect(quantityProjection([...rows.slice(0,3),q])).toBeUndefined();
});

it('retains user premises when the subject of a deduction happens to be a cubing club',()=>{
  const rows=['校魔方社全员参加了校运会，参赛者一定是社员吗？','小王是校魔方社成员，能确定他是否参赛吗？'];
  const history=[{role:'user' as const,content:rows[0]},{role:'assistant' as const,content:'不一定。'}];
  expect(executionRead(history,rows[1],[rows[1]])?.explanation?.requests).toEqual(rows);
  expect(executionRead(history,'查一下校魔方社的参赛名单',[])?.explanation).toBeUndefined();
});

it('binds all six turn directions to the stated observer',()=>{
  for(const face of 'URFDLB'){
    for(const modifier of ["'",'']){
      const q='从正对 '+face+' 面的视角看，'+face+modifier+' 是逆时针还是顺时针？';
      expect(executionRead([],q,[])?.proof?.answer).toContain(modifier?'是逆时针':'是顺时针');
      expect(executionRead([],q.replace('正对 '+face,'正对 '+(face==='L'?'R':'L')),[])?.proof).toBeUndefined();
    }
  }
});

it('keeps a comparison of dispersion in the training discussion, excluding personal data reads',async()=>{
  const {learningExchange}=await import('../src/utils/site_assistant_learning_frame.js');
  const intro='练习十字的稳定性该怎么比较？';
  const prior=[{role:'user' as const,content:intro},{role:'assistant' as const,content:'可以比较用时波动。'}];
  const q='为了比较稳定程度，建议看哪些体现离散程度的量？';
  expect(learningExchange(q,prior)?.rows).toEqual([intro,q]);
  expect(learningExchange('请查询我的成绩的标准差',prior)).toBeUndefined();
});

it('keeps the ordinal in an update asking for the latest average',()=>{
  const seed=resolveAo5('本轮成绩是 11.64、12.32、10.50、13.85、9.62 秒，按 Ao5 计算。',[],'zh')!;
  const early=resolveAo5('第三把修正为11.15秒',[],'zh',seed.scope)!;
  const last=resolveAo5('第四次更新到10.75秒，算最新的Ao5',[],'zh',early.scope)!;
  expect(last.scope?.inputs).toEqual(['11.64','12.32','11.15','10.75','9.62']);
  expect(resolveAo5('第五把改成9.55秒，最新平均是多少？',[],'zh',last.scope)?.scope?.inputs)
    .toEqual(['11.64','12.32','11.15','10.75','9.55']);
  expect(resolveAo5('第四次更新到10.75秒，查最新世界纪录',[],'zh',early.scope)).toBeUndefined();
});

it('retains distinct dates and verifies the direction of a difference from the daily mean',()=>{
  const ledger=['本周训练时间周二10分钟，周四50分钟，两天合计几分钟？','加上周日的30分钟，三天累计多少分钟？',
    '这三天平均每天用多少分钟练习？','周四比这三天的平均数多几分钟？'];
  expect(ledger.map((_,i)=>quantityProjection(ledger.slice(0,i+1))?.value)).toEqual(['60 分钟。','90 分钟。','30 分钟。','20 分钟。']);
  const mean=ledger.slice(0,3);
  for(const q of ['周二比这三天的平均数多几分钟？','周六比这三天的平均数多几分钟？','加上星期天的10分钟，四天累计多少分钟？'])
    expect(quantityProjection([...mean,q])).toBeUndefined();
});

it('keeps supplied data through a change of metric and edits only the requested premise',async()=>{
  const {resolveDialogue}=await import('../src/utils/site_assistant_turn_authority.js');
  const {understandTurn}=await import('../src/utils/site_assistant_contract.js');
  const rows=['小陈的五次用时按秒为7、8、9、10、36，去掉最快和最慢各一次的平均是多少？',
    '同样的五次用时，改成完整算术平均后是多少秒？','如果只把36秒改成41秒，新的完整算术均值是多少？'];
  const rule=['一个房间里的每个人都戴眼镜，能否推出所有戴眼镜的人都在房间里？',
    '小唐没戴眼镜，按原始条件能不能在这个房间里？','小余确实在该房间里，能断定小余戴不戴眼镜吗？',
    '若最初条件改为房间里有人戴眼镜，还能断言小余戴眼镜吗？'];
  for(const input of [rows,rule]){
    const history=input.slice(0,-1).flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'已核对。'}]);
    expect(resolveDialogue(input.at(-1)!,history).authority.rows()).toEqual(input);
  }
  expect(understandTurn('请查一下小陈的比赛成绩').requiresEvidence).toBe(true);
  expect(understandTurn('恢复最初的版本').anchor).toBe('original');
});

it('does not request a full measurement protocol for a single variable',async()=>{
  const {coachingMethod}=await import('../src/utils/site_assistant_turn_execution.js');
  const field='想看换手次数多是否影响复原用时，在同一次复原中除了换手次数还应记录哪个时间量？';
  expect(coachingMethod(field,[])?.context).toMatchObject({operation:'field'});
  expect(coachingMethod('练习时如何记录换手次数并复核？',[])?.context).toMatchObject({operation:'measure'});
});

it('binds a whole practice round to repetitions and rejects a different unit',()=>{
  expect(quantityProjection(['一轮练习做8组，每组十二次，整轮做多少次？'])?.value).toBe('96 次。');
  expect(quantityProjection(['一轮练习做8组，每组十二次，整轮做多少分钟？'])).toBeUndefined();
});

it('keeps a make-up day outside the target period',async()=>{
  const {premiseScope}=await import('../src/utils/site_assistant_premise_scope.js');
  const rows=['定一个每天做16次十字的目标，周一到周五一共需要做几次？','周一到周四四天合计只完成了57次，还差几次？',
    '周五如果只做16次，本周还少做多少次？','周六再加做这部分差额后，六天平均每天是多少次？'];
  expect(premiseScope(rows)?.effects.join('')).toContain('日期区间');
});

it('joins subgroup counts only to matching populations, including a question after the comparison',async()=>{
  const {resolveDialogue}=await import('../src/utils/site_assistant_turn_authority.js');
  const {localThread}=await import('../src/utils/site_assistant_thread_scope.js');
  const rows=['甲班收了30份答卷，乙班收了70份，甲班占总数的百分之多少？',
    '甲班答对了24份，乙班答对了42份，两个班合起来的正确率是多少？',
    '分开比较时，哪个班答对的比例更高？','只看答对份数较多的那个班来断定它的正确率较高，是否合理？'];
  const history=rows.slice(0,-1).flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'已核对。'}]);
  for(const i of [1,2,3])expect(resolveDialogue(rows[i],history.slice(0,2*i)).authority.rows()).toEqual(rows.slice(0,i+1));
  for(const verb of ['交了','提交了','共收到','收回了','各自领到']){
    const source=rows[0].replaceAll('收了',verb);
    expect(localThread(rows[1],[{role:'user',content:source},history[1]],[rows[1]])).toEqual([source,rows[1]]);
  }
  for(const edit of [rows[1].replace('乙班','丙班'),rows[1].replace('24份','24人'),rows[1].replace('24份','31份')])
    expect(localThread(edit,history.slice(0,2),[edit])).toEqual([edit]);
});

it('uses the authoritative sample for a comparison across revisions',async()=>{
  const {learningExchange}=await import('../src/utils/site_assistant_learning_frame.js');
  const rows=['三个复原时间为八秒、十秒、十二秒，求这三次的算术平均。','最长的那次加两秒，新的最长是多少秒？',
    '按最新三个时间计算均值，是多少秒？','修改前后的中位数是否一样？'];
  const history=rows.slice(0,-1).flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'已算好。'}]);
  expect(learningExchange(rows[3],history,rows)?.context.prior).toEqual(rows.slice(0,-1));
  expect(learningExchange(rows[3],history,[rows[0]+'另一个数据',...rows.slice(1)])?.context.prior).not.toContain(rows[0]+'另一个数据');
});

it('computes unfinished work from grouped attempts without trusting an intervening answer',()=>{
  const rows=['一轮训练做8组，每组十次，整轮做几次？','只完成其中两组时，已经做了多少次？',
    '距离整轮完成还差多少次？','如果余下的一次练习花18秒，做完全部余量要多少分钟？'];
  expect(rows.map((_,i)=>quantityProjection(rows.slice(0,i+1))?.value)).toEqual(['80 次。','20 次。','60 次。','18 分钟。']);
  expect(quantityProjection([...rows.slice(0,2),'每次用12秒，练完剩下的要多少秒？'])?.value).toBe('720 秒。');
  for(const bad of ['九组','两轮'])expect(quantityProjection([rows[0],rows[1].replace('两组',bad)])).toBeUndefined();
  expect(quantityProjection([...rows.slice(0,3),rows[3].replace('一次','一把')])).toBeUndefined();
});

it('binds a demonstrative to its declared set through contiguous references only',async()=>{
  const {coachingMethod}=await import('../src/utils/site_assistant_turn_execution.js');
  const src='五枚外观相同的魔方中有一枚更轻，如何确定是哪一枚？';
  const q='两次称重能否找出这枚较轻的魔方？';
  const read=(middle:string)=>coachingMethod(q,[src,middle].flatMap(content=>[
    {role:'user' as const,content},{role:'assistant' as const,content:'模型举例的九枚。'}]));
  expect(read('如何从刚才的那两枚里继续找？')?.rows).toEqual([src,'如何从刚才的那两枚里继续找？',q]);
  for(const other of ['新问题，刚才那两枚如何比较？','刚才那两枚的价格是多少？','我想训练三阶。'])
    expect(read(other)?.rows??[]).not.toContain(src);
});

it('counts every day once, checks the ordinal and keeps the baseline through a daily mean',()=>{
  const rows=['训练前两天分别复原了17次和28次，一共练习了几次？','第三天再做39次，三天累计多少次？',
    '这三天平均每一天练了多少次？','第三天比这三天的日均次数多几次？'];
  expect(rows.map((_,i)=>quantityProjection(rows.slice(0,i+1))?.value)).toEqual(['45 次。','84 次。','28 次。','11 次。']);
  for(const bad of [rows[1].replace('第三','第四'),rows[1].replace('39次','39把'),rows[1].replace('三天累计','四天累计')])
    expect(quantityProjection([rows[0],bad])).toBeUndefined();
});

it('uses the scored average when the actual time replaces an original time',()=>{
  const seed='这轮五把 10.01、10.20、10.40、10.60、10.80 秒，计算 Ao5。';
  const first=resolveAo5(seed,[],'zh')!;
  const next=resolveAo5('第五把修正为10.10，求新的Ao5。',[],'zh',first.scope)!;
  const final=resolveAo5('第一把实际是10.55，算调整后的Ao5。',[],'zh',next.scope);
  expect(final?.answer).toContain('10.38');
});

it('keeps display resolution questions separate from queries about a specific product',()=>{
  const q='计时器只能显示到十分之一秒，两次相差百分之一秒，显示值是否可能相同？';
  expect(executionRead([],q,[q])?.explanation?.requests).toEqual([q]);
  const lookup=q.replace('显示值','本站官方规则的显示值');
  expect(executionRead([],lookup,[lookup])?.explanation).toBeUndefined();
});

it('never projects a container count as a measured sum',async()=>{
  const {resolveDialogue}=await import('../src/utils/site_assistant_turn_authority.js');
  const {replayMeasures}=await import('../src/utils/site_assistant_measures.js');
  for(const unit of ['升','毫升','千克']){
    const question='有两桶水，一桶16'+unit+'，另一桶29'+unit+'，两桶加起来有多少'+unit+'？';
    const {decision}=resolveDialogue(question,[]);
    expect(decision).toBeDefined();
    expect(replayMeasures(decision!)?.value).not.toBe('2');
  }
});

it('routes an explicit display interval as user evidence while preserving feature queries',async()=>{
  const {interpretAssistantTask}=await import('../src/utils/site_assistant_routing.js');
  const route=(question:string)=>interpretAssistantTask({question,lang:'zh',history:[],timeZone:'UTC'}).requestedEvidence;
  expect(route('计时器显示到百分之一秒，真实用时差千分之一秒，两次读数有没有可能相同？')).toBe('auto');
  expect(route('本站的计时器是否支持显示到百分之一秒？')).toBe('pages');
});

it('binds a question about intervention order to the specified experimental design',()=>{
  const question='所有人先试甲方法再试乙方法，能排除顺序效应吗？';
  expect(executionRead([],question,[question])?.explanation?.guide).toContain('组间顺序');
  const lookup=question+'请查询官方规则。';
  expect(executionRead([],lookup,[lookup])?.explanation).toBeUndefined();
});

it('checks both positions and both labels before supplying an order table',async()=>{
  const {explanationRead}=await import('../src/utils/site_assistant_bound_turn.js');
  const pair='一半人先试A再试B，另一半人先试B再试A，能减轻顺序效应吗？';
  const evidence=(q:string)=>{
    const ctx=explanationRead([q],q)?.context;
    return ctx && 'orderEvidence' in ctx?ctx.orderEvidence:undefined;
  };
  expect(evidence(pair)?.groupOrders).toEqual([['A','B'],['B','A']]);
  expect(evidence(pair.replace('B再试A','C再试A'))).toBeUndefined();
  expect(evidence(pair.replace('B再试A','A再试B'))).toBeUndefined();
  expect(evidence('不是'+pair)).toBeUndefined();
});

it('retains the original quantity through a reference to a subset and a division',async()=>{
  const {localContinuation}=await import('../src/utils/site_assistant_continuation.js');
  const seed='我有两包卡片，每包30张，合计有多少张？';
  const rows=[seed,'拿出其中的10张留用，其余还有几张？','把其余卡片平分给5个人，每人几张？'];
  const history=rows.flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'已算好。'}]);
  expect(localContinuation(history,'按这个分法，5人里的3个人合计拿到几张？')?.requests[0]).toBe(seed);
});

it('keeps user-supplied statistical premises separate from data provenance',async()=>{
  const {interpretAssistantTask}=await import('../src/utils/site_assistant_routing.js');
  const question='有统计称两项测量相关，没有方向时能认定正相关吗？';
  const route=(q:string)=>interpretAssistantTask({question:q,lang:'zh',history:[],timeZone:'UTC'});
  expect(route(question).requestedEvidence).toBe('auto');
  const lookup='本站有统计称两项测量相关，数据源和更新时间是什么？';
  expect(executionRead([],lookup,[lookup])?.explanation).toBeUndefined();
  const prob='两次尝试独立，每次失败率20%，都成功的概率是多少？';
  expect(executionRead([],prob,[prob])?.explanation?.guide).toContain('补集');
});

it('calculates a subgroup allocation from the original packages and withdrawal',()=>{
  const rows=['我有四盒卡片，每盒15张，合计有几张卡片？','取出其中的12张备用，剩下还有几张？',
    '把剩下的卡片平分给8个人，每人多少张？','按这个分法，8人里的3个人合计拿到几张？'];
  expect([2,3,4].map(n=>quantityProjection(rows.slice(0,n))?.value)).toEqual(['48 张。','6 张。','18 张。']);
  for(const [from,to] of [['12张','13张'],['12张','12枚'],['8人里','7人里'],['3个人','9个人'],['的卡片平分','的书签平分']])
    expect(quantityProjection(rows.map(q=>q.replace(from,to)))).toBeUndefined();
});

it('distinguishes physical packs from a request to see account awards',async()=>{
  const {ownerRequest}=await import('../src/utils/site_assistant_owner_data.js');
  const packs='我有六袋徽章，每袋11枚，总共几枚？';
  expect(ownerRequest(packs)).toBeUndefined();
  expect(quantityProjection([packs])?.value).toBe('66 枚。');
  expect(ownerRequest('我的徽章有几枚？')).toBeDefined();
});

it('limits the crossover proof to the question about the two observed orders',()=>{
  const q='一半人先用C后用D，另一半人先用D后用C，能否降低次序效应？';
  expect(executionRead([],q,[q])?.proof?.answer).toContain('C 和 D');
  for(const other of [q.replace('先用D后用C','先用C后用D'),q.replace('降低','彻底消除'),q+'请用表格说明。'])
    expect(executionRead([],other,[other])?.proof).toBeUndefined();
});

it('distinguishes real elapsed time from a request for live data and preserves logical negation',()=>{
  for(const word of ['真实时长','真实时间','实际耗时']){
    const q='计时器显示到十分之一秒，'+word+'只差百分之一秒，两次读数有没有可能一样？';
    expect(executionRead([],q,[q])?.explanation?.guide).toContain('显示间隔');
    const live=q.replace('两次读数','实时更新的读数');
    expect(executionRead([],live,[live])?.explanation).toBeUndefined();
  }
  const q='所有进场的人都领了手环，小何没有领手环，按题设他进场了吗？';
  expect(executionRead([],q,[q])?.explanation?.guide).toContain('否定后件');
});

it('keeps computed statistics and position effects on the supplied evidence path',async()=>{
  const {interpretAssistantTask}=await import('../src/utils/site_assistant_routing.js');
  const route=(rows:string[],q:string)=>interpretAssistantTask({question:q,lang:'zh',timeZone:'UTC',history:
    rows.flatMap(content=>[{role:'user' as const,content},{role:'assistant' as const,content:'已记录。'}])});
  const sample=['三次计时是20秒、24秒、25秒，求中位数。','最后一把更正为30秒，平均几秒？'];
  for(const unit of ['几秒','多少秒','多少秒钟']){
    const edited=[sample[0],sample[1].replace('几秒',unit)];
    const result=route(edited,'更正后这组计时的中位数有没有变化？');
    expect(result.requestedEvidence).toBe('auto');
    expect(result.boundRead?.explanation?.requests).toEqual([...edited,'更正后这组计时的中位数有没有变化？']);
  }
  expect(route(sample,'本站计时器是否支持显示这组计时的中位数？').requestedEvidence).toBe('pages');
  const trial=['每个人都先试A后试B，能排除顺序效应吗？'];
  expect(route(trial,'如果第二轮疲劳，哪种方法吃亏？').boundRead?.explanation?.guide).toContain('指定轮次');
});

it('distinguishes rank as a variable in an inference from ranking data requests',async()=>{
  const {explanationRead}=await import('../src/utils/site_assistant_bound_turn.js');
  const q='练习量和成绩排名相关，能认定方向为正吗？';
  const last='只凭这种负相关能证明练习量是唯一原因吗？';
  expect(explanationRead([q],q)?.guide).toContain('编码方式');
  expect(explanationRead([q,last],last)?.context.prior).toEqual([q]);
  for(const lookup of ['请查询我的世界排名，','数据来源是什么？','帮我查一下排名榜，'])
    expect(explanationRead([lookup+q],lookup+q)).toBeUndefined();
});

it('multiplies independent event fractions only with an explicit premise',()=>{
  const q='若每次成功率是四分之一且各次独立，连续两次成功的概率为百分之多少？';
  expect(quantityProjection([q])?.value).toBe('6.25%。');
  expect(quantityProjection([q.replace('成功率','失败率')])?.value).toBe('56.25%。');
  for(const bad of ['各次不独立','独立性未知',''])
    expect(quantityProjection([q.replace('各次独立',bad)])).toBeUndefined();
});

it('separates sufficiency of summary statistics from personal data retrieval',async()=>{
  const {explanationRead}=await import('../src/utils/site_assistant_bound_turn.js');
  const q='只知道最大值，能否推算整组的平均数？';
  expect(explanationRead([q],q)?.guide).toContain('样本大小');
  for(const request of ['请查询我的记录。','打开本站统计页面。','读取账号数据。']){
    const lookup=request+q;
    expect(explanationRead([lookup],lookup)?.guide??"").not.toContain('样本大小');
  }
});

it('keeps the unit, original count and amended denominator through projections',()=>{
  const plan=['训练共8组，每组练15次，一共多少次？','把其中2组改成每组5次，其余不变，一共多少次？',
    '其中45次达标，按新总数算，达标率是百分之几？'];
  expect(quantityProjection(plan)?.value).toBe('45%。');
  expect(quantityProjection([...plan,'剩下的均匀分成5段，每段多少次？'])?.value).toBe('11 次。');
  expect(quantityProjection([...plan,'剩下的均匀分成5段，每段多少秒？'])).toBeUndefined();
  const weekly=['周二练习了18把，周三练习了22把，两天合计多少把？','周四又练了50把，三天合计多少把？',
    '前三天平均到每天有多少把？'];
  expect(quantityProjection([...weekly,'周四比三天日均多多少把？'])?.value).toBe('20 把。');
  expect(quantityProjection([...weekly,'周四比三天日均多多少分钟？'])).toBeUndefined();
});

it('recomputes distribution and descriptive statistics from the original ledger',()=>{
  const stock=['社团有7盒书签，每盒35张，合计有多少张？','先留出21张备用，可以发的还有多少张？',
    '把其余的书签平分给8人，每人分到几张？'];
  expect(quantityProjection([...stock,'这样分，其中3个人一共拿到几张？'])?.value).toBe('84 张。');
  expect(quantityProjection([...stock,'这样分，其中9个人一共拿到几张？'])).toBeUndefined();
  const sample=['三次复原用时13秒、25秒、34秒，求中位数。','把34秒修改为16秒，三次平均用时是多少秒？'];
  expect(quantityProjection([...sample,'修订后，这组三次用时的极差是多少秒？'])?.value).toBe('12 秒。');
  expect(quantityProjection([...sample,'更新后的这组用时的中位数为几秒？'])?.value).toBe('16 秒。');
  expect(quantityProjection([sample[0].replace('13','34'),sample[1]])).toBeUndefined();
});

it('preserves all moves in a plain inverse request and avoids extra instructions',()=>{
  const q="求 B' F2 L U 的逆公式，保留空格。";
  expect(executionRead([],q,[q])?.proof?.answer).toBe("U' L' F2 B");
  const extra=q+'解释如何推导。';
  expect(executionRead([],extra,[extra])?.proof).toBeUndefined();
});

it('resolves collective references without changing the population or unit',()=>{
  const rows=['甲组20人，5人达标，乙组60人，27人达标。甲组达标率是百分之多少？',
    '那乙组的达标率，用百分比表达？','两个分组合起来有多少人达标？'];
  expect(quantityProjection(rows)?.value).toBe('32人。');
  for(const prefix of ['把两组合起来','按2组总人数来算','把两边的数据合并起来'])
    expect(quantityProjection([...rows,prefix+'，整体达标率是百分之几？'])?.value).toBe('40%。');
  for(const prefix of ['把两班合起来','把三组合起来','其中有2人重复'])
    expect(quantityProjection([...rows,prefix+'，整体达标率是百分之几？'])).toBeUndefined();
  const week=['周一练了31把，周二练了42把，两天总共多少把？','周三又练了47把，累计多少把？'];
  expect(quantityProjection([...week,'按上面三天计算平均每天训练了多少把？'])?.value).toBe('40 把。');
  expect(quantityProjection([...week,'按上面两天计算平均每天训练了多少把？'])).toBeUndefined();
  expect(quantityProjection(['今天训练9组，每组做12次，共多少次？','目前完成了4组，已练了多少次？',
    '按之前计划，还有多少次？','若每次耗时15秒，剩余部分需几分钟？'])?.value).toBe('15 分钟。');
});

it('changes the target from rate to count and back without discarding group totals',()=>{
  const first='甲队50人，30人晋级，乙队30人，18人晋级。甲队晋级率是百分之多少？';
  const questions=[first,'请给出乙队的晋级率，用百分比表达？','双方总共有多少人晋级？'];
  expect(quantityProjection(questions)?.value).toBe('48人。');
  expect(quantityProjection([...questions,'按合并后的总人数计算，整体晋级率是百分之几？'])?.value).toBe('60%。');
  expect(quantityProjection([first.replace('30人晋级','51人晋级')])).toBeUndefined();
  expect(quantityProjection([first,'双方总共有多少人完赛？'])).toBeUndefined();
  expect(quantityProjection([first,'两队有10人重叠，双方总共有多少人晋级？'])).toBeUndefined();
});

it('checks same-face powers before stating whether the initial state is restored',()=>{
  const ask=(move:string,count:number)=>{
    const q='在已复原的三阶上连续做'+count+'次 '+move+'，最后会恢复原状吗？';
    return executionRead([],q,[q])?.proof?.answer;
  };
  expect(ask("L'",13)).toMatch(/^不会/);
  expect(ask('D2',12)).toMatch(/^会/);
  expect(ask('D2',7)).toMatch(/^不会/);
  expect(ask('R U',4)).toBeUndefined();
});

it('binds area and volume to the current side without crossing a subject boundary',()=>{
  const edit='把正方体棱长改成12厘米，新的体积为多少立方厘米？';
  const side='此时正方体顶面面积为多少平方厘米？';
  expect(quantityProjection([edit])?.value).toBe('1728立方厘米。');
  expect(quantityProjection([edit,side])?.value).toBe('144平方厘米。');
  expect(quantityProjection(['边长为12厘米的正方体，表面积是多少平方厘米？'])?.value).toBe('864平方厘米。');
  expect(quantityProjection([edit,'换一个长方体。',side])).toBeUndefined();
  expect(quantityProjection(['边长为12厘米的正方体，体积是多少平方厘米？'])).toBeUndefined();
});

it('uses the middle order statistic even with ties and preserves multiplicity',()=>{
  expect(quantityProjection(['五条计时65、21、19、20、20秒，中位数是多少秒？'])?.value).toBe('20 秒。');
  expect(quantityProjection(['三次复原用时41秒、21秒、41秒，求中位数。'])?.value).toBe('41 秒。');
  expect(quantityProjection(['五条计时65、21、19、20、20秒，去掉重复值后中位数是多少秒？'])).toBeUndefined();
});
