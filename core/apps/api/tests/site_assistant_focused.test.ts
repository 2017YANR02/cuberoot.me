import {expect,it} from 'vitest';
import {correctedAo5} from '../src/utils/site_assistant_calculation.js';
import {featureHelp} from '../src/utils/site_assistant_feature_help.js';
import {focusedTopic,focusedConversation,usableFocusedReply,formatFocusedReply,editedPracticeRate,sharedInventory,rotationTime,metricExample,pairedMedians,directionDrill,sampleComparison} from '../src/utils/site_assistant_focused.js';

const turns=(...items:string[])=>items.map(content=>({role:'user' as const,content}));
it('keeps unrelated equipment questions out of connected device support',()=>{
  const history=turns('怎样分组让全班轮流用魔方？');
  const q='如果两颗魔方借走，剩下时间每人上手时间上限？';
  expect(featureHelp(q,history)).toBeUndefined();
  expect(focusedConversation(q,history)).toBe(true);
  for(const query of ['换成查我的成绩','打开训练页面','帮我联网查一下今天的公告','继续算 WCA 排名','查看最新判罚规则'])
    expect(focusedConversation(query,history)).toBe(false);
  expect(usableFocusedReply('NEED_TOOLS')).toBe(false);
  expect(usableFocusedReply('[[news:test]]')).toBe(false);
});
it('keeps an earlier DNF when a different attempt is restored and a third is penalized',()=>{
  const history=turns('记了五次 10、11、12、13、14，去掉最快最慢后的平均多少？');
  const current=(q:string)=>{
    const text=correctedAo5(q,history,'zh');
    history.push(...turns(q));
    return text;
  };
  expect(current('末尾那把改成 DNF，剩下几把参与平均，结果是多少？')).toContain('12.00 秒');
  expect(current('第三把也没完成，现在这个平均有效吗？')).toContain('Ao5 = DNF');
  expect(current('恢复第三把，第一把加两秒，再帮我重算一次。')).toContain('12.00, 11, 12, 13, DNF');
  expect(current('第五把加两秒')).toBeUndefined();
});

it('calculates both the shared pool and the actual group clock',()=>{
  const history=turns('有12名学员、4颗魔方，怎么分组？','总共只有32分钟，前2分钟示范，剩下每人练多久？');
  const loan='若一颗魔方借走，每人上手时间一样，最多能练多久？';
  expect(rotationTime(loan,history)).toContain('7 分钟 30 秒');
  expect(rotationTime('还是原来四颗，每人少练两分钟，剩下的时间一起交流，有几分钟？',[...history,...turns(loan)])).toContain('6 分钟交流');
  expect(rotationTime('老师也参加了，现在呢？',history)).toBeUndefined();
});
it('tracks the revised allocation and rounds only after applying existing stock',()=>{
  const h=turns('社团印了55张卡，每人发4张，10人领到后还剩几张？','每人再发一张，还剩多少？');
  const arrival='又来了两位同学，新同学也领相同数量，要再印几张？';
  expect(sharedInventory(arrival,h)).toContain('还缺 5 张');
  expect(sharedInventory('每版能印4张，至少印几版，会剩几张？',[...h,...turns(arrival)])).toContain('2 版，余 3 张');
});
it('retains the denominator and strictness separately and checks the stated count',()=>{
  const h=turns('记录为8、9、DNF、10秒，单次低于9秒有几把，达标率按全部四把算。','刚好9秒也算，分母不动。');
  expect(editedPracticeRate('分母只取完成的，保留两位。',h)).toContain('66.67%');
  expect(editedPracticeRate('分母只取完成的，保留三位小数。',h)).toContain('66.667%');
  expect(editedPracticeRate('分母只取完成的，保留三位小数。',turns(h[0].content.replace('四把','六把')))).toBeUndefined();
});
it('does not mix the two metrics or recompute from model prose',()=>{
  const h=turns('比较最快单次和平均，怎么判断进步才公平？','举例让两人各赢一项。');
  expect(metricExample('按平均快了多少秒？',h)).toContain('乙快 3 秒');
  expect(metricExample('换个真实选手比较',h)).toBeUndefined();
});

it('removes a single duplicate maximum and leaves the other median unchanged',()=>{
  const h=turns('比较两组用时的中位数。甲组 7、8、11、11，乙组 9、10、12、16。','把甲组最慢的一把删除，只算甲组现在的中位数。');
  expect(pairedMedians('乙组不动，重新比较，差值变成多少？',h)).toContain('甲组中位数为 8，乙组中位数为 11。甲组用时更短，相差 3。');
  expect(pairedMedians('去掉最慢两把',h)).toBeUndefined();
});

it('uses the number of participants and the available time when switching formats',()=>{
  const h=turns('教新手认记号，拧反了，设计纠错游戏。','有9个人，怎么分组？','游戏改成六分钟，确保每人转一次。');
  const answer=directionDrill('帮我改成可以直接念的三句。',h);
  expect(answer).toContain('3 个两人组');
  expect(answer).toContain('120 秒');
  expect(answer?.match(/。/g)).toHaveLength(3);
  expect(directionDrill('帮我改成英文',h)).toBeUndefined();
  expect(sampleComparison('每天20分钟，给一个对照计划。',turns('偶然一把快能代表整体水平吗？','两日打乱难度的影响怎么减小？'))).toContain('练习 16 分钟');
});

it('distinguishes typical performance from spread and respects requested evidence',()=>{
  expect(metricExample('最快单次与平均，用哪个比较进步才公平？',[])).toContain('各把的波动');
  expect(metricExample('最快单次与平均，用哪个比较进步才公平？请举例。',[])).toBeUndefined();
});

it('keeps significant zeros in an answer-only difference and preserves other outputs',()=>{
  const q='只给这组的差距，保留两位小数。';
  expect(formatFocusedReply(q,'10.34 - 9.14 = 1.20 秒。')).toBe('1.20秒');
  for(const text of ['5 - 3 = 1秒','5 - 3 = 2秒。另一组也是如此。','5:03 - 4:55 = 8秒'])
    expect(formatFocusedReply(q,text)).toBe(text);
  expect(formatFocusedReply('给出算式和差值','5 - 3 = 2秒')).toBe('5 - 3 = 2秒');
});

it('resets a lookup for a new standalone question, including subsequent edits only',()=>{
  const earlier=turns('请查 RFC 9114 的作者。');
  const seed='买9张票，每张12元，总价只给数字。';
  expect(focusedTopic('另起话题：'+seed,earlier)).toEqual({question:seed,history:[]});
  const h=[...earlier,...turns('换个问题，'+seed),{role:'assistant' as const,content:'108'}];
  expect(focusedTopic('改成7张，总价只给数字。',h)?.history).toEqual([...turns(seed),h.at(-1)]);
  for(const q of ['另一个问题，根据上文写一条通知。','新问题：联网查资料。','改成7张。','换个问题：把刚才内容翻译成英文。']){
    expect(focusedTopic(q,earlier)).toBeUndefined();
  }
});

it('keeps supplied exercises local until a follow-up requires external evidence',()=>{
  for(const [seed,edit] of [
    ['两组分别有12人平均6分，18人平均8分。全体平均多少？','改成两组人数相等呢？'],
    ['盒子里有5个红球、4个黄球，摸两次不放回的概率怎么求？','改成每次都放回呢？'],
    ['设计个简单对照，看看背景声是否影响学习。','如果材料难度不同呢？'],
  ]){
    expect(focusedConversation(seed,[]),seed).toBe(true);
    expect(focusedConversation(edit,turns(seed)),edit).toBe(true);
    expect(focusedConversation('联网查找最新论文',turns(seed,edit))).toBe(false);
  }
});
