import {expect,it} from 'vitest';
import {settleFocusedLayout,editedTimeSeries,resolvedFocusedAnswer,exactTaskOutput,focusedTask,focusedIssues,quantityFacts} from '../src/utils/site_assistant_task.js';
import {titleEdits,focusedConversation,formatFocusedReply} from '../src/utils/site_assistant_focused.js';
import {publisherPage} from '../src/utils/site_assistant_public_document.js';

const turns=(...s:string[])=>s.map(content=>({role:'user' as const,content}));
it('tracks changes separately from a hallucinated draft',()=>{
  const task=focusedTask('改为两行，集合挪到18:45',[
    ...turns('群通知周一18:20集合','换到周三'),
    {role:'assistant',content:'周四19:00'}]);
  expect(task.facts).toEqual({weekday:'周三',time:'18:45'});
  expect(focusedIssues(task,'周四19:00')).toEqual(expect.arrayContaining(["lines: 2","check 周三","check 18:45","unchanged revision"]));
  expect(focusedIssues(task,'周三\n18:45集合')).toEqual([]);
});
it('recomputes from corrected operands and rejects mixed units',()=>{
  const q=['买18本，每本2.75元，一共多少钱？','改成14本','每本改为1.05元，总价呢？'];
  expect(quantityFacts(q)).toMatchObject({count:14,each:1.05,total:14.7,unit:'元'});
  expect(quantityFacts([...q,'再打折'])).toBeUndefined();
  expect(quantityFacts(['3个人，每人8分钟，同时开始'])).toBeUndefined();
  expect(focusedIssues(focusedTask(q[2],turns(...q.slice(0,2))),'12元')).toContain('verify total and units');
});

it('keeps original order through replacement, append and sort',()=>{
  const questions=['12、15、11秒的中位数？','第一把改为10.5秒','再加一把13秒'];
  expect(editedTimeSeries(questions)).toEqual({inputSeconds:[10.5,15,11,13],fastestFirst:[10.5,11,13,15],medianSeconds:12});
  expect(exactTaskOutput(focusedTask('只按快到慢列用时',turns(...questions)))).toBe('10.5、11、13、15');
  expect(editedTimeSeries([...questions,'第九把改成9秒'])).toBeUndefined();
  expect(editedTimeSeries([...questions,'第三把改成DNF'])).toBeUndefined();
  expect(exactTaskOutput(focusedTask('每本换成1.20元，合计只写数字',turns('8本，每本3.25元，总共多少？')))).toBe('9.6');
});
it('follows a referenced document without changing publishers or swallowing a new lookup',()=>{
  const url='https://www.python.org/downloads/release/python-392/';
  expect(publisherPage('这页中的 PEP 585 是什么？',url)).toBe(url);
  expect(publisherPage('第三位作者呢？',url)).toBe(url);
  expect(publisherPage('改查 PEP 585 原文',url)).toBe('https://peps.python.org/pep-0585/');
  expect(publisherPage('第三位？','https://invalid.example.com')).toBeUndefined();
});
it('supports invitation revisions without diverting official lookups',()=>{
  const first='Write a brief invitation to a picnic.';
  expect(focusedConversation('Move it to Friday.',turns(first))).toBe(true);
  expect(focusedConversation('Search for official news',turns(first))).toBe(false);
  expect(formatFocusedReply('只给最简分数','计算结果为 12/18。')).toBe('2/3');
});
it('updates relative times only once and computes differences in tenths of a yuan',()=>{
  const past=turns('群消息，周五14:55开始','往后挪10分钟');
  expect(focusedTask('翻译成英文',past).facts).toEqual({weekday:'周五',time:'15:05'});
  const order=turns('买20本，每本4.60元，合计多少？','变成30本','每本改为3.00元');
  expect(exactTaskOutput(focusedTask('和第一笔差几角？',order))).toBe('少付 20 角。');
  expect(exactTaskOutput(focusedTask('再加5元运费，总价只写数字',order))).toBeUndefined();
  expect(formatFocusedReply('直接写商和余数','19÷6=3……1')).toBe('商3，余数1。');
});
it('preserves the chosen ordered activity and edits only the alternatives',()=>{
  const plan=titleEdits('保留第一条，后两条换新',[
    ...turns('来三条破冰建议'),{role:'assistant',content:'1. 猜谜\n2. 写字\n3. 做操'}]);
  expect(plan?.apply('1. 折纸\n2. 猜谜\n3. 画画')).toBe('1. 猜谜\n2. 折纸\n3. 画画');
});
it('folds a generated heading without losing the body and carries the last metric',()=>{
  const copy=focusedTask('请分成两行',turns('写个群消息'));
  expect(settleFocusedLayout(copy,'【换书通知】\n明天到校。\n自带书。')).toBe('【换书通知】明天到校。\n自带书。');
  const task=focusedTask('压成一句自查问题',[
    ...turns('怎么练预判？','给个指标，三天后怎么检查？'),
    {role:'assistant',content:'记录平均每次复原的停顿次数。'}]);
  expect(exactTaskOutput(task)).toMatch(/三天后.*停顿次数/);
  expect(focusedIssues(focusedTask('翻译成英文：再试一次',[]),'Try it.')).not.toEqual([]);
});
it('does not promote changes by a delta to a replacement quantity',()=>{
  const order=['订10盒，每盒3元，总共多少元？'];
  expect(quantityFacts([...order,'再买4盒'])).toBeUndefined();
  expect(quantityFacts([...order,'增加到14盒'])).toMatchObject({total:42});
  expect(quantityFacts([...order,'每盒改为3个'])).toBeUndefined();
});
it('keeps counterexamples consistent and leaves supplied samples intact',()=>{
  const q='举例说明速度和正确率的区别';
  expect(exactTaskOutput(focusedTask(q,[]))).toMatch(/60%.*90%.*3 道/);
  expect(exactTaskOutput(focusedTask(q+'，用15道题',[]))).toBeUndefined();
  expect(focusedIssues(focusedTask('给同学提供活动建议',[]),'介绍工作岗位')).toHaveLength(1);
});
it('applies venue changes but keeps conditional alternatives',()=>{
  const h=turns('写条通知，周四在阅览室集合');
  const task=focusedTask('场地换到音乐厅，开始时间不变',h);
  expect(settleFocusedLayout(task,'周四在阅览室集合')).toBe('周四在音乐厅集合');
  expect(focusedTask('如果下雨，场地换到音乐厅',h).facts.place).toBeUndefined();
});
it('rejects restated activities with the same name',()=>{
  const plan=titleEdits('保留第一条，后两条换新',[
    ...turns('三条活动建议'),{role:'assistant',content:'1. 玩“画图接龙”游戏\n2. 跳绳\n3. 散步'}]);
  expect(plan?.apply('集体画图接龙\n猜谜\n折纸')).toBe('1. 玩“画图接龙”游戏\n2. 猜谜\n3. 折纸');
});

it('keeps revisions of supplied exercises local without suppressing live requests',()=>{
  const h=turns('从上午7点到9点，途中歇了20分钟，走了多久？');
  expect(focusedConversation('休息改成一刻钟',h)).toBe(true);
  expect(focusedConversation('再查上午天气',h)).toBe(false);
  expect(focusedConversation('帮我把“由于天气的原因改期”改得通顺一些',[])).toBe(true);
  expect(focusedConversation('替我写公告，要查明天的天气',[])).toBe(false);
  expect(focusedConversation('要劝朋友休息，发一段话',[])).toBe(true);
  expect(focusedConversation('候场很紧张有什么建议？',[])).toBe(true);
  expect(focusedConversation('今年选手有18人，每人平均多少比赛？',[])).toBe(false);
});
it('separates a logical edit from a boundary edit and declines unsupported operations',()=>{
  const q='公平骰子投一次，奇数且小于3的概率是多少？';
  const h=turns(q,'且改成或，列出结果');
  const t=focusedTask('小于3改成小于等于4，列出点数',h);
  expect(t.die?.qualifyingFaces).toEqual([1,2,3,4,5]);
  expect(focusedIssues(t,'点数为1、3。')).toContain('check the qualifyingFaces list');
  expect(focusedTask('小于2改成小于等于4',h).die).toBeUndefined();
  expect(focusedTask('改成掷两次',h).die).toBeUndefined();
  expect(focusedTask('两颗公平骰子，奇数或小于3',[]).die).toBeUndefined();
  expect(focusedIssues(focusedTask('12人平均分成两组',[]),'每组6人，含2名带队和3名新人')).toContain('verify per-group headcount and subtotals');
});
it('keeps metadata and pronouns bound to a validated publisher, without capturing a different subject',()=>{
  const uri='https://www.iana.org/help/example-domains';
  for(const s of ['我可以使用它们吗？','同一段中还说了什么？','该文档的编辑是？'])expect(publisherPage(s,uri)).toBe(uri);
  for(const s of ['现在几点？','新问题，比赛成绩是什么？',uri+'?other=1',uri+'/../secret','https://www.iana.org/help/other'])expect(publisherPage(s,uri)).toBeUndefined();
  expect(publisherPage('查 RFC 1952 的作者',uri)).toBe('https://www.rfc-editor.org/rfc/rfc1952.html');
});
it('verifies corrected time, initial groups and earlier work without accepting ambiguous time intervals',()=>{
  const h=turns('从8:25到10:11，休息15分钟，实际多久？','休息改成二十一分钟。');
  expect(focusedTask('结束提前了5分钟',h).interval).toEqual({start:'8:25',end:'10:06',activeMinutes:80,restMinutes:21});
  expect(focusedTask('再加半小时',h).interval).toBeUndefined();
  expect(focusedTask('从23:30到1:12休息5分钟',[]).interval).toBeUndefined();
  expect(focusedTask('有24人，四分之三新学员，其余老师，平均分成两组',[]).initialSplit?.perGroup)
    .toEqual({count:2,total:12,first:9,rest:3});
  expect(focusedTask('20人，三分之二新学员，其余老师',[]).initialSplit).toBeUndefined();
  const task=focusedTask('最早呢？',[...turns('原有15本，借了6本'),{role:'assistant',content:'9本'},...turns('借了4本'),{role:'assistant',content:'5本'}]);
  expect(task.earlierWork).toEqual([{afterTurn:1,text:'9本'}]);
});
it('uses the corrected interval once and respects short practice time budgets',()=>{
  const run=focusedTask('结束提前5分钟，起点不变？',turns('散步从6:12到7:10，休息10分钟，实际走了多久？'));
  expect(settleFocusedLayout(run,'38分钟')).toMatch(/6:12.*7:05.*43 分钟/);
  const short=focusedTask('时间只有20秒',turns('候场时怎么放松？'));
  expect(settleFocusedLayout(short,'吸气3秒，呼气5秒，重复5次，总计40秒。')).toBe('吸气3秒，呼气5秒，重复2次，总计16秒。');
  expect(settleFocusedLayout(short,'吸气三秒，呼气四秒，重复三次。')).toBe('吸气三秒，呼气四秒，重复2次。');
  expect(settleFocusedLayout(short,'每组热身6秒，重复4次。')).toBe('每组热身6秒，重复4次。');
  expect(focusedConversation('2009ABCD01 的参赛总数呢？',[])).toBe(false);
});
it('declines uncertain updates and does not reformat unrelated follow-ups',()=>{
  const h=turns('从10:15到11:10，休息10分钟，实际多久？');
  expect(settleFocusedLayout(focusedTask('起点推迟4分钟，还差几分钟？',h),'对比结果')).toBe('对比结果');
  expect(focusedTask('休息改回最初时长',h).interval).toBeUndefined();
  expect(focusedTask('从14:88到15:23，休息5分钟',[]).interval).toBeUndefined();
  expect(focusedTask('有10人，一半是新手，其余老手',[]).initialSplit).toBeUndefined();
  expect(focusedConversation('明天会下雨吗，写一份天气预报',[])).toBe(false);
});
it('applies known inventory movements but not a hypothetical quantity',()=>{
  const h=turns('现有60张卡，蓝卡占三分之一，其余都是红卡。','新增5张蓝卡。');
  const task=focusedTask('还要添多少张蓝卡才能正好一半？',h);
  expect(task.currentSplit).toMatchObject({category:'蓝卡',first:25,rest:40,total:65,additionalToReachHalf:15});
  expect(focusedIssues(task,'要添20张。')).toContain('check additionalToReachHalf against the updated count, not the initial count');
  expect(focusedTask('买了2张红卡',h).currentSplit).toBeUndefined();
  expect(focusedTask('如果换成20张蓝卡？',h).currentSplit).toBeUndefined();
});
it('separates clauses when removing duplicated causal wording',()=>{
  const t=focusedTask('把“由于积雪的原因导致道路封闭”改得通顺。',[]);
  expect(settleFocusedLayout(t,'因积雪道路封闭。')).toBe('因积雪，道路封闭。');
});
it('keeps the task boundary around lookup requests',()=>{
  const history=turns('请给我两个上场前放松的办法');
  for(const question of ['帮我查官网原文','他的个人主页是哪个？','查一下明天的天气预报','打开我的训练记录'])expect(focusedConversation(question,history)).toBe(false);
  expect(publisherPage('它的成绩排名是多少？','https://www.iana.org/help/example-domains')).toBeUndefined();
});

it('applies cumulative time edits once, including Chinese amounts and changes of room',()=>{
  const first='帮我拟一则群通知，周六17:55在西厅集合。';
  const prior=[...turns(first,'会场临时换成东厅，其余不动。'),{role:'assistant' as const,content:'周六17:55在东厅集合，带齐材料。'}];
  const task=focusedTask('往后挪二十五分钟，其他照旧。',prior);
  expect(task.facts).toEqual({time:'18:20',weekday:'周六',place:'东厅'});
  expect(settleFocusedLayout(task,'周六18:45在东厅集合。')).toBe('周六18:20在东厅集合，带齐材料。');
  expect(focusedTask('提前三分钟',turns(...task.turns)).facts.time).toBe('18:17');
  expect(focusedTask('先提前十分钟，再顺延二十分钟',prior).facts.time).toBeUndefined();
  expect(focusedTask('往后挪十分钟',turns('拟一则周一23:55的通知')).facts).toEqual({});
  const mixed=focusedTask('顺延十分钟，增加自带水杯的提醒。',prior);
  expect(settleFocusedLayout(mixed,'请带水杯。')).toContain('水杯');
});

it('does not replace a compliant multi-line answer with a single-line calculation',()=>{
  const task=focusedTask('24人，6人一组同时进行，每人轮流发言50秒，多久？用两行回答。',[]);
  expect(task.schedule?.elapsed).toBe(300);
  const draft='每组6人轮流发言，共300秒。\n4组同时进行，全场共5分钟。';
  expect(settleFocusedLayout(task,draft)).toBe(draft);
});

it('keeps English room, weekday and clock constraints through a local room change and a delay',()=>{
  const h=turns('写份通知，周日13:45在北楼201集合。','改到西楼 408，其余不变。','再延后30分钟，别的不要动。');
  const t=focusedTask('用英文改写最新的通知。',h);
  expect(t.facts).toEqual({time:'14:15',place:'西楼408',weekday:'周日'});
  expect(focusedIssues(t,'Meet Sunday at 2:15 p.m. in West Building, Room 408.')).toEqual([]);
  expect(focusedIssues(t,'Meet Saturday at 2:15 a.m. in Room 201.')).toEqual(expect.arrayContaining([
    'retain weekday 周日','retain room 408','retain time 14:15']));
  expect(focusedIssues(t,'Meet on Sunday in Room 408.')).toContain('retain time 14:15');
  expect(focusedTask('改到下午三点。',h).facts.place).toBe('西楼408');
  expect(focusedTask('如果延后20分钟呢？',h).facts.time).toBeUndefined();
});

it('keeps a simple room edit local and preserves every other word without swallowing a second instruction',()=>{
  const h=[...turns('给周六12:10排练写群通知，地点南楼206。'),{role:'assistant' as const,content:'周六12:10南楼206排练，请带谱。'}];
  expect(settleFocusedLayout(focusedTask('改到北楼 401，别的不要动。',h),'缺项')).toBe('周六12:10北楼401排练，请带谱。');
  const extended=focusedTask('改到北楼401，并补充自带饮用水。',h);
  expect(settleFocusedLayout(extended,'周六12:10北楼401排练，请带谱和饮用水。')).toContain('饮用水');
});

it('answers a bare updated median in original input order without reducing compound requests',()=>{
  const h=turns('已知10、14、8、6秒，中位数只给数字。');
  expect(resolvedFocusedAnswer(focusedTask(h[0].content,[]))).toBe('9');
  expect(resolvedFocusedAnswer(focusedTask('第三把改为10.001秒，中位数只要数字。',h))).toBe('10.0005');
  expect(resolvedFocusedAnswer(focusedTask('追加一把11秒，只报中位数的数值。',h))).toBe('10');
  for(const q of ['给出范围和中位数只给数字。','解释计算过程，中位数只要数字。','剔除第一把，中位数只报数字。','第三把改为DNF，中位数只要数字。']){
    expect(resolvedFocusedAnswer(focusedTask(q,h)),q).toBeUndefined();
  }
});

it('rejects loss of time or verification details across rewrites, including English',()=>{
  const h=turns('帮忙写微信婉拒周五晚上的聚餐。','给朋友，口语一点。');
  const t=focusedTask('出一版英文。',h);
  expect(focusedIssues(t,"Sorry I can't make it on Friday.")).toContainEqual(expect.stringContaining('evening'));
  expect(focusedIssues(t,"Sorry I can't make dinner on Friday.")).toEqual([]);
  const notice=focusedTask('认领地点加上前台。',turns('写失物招领，拾到一只水杯。','让失主说出品牌和颜色。'));
  expect(focusedIssues(notice,'请到前台说出品牌，认领水杯。')).toContainEqual(expect.stringContaining('颜色'));
  expect(focusedIssues(notice,'请到前台说出品牌和颜色，认领水杯。')).toEqual([]);
  const request=focusedTask('Write a note to borrow a drill on Tuesday.',[]);
  expect(focusedIssues(request,'May I borrow your drill on Tuesday for a home repair?')).toContainEqual(expect.stringContaining('invented reason'));
  expect(focusedIssues(request,'May I borrow your drill on Tuesday?')).toEqual([]);
});

it('keeps ambiguous numeric edits and incomplete lists out of exact median answers',()=>{
  for(const seed of ['4秒、5秒、8秒和10秒，中位数只给数字。','五次记录9、7、8、6秒，中位数只给数字。']){
    expect(editedTimeSeries([seed])).toBeUndefined();
  }
  const first='4次记录9、7、8、6秒，中位数只给数字。';
  expect(editedTimeSeries([first])?.medianSeconds).toBe(7.5);
  for(const change of ['第二把不改为4秒。','先删除第一把。','第三把时间改成缩短2秒。']){
    expect(editedTimeSeries([first,change]),change).toBeUndefined();
  }
});

it('does not expose withheld details or keep a verification request the user cancelled',()=>{
  const h=turns('写失物招领，图书馆捡到一支红色钢笔。','删掉颜色，让失主描述颜色。');
  const current=focusedTask('改为简短口吻。',h);
  expect(focusedIssues(current,'拾到红色钢笔，请描述颜色。')).toContainEqual(expect.stringContaining('withheld'));
  expect(focusedIssues(focusedTask('不用描述颜色了。',h),'在图书馆捡到钢笔，请失主前来认领。')).toEqual([]);
});

it('treats an explicit display order change as a view, not a reindexing operation',()=>{
  const h=['7、10、6秒，中位数多少？','改为从小到大排序，只给用时。'];
  expect(exactTaskOutput(focusedTask(h[1],turns(h[0])))).toEqual('6、7、10');
  expect(editedTimeSeries([...h,'第一把改为9秒。'])?.inputSeconds).toEqual([9,10,6]);
  expect(editedTimeSeries([...h,'改成升序，去掉最后一个。'])).toBeUndefined();
});

it('validates each title against its own length and resets that scope on a total limit',()=>{
  const seed='写两条海报标题，每条不超过6字。';
  const pair='一起做纸船\n周末折纸花';
  const task=focusedTask(seed,[]);
  expect(focusedIssues(task,pair)).toEqual([]);
  expect(focusedIssues(task,'一起做一只纸船\n折纸花')).toContain('per line max characters: 6');
  expect(focusedIssues(focusedTask('总共不超过6字',turns(seed)),pair)).toContain('max characters: 6');
});

it('allows a preserved venue in translated text without allowing the whole Chinese draft',()=>{
  const task=focusedTask('翻成英文，地点仍用中文原名。',turns('写一条通知，周一在白鹭厅集合。'));
  expect(task.facts.place).toBe('白鹭厅');
  expect(focusedIssues(task,'Meet at 白鹭厅 on Monday.')).toEqual([]);
  expect(focusedIssues(task,'周一在白鹭厅集合。')).toContain('English only');
  expect(focusedIssues(task,'Meet on Monday.').length).toBeGreaterThan(0);
});

it('detects unchanged drafts when switching to a test question and answer',()=>{
  const answer='在到站前减速时，人会向前倾。';
  const task=focusedTask('再给一个问题，另起一行写参考答案。',[
    ...turns('给小孩解释为什么减速时会向前倾。'),{role:'assistant',content:answer}]);
  expect(focusedIssues(task,answer)).toEqual(expect.arrayContaining([expect.stringMatching(/Stale/),'lines: 2']));
  expect(focusedIssues(task,'车减速时人往哪边倾？\n向前，因为人会保持原来的运动状态。')).toEqual([]);
});

it('checks plain unweighted example statistics with a shared unit and respects unrelated measurements',()=>{
  const task=focusedTask('举个例子说明算术平均和中位数的区别。',[]);
  expect(settleFocusedLayout(task,'排队用时1、2、3、4、20分钟。均值8，中位数4。')).toBe('排队用时1、2、3、4、20分钟。均值6，中位数3。');
  const mixed='排队用时1、2、3、4、20分钟。均值360秒，中位数180秒。';
  expect(settleFocusedLayout(task,mixed)).toBe(mixed);
});

it('uses the actual original sample for a single outlier edit and a subsequent comparison',()=>{
  const seed='等车时举个四个数字的例子，说说极端值对均值和中位数的影响。';
  const edit='将最大值加倍，重新计算。';
  const comparison='哪个变化更小，为什么？';
  const messages=[...turns(seed),{role:'assistant' as const,content:'等候时间为 2、4、6、20 分钟。'}];
  const revised=resolvedFocusedAnswer(focusedTask(edit,messages));
  expect(revised).toContain('2、4、6、40 分钟，平均数为 13 分钟，中位数为 5 分钟');
  const updated=[...messages,...turns(edit),{role:'assistant' as const,content:revised!}];
  expect(resolvedFocusedAnswer(focusedTask(comparison,updated))).toContain('从 8 变为 13 分钟');
  expect(resolvedFocusedAnswer(focusedTask('将最大值减半，重新计算。',messages))).toBeUndefined();
  expect(resolvedFocusedAnswer(focusedTask('另算一下方差。',updated))).toBeUndefined();
});

it('retains the starting weekday and subject in a translated rescheduling request',()=>{
  const task=focusedTask('改成一句中文短信',turns('帮我写英文邮件，请把周二的会议移到周三上午。','改成周四中午。'));
  expect(focusedIssues(task,'请问周四中午可以吗？').join()).toContain('周二');
  expect(focusedIssues(task,'周二的会议能改到周四中午吗？')).toEqual([]);
});

it('includes equal means and avoids dropping compound requests',()=>{
  const q='什么情况下可以直接平均两个组均值';
  expect(resolvedFocusedAnswer(focusedTask(q,[]))).toMatch(/人数相同或.*均值相同/);
  expect(resolvedFocusedAnswer(focusedTask(q+'，请举例',[]))).toBeUndefined();
});

it('corrects omissions on back translation without reintroducing removed information',()=>{
  const history=turns('想婉拒周五晚上的聚餐，写一条短信。','改成英文。');
  expect(focusedIssues(focusedTask('换回中文，保留谢意。',history),'谢谢，我周五晚上去不了。').join()).toContain('聚餐');
  expect(focusedIssues(focusedTask('换回中文，别提聚餐。',history),'谢谢，我周五晚上去不了。')).toEqual([]);
});

it('puts an explicit answer and reason together without dropping either',()=>{
  const task=focusedTask('设计一道判断题，下一行附答案和理由。',turns('讲讲惯性。'));
  expect(settleFocusedLayout(task,'物体有惯性。答案：对。\n理由：物体会保持其运动状态。'))
    .toBe('物体有惯性。\n答案：对。 理由：物体会保持其运动状态。');
});

it('checks the subject of each separately limited title without affecting free writing',()=>{
  const task=focusedTask('写两条展览标题，主题是用旧布做书包，每条最多9字。',[]);
  expect(focusedIssues(task,'旧布书包展\n巧手新天地').join()).toContain('书包');
  expect(focusedIssues(task,'旧布书包展\n书包里的旧布')).toEqual([]);
  expect(focusedIssues(focusedTask('只改第二条，改成一个问题。',turns(task.turns[0])),'旧布书包展\n旧布能变什么？')).toEqual([]);
});

it('compares anticipation fairly without treating a rate as a speed correction',()=>{
  const h=turns('练习时常漏看下一步，请安排八分钟训练。');
  const result=resolvedFocusedAnswer(focusedTask('如何公平对比两次表现？',h));
  expect(result).toMatch(/相同速度.*观察.*速度不同/);
  expect(resolvedFocusedAnswer(focusedTask('如何公平对比，另外给我一套训练计划。',h))).toBeUndefined();
  expect(resolvedFocusedAnswer(focusedTask('漏看率怎么计算？',h))).toBeUndefined();
});

it('checks that the two performance metrics are measured on the same trial',()=>{
  const task=focusedTask('如何自测打字速度与准确率？',[]);
  expect(focusedIssues(task,'第一段测速度，第二段测准确率。').join()).toContain('same trial');
  expect(focusedIssues(task,'每次同时记录每分钟字数和正确字数占比，分开比较。')).toEqual([]);
});

it('checks the direction of a forgone alternative without assuming inaction has zero value',()=>{
  const task=focusedTask('两个方案怎样比较机会成本？',[]);
  expect(focusedIssues(task,'机会成本是二者中价值较低的那个。').length).toBeGreaterThan(0);
  expect(focusedIssues(task,'如果选择甲，机会成本就是放弃乙的收益；选择乙则反过来。')).toEqual([]);
});

it('keeps changes in correct typing output distinct from changes in accuracy',()=>{
  const h=turns('怎么练习打字？','想自测速度和准确率。');
  expect(resolvedFocusedAnswer(focusedTask('若每分钟多打12个字，但多错5处，算进步吗？',h))).toMatch(/多 7 个.*准确率.*原始/);
  expect(resolvedFocusedAnswer(focusedTask('每分钟多打两字但多错三处，算进步吗？',h))).toContain('少 1 个');
  expect(resolvedFocusedAnswer(focusedTask('每分钟多打两字但多错三处，算进步吗？',turns('原先打字每分钟100字错8处')))).toBeUndefined();
  expect(resolvedFocusedAnswer(focusedTask('如何自测打字速度和准确率，另外列出工具？',[]))).toBeUndefined();
});

it('enforces the experimental time limit and learning controls together',()=>{
  const task=focusedTask('两天里如何改成单人对照？',turns('设计个背单词实验。'));
  expect(focusedIssues(task,'第三天交换顺序。').length).toBe(2);
  expect(focusedIssues(task,'使用难度匹配的新词，时长一致，每天测两种条件，次日反转顺序。')).toEqual([]);
});
