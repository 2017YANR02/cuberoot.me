import {afterEach,expect,it,vi} from 'vitest';
import {allowedDocument,answerPublicDocument,publisherPage,publisherText} from '../src/utils/site_assistant_public_document.js';
import {titleEdits,focusedConversation,formatFocusedReply,eventTimeline,speakingSlots,practiceMinutes,normalizeProbabilityDifference} from '../src/utils/site_assistant_focused.js';

afterEach(()=>vi.unstubAllEnvs());

const page='https://peps.python.org/pep-0009/';
it('resolves publication identifiers but never accepts an arbitrary host, query or redirect',async()=>{
  expect(publisherPage('联网查 PEP 9 标题')).toBe(page);
  expect(publisherPage('它的发布日期呢？',page)).toBe(page);
  expect(publisherPage('换成 RFC 782，查标题',page)).toBe('https://www.rfc-editor.org/rfc/rfc782.html');
  expect(publisherPage('想查最近三阶比赛',page)).toBeUndefined();
  for(const href of [page+'?key=secret',page+'#ref',page.replace('.org/','.org.example/'),page.replace('https','http'),page+'../',page.replace('peps','user@peps')]){
    expect(allowedDocument(href)).toBe(false);
  }
  vi.stubEnv('SITE_ASSISTANT_WEB_BASE_URL','https://dashscope.aliyuncs.com/api/v1');
  vi.stubEnv('SITE_ASSISTANT_WEB_API_KEY','test-only');
  const request=vi.fn<typeof fetch>().mockResolvedValue(new Response(null,{status:302,headers:{location:'https://example.net/'}}));
  const generate=vi.fn();
  await expect(answerPublicDocument(page,[],'zh',undefined,new AbortController().signal,request,generate)).rejects.toThrow('redirect');
  expect(request).toHaveBeenCalledTimes(1);
  expect(request.mock.calls[0][1]).toMatchObject({credentials:'omit',redirect:'manual'});
  expect(generate).not.toHaveBeenCalled();
});

it('does not accept a claim without a verbatim evidence check, even in the right conversation',async()=>{
  vi.stubEnv('SITE_ASSISTANT_WEB_BASE_URL','https://dashscope.aliyuncs.com/api/v1');
  vi.stubEnv('SITE_ASSISTANT_WEB_API_KEY','test-only');
  const html='<html><body><main><script>fake date</script>Created: 19 May 2003. '+'document text '.repeat(10)+'</main></body></html>';
  const request=vi.fn<typeof fetch>().mockImplementation(async()=>new Response(html,{headers:{'content-type':'text/html'}}));
  const run=(quote:string)=>answerPublicDocument('它是哪一天创建的？',[],'zh',page,new AbortController().signal,request,
    vi.fn().mockResolvedValueOnce('2003-05-19').mockResolvedValueOnce(JSON.stringify({answer:'2003-05-19',quote})));
  expect(await run('fake date')).toBeUndefined();
  expect((await run('19 May 2003'))?.result.sources[0]?.href).toBe(page);
  expect(publisherText('<pre>Abstract</pre><pre>Terms</pre>')).toContain('Terms');
});

it('permits writing edits but switches out for account and live lookups',()=>{
  const h=[{role:'user' as const,content:'给排练写条群通知。'}];
  expect(focusedConversation('改成周二，别添加设备信息。',h)).toBe(true);
  for(const q of ['改成查一下当地天气','帮我查个人主页','给出官网链接','换成实时比赛成绩'])
    expect(focusedConversation(q,h)).toBe(false);
});

it('preserves the inequality in answers swallowed by Markdown quotes',async()=>{
  vi.stubEnv('SITE_ASSISTANT_WEB_BASE_URL','https://dashscope.aliyuncs.com/api/v1');
  vi.stubEnv('SITE_ASSISTANT_WEB_API_KEY','test-only');
  const html='<html><body><main>Requires Python &gt;=3.10 '+'documentation '.repeat(10)+'</main></body></html>';
  const request=vi.fn<typeof fetch>().mockImplementation(async()=>new Response(html,{headers:{'content-type':'text/html'}}));
  const result=await answerPublicDocument('该版本需要什么？',[],'zh',page,new AbortController().signal,request,
    vi.fn().mockResolvedValueOnce('>=3.10').mockResolvedValueOnce(JSON.stringify({answer:'>=3.10',quote:'Requires Python >=3.10'})));
  expect(result?.result.answer).toMatch(/^≥ 3\.10/);
});

it('keeps an exact indexed entry in a list edit',()=>{
  const h=[{role:'user' as const,content:'写三条海报标题'},{role:'assistant' as const,content:'甲\n乙\n丙'}];
  expect(formatFocusedReply('保留第三条，其他换掉','丁\n戊\n己',h)).toBe('丁\n戊\n丙');
  expect(formatFocusedReply('保留第三条，其他换掉','丁\n戊',h)).toBe('丁\n戊');
});

it('carries a break across a change to the deadline and a partial output request',()=>{
  const h=['从14:00开始，热身10分钟，比赛30分钟，列起止','热身和比赛之间插入五分钟休息','要在14:40结束'].map(content=>({role:'user' as const,content}));
  expect(eventTimeline('只列休息时间',h)).toEqual({earlierMinutes:5,entries:[
    {label:'热身',from:'13:55',to:'14:05'},{label:'休息',from:'14:05',to:'14:10'},{label:'比赛',from:'14:10',to:'14:40'}]});
  expect(eventTimeline('取消休息',h)).toBeUndefined();
  expect(speakingSlots('11人破冰，五分钟，每人说60秒')).toMatchObject({pairs:4,trios:1,secondsLeft:120});
  expect(speakingSlots('11人破冰，两分钟，每人说60秒')).toBeUndefined();
});

it('deducts only explicitly reserved time from a practice budget',()=>{
  expect(practiceMinutes('每天二十五分钟练习，三分钟热身，留两分钟写笔记')).toBe(20);
  expect(practiceMinutes('15分钟练习，改成10分钟')).toBeUndefined();
});

it('converts a mislabeled raw difference only with matching operands',()=>{
  expect(normalizeProbabilityDifference('概率为0.32，与0.29相差0.03个百分点')).toBe('概率为0.32，与0.29相差3个百分点');
  for(const s of ['相差0.03个百分点','0.32与0.29相差3个百分点','0.32%与0.29%相差0.03个百分点','0.1与0.2相差0.02个百分点'])
    expect(normalizeProbabilityDifference(s)).toBe(s);
});

it('keeps a shifted end point and participant time in the rendered result',()=>{
  const h=['从14:00开始，热身10分钟，比赛30分钟，列起止','热身和比赛之间插入五分钟休息','要在14:40结束'].map(content=>({role:'user' as const,content}));
  expect(formatFocusedReply('只列休息起止','错误',h)).toBe('休息：14:05-14:10');
  expect(formatFocusedReply('9人轮流自我介绍，六分钟，怎么安排？','每人90秒，240秒介绍完')).toContain('270 秒');
});

it('keeps both review intervals and the sampling assumptions',()=>{
  const h=[{role:'user' as const,content:'单词复习放在当天还是隔天？'}];
  expect(formatFocusedReply('怎样控制变量？','一组复习，另一组不复习。',h)).toMatch(/当天再听一次.*隔天再听一次/);
  expect(formatFocusedReply('用摸球说明概率和频率','摸20次，记录出现次数。')).toContain('放回');
  expect(formatFocusedReply('用不放回摸球说明概率和频率','摸20次，记录出现次数。')).not.toContain('放回');
});

it('swaps back an unchanged title moved by the writer without dropping a new one',()=>{
  const h=[{role:'user' as const,content:'拟海报标题'},{role:'assistant' as const,content:'甲\n乙\n丙'}];
  expect(formatFocusedReply('保留第二个，其余换掉','乙\n丁\n戊',h)).toBe('丁\n乙\n戊');
});

it('checks short award shares against every listed fraction before asking for more evidence',async()=>{
  vi.stubEnv('SITE_ASSISTANT_WEB_BASE_URL','https://dashscope.aliyuncs.com/api/v1');
  vi.stubEnv('SITE_ASSISTANT_WEB_API_KEY','test-only');
  const lookup=async(shares:string[])=>{
    const html='<html><body><main>'+('award '.repeat(30))+shares.map(x=>'Prize share: '+x).join(' ')+'</main></body></html>';
    const request=vi.fn<typeof fetch>().mockImplementation(async()=>new Response(html,{headers:{'content-type':'text/html'}}));
    return answerPublicDocument('另外的人份额相同吗？',[],'zh','https://www.nobelprize.org/prizes/physics/2000/summary/',new AbortController().signal,request,
      vi.fn().mockResolvedValueOnce('相同').mockResolvedValueOnce(JSON.stringify({answer:'相同',quote:'1/2'})));
  };
  expect((await lookup(['1/2','1/2']))?.result.answer).toContain('1/2');
  expect(await lookup(['1/2','1/4','1/4'])).toBeUndefined();
});

it('rejects stale unselected titles, including duplicates in a replacement draft',()=>{
  const h=[{role:'user' as const,content:'写三个海报标题'},{role:'assistant' as const,content:'甲\n乙\n丙'}];
  const plan=titleEdits('保留第二个，其他重新想',h)!;
  expect(plan.apply('甲\n丁\n丁')).toBeUndefined();
  expect(plan.apply('乙\n甲\n丁\n戊')).toBe('丁\n乙\n戊');
});

it('uses the updated denominator and percentage-point units for changed sampling rules',()=>{
  const h=['袋子里六个红球四个白球，摸完放回。','连续两次都摸到红球的概率多少？'].map(content=>({role:'user' as const,content}));
  const q='改为不放回，和之前差多少？';
  expect(formatFocusedReply(q,'答案',h)).toContain('6/10 × 5/9');
  expect(formatFocusedReply(q,'答案',h)).toContain('低 2.666667 个百分点');
  expect(formatFocusedReply(q,'未确认',h.slice(1))).toBe('未确认');
  expect(formatFocusedReply(q,'未确认',[{...h[0],content:h[0].content+'另有蓝色。'},h[1]])).toBe('未确认');
});

it('does not inflate praise into a new record or waive unrelated equipment',()=>{
  const user=(content:string)=>({role:'user' as const,content});
  expect(formatFocusedReply('如何鼓励只看最快的人','恭喜刷新最快成绩！')).toBe('最快那把真棒！');
  expect(formatFocusedReply('如何鼓励刷新最快成绩的人','恭喜刷新最快成绩！')).toBe('恭喜刷新最快成绩！');
  expect(formatFocusedReply('改成英文','Cubes provided, bring nothing.',[user('不用自带魔方')])).toContain('bring your own cube');
});

it('retains the intended audience when choosing replacements and avoids unsupported praise',()=>{
  const h=[{role:'user' as const,content:'给新手写三个海报标题'},{role:'assistant' as const,content:'甲\n乙\n丙'}];
  expect(titleEdits('保留第二个，其余重写',h)?.apply('大家来\n从零开始\n零基础入门')).toBe('从零开始\n乙\n零基础入门');
  expect(formatFocusedReply('怎么鼓励只看最快用时的人','这样既肯定突破，也关注整体。')).not.toContain('突破');
  expect(formatFocusedReply('改成旅行类比','提前拿到行李就能保证旅途顺利。',[{role:'user',content:'怎么检查备份？'}])).not.toContain('保证');
});

it('uses a rehearsal that can be tried before an incident',()=>{
  expect(formatFocusedReply('用生活类比说明备份和恢复','必须理赔才能验证保险')).toContain('备用钥匙');
});

it('keeps the source when switching references and releases it for a new task',()=>{
  expect(publisherPage('换成 RFC 1123 呢？',page)).toBe('https://www.rfc-editor.org/rfc/rfc1123.html');
  expect(publisherPage('把开学活动写成一则群通知',page)).toBeUndefined();
  expect(publisherPage('把刚才那段改写成通知',page)).toBe(page);
});

it('does not accept a matching quote as the answer to a compound question',async()=>{
  vi.stubEnv('SITE_ASSISTANT_WEB_BASE_URL','https://dashscope.aliyuncs.com/api/v1');
  vi.stubEnv('SITE_ASSISTANT_WEB_API_KEY','test-only');
  const html='<html><body><main>Another Example Author: Pat Smith '+('page '.repeat(25))+'</main></body></html>';
  const request=vi.fn<typeof fetch>(async()=>new Response(html,{headers:{'content-type':'text/html'}}));
  const compose=vi.fn().mockResolvedValueOnce(JSON.stringify({answer:'Another Example',quote:'Another Example'}))
    .mockResolvedValueOnce(JSON.stringify({answer:'Another Example, Pat Smith',quote:'Author: Pat Smith'}));
  const response=await answerPublicDocument('该页的标题和作者是什么？',[],'zh',page,new AbortController().signal,request,compose);
  expect(response?.result.answer).toContain('Pat Smith');
  expect(compose).toHaveBeenCalledTimes(2);
});

it('shares public downloads, never answers or cancellation, and refreshes on demand',async()=>{
  vi.stubEnv('SITE_ASSISTANT_WEB_BASE_URL','https://dashscope.aliyuncs.com/api/v1');
  vi.stubEnv('SITE_ASSISTANT_WEB_API_KEY','test-only');
  const source='https://www.rfc-editor.org/rfc/rfc12345.html';
  const html='<html><body><main>Another Example '+('page '.repeat(25))+'</main></body></html>';
  let finish!:()=>void;
  const gate=new Promise<void>(r=>{finish=r;});
  const request=vi.fn<typeof fetch>(async()=>{await gate;return new Response(html,{headers:{'content-type':'text/html'}});});
  vi.stubGlobal('fetch',request);
  const compose=vi.fn().mockResolvedValue(JSON.stringify({answer:'Another Example',quote:'Another Example'}));
  const lookup=(signal:AbortSignal,q='它的标题是什么？')=>answerPublicDocument(q,[],'zh',source,signal,fetch,compose);
  const cancel=new AbortController();
  try{
    const first=lookup(cancel.signal);
    const other=new AbortController().signal;
    const second=lookup(other);
    cancel.abort();
    await expect(first).rejects.toThrow('timeout');
    expect(request.mock.calls[0][1]?.signal?.aborted).toBe(false);
    finish();
    expect((await second)?.result.answer).toContain('Another Example');
    await lookup(other);
    expect(request).toHaveBeenCalledTimes(1);
    expect(compose).toHaveBeenCalledTimes(2);
    await lookup(other,'刷新该页，标题是什么？');
    expect(request).toHaveBeenCalledTimes(2);
  }finally{finish();vi.unstubAllGlobals();}
});

it('retains primary reasoning on deep document arithmetic and verifies the agreement locally',async()=>{
  vi.stubEnv('SITE_ASSISTANT_WEB_BASE_URL','https://dashscope.aliyuncs.com/api/v1');
  vi.stubEnv('SITE_ASSISTANT_WEB_API_KEY','test-only');
  const html='<html><body><main>'+('award '.repeat(30))+'Prize share: 1/2 Prize share: 1/2</main></body></html>';
  const request=vi.fn<typeof fetch>(async()=>new Response(html,{headers:{'content-type':'text/html'}}));
  const answer='一样，每人均为 1/2。';
  const compose=vi.fn().mockResolvedValue(JSON.stringify({answer,quote:'Prize share: 1/2'}));
  const reply=await answerPublicDocument('另外的人份额相同吗？',[],'zh','https://www.nobelprize.org/prizes/physics/2000/summary/',
    new AbortController().signal,request,compose,true);
  expect(reply?.result.answer).toContain(answer);
  expect(compose).toHaveBeenCalledTimes(1);
  expect(compose.mock.calls[0][1]).toMatchObject({checkedShare:answer});
  expect(compose.mock.calls[0][2]).not.toBe(true);
});

it('uses the matching PEP header, respecting field order, email removal and the scope of the question',async()=>{
  vi.stubEnv('SITE_ASSISTANT_WEB_BASE_URL','https://dashscope.aliyuncs.com/api/v1');
  vi.stubEnv('SITE_ASSISTANT_WEB_API_KEY','test-only');
  const html='<html><body><main><h1 class="page-title">PEP 9 – Sample Title</h1>'+
    '<dl class="rfc2822"><dt>Author:</dt><dd>First Person &lt;hidden at example.org&gt;, Second Person</dd>'+
    '<dt>Status:</dt><dd>Draft</dd></dl><p>Author: Not An Author. Created: 2026-12-12</p></main></body></html>';
  const request=vi.fn<typeof fetch>(async()=>new Response(html,{headers:{'content-type':'text/html'}}));
  const compose=vi.fn().mockResolvedValue('UNKNOWN');
  const run=(q:string,deep=false)=>answerPublicDocument(q,[],'zh',page,new AbortController().signal,request,compose,deep);
  expect((await run('查看 PEP 9 的题名。'))?.result.answer).toMatch(/^标题：Sample Title/);
  expect((await run('作者和标题呢？'))?.result.answer).toMatch(/^作者：First Person, Second Person\n标题：Sample Title \[\[web:/);
  expect((await run('只贴标题。'))?.result).toMatchObject({answer:'Sample Title',sources:[]});
  expect((await run('直接给我原文标题就好。'))?.result).toMatchObject({answer:'Sample Title',sources:[]});
  for (const q of ['原标题单独贴一下。','只发该文档的原标题。','题名，别带其他信息。'])
    expect((await run(q))?.result,q).toMatchObject({answer:'Sample Title',sources:[]});
  expect((await run('核实一下 PEP 9 文档，麻烦给出原文标题和署名。'))?.result.answer).toMatch(/^标题：Sample Title/);
  const linked=await run('只给标题和原文链接。');
  expect(linked?.result.answer).toMatch(/^Sample Title \[\[web:/);
  expect(linked?.result.sources[0]).toMatchObject({href:page,read:true});
  expect((await run('只发这份文档的链接。'))?.result.answer).toMatch(/^\[\[web:/);
  expect(compose).not.toHaveBeenCalled();
  for(const q of ['作者是谁？请解释提案背景。','这份提案的创建日期和状态？','把标题翻成中文','标题和第一位作者呢？']){
    expect(await run(q)).toBeUndefined();
  }
  expect(compose).toHaveBeenCalledTimes(4);
  // The fixture served PEP 9 under the wrong URL. Do not submit this page as evidence.
  expect(await run('查 PEP 10 的标题')).toBeUndefined();
  expect(compose).toHaveBeenCalledTimes(4);
  compose.mockResolvedValueOnce(JSON.stringify({answer:'Sample Title',quote:'Sample Title'}));
  expect((await run('只给英文标题。',true))?.result.answer).toBe('Sample Title');
  expect(compose).toHaveBeenCalledTimes(5);
  expect(compose.mock.calls.at(-1)?.[2]).not.toBe(true);
});

it('keeps RFC editors and dates in the header separate from referenced documents',async()=>{
  vi.stubEnv('SITE_ASSISTANT_WEB_BASE_URL','https://dashscope.aliyuncs.com/api/v1');
  vi.stubEnv('SITE_ASSISTANT_WEB_API_KEY','test-only');
  const html='<html><body><dl id="identifiers"><dd class="rfc">9114</dd>'+
    '<dd class="authors"><div class="author"><div class="author-name">A. Editor, <span>Ed.</span></div></div></dd>'+
    '<dd class="published"><time>June 2022</time></dd></dl><h1 id="rfcnum">RFC 9114</h1><h1 id="title">HTTP/3</h1>'+
    '<section>Reference to RFC 9000 in another section of this document, not the header. <div class="author-name">Someone Else</div></section></body></html>';
  const request=vi.fn<typeof fetch>(async()=>new Response(html,{headers:{'content-type':'text/html'}}));
  const compose=vi.fn().mockResolvedValue('UNKNOWN');
  const run=(q:string)=>answerPublicDocument(q,[],'zh','https://www.rfc-editor.org/rfc/rfc9114.html',
    new AbortController().signal,request,compose);
  expect((await run('这份文档的标题、作者和发布年月？'))?.result.answer).toMatch(/^标题：HTTP\/3\n作者：A. Editor, Ed.\n发布日期：June 2022/);
  expect(compose).not.toHaveBeenCalled();
  expect(await run('本页 RFC 9000 的标题？')).toBeUndefined();
  expect(compose).toHaveBeenCalledTimes(1);
});

it('grounds a deep field request in the requested fields and retains all authors after a partial review',async()=>{
  vi.stubEnv('SITE_ASSISTANT_WEB_BASE_URL','https://dashscope.aliyuncs.com/api/v1');
  vi.stubEnv('SITE_ASSISTANT_WEB_API_KEY','test-only');
  const html='<html><body><main><h1 class="page-title">PEP 9 – Header Example</h1>'+
    '<dl class="rfc2822"><dt>Author:</dt><dd>Alpha Name, Beta Name</dd><dt>Status:</dt><dd>Draft</dd></dl>'+
    '<p>'+('irrelevant paragraph '.repeat(220))+'</p></main></body></html>';
  const request=vi.fn<typeof fetch>(async()=>new Response(html,{headers:{'content-type':'text/html'}}));
  const compose=vi.fn().mockResolvedValue(JSON.stringify({answer:'Alpha Name',quote:'Alpha Name'}));
  const answer=await answerPublicDocument('标题、署名各是？',[{role:'assistant',content:'Old draft'}],
    'zh',page,new AbortController().signal,request,compose,true);
  expect(compose).toHaveBeenCalledTimes(2);
  expect(compose.mock.calls[0][2]).not.toBe(true);
  expect(compose.mock.calls[1][2]).toBe(true);
  expect(compose.mock.calls[0][1]).toMatchObject({history:[],document:'title: Header Example\nauthors: Alpha Name, Beta Name'});
  expect(answer?.result.answer).toMatch(/^标题：Header Example\n作者：Alpha Name, Beta Name \[\[web:/);
});

it('resolves groups and usage follow-ups only for the related source',()=>{
  const award='https://www.nobelprize.org/prizes/medicine/2020/summary/';
  const domains='https://www.iana.org/help/example-domains';
  expect(publisherPage('后两人共同发现了什么？',award)).toBe(award);
  expect(publisherPage('后两人的研究方向呢？',page)).toBeUndefined();
  expect(publisherPage('可以在说明文档中用吗？要提前协调吗？',domains)).toBe(domains);
  expect(publisherPage('转让需要提前协调吗？',award)).toBeUndefined();
  expect(publisherPage('改查其他奖项的后两人',award)).toBeUndefined();
});

it('answers PEP version and complete attribution without exposing contact details or discarding secondary tasks',async()=>{
  vi.stubEnv('SITE_ASSISTANT_WEB_BASE_URL','https://dashscope.aliyuncs.com/api/v1');
  vi.stubEnv('SITE_ASSISTANT_WEB_API_KEY','test-only');
  const html='<html><body><main><h1 class="page-title">PEP 9 – Sample</h1>'+
    '<dl class="rfc2822"><dt>Author:</dt><dd>Name One &lt;hidden at example.org&gt;, Name Two &lt;also@example.com&gt;</dd>'+
    '<dt>Python-Version:</dt><dd>3.18</dd></dl><p>A paragraph discussing syntax and related examples.</p></main></body></html>';
  const f=vi.fn<typeof fetch>(async()=>new Response(html,{headers:{'content-type':'text/html'}}));
  const compose=vi.fn().mockResolvedValue('UNKNOWN');
  const run=(q:string)=>answerPublicDocument(q,[],'zh',page,new AbortController().signal,f,compose);
  expect((await run('查一下 PEP 9 的原始标题、版本和全部署名。'))?.result.answer)
    .toMatch(/^标题：Sample\nPython 版本：3.18\n作者：Name One, Name Two \[\[web:/);
  expect(compose).not.toHaveBeenCalled();
  expect(await run('作者和支持的最低版本，并说明原因。')).toBeUndefined();
  expect(compose).toHaveBeenCalledOnce();
  expect(compose.mock.calls[0][1].document).not.toMatch(/hidden|example\.com/);
});

it('checks the cardinality of the remaining group before comparing fractional shares',async()=>{
  vi.stubEnv('SITE_ASSISTANT_WEB_BASE_URL','https://dashscope.aliyuncs.com/api/v1');
  vi.stubEnv('SITE_ASSISTANT_WEB_API_KEY','test-only');
  const award='https://www.nobelprize.org/prizes/physics/2019/summary/';
  const html='<html><body><main>The Nobel Prize in Physics. Laureates of the prize listed in order of appearance. First Prize share: 1/2 Second Prize share: 1/4 Third Prize share: 1/4</main></body></html>';
  const f=vi.fn<typeof fetch>(async()=>new Response(html,{headers:{'content-type':'text/html'}}));
  const compose=vi.fn().mockResolvedValue('UNKNOWN');
  const run=(q:string)=>answerPublicDocument(q,[],'zh',award,new AbortController().signal,f,compose);
  expect((await run('首位和后两人合计谁更多，写出分数。'))?.result.answer).toMatch(/一样多.*1\/2.*1\/2/);
  expect(compose).not.toHaveBeenCalled();
  expect(await run('第一位和其余三人合计谁更多，写出份额。')).toBeUndefined();
});

it('does not follow a redirect to a different allowlisted publisher document',async()=>{
  vi.stubEnv('SITE_ASSISTANT_WEB_BASE_URL','https://dashscope.aliyuncs.com/api/v1');
  vi.stubEnv('SITE_ASSISTANT_WEB_API_KEY','test-only');
  const fetcher=vi.fn<typeof fetch>(async()=>Response.redirect('https://peps.python.org/pep-0009/',302));
  await expect(answerPublicDocument('https://peps.python.org/pep-0008/',[],'en',undefined,
    new AbortController().signal,fetcher,vi.fn())).rejects.toThrow('redirect');
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it('verifies a compound metadata request from a short field without repeating deep reasoning',async()=>{
  vi.stubEnv('SITE_ASSISTANT_WEB_BASE_URL','https://dashscope.aliyuncs.com/api/v1');
  vi.stubEnv('SITE_ASSISTANT_WEB_API_KEY','test-only');
  const html='<html><body><main><h1 class="page-title">PEP 9 – Metadata Example</h1>'+
    '<dl class="rfc2822"><dt>Author:</dt><dd>Alpha Name</dd><dt>Python-Version:</dt><dd>3.9</dd></dl>'+
    '<p>'+('unrelated text '.repeat(90))+'</p></main></body></html>';
  const request=vi.fn<typeof fetch>(async()=>new Response(html,{headers:{'content-type':'text/html'}}));
  const compose=vi.fn().mockResolvedValue(JSON.stringify({answer:'Alpha Name, 3.9',quote:'3.9'}));
  const result=await answerPublicDocument('请核对作者信息与 Python 版本。',[],'zh',page,
    new AbortController().signal,request,compose,true);
  expect(result?.result.answer).toMatch(/^作者：Alpha Name\nPython 版本：3.9/);
  expect(compose).toHaveBeenCalledTimes(1);
  expect(compose.mock.calls[0][2]).not.toBe(true);
});

function rfcFixture(id:number,title:string,tail=vi.fn()){
  const chunks=['<html><body><dl id="identifiers"><dd class="rfc">'+id+'</dd>'+
    '<dd class="published"><time>June 2022</time></dd></dl><h1 id="rfcnum">RFC '+id+'</h1>'+
    '<h1 id="title">'+title+'</h1><section id="section-abstract">'+ 'intro '.repeat(25),
    'actual document body</section></body></html>'];
  return new Response(new ReadableStream<Uint8Array>({pull(controller){
    if(chunks.length===1)tail();
    controller.enqueue(new TextEncoder().encode(chunks.shift()!));
    if(!chunks.length)controller.close();
  }},{highWaterMark:0}),{headers:{'Content-Type':'text/html'}});
}

it('stops after a complete single RFC header but checks the requested fields in deep mode',async()=>{
  vi.stubEnv('SITE_ASSISTANT_WEB_BASE_URL','https://dashscope.aliyuncs.com/api/v1');
  vi.stubEnv('SITE_ASSISTANT_WEB_API_KEY','test-only');
  const tail=vi.fn(), read=vi.fn<typeof fetch>(async()=>rfcFixture(9001,'Example title',tail));
  const verify=vi.fn().mockResolvedValue(JSON.stringify({answer:'Example title',quote:'Example title'}));
  const ask=(q:string,deep=false)=>answerPublicDocument(q,[],'zh','https://www.rfc-editor.org/rfc/rfc9001.html',
    new AbortController().signal,read,verify,deep);
  expect((await ask('只给这份文档的标题。',true))?.result.answer).toBe('Example title');
  expect(verify).toHaveBeenCalledOnce();
  expect(tail).not.toHaveBeenCalled();
  verify.mockResolvedValue('UNKNOWN');
  await ask('给标题并解释正文。');
  expect(tail).toHaveBeenCalledOnce();
  expect(verify.mock.calls[1][1].document).toContain('actual document body');
});

it('keeps one current representation per URL and never serves a truncated body',async()=>{
  vi.stubEnv('SITE_ASSISTANT_WEB_BASE_URL','https://dashscope.aliyuncs.com/api/v1');
  vi.stubEnv('SITE_ASSISTANT_WEB_API_KEY','test-only');
  const {publisherEvidence}=await import('../src/utils/site_assistant_public_document.js');
  const href='https://www.rfc-editor.org/rfc/rfc9002.html';
  let version='old title';
  const read=vi.fn<typeof fetch>(async()=>rfcFixture(9002,version));
  vi.stubGlobal('fetch',read);
  try{
    const get=(headerOnly:boolean,refresh=false)=>publisherEvidence(href,new AbortController().signal,fetch,refresh,headerOnly);
    await get(true);
    version='revised title';
    expect((await get(false,true))?.page.body).toContain('actual document body');
    expect((await get(true))?.page.header?.title).toBe('revised title');
    expect(read).toHaveBeenCalledTimes(2);
    version='latest title';
    await get(true,true);
    const full=await get(false);
    expect(full?.page.header?.title).toBe('latest title');
    expect(full?.page.body).toContain('actual document body');
    expect(read).toHaveBeenCalledTimes(4);
  }finally{vi.unstubAllGlobals();}
});

it.each([true,false])('isolates an earlier slow body from concurrent refreshes (headerOnly=%s)',async headerOnly=>{
  vi.stubEnv('SITE_ASSISTANT_WEB_BASE_URL','https://dashscope.aliyuncs.com/api/v1');
  vi.stubEnv('SITE_ASSISTANT_WEB_API_KEY','test-only');
  const {publisherEvidence}=await import('../src/utils/site_assistant_public_document.js');
  const number=headerOnly?9003:9004;
  const href='https://www.rfc-editor.org/rfc/rfc'+number+'.html';
  const started=Promise.withResolvers<void>(),release=Promise.withResolvers<void>();
  const read=vi.fn<typeof fetch>().mockImplementationOnce(async()=>{
    started.resolve();
    await release.promise;
    return rfcFixture(number,'original');
  }).mockImplementation(async()=>rfcFixture(number,'revised'));
  vi.stubGlobal('fetch',read);
  try {
    const get=(headerOnly:boolean,refresh=false)=>publisherEvidence(href,new AbortController().signal,fetch,refresh,headerOnly);
    const old=get(false);
    await started.promise;
    const both=Promise.all([get(headerOnly,true),get(headerOnly,true)]);
    expect(read).toHaveBeenCalledTimes(2);
    expect((await both).map(result=>result?.page.header?.title)).toEqual(['revised','revised']);
    const newer=get(false);
    release.resolve();
    expect((await old)?.page.header?.title).toBe('original');
    expect((await newer)?.page.header?.title).toBe('revised');
    expect((await get(true))?.page.header?.title).toBe('revised');
    expect(read).toHaveBeenCalledTimes(headerOnly?3:2);
  } finally { release.resolve();vi.unstubAllGlobals(); }
});
