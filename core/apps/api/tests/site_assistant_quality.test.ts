import {describe,expect,it,vi} from 'vitest';
import {checkedDelivery,listIssue,requestedListSize} from '../src/utils/site_assistant_delivery.js';
import {answerSiteQuestion} from '../src/utils/site_assistant.js';
import {modelResponse} from './fixtures/site_assistant_model.js';
import {correctedAo5,spokenMean} from '../src/utils/site_assistant_calculation.js';
import {learningLinksAnswer} from '../src/utils/site_assistant_navigation.js';
import {checkFocusedDraft,focusedConversation} from '../src/utils/site_assistant_focused.js';
import {focusedTask,taskGuide,focusedIssues,settleFocusedLayout} from '../src/utils/site_assistant_task.js';

describe('shared answer delivery',()=>{
  it('keeps one valid table, drops stale positions without moving another row, and preserves valid links',()=>{
    const issue=vi.fn();
    const table={kind:'table' as const,title:'A',columns:['person','rank'],rows:[['B','2'],['C','1']],
      links:['/b'],cellLinks:[['/b',null],['/c','javascript:invalid']],personCountries:['JP']};
    const result=checkedDelivery('show',{answer:'C leads.',sources:[],artifacts:[table,table]},issue);
    expect(result.artifacts).toEqual([{kind:'table',title:'A',columns:table.columns,rows:table.rows,cellLinks:[['/b',null],['/c',null]]}]);
    expect(table.links).toEqual(['/b']);
    expect(issue).toHaveBeenCalledWith('table_regions');
  });
  it('does not remove caveats, second values or signs',()=>{
    const deliver=(answer:string)=>checkedDelivery('只输出数字',{answer,sources:[]},vi.fn()).answer;
    expect(deliver('结果为 **-2.50** 秒。')).toBe('-2.50');
    for(const value of ['至少 2 人','约 3.4','2023 年有 8 场','3 或 5'])expect(deliver(value)).toBe(value);
  });
  it('requires distinct nonempty items and ignores approximate counts',()=>{
    expect(requestedListSize('列出至少四条建议')).toBeUndefined();
    expect(requestedListSize('给两个可行方案')).toBe(2);
    expect(requestedListSize('List four specific reasons')).toBe(4);
    for(const bad of ['1. abc\n3. def','1. abc\n2. abc','1. abc','1. abc\n2. **'])expect(listIssue(2,bad)).toBe('list_incomplete');
  });
  it('reviews a short list before accepting the answer',async()=>{
    const good='1. Rotate the facilitator.\n2. Take anonymous suggestions.\n3. Set a time limit.';
    const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(modelResponse({answerKind:'general',answer:'1. Rotate the facilitator.'}))
      .mockImplementation(async()=>modelResponse({answerKind:'general',answer:good}));
    const reply=await answerSiteQuestion('Give three tips for a more inclusive discussion.','en',{key:'fixture',baseUrl:'https://model.example/v1',model:'fixture'},AbortSignal.timeout(3000),fetcher);
    expect(reply.answer).toBe(good);
  });
});


describe('independent delivery regressions',()=>{
  it('retains facts, units and destinations under negative or multi-output instructions',()=>{
    const answer='共 30 人。';
    expect(checkedDelivery('请不要只写数字',{answer,sources:[]},vi.fn()).answer).toBe(answer);
    const actions=[{id:'nav',title:'Timer',href:'/timer'}];
    expect(checkedDelivery('只写数字并给入口',{answer,sources:[],actions},vi.fn()).actions).toEqual(actions);
  });
  it('keeps solve order through edits and requires evidence of times in a bare list',()=>{
    const seed={role:'user',content:'计算这组 Ao5：9.40、9.20、10、9.60、9.80'};
    expect(correctedAo5('第四把改为 DNF 后，再算一遍 Ao5。',[seed],'zh')).toContain('9.73 秒');
    expect(correctedAo5('第一把改成 9.30，新的 Ao5 呢？',[seed],'zh')).toContain('9.57 秒');
    const spaced={role:'user',content:'五次成绩为11.10 DNS 12.30 11.80 11.50，求 Ao5'};
    expect(correctedAo5('那把 DNS 修正为 10.60，更新 Ao5',[spaced],'zh')).toContain('11.47 秒');
    expect(correctedAo5('Ao5：9、8、10、12、11',[],'zh')).toBeUndefined();
    expect(correctedAo5('第二把改成 8.00 后，另外查一下我的排名',[seed],'zh')).toBeUndefined();
  });
  it('looks up explicit registered entries without losing earlier clauses',()=>{
    expect(learningLinksAnswer('不去计时器了，改给我站内的模拟器链接','zh')?.actions?.[0].href).toBe('/sim');
    expect(learningLinksAnswer('有魔方词典吗，给我链接','zh')?.actions?.[0].href).toBe('/wiki');
    expect(learningLinksAnswer('解释计时器原理，带我去模拟器','zh')).toBeUndefined();
    expect(learningLinksAnswer('别带我去计时器','zh')).toBeUndefined();
  });
  it('keeps open teaching and revisions local until a source or action is required',()=>{
    const history=[{role:'user' as const,content:'给两个让小组讨论更高效的方法。'}];
    expect(focusedConversation('排除分组，换个做法',history)).toBe(true);
    expect(focusedConversation('请联网查这个方法的出处',history)).toBe(false);
    expect(focusedConversation('怎样查看我的账号',history)).toBe(false);
    const task=focusedTask('怎么看待用一次最快成绩判断练习是否有效？给出理由。',[]);
    expect(taskGuide(task)).toContain('numbered');
    expect(focusedIssues(task,'1. 不可靠。')).toContain('check part 2');
    expect(focusedIssues(task,'1. 不可靠。\n2. 单次结果受随机波动影响。')).toEqual([]);
  });
});
it('keeps both a verdict and a grounded reason when the writer uses natural Chinese',()=>{
  const task=focusedTask('只测一次能判断练习是否有效吗？请给出理由。',[]);
  expect(task.requirements).toHaveLength(2);
  expect(focusedIssues(task,'不一定，因为一次测量可能受到偶然因素的影响。')).toEqual([]);
  expect(focusedIssues(task,'不一定。').length).toBeGreaterThan(0);
});
it('rejects weakened exclusions, invented event dates and exercises that block the observation',()=>{
  for(const [request,answer] of [
    ['写一份公告，拒收损坏的玩具','严重损坏的玩具不接收。'],
    ['写一段活动邀请','欢迎周三参加。'],
    ['怎样在室内体验回声？','捂住耳朵仔细听。'],
  ])expect(focusedIssues(focusedTask(request,[]),answer).length).toBeGreaterThan(0);
});
it('preserves independent comparisons and resolves multi-page destinations',()=>{
  const context=[{role:'user' as const,content:'想评价练习效果'}];
  const control=focusedTask('更换器材怎样避免干扰？',context);
  expect(focusedIssues(control,'每次做相同次数。').length).toBeGreaterThan(0);
  expect(focusedIssues(control,'固定器材，换了就单独记录。')).toEqual([]);
  const median=focusedTask('中位数会受极端值影响吗？',[]);
  expect(focusedIssues(median,'无论换什么数都不变。').length).toBeGreaterThan(0);
  expect(focusedIssues(median,'例如最大值继续变大，中间位置不变。')).toEqual([]);
  expect(learningLinksAnswer('直接打开本站的 CFOP 公式页面给我','zh')?.actions?.map(a=>a.href)).toEqual(['/alg/3x3/f2l','/alg/3x3/oll','/alg/3x3/pll']);
});
it('limits cautionary wording to original explanations',()=>{
  const claim='慢拧能确保动作准确。提前观察下一步，减少停顿。';
  const review=(q:string)=>settleFocusedLayout(focusedTask(q,[]),claim);
  expect(review('为什么要慢拧？')).not.toContain('确保');
  expect(review('原样引用为什么要慢拧的说明')).toBe(claim);
});
it('recomputes a spoken mean after correction without treating steps as seconds',()=>{
  const batch='我连续三次用了 5.33、6.15、8.20 秒，请计算平均用时。';
  expect(spokenMean(batch,[],'zh')).toContain('6.56 秒');
  expect(spokenMean('第二把更正为 6.06 秒，重算平均值',[{role:'user',content:batch}],'zh')).toContain('6.53 秒');
  expect(spokenMean(batch.replace('秒','步'),[],'zh')).toBeUndefined();
  expect(spokenMean(batch+'再报最快的一次',[],'zh')).toBeUndefined();
});
it('retains cost constraints and distinguishes resistance to outliers from deletion',()=>{
  const plan=focusedTask('换成线下的办法。',[{role:'user',content:'列两个零成本的活动宣传方法。'}]);
  expect(focusedIssues(plan,'发传单，再做一个易拉宝。').length).toBeGreaterThan(0);
  expect(focusedIssues(plan,'用现有的公告栏通知。请志愿者现场口头邀请。')).toEqual([]);
  expect(focusedIssues(focusedTask('为什么中位数对极端值较稳？',[]),'中位数能自动剔除异常数据。').length).toBeGreaterThan(0);
});
it('does not let an ordinary mean claim immunity to outliers',()=>{
  const plan=focusedTask('怎么判断多次练习是否有效？',[]);
  expect(focusedIssues(plan,'用平均成绩，以排除极端值干扰。')).toContainEqual(expect.stringContaining('arithmetic mean'));
  expect(focusedIssues(plan,'观察平均值或中位数趋势，以排除异常值干扰。')).toContainEqual(expect.stringContaining('arithmetic mean'));
  expect(focusedIssues(plan,'平均数不能消除极端值的影响。')).not.toContainEqual(expect.stringContaining('arithmetic mean'));
});

describe('answer consistency across execution paths',()=>{
  it('retains the richer table in place without conflating two different destinations',()=>{
    const table={kind:'table' as const,title:'Ranking',columns:['Name','Time'],rows:[['Chen','7.01']]};
    const linked={...table,cellLinks:[['/person/a',null]],personCountries:['CN']};
    const other={...linked,cellLinks:[['/person/b',null]]};
    const next={...table,title:'Earlier'};
    const deliver=(artifacts:typeof table[])=>checkedDelivery('show',{answer:'',sources:[],artifacts},vi.fn()).artifacts;
    expect(deliver([table,next,linked])).toEqual([linked,next]);
    expect(deliver([{...table,personCountries:['CN']},{...table,cellLinks:linked.cellLinks},linked])).toEqual([linked]);
    expect(deliver([linked,table,other])).toEqual([linked,other]);
    expect(deliver([linked,{...linked,personCountries:['JP']}])).toHaveLength(2);
    expect(deliver([linked,{...table,personCountries:['CN'],cellLinks:linked.cellLinks}])).toEqual([linked]);
  });
  it('counts outer list items only and keeps distinct numerical and technical details',()=>{
    for(const text of ['（一）分组\n（三）投票','  1）分组\n  2）分组','1.\n2. 投票','1. **分组**\n2. 分组。'])
      expect(listIssue(2,text)).toBe('list_incomplete');
    for(const text of ['1. 分组\n   - 三人一组\n2. 投票','1. C++\n2. C','1. 1.2\n2. 12','1. -3\n2. 3','3.14 是圆周率的近似值。'])
      expect(listIssue(2,text)).toBeUndefined();
    for(const q of ['别给我三个建议，只要一条','给两条建议和三个例子','不要列出三个方法','大约给出四个例子','Do not list three reasons.'])
      expect(requestedListSize(q)).toBeUndefined();
  });
  it.each(['fast','auto','deep'] as const)('repairs repeated items on the %s focused path',async mode=>{
    const config={key:'fixture',baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen3.8-flash'};
    const question='给三个让小组讨论更高效的方法。';
    const short='1. 提前发议程。\n2. 提前发议程。\n3. 会后分配任务。';
    const good=short.replace('2. 提前发议程。','2. 给每项议题限时。');
    const calls:boolean[]=[];
    const fetcher=vi.fn<typeof fetch>(async(_url,init)=>{
      calls.push(JSON.parse(String(init?.body)).enable_thinking);
      return Response.json({id:'test',object:'chat.completion',created:1,model:config.model,
        choices:[{index:0,message:{role:'assistant',content:calls.length===1?short:good},finish_reason:'stop'}],
        usage:{prompt_tokens:50,completion_tokens:10,total_tokens:60}});
    });
    const reply=await answerSiteQuestion(question,'zh',config,AbortSignal.timeout(3000),fetcher,[],undefined,undefined,'UTC',[],mode);
    expect(reply.answer).toBe(good);
    expect(calls).toHaveLength(2);
    if(mode==='deep')expect(calls[0]).toBe(true);
    expect(focusedIssues(focusedTask(question,[]),short)).not.toHaveLength(0);
  });
});

it('carries a requested list count only through explicit follow-ups',()=>{
  const history=['请给出四个可行方案。','条数不变，改得简洁些。'].map(content=>({role:'user' as const,content}));
  const task=focusedTask('数量保持不变，再换个说法。',history);
  expect(task.listSize).toBe(4);
  expect(taskGuide(task)).toContain('exactly 4');
  expect(focusedIssues(task,'只提供了一个方案。')).not.toHaveLength(0);
  expect(focusedIssues(task,'1）20人一组\n2）10人一组\n3）5人一组\n4）2人一组')).toEqual([]);
  expect(focusedTask('只解释第二条。',history).listSize).toBeUndefined();
  expect(requestedListSize('条数不变。',['给三个建议','改聊其他事情'])).toBeUndefined();
  expect(requestedListSize('给三条建议，不要编号。')).toBeUndefined();
  expect(requestedListSize('翻译这句话：给三条建议。')).toBeUndefined();
});

it('uses the same top-level items for a later selection, rejecting skips and duplicates',()=>{
  const choose=(content:string)=>focusedTask('保留第二条，怎么验收？',[
    {role:'user',content:'给我两条练习建议。'},{role:'assistant',content}
  ]).selectedAdvice;
  expect(choose('（一）慢练\n  - 不计时\n（二）看准再转\n  - 连续三次')).toBe('看准再转\n  - 连续三次');
  expect(choose('慢练\n慢练。')).toBeUndefined();
  expect(choose('1. 慢练\n3. 记录')).toBeUndefined();
  expect(choose('慢练\n记录')).toBe('记录');
});

it('validates each explicitly counted part independently of outer numbering',()=>{
  const task=focusedTask('1. 给两条组织读书会的建议。\n2. 给三个可供讨论的例子。',[]);
  expect(task.requirements).toHaveLength(2);
  const first='1. 建议\n   - 提前发书目\n   - 每人准备一问';
  const second='2. 例子\n   - 角色动机\n   - 叙述顺序\n   - 结尾伏笔';
  expect(focusedIssues(task,first+'\n'+second)).toEqual([]);
  expect(focusedIssues(task,first+'\n2. 例子\n   - 角色动机')).not.toHaveLength(0);
  expect(focusedIssues(task,first+'\n'+second.replace('结尾伏笔','角色动机'))).not.toHaveLength(0);
  expect(focusedIssues(task,'1. 建议\n   - 提前发书目\n'+second)).not.toHaveLength(0);
});

it('recognizes adjacent requests for counted outputs and checks nested numbering separately',()=>{
  const task=focusedTask('请给两条备课建议，再列三个课堂讨论的例子。',[]);
  expect(task.requirements).toHaveLength(2);
  expect(taskGuide(task)).toContain('part 1 = 2, part 2 = 3');
  const list='1. 备课\n  1. 定主题\n  2. 选材料\n2. 课堂\n  1. 讨论角色\n  2. 重写结尾\n  3. 对比译文';
  expect(focusedIssues(task,list)).toEqual([]);
  expect(focusedIssues(task,list.replace('  2. 重写结尾\n',''))).toEqual(['check part 2']);
  expect(focusedTask('帮我翻译“请给两条备课建议，再列三个课堂讨论的例子。”',[]).requirements).toEqual([]);
});

it.each(['请给两条建议和三个例子。','Give two tips and three examples.'])('keeps both counts under a shared verb in %s',question=>{
  const task=focusedTask(question,[]);
  expect(task.requirements).toHaveLength(2);
  expect(taskGuide(task)).toContain('part 1 = 2, part 2 = 3');
  const draft=question.startsWith('Give')
    ? '1. Tips\n  - Pick a topic\n  - Choose a book\n2. Examples\n  - Compare two characters'
    : '1. 备课\n  - 定主题\n  - 选材料\n2. 课堂\n  - 讨论角色';
  expect(focusedIssues(task,draft)).toEqual(['check part 2']);
  expect(checkFocusedDraft(question,[],task.requirements)).toBe(false);
});

it.each(['帮我翻译“给两条建议和三个例子”。','请给两条建议或三个例子。','两个方案和三个例子怎么比较？','请给两条建议和三个例子的区别。'])('avoids inventing another checklist in %s',question=>{
  expect(focusedTask(question,[]).requirements).toEqual([]);
});

it.each(['fast','auto','deep'] as const)('repairs only when a counted section fails in %s mode',async mode=>{
  const config={key:'fixture',baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen3.8-flash'};
  const question='请给两条备课建议，再列三个课堂讨论的例子。';
  const good='1. 备课\n  - 定主题\n  - 选材料\n2. 课堂\n  - 讨论角色\n  - 重写结尾\n  - 对比译文';
  const run=async(first:string)=>{
    const calls:boolean[]=[];
    const fetcher=vi.fn<typeof fetch>(async(_url,init)=>{
      calls.push(JSON.parse(String(init?.body)).enable_thinking);
      return Response.json({id:'test',object:'chat.completion',created:1,model:config.model,
        choices:[{index:0,message:{role:'assistant',content:calls.length===1?first:good},finish_reason:'stop'}],
        usage:{prompt_tokens:50,completion_tokens:10,total_tokens:60}});
    });
    const result=await answerSiteQuestion(question,'zh',config,AbortSignal.timeout(3000),fetcher,[],undefined,undefined,'UTC',[],mode);
    expect(result.answer).toBe(good);
    if(mode==='deep')expect(calls[0]).toBe(true);
    return calls.length;
  };
  expect(await run(good)).toBe(1);
  expect(await run(good.replace('  - 选材料\n',''))).toBe(2);
});

it('keeps the independent review for teaching, mixed questions and revisions',()=>{
  const teaching=['请给两条建议','再给三个解释声波的例子'];
  expect(checkFocusedDraft(teaching.join('，'),[],teaching)).toBe(true);
  const mixed=['请给两条建议','再举例子'];
  expect(checkFocusedDraft(mixed.join('，'),[],mixed)).toBe(true);
  expect(checkFocusedDraft('请缩短第二部分。',[{role:'user',content:teaching.join('，')}],[])).toBe(true);
});
