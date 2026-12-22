import {comparisonGraph} from '../src/utils/site_assistant_task_frame.js';
import {deriveContract} from '../src/utils/site_assistant_contract.js';
import {decideTurn} from '../src/utils/site_assistant_decision.js';
import {checkedCalculation} from '../src/utils/site_assistant_execution_plan.js';
import {competitionRehearsal} from '../src/utils/site_assistant_wca_faq.js';
import {documentIssues} from '../src/utils/site_assistant_task_scope.js';
import {describe,expect,it,vi} from 'vitest';
import {verificationGoal,localConcept,boundInquiry,evidenceIntent,evidencePolicy,recipientConstraint} from '../src/utils/site_assistant_evidence_scope.js';
import {readTransaction} from '../src/utils/site_assistant_turn_transaction.js';
import {groupedRate,observedValues} from '../src/utils/site_assistant_observed_values.js';
import {deadlineTranslation} from '../src/utils/site_assistant_turn_projection.js';
import {notationRead,faceSequence,lessonCursor} from '../src/utils/site_assistant_turn_projection.js';
import {inventoryLedger,planeMeasurement} from '../src/utils/site_assistant_dimension_projection.js';
import {deadlineBoundary} from '../src/utils/site_assistant_continuity.js';

describe('evidence scope selection',()=>{
  it('keeps dependent edits and observations in the original order',()=>{
    const a=['我们测了两种材料的回弹，能说明谁更好吗？','把释放高度调成相同。','那样就能证明吗？'];
    expect(boundInquiry(a.slice(-1),a)).toEqual(a);
    expect(evidenceIntent(a)).toBe('inference');
  });
  it('cannot import evidence across a tool request, reset or unrelated task',()=>{
    for(const first of ['查一下今天的实时温度。','把一封信翻译成英文。','上面照片里的公式是什么？']){
      const q='那换成另一种方法行吗？';
      expect(boundInquiry([q],[first,q])).toEqual([q]);
    }
    const prior='我们调查了全班同学的睡眠。';
    for(const q of ['换个话题，我想问怎么测试耳机？','哪一年开始有铁路？'])
      expect(boundInquiry([q],[prior,q])).toEqual([q]);
    expect(evidenceIntent(['实测这个方法有用吗？','查一下官方研究结论。'])).toBeUndefined();
    expect(evidenceIntent(['按我的调查结果，给我做个表格。'])).toBeUndefined();
  });
  it('does not transfer a physical comparison policy to ordinary revisions',()=>{
    expect(evidencePolicy(['改用更礼貌的表达。'])).not.toMatch(/比较方案|测量方法|练习/);
    expect(evidencePolicy(['一组问卷能说明大家都这样吗？'])).toContain('目标总体');
  });
  it('retains the original recipient through time changes until explicitly replaced',async()=>{
    const first='把“傍晚6点前寄给我申请表”译成英文。';
    const q='改成下午3点之前，重写英文。';
    expect(recipientConstraint([first,q])).toMatch(/me/);
    expect(recipientConstraint([first,'收件人改为同学。'])).toBeUndefined();
    const write=vi.fn().mockResolvedValueOnce('Send the form before 3 pm.').mockResolvedValueOnce('Send me the form before 3 pm.');
    const tx=readTransaction(write,()=>[],()=>true);
    expect(await tx.run({type:'translation',rows:[first,q],input:{question:q},guide:''})).toBe('Send me the form before 3 pm.');
    expect(write).toHaveBeenCalledTimes(2);
  });
});

describe('separate evidence and operation across turns',()=>{
  it('retains denominators across alternatives and edits',()=>{
    const rows=['第一组做了30题答对15题，第二组做了10题答对9题，合并正确率？','按等权再取平均呢？'];
    expect(groupedRate(rows)?.value).toContain('70%');
    expect(groupedRate([...rows,'为什么两种结果不同？'])?.value).toContain('题量');
    const change='第一组实际答对21题，合并正确率？';
    expect(groupedRate([...rows,'为何不同？',change])?.value).toContain('75%');
    expect(groupedRate([...rows,change.replace('21','35')])).toBeUndefined();
    expect(groupedRate([...rows,'分别列出各组的正确率'])).toBeUndefined();
  });
  it('uses original positions, not sorted values',()=>{
    const rows=['五个工作日记录为6、8、7、3、6分钟，日均多少？','星期四改为13分钟，日均呢？','中位数呢？'];
    expect(observedValues(rows)?.state.samples).toEqual([6,8,7,13,6]);
    expect(observedValues([...rows,'均值比中位数差几分钟？'])?.value).toContain('大1分钟');
  });
  it('keeps the endpoint policy distinct from presentation',()=>{
    const q='把“周一之前交”翻成英语，不含周一。';
    expect(deadlineTranslation([q.replace('不含','不能包含')])?.inclusive).toBe(false);
    expect(deadlineTranslation([q])?.inclusive).toBe(false);
    expect(deadlineTranslation([q,'周一也可以，重新翻。'])?.inclusive).toBe(true);
  });
  it('treats source independence as a concept without taking navigation',()=>{
    const rows=['转发了两次是否就是两份独立证据？'];
    expect(localConcept([...rows,'它们链接到同一篇文章，独立来源有几个？'])).toContain('原始信源');
    for(const q of ['能把来源链接发我吗？','查一下同一媒体今天的报道？','去哪里找转发记录？'])
      expect(localConcept([...rows,q])).toBeUndefined();
  });
  it('distinguishes learning a language from writing a translation',()=>{
    expect(evidenceIntent(['英文拼写看答案跟读算掌握吗？'])).toBe('assessment');
    expect(evidenceIntent(['怎么用英文回答这道学习题？'])).toBeUndefined();
    expect(evidenceIntent(['转发是否代表独立证据？'])).toBe('inference');
    expect(evidenceIntent(['规定只要人来就开门。门没开说明人没来吗？'])).toBe('deduction');
  });
});

describe('closed operations decline ambiguous or unsupported input',()=>{
  it('resolves the relative stage once in either direction',()=>{
    expect(lessonCursor(['常规 CFOP 里的 PLL 是什么？','它前面的阶段呢？'])).toBe('OLL');
    expect(lessonCursor(['常规 CFOP 里的 PLL 是什么？','上一阶段是什么？','再下一步呢？'])).toBe('PLL');
    expect(lessonCursor(['常规 CFOP 里的十字','上一阶段是什么？'])).toBeUndefined();
  });
  it('distinguishes replacement, append and a mixed face',()=>{
    const history=["F 接着 F' 能抵消吗？","第二步换成 F 怎么化简？"];
    expect(faceSequence(history)?.state.turns).toBe(2);
    expect(faceSequence([...history,'再转 F2 能回到原位吗？'])?.state.turns).toBe(0);
    expect(faceSequence([...history,'再转 B2 能回到原位吗？'])).toBeUndefined();
    expect(faceSequence([...history,'再转 F2 为什么能回到原位？'])).toBeUndefined();
  });
  it('applies only the affected groups and bounds the return quantity',()=>{
    const h=['有五盒，每盒装12支，一共多少支？','两盒各拿走3支，剩下多少支？'];
    expect(inventoryLedger(h)?.value).toBe('54支');
    expect(inventoryLedger([...h,'再放回1支，现有多少支？'])?.value).toBe('55支');
    expect(inventoryLedger([...h,'又归还7支，一共多少支？'])).toBeUndefined();
    expect(inventoryLedger([...h,'卖出1件，现在多少件？'])).toBeUndefined();
  });
  it('consumes an amendment before a separate question',()=>{
    const start='“周三之前寄信”翻成英语。';
    expect(deadlineTranslation([start,'最迟周三，英文怎么说？'])?.inclusive).toBe(true);
    expect(deadlineBoundary([start,'周三也可以吗？怎么翻译？'])).toBe(false);
  });
});

describe('reader handoffs',()=>{
  it('keeps an ordered pair of counts on a change of estimator',()=>{
    const input='两轮分别是20题里答对16题和50题里答对20题，合起来的正确率是多少？';
    expect(groupedRate([input,'两轮权重相等，平均正确率呢？'])?.value).toContain('60%');
  });
  it('uses the latest explicit target language when reviewing a revision',()=>{
    const frame={source:'把“今天开会”翻成英语。',changes:['会议改为下午。'],question:'翻回简体中文。'};
    expect(documentIssues(frame,'今天下午开会。')).not.toContainEqual(expect.stringContaining('仍为英语'));
  });
  it('keeps practice distinct from a ruling, a feature and a new topic',()=>{
    const prior=['初次参赛在家怎么练习整个流程？'];
    expect(competitionRehearsal(prior[0],'zh',[])?.sources).toHaveLength(4);
    expect(competitionRehearsal('怎样练习起表？','zh',prior)?.sources.map(s=>s.href)).toContain('/regulation/full#A4d');
    expect(competitionRehearsal('How to practise stopping the timer?', 'en',prior)?.answer).toContain('Release');
    for(const q of ['比赛练习时按停怎么判罚？','练习起表的功能在哪？','怎么练习起表？'])
      expect(competitionRehearsal(q,'zh',[])).toBeUndefined();
  });
});

describe('closed claims and evidence boundaries',()=>{
  it('keeps conjunctions separate from subject names',()=>{
    expect(comparisonGraph(['阿玫比阿红高，阿青又比阿玫高，谁最高？'])?.value).toBe('阿青');
  });
  it('evaluates complete dimensioned expressions with the operand bank',()=>{
    const q='长方形长23厘米，宽19厘米，面积多少平方厘米？';
    const d=decideTurn(deriveContract(q,[]),q);
    expect(checkedCalculation(d,'(23*19)平方厘米')).toBe('437平方厘米');
    expect(checkedCalculation(d,'(23*18)平方厘米')).toBeUndefined();
  });
  it('uses the named face as reference and refuses a changed viewpoint',()=>{
    expect(notationRead("R 和 R' 哪个是从右往左看逆时针？")).toContain("R'");
    expect(notationRead("L 和 L' 哪个是从右往左看逆时针？")).toBeUndefined();
    expect(notationRead("L2' 再接 L 合起来相当于什么？")).toContain("L'");
    expect(notationRead('R 再接 D 怎么化简？')).toBeUndefined();
  });
  it('tracks the current lesson through a check and discards unrelated context',()=>{
    const rows=['十字怎样检查？','怎么检查侧色？','CFOP 下一步是哪个阶段？'];
    expect(lessonCursor(rows)).toBe('F2L');
    expect(lessonCursor([rows[0],'新问题，出发时间呢？',rows[2]])).toBeUndefined();
    expect(competitionRehearsal('练习停表是单手按还是双手按？','zh',['比赛之前怎么练习？'])?.answer).toContain('双手');
    expect(competitionRehearsal('单手比赛练习停表的要求？','zh',[])).toBeUndefined();
  });
});

describe('independent state and reference projections',()=>{
  it('reads both dimensions after edits and rejects conflicting scales',()=>{
    const log=['一块矩形木板长21厘米宽14厘米，求周长。','长减少3厘米，面积多少？','长宽变为原来的3倍，求周长。'];
    expect(planeMeasurement(log)?.value).toBe('192厘米');
    expect(planeMeasurement([...log,'宽变为1米，面积多少？'])).toBeUndefined();
    expect(planeMeasurement([...log,'长宽扩大两倍，求面积。'])).toBeUndefined();
    expect(planeMeasurement([...log,'长减少55厘米，求周长。'])).toBeUndefined();
  });
  it('distinguishes the verification target from the previous topic',()=>{
    expect(verificationGoal(['两条报道是同源吗？','怎样核查转述的数值？'])?.kind).toBe('value');
    expect(verificationGoal(['怎样知道手顺背对了？'])?.kind).toBe('sequence');
    expect(verificationGoal(['记忆一周后先读原文会怎样？'])?.kind).toBe('retention');
    expect(verificationGoal(['怎样核对手顺？请给我链接。'])).toBeUndefined();
  });
});

it('does not infer a learning method or score from the presence of a cue',()=>{
  expect(verificationGoal(['我在做记忆自测。','老师给了提示，算独立完成吗？'])?.kind).toBe('assistance');
  expect(verificationGoal(['我在做记忆自测。','老师没给提示，算独立完成吗？'])).toBeUndefined();
  expect(verificationGoal(['我在做记忆自测。','能打开提示功能吗？'])).toBeUndefined();
});

it('does not turn an optional experimental design into a requirement',async()=>{
  const rows=['对比两种记忆方法时教材难度不同，能证明第一种更好吗？'];
  const compose=vi.fn().mockResolvedValueOnce('不能。必须采用相同的教材。').mockResolvedValueOnce('不能，教材难度也变了。');
  const turn=readTransaction(compose,()=>[],()=>true);
  expect(await turn.run({type:'concept',rows,input:{},guide:localConcept(rows)!})).toBe('不能，教材难度也变了。');
  expect(compose).toHaveBeenCalledTimes(2);
});

it('does not silently change the independent variable when testing fairness',()=>{
  const rows=['设计一个对照实验。','为了只研究光照的影响，其他变量怎么控制？'];
  expect(verificationGoal([...rows,'两组浇水量不同，公平吗？'])?.target).toBe('光照');
  expect(verificationGoal([...rows,'改成只看浇水量，公平吗？'])).toBeUndefined();
  expect(verificationGoal([...rows,'换个问题，两个实验可比吗？'])).toBeUndefined();
});
