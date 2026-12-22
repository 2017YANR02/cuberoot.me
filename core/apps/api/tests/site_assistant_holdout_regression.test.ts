import {expect,it} from 'vitest';
import {reviseEnglishDeadline,inverseMultiple,pairedSeconds,twoSetCount,weeklyJourney} from '../src/utils/site_assistant_focused.js';
import {researchScope} from '../src/utils/site_assistant_research.js';
import {practiceDialogueAnswer} from '../src/utils/site_assistant_practice_series.js';
const users=(...questions:string[])=>questions.map(content=>({role:'user' as const,content}));

it('inherits a document family without dropping a hyphenated field',()=>{
  const scope=researchScope(['从 PEP 官网找出 681 和 695 两篇的英文标题和 Python-Version。']);
  expect(scope?.docs.map(d=>d.label)).toEqual(['PEP 681','PEP 695']);
  expect(scope?.questions.join(' ')).toContain('Python 版本');
});

it('preserves the set being counted and reduces the edited fraction',()=>{
  const first='20人，10人选甲，8人选乙，3人两项都选。至少选一项的有几人？';
  const neither='两项都不选呢？只报数字';
  const edit='重叠人数从3改成4，总人数不变。';
  expect(twoSetCount(first,[])).toBe('15 人。');
  expect(twoSetCount(neither,users(first))).toBe('5');
  expect(twoSetCount(edit,users(first,neither))).toBe('6 人。');
  expect(twoSetCount('只选乙不选甲的占全体多少？给最简分数。',users(first,neither,edit))).toBe('1/5');
  expect(twoSetCount('重叠改为9，其他不变。',users(first))).toBeUndefined();
});

it('counts zero-window singletons after DNF and applies subsequent equalities',()=>{
  const first=practiceDialogueAnswer('按记录顺序 7.1、7.9、8.0、DNF、7.4。每把低于8秒，连续两把算一窗，可重叠，分别列每段起止和窗口数。');
  expect(first?.answer).toBe('1-2:1,5-5:0');
  const second=practiceDialogueAnswer('等于门槛也达标，只给窗口总数。',first?.scope);
  expect(second?.answer).toBe('2');
});

it('keeps journey exceptions across turns and refuses ambiguous edits',()=>{
  const turns=['校车周二至周五每天往返两趟，单程8千米，一周跑多少公里？','周四停运，重算。','周五改为往返1趟。'];
  expect(weeklyJourney(turns)).toContain('80 公里');
  expect(weeklyJourney([...turns,'单程次数只给数字'])).toBe('10');
  expect(weeklyJourney([...turns,'停半天呢'])).toBeUndefined();
});

it('keeps the retained operands when the subtraction direction changes',()=>{
  const turns=['甲 8.91、7.10，乙 9.00、7.10。请算每把甲减乙的秒差和总净差。','换成乙减甲，逐把列出。'];
  expect(pairedSeconds(turns)).toMatchObject({direction:'乙减甲',size:2,answer:expect.stringContaining('+0.09、0.00')});
  expect(pairedSeconds([...turns,'最后一把不算，方向不变，一共差多少？'])?.size).toBe(1);
  expect(pairedSeconds([...turns,'取绝对值'])).toBeUndefined();
  expect(pairedSeconds([turns[0].replace('甲减乙','乙减丙')])).toBeUndefined();
});

it('checks both predicates and refuses to propagate an invalid counterexample',()=>{
  const turns=['用整数能被 12 和 4 整除的关系举例。','举个逆命题的正整数反例。','这样的最小两位正整数是多少？只给数字。'];
  expect(inverseMultiple(turns,[{role:'assistant',content:'例如 8'}])?.answer).toBe('16');
  expect(inverseMultiple(turns,[{role:'assistant',content:'取 **n＝8**。'}])?.answer).toBe('16');
  expect(inverseMultiple(turns,[{role:'assistant',content:'例如 12'}])).toBeUndefined();
  expect(inverseMultiple([turns[0],'给个逆命题的奇数正整数反例。',turns[2]],[{role:'assistant',content:'例如 8'}])).toBeUndefined();
});

it('preserves surrounding facts in a deadline edit and rejects ambiguous revisions',()=>{
  const h=[...users('翻译为英语'),{role:'assistant' as const,content:'Could you submit the form tomorrow morning, as the office is closed?'}];
  expect(reviseEnglishDeadline('提交期限改为周二中午前。',h)).toBe('Could you submit the form before noon on Tuesday, as the office is closed?');
  expect(reviseEnglishDeadline('期限改为周二中午前，还要改成周三。',h)).toBeUndefined();
  expect(reviseEnglishDeadline('期限改为周二中午前。',[...h,{role:'assistant',content:'Submit tomorrow. Return tomorrow.'}])).toBeUndefined();
});
