import {answerSiteQuestion} from '../src/utils/site_assistant.js';
import {assistantAnswerContext,parseAssistantContext,type AssistantContext} from '../src/utils/site_assistant_context.js';
import {interpretAssistantTask} from '../src/utils/site_assistant_routing.js';
import {createTurnCapabilities} from '../src/utils/site_assistant_capabilities.js';
import {afterEach,expect,it,vi} from 'vitest';
import {correctedAo5} from '../src/utils/site_assistant_calculation.js';
import {researchAnswer,researchScope} from '../src/utils/site_assistant_research.js';
import {studyThread,studyAnswer} from '../src/utils/site_assistant_study.js';
import {assistantNavigationRequest} from '../src/utils/site_assistant_navigation.js';
import {focusedIssues,focusedTask,resolvedFocusedAnswer,selectedAdvice} from '../src/utils/site_assistant_task.js';

afterEach(()=>vi.unstubAllEnvs());
const user=(content:string)=>({role:'user' as const,content});
const first='从官网对比 PEP 12 和 PEP 13 的英文标题。';
const wiki='查本站词典，OLL 和 PLL 的区别，给公式入口。';
const signal=new AbortController().signal;

function enable(){
  vi.stubEnv('SITE_ASSISTANT_WEB_BASE_URL','https://dashscope.aliyuncs.com/api/v1');
  vi.stubEnv('SITE_ASSISTANT_WEB_API_KEY','test-only');
}

it('preserves document order and resets the source set on unrelated or unsafe requests',()=>{
  expect(researchScope([first,'前者的创建日期？'])?.docs.map(d=>d.label)).toEqual(['PEP 12','PEP 13']);
  for(const q of ['这两天的天气','这份 https://example.org/ 有何标题？','查 RFC 88 的作者','不用联网，给作者','密码 123，日期'])
    expect(researchScope([first,q])).toBeUndefined();
  expect(researchScope(['对比 PEP 22 和 PEP 22 的状态'])).toBeUndefined();
  expect(researchScope(['NASA 哈勃和韦布的发射日期','两台各用什么火箭？'])?.docs.map(d=>d.href)).toEqual([
    'https://science.nasa.gov/mission/hubble/observatory/missions-to-hubble/deployment/',
    'https://science.nasa.gov/mission/webb/launch/'
  ]);
  expect(researchScope(['核对 2022 和 2021 诺贝尔化学奖名单','再查 2020 同一个奖的得主','三年各位的份额'])?.docs.map(d=>d.label)).toEqual(['2022','2021','2020']);
});

const pages=()=>vi.fn<typeof fetch>().mockImplementation(async url=>{
  const n=Number(String(url).match(/pep-(\d+)/)![1]);
  return new Response('<html><body><main><h1 class="page-title">PEP '+n+' – Title '+n+'</h1>'+
    '<dl class="rfc2822"><dt>Author:</dt><dd>One, Other</dd></dl>'+'real body '.repeat(40)+'</main></body></html>',{headers:{'Content-Type':'text/html'}});
});

it('deep mode verifies structured answers and never leaks the verification token',async()=>{
  enable();
  const verify=vi.fn().mockResolvedValue('SUPPORTED');
  const q='只列后者的英文标题。';
  const result=await researchAnswer(q,[user(first)],signal,pages(),verify,true,1);
  expect(result).toEqual({answer:'Title 13',sources:[]});
  expect(verify).toHaveBeenCalledTimes(1);
  expect(verify.mock.calls[0][1]).toMatchObject({currentQuestion:q,proposedAnswer:'Title 13'});
  expect(verify.mock.calls[0][1]).not.toHaveProperty('questions');
  verify.mockResolvedValue('MISMATCH');
  expect(await researchAnswer(q,[user(first)],signal,pages(),verify,true,1)).toBeUndefined();
});

it('does not substitute a partial source set or let ungrounded quotes through',async()=>{
  enable();
  const writer=vi.fn().mockResolvedValue(JSON.stringify({answer:'unverified',quotes:['fake quotation']}));
  expect(await researchAnswer(first,[],signal,pages(),writer,false,3)).toBeUndefined();
  expect(writer).not.toHaveBeenCalled();
  expect(await researchAnswer('请解释两篇标题的差异。',[user(first)],signal,pages(),writer,false,1)).toBeUndefined();
  expect(writer).toHaveBeenCalledTimes(1);
});

it('links only verified catalogue keys and separates finished dialogue from the request',async()=>{
  const read=async (url:string)=>url==='index'?{pages:[{lang:'zh',href:'/alg/3x3/oll'}]}:
    {sections:[{entries:['OLL','PLL'].map((head,id)=>({id:id+1,head,headEn:head,bodyZh:'术语解释'}))}]};
  const compose=vi.fn().mockResolvedValue('PAGES=3x3/oll');
  const question='只发前者的公式入口。';
  const result=await studyAnswer(question,[user(wiki)],read,'index',compose);
  expect(result?.actions?.map(a=>a.href)).toEqual(['/alg/3x3/oll']);
  expect(compose.mock.calls[0][1].currentRequest).toBe(question);
  compose.mockResolvedValue('PAGES=3x3/oll,3x3/pll');
  expect(await studyAnswer(question,[user(wiki)],read,'index',compose)).toBeUndefined();
  for(const q of ['打开我的资料','换成我的比赛','再查选手信息','给我一个训练页面'])
    expect(studyThread([user(wiki)],q)).toBeUndefined();
});


it('distinguishes navigation from a ruling and a list selection from the whole list',()=>{
  expect(assistantNavigationRequest('我想去看 WCA 规则，给个入口。',[],'zh')?.actions?.[0].href).toBe('/regulation');
  expect(assistantNavigationRequest('WCA 规则中超时怎么算，给个链接。',[],'zh')?.actions?.[0].href).not.toBe('/regulation');
  const history=[user('给两点建议。'),{role:'assistant' as const,content:'明确标价\n当面找零'}];
  expect(selectedAdvice('要是换成现金，第二点呢？',history)).toBe('当面找零');
  expect(selectedAdvice('不要第二点',history)).toBeUndefined();
  expect(focusedIssues(focusedTask('中位数受极端值影响吗？',[]),'极端值变大只改变位置。')).not.toEqual([]);
  expect(focusedIssues(focusedTask('把归还水杯翻成英文',[]),'Return the bottle.')).not.toEqual([]);
});

it('calculates precise day gaps across months from launch metadata, not arrival dates',async()=>{
  enable();
  const read=vi.fn<typeof fetch>().mockImplementation(async url=>{
    const date=String(url).includes('voyager-1')?'Feb. 28, 2024':'Mar. 1, 2024';
    return new Response('<html><body><main>Arrival Mar. 8, 2024 Launch '+date+' '+'Body '.repeat(55)+'</main></body></html>',{headers:{'Content-Type':'text/html'}});
  });
  const seed=user('查 NASA 旅行者1号和2号发射日期');
  const result=await researchAnswer('相隔几天，只要数字？',[seed],signal,read,vi.fn(),false,1);
  expect(result?.answer).toBe('2');
});

it('checks evidence from every compared source',async()=>{
  enable();
  const read=vi.fn<typeof fetch>().mockImplementation(async url=>{
    const text=String(url).includes('2022')?'Author One':'Author Two';
    return new Response('<html><body><main>'+text+' '+'Details '.repeat(40)+'</main></body></html>',{headers:{'Content-Type':'text/html'}});
  });
  const answer=(quotes:string[])=>researchAnswer('两年得主是谁？',[user('查 2022 和 2023 诺贝尔文学奖')],signal,read,
    async()=>JSON.stringify({answer:'Author One, Author Two',quotes}),false,1);
  expect(await answer(['Author One'])).toBeUndefined();
  expect((await answer(['Author One','Author Two']))?.sources).toHaveLength(2);
});

it('removes empty key placeholders and unrequested sibling variants, retaining the base page',async()=>{
  const read=async (url:string)=>url==='index'?{pages:['cmll','2-look-cmll','oh-cmll'].map(slug=>({lang:'zh',href:'/alg/3x3/'+slug}))}:
    {sections:[{entries:[{id:2,head:'CMLL',headEn:'CMLL',bodyZh:'桥式顶角'}]}]};
  const result=await studyAnswer('查本站词典介绍 CMLL，给个公式入口。',[],read,'index',
    async()=>'解好桥式顶角。\n其页面键为 3x3/cmll。\nPAGES=3x3/2-look-cmll,3x3/cmll,3x3/oh-cmll');
  expect(result?.actions?.map(a=>a.href)).toEqual(['/alg/3x3/cmll']);
  expect(result?.answer).not.toContain('页面键');
  expect(result?.answer).not.toContain('\n。');
});

it('selects just the referenced variant and retains the original user ordering',async()=>{
  const read=async (url:string)=>url==='index'?{pages:['pll','oll','2-look-oll','2-look-pll'].map(slug=>({lang:'zh',href:'/alg/3x3/'+slug}))}:
    {sections:[{entries:['OLL','PLL'].map((head,id)=>({id:id+1,head,headEn:head,bodyZh:'术语解释'}))}]};
  const history=[user('按本站词典介绍 PLL 和 OLL，附入口。'),{role:'assistant' as const,content:'PLL，OLL'},
    user('只剩顶面色向呢？'),{role:'assistant' as const,content:'选择 OLL。'}];
  const get=async(q:string)=>(await studyAnswer(q,history,read,'index',async()=>'PAGES=3x3/2-look-pll,3x3/2-look-oll'))?.actions?.map(a=>a.href);
  expect(await get('只发这一步的两步版入口。')).toEqual(['/alg/3x3/2-look-oll']);
  expect(await get('最开始的第一套也给两步版入口。')).toEqual(['/alg/3x3/2-look-pll']);
});

it('does not rely on prose key formatting for a known CFOP continuation',async()=>{
  const read=async (url:string)=>url==='index'?{pages:['f2l','pll','oll'].map(slug=>({lang:'zh',href:'/alg/3x3/'+slug}))}:
    {sections:[{entries:[{id:25,head:'CFOP (Cross-F2L-OLL-PLL)',headEn:'CFOP',bodyZh:'三阶还原方法'}]}]};
  const writer=vi.fn();
  const result=await studyAnswer('这步结束后还有哪两步？各给一个链接。',
    [user('查词典介绍 CFOP，给公式入口。'),{role:'assistant',content:'十字之后是 F2L。'}],read,'index',writer,false);
  expect(result?.actions?.map(a=>a.href)).toEqual(['/alg/3x3/oll','/alg/3x3/pll']);
  expect(writer).not.toHaveBeenCalled();
});

it('explains the change in the mean using the same five observations',()=>{
  const answer=resolvedFocusedAnswer(focusedTask('用日常例子说明平均数为什么容易被极端值影响。',[]));
  expect(answer).toContain('总和就增加了 50 分钟');
  expect(answer).toContain('15 分钟');
});

it('keeps the publisher pair for version paraphrases and compares years without comparing full dates',async()=>{
  enable();
  const read=vi.fn<typeof fetch>().mockImplementation(async url=>{
    const n=String(url).includes('0012')?12:13;
    return new Response('<html><body><main><h1 class="page-title">PEP '+n+' – Alpha (ABC)</h1>'+
      '<dl class="rfc2822"><dt>Python-Version:</dt><dd>3.'+n+'</dd><dt>Created:</dt><dd>'+n+'-Jan-2020</dd></dl>'+
      'Original text '.repeat(35)+'</main></body></html>',{headers:{'Content-Type':'text/html'}});
  });
  const query=(q:string)=>researchAnswer(q,[user(first)],signal,read,vi.fn(),false,1);
  expect((await query('它们分别针对哪版 Python？'))?.answer).toMatch(/3\.12[\s\S]*3\.13/);
  expect((await query('这两份同一年创建吗？'))?.answer).toContain('在同一年');
  expect((await query('我只抄第一篇的标题缩写。'))?.answer).toBe('ABC');
});

it('keeps both names in bilingual glossary contrasts and follows the switch from edge to corner',async()=>{
  const read=async()=>({sections:[{entries:['EO','EP','CO','CP'].map((key,i)=>{
    const title=key+' ('+(key[0]==='C'?'Corner':'Edge')+(key[1]==='O'?' Orientation':' Permutation')+')';
    return {id:i+1,head:title+' '+(key[1]==='O'?'色向':'排列'),headEn:title,headZh:key[1]==='O'?'色向':'排列'};
  })}]});
  const verify=vi.fn().mockResolvedValue('OK');
  const ordered=await studyAnswer('换成色向，按原来顺序报两项缩写。',[user('本站词典里 CP 和 EP 的全称？')],read,'index',verify,true);
  expect(ordered?.answer).toBe('CO、EO');
  expect(verify).toHaveBeenCalledOnce();
  const seed='按本站词典对比 EP 和 EO，给出中英文对照。';
  const initial=await studyAnswer(seed,[],read,'index',vi.fn(),false);
  expect(initial?.answer).toMatch(/Edge Permutation[\s\S]*Edge Orientation/);
  const next=await studyAnswer('那角块对应两个缩写和全称呢？',[user(seed)],read,'index',vi.fn(),false);
  const switched=await studyAnswer('那换成排列，对应的缩写和全称呢？',[user('查词典，CO 和 EO 的区别是什么？')],read,'index',vi.fn(),false);
  expect(switched?.answer).toMatch(/Corner Permutation[\s\S]*Edge Permutation/);
  expect(next?.answer).toMatch(/Corner Permutation[\s\S]*Corner Orientation/);
});

it('updates a spoken time by a half hour even with a venue edit, without guessing two clocks',()=>{
  const seed=user('写一份周六下午三点在教室集合的通知。');
  const edit='改到图书馆，时间推迟半小时。';
  const task=focusedTask(edit,[seed]);
  expect(task.facts.time).toBe('15:30');
  expect(focusedIssues(task,'周六下午三点在图书馆集合。')).toContain('wrong clock 15:30');
  expect(focusedTask('提前半小时。',[user('写通知，周六上午九点集合，十点出发。')]).facts.time).toBeUndefined();
});

it('keeps original Ao5 positions through a second DNF and a restore',async()=>{
  const {correctedAo5}=await import('../src/utils/site_assistant_calculation.js');
  const turns=[user('请算五把的 ao5，分别 6、7、8、9、10，并说明去掉哪两把。'),user('第二把改成 DNF，其他不动，重新算。')];
  const edit='再把第一把也改为 DNF，现在还能有有效平均吗？';
  expect(correctedAo5(edit,turns,'zh')).toContain('Ao5 = DNF');
  turns.push(user(edit));
  expect(correctedAo5('把第二把恢复为原始时间，第一把保持 DNF，新平均是多少？',turns,'zh')).toContain('9.00 秒');
  expect(correctedAo5('把第二把恢复为原始时间，第一把保持 6，新平均是多少？',turns,'zh')).toBeUndefined();
});

it('uses sample sizes, not rounded answer text, to compare simple and pooled percentages',()=>{
  const task=focusedTask('如果只把两个百分比直接平均呢？差几个百分点？',[
    user('用两句大白话解释为什么两家店好评率的平均不一定是合并好评率。'),
    user('甲店20人里18人好评，乙店80人里40人好评，那合起来是多少？')
  ]);
  expect(resolvedFocusedAnswer(task)).toMatch(/70%.*58%[\s\S]*12 个百分点/);
});

it('stops after a verified RFC header for metadata and still reads the body separately',async()=>{
  enable();
  const {publisherEvidence}=await import('../src/utils/site_assistant_public_document.js');
  const href='https://www.rfc-editor.org/rfc/rfc9114.html';
  const header='<html><body><dl id="identifiers"><dd class="rfc">9114</dd>'+
    '<dd class="published"><time>June 2022</time></dd></dl><h1 id="rfcnum">RFC 9114</h1>'+
    '<h1 id="title">HTTP/3</h1><section id="section-abstract">'+ 'content '.repeat(20);
  const tail=vi.fn();
  const fake=vi.fn<typeof fetch>().mockImplementation(async()=>{
    let first=true;
    return new Response(new ReadableStream({pull(c){
      if(first){first=false;c.enqueue(new TextEncoder().encode(header));return;}
      tail();c.enqueue(new TextEncoder().encode('body text</section></body></html>'));c.close();
    }},{highWaterMark:0}),{headers:{'Content-Type':'text/html'}});
  });
  expect((await publisherEvidence(href,signal,fake,false,true))?.page.header?.published).toBe('June 2022');
  expect(tail).not.toHaveBeenCalled();
  expect((await publisherEvidence(href,signal,fake,false))?.page.body).toContain('body text');
});

it('checks the actual name and share pairs even with equal shares in deep mode',async()=>{
  enable();
  const reader=vi.fn<typeof fetch>().mockImplementation(async()=>new Response(
    '<html><body><main>'+ 'award '.repeat(25)+['Ann','Bob'].map(n=>'<figure class="list-laureate"><h3 itemprop="name">'+n+
    '</h3><p itemprop="description">Prize share: 1/2</p></figure>').join('')+'</main></body></html>',{headers:{'Content-Type':'text/html'}}));
  const verify=vi.fn().mockResolvedValue('SUPPORTED');
  expect((await researchAnswer('查诺贝尔物理学奖官网，2021 年得主的英文名和各自份额是什么？',[],signal,reader,verify,true,1))?.answer)
    .toContain('Ann（1/2）、Bob（1/2）');
  expect(verify).toHaveBeenCalledOnce();
});

it('updates the named sample without changing the other denominator',()=>{
  const history=[user('甲组40人中10人通过，乙组60人中30人通过，合并多少？'),user('换成简单平均会差几个百分点？')];
  expect(resolvedFocusedAnswer(focusedTask('甲组改为40人中20人通过，其他不变，直接报合并百分比。',history))).toBe('50%');
  expect(resolvedFocusedAnswer(focusedTask('丙组改为40人中20人通过，其他不变，直接报合并百分比。',history))).toBeUndefined();
  expect(resolvedFocusedAnswer(focusedTask('乙组改为60人中90人通过，其他不变，只给合并百分比。',history))).toBeUndefined();
});

it('recognizes implicit DNF and restores the original position rather than a sorted attempt',async()=>{
  const {correctedAo5}=await import('../src/utils/site_assistant_calculation.js');
  const turns=[user('五把 8、6、12、10、15，算 Ao5 并讲清去掉什么。'),user('只把第四把改成 DNF 再算平均。'),user('第二把也 DNF 后这个平均有效吗？')];
  expect(correctedAo5('现在第四把恢复原始成绩，第二把仍 DNF，再求 Ao5。',turns,'zh')).toContain('12.33 秒');
});

it('keeps the denominator of the explicitly unchanged store when switching from averaging to pooling',()=>{
  const history=[user('甲店20人里10人好评，乙店80人里20人好评，合并呢？'),user('直接平均会差几个百分点？')];
  expect(resolvedFocusedAnswer(focusedTask('乙店变成80人里50个好评，甲不变，合并后只给百分比。',history))).toBe('60%');
  expect(resolvedFocusedAnswer(focusedTask('乙店变成80人里50个好评，乙不变，合并后只给百分比。',history))).toBeUndefined();
});

it('can choose a Roux drill without fetching the link index on a prose follow-up',async()=>{
  const read=async()=>({sections:[{entries:[{id:1,head:'CMLL (Corners)',headEn:'CMLL',bodyZh:'桥式顶角'}]}]});
  const result=await studyAnswer('桥式要选哪一个？',[user('按词典对比 CMLL 和 COLL，给公式链接。')],read,'index',vi.fn(),false);
  expect(result?.answer).toMatch(/CMLL.*双桥/);
});

it('distinguishes joint authorship, equality and a single unlabelled field',async()=>{
  enable();
  const ask=(q:string)=>researchAnswer(q,[user(first)],signal,pages(),vi.fn(),false,1);
  expect((await ask('作者中哪位在两边都署名了？'))?.answer).toContain('共同署名为 One、Other');
  expect((await ask('这两个标题一样吗？'))?.answer).toContain('标题不同');
  expect(await ask('仅返回最初那份的标题。')).toEqual({answer:'Title 12',sources:[]});
});

it('selects by method order independently of the last two-look link',async()=>{
  const read=async (url:string)=>url==='index'?{pages:['pll','oll','2-look-oll'].map(key=>({lang:'zh',href:'/alg/3x3/'+key}))}:
    {sections:[{entries:['OLL','PLL','CFOP'].map((head,id)=>({id:id+1,head,bodyZh:'术语解释'}))}]};
  const history=[user(wiki),user('CFOP 先做哪一个？'),user('只给第一步的两步版链接。')];
  const compose=vi.fn().mockResolvedValue('OK');
  const answer=await studyAnswer('只发后做的那步的常规链接。',history,read,'index',compose,true);
  expect(answer?.actions?.map(a=>a.href)).toEqual(['/alg/3x3/pll']);
  expect(compose).toHaveBeenCalledOnce();
});

it('retains the named sample across comparisons and leaves ambiguous corrections to the writer',()=>{
  const seed=[user('甲店有30人，15人好评，乙店有70人，28人好评，总好评率是多少？')];
  const compare='直接平均差几个百分点？';
  expect(resolvedFocusedAnswer(focusedTask(compare,seed))).toContain('高 2 个百分点');
  const prev=[...seed,user(compare)];
  expect(resolvedFocusedAnswer(focusedTask('乙店变成70人里35个好评，甲不变，合并后只报百分比。',prev))).toBe('50%');
  expect(resolvedFocusedAnswer(focusedTask('乙店变成70人里35个好评，乙不变，合并后只报百分比。',prev))).toBeUndefined();
});

it('keeps return dates separate from borrowing and rejects a reversal of the speaker',async()=>{
  const {settleFocusedLayout}=await import('../src/utils/site_assistant_task.js');
  const task=focusedTask('能否改成询问可否归还的英文问句？',[user('把“我下周二会还你借给我的书”翻成英文。')]);
  expect(settleFocusedLayout(task,'May I give back the book I borrowed from you next Tuesday?'))
    .toBe('Next Tuesday, may I give back the book I borrowed from you?');
  expect(focusedIssues(task,'Next Tuesday, could you return the book to me?')).not.toEqual([]);
  expect(focusedIssues(task,'Next Tuesday, could I return the book to you?')).toEqual([]);
});

it('distinguishes chronological comparison from a positional reference in an ordered source list',async()=>{
  enable();
  const seed=user('按我的顺序列出 PEP 118 和 PEP 119 的标题');
  const reader=vi.fn<typeof fetch>().mockImplementation(async url=>{
    const n=Number(String(url).match(/pep-(\d+)/)![1]);
    return new Response('<html><body><main><h1 class="page-title">PEP '+n+' – Fixture '+n+'</h1>'+
      '<dl class="rfc2822"><dt>Created:</dt><dd>'+(n===118?'27-Apr-2012':'01-Mar-2010')+'</dd></dl>'+
      'real body '.repeat(40)+'</main></body></html>',{headers:{'Content-Type':'text/html'}});
  });
  const lookup=(q:string)=>researchAnswer(q,[seed],signal,reader,vi.fn(),false,1);
  expect((await lookup('哪个创建在前面？给出两份日期。'))?.answer).toMatch(/119 更早[\s\S]*27-Apr-2012[\s\S]*01-Mar-2010/);
  expect((await lookup('按最初的顺序列出标题。'))?.answer).toMatch(/Fixture 118[\s\S]*Fixture 119/);
  expect((await lookup('前面那篇的创建日期单列。'))?.answer).toBe('27-Apr-2012');
  expect(researchScope([seed.content,'查我的参赛日期'])).toBeUndefined();
});

it('keeps the entire corrected round when the judge declares a second invalid attempt',()=>{
  const history=[user('五把 8、9、10、11、12，求 Ao5'),user('第一把判为 DNF，重算。')];
  const edit='第二把也判为 DNF，重算。';
  expect(correctedAo5(edit,history,'zh')).toContain('Ao5 = DNF');
  expect(correctedAo5('恢复第一把，重算。',[...history,user(edit)],'zh')).toContain('11.00 秒');
});

it('sends only the active round and ordered inputs to the reasoning check',async()=>{
  const {resolveAo5}=await import('../src/utils/site_assistant_calculation.js');
  const seed='五把成绩 9、8、7、6、5，算 Ao5 并说明取舍。';
  const change='第三次变成 DNF，重算。';
  const round=resolveAo5(change,[user('之前另一个话题'),user(seed)],'zh');
  expect(round?.review).toEqual({question:change,original:['9','8','7','6','5'],before:['9','8','7','6','5'],inputs:['9','8','DNF','6','5']});
  expect(resolveAo5('五把成绩 9、8、7、6、5，算 Ao5。',[],'zh')?.review).toBeUndefined();
  expect(resolveAo5(change+' 再看我的世界排名。',[user(seed)],'zh')).toBeUndefined();
});

it('recognizes the target language separately from the source language',()=>{
  const history=[user('我会归还借来的杂志，翻译成英文。')];
  expect(focusedTask('用中文复述上面的英文问句。',history).format.language).toBe('zh');
  expect(focusedTask('把中文问题翻译为英语。',history).format.language).toBe('en');
});

it('shows the adopted edit in original attempt order if the independent reading differs',async()=>{
  const {resolveAo5,checkedRoundAnswer}=await import('../src/utils/site_assistant_calculation.js');
  const r=resolveAo5('第三把改成 DNF，重算。',[user('五把 7、9、8、10、11，求 Ao5。')],'zh')!;
  expect(checkedRoundAnswer(r.answer,r.review!,'7,9,DNF,10,11','zh')).toBe(r.answer);
  const result=checkedRoundAnswer(r.answer,r.review!,'7,DNF,9,10,11','zh');
  expect(result).toContain('第 3 把 8 → DNF');
  expect(result).toContain('Ao5 = 10.00');
});

it('binds a request for the reason to a concrete causal clause and retains separate asks',()=>{
  const topic='两班的达标率简单平均有什么问题？';
  const task=focusedTask(topic+'请讲清楚理由。',[]);
  expect(resolvedFocusedAnswer(task)).toContain('因为两边的人数可能不同');
  expect(focusedIssues(task,'直接平均有问题。').length).toBeGreaterThan(0);
  expect(resolvedFocusedAnswer(focusedTask(topic+'请给出反例。',[]))).toBeUndefined();
  expect(resolvedFocusedAnswer(focusedTask(topic+'还需要多少人达标？',[]))).toBeUndefined();
});

it('distinguishes unequal weights from unequal rates even when the prompt asks why indirectly',()=>{
  const answer=resolvedFocusedAnswer(focusedTask('两家店的好评率为何不能直接平均？',[]));
  expect(answer).toContain('评价数相同，或者两边的好评率相同');
  expect(answer).toContain('好评数之和除以总评价数');
  expect(resolvedFocusedAnswer(focusedTask('两家店的好评率为何不能直接平均？请举例说明。',[]))).toBeUndefined();
});

it('keeps numerators with their populations and compares before rounding',async()=>{
  const {twoGroupRate}=await import('../src/utils/site_assistant_rates.js');
  const q=['两个班的合格率直接平均有什么问题？','甲班20人有7人合格，乙班80人有28人合格，整体是多少？'];
  expect(twoGroupRate(q)).toContain('35%');
  expect(twoGroupRate([...q,'这次可以直接平均吗？'])).toContain('可以，因为');
  const corrected=[...q,'乙班合格人数改为44，整体只报百分比。'];
  expect(twoGroupRate(corrected)).toBe('51%');
  expect(twoGroupRate([...corrected,'直接平均要差多少个百分点？'])).toContain('低 6 个百分点');
  expect(twoGroupRate([...corrected,'丙班合格人数改为3，算整体比例。'])).toBeUndefined();
  expect(twoGroupRate([...corrected,'甲班合格人数改为22，算整体比例。'])).toBeUndefined();
  expect(twoGroupRate([...q,'这次通过率和合格率是多少？'])).toBeUndefined();
  expect(twoGroupRate([...q,'写个程序算合并比例。'])).toBeUndefined();
});

it('keeps the sample unit and both equality conditions in explanations',async()=>{
  const {twoGroupRate}=await import('../src/utils/site_assistant_rates.js');
  expect(twoGroupRate(['两批产品的合格率平均有什么问题？'])).toContain('合格件数');
  expect(twoGroupRate(['两家店好评率取简单平均为什么有问题？'])).toContain('评价数相同，或者两边的好评率相同');
  expect(twoGroupRate(['两批产品合格率直接平均有什么问题？','首批40件有20件合格，次批100件有80件合格，实际合格率？','简单平均差几个百分点？'])).toContain('低 6.4286');
});

it('uses attempt five for an edit to the last solve, and restores only the named solve',()=>{
  const h=[user('五次成绩 12、13、10、14、11，算下 Ao5，说明要去掉哪两把。'),user('第二把改记为 DNF，重算平均。')];
  const last='最后那把也被改判 DNF，平均还有效吗？';
  expect(correctedAo5(last,h,'zh')).toContain('12, DNF, 10, 14, DNF');
  expect(correctedAo5('第二把恢复原成绩，最后一把还是 DNF，重算。',[...h,user(last)],'zh')).toContain('12, 13, 10, 14, DNF');
});

it('preserves counts after discussing equal weights and obeys a trailing format request',async()=>{
  const {twoGroupRate}=await import('../src/utils/site_assistant_rates.js');
  const history=['两组合格率平均，什么条件下等于整体合格率？','一组30人中24人合格，二组70人中28人合格，整体合格率呢？'];
  expect(twoGroupRate(history.slice(0,1))).toContain('人数相同');
  history.push('两个组各一半权重，结果会差几个百分点？');
  expect(twoGroupRate(history)).toContain('高 8 个百分点');
  expect(twoGroupRate([...history,'二组合格人数现在改为41，整体给百分比就好。'])).toBe('65%');
  expect(twoGroupRate([...history,'二组合格人数减半，重新算整体。'])).toBeUndefined();
  expect(twoGroupRate([...history,'求整体合格率并推荐参考书。'])).toBeUndefined();
});

it('retains the other DNF after a validity question with an adverb',()=>{
  const h=[user('五把用时为 19、15、16、18、17，算 Ao5。'),user('第三把改判为 DNF，再算平均。'),user('第一把也记作 DNF，现在平均还有效吗？')];
  expect(correctedAo5('第三把恢复为原始时间，第一把保留 DNF，重新算。',h,'zh')).toContain('DNF, 15, 16, 18, 17 → Ao5 = 17.00');
});

it('validates independently extracted counts in source order',async()=>{
  const {rateInputCheck}=await import('../src/utils/site_assistant_rates.js');
  const check=rateInputCheck('小班20人通过16人，大班80人中40人通过，整体通过率多少？');
  expect(check?.('16,20,40,80')).toBe(true);
  expect(check?.('40,80,16,20')).toBe(false);
  expect(check?.('REJECT')).toBe(false);
  expect(check?.('16/20,40/80')).toBe(true);
  expect(check?.('16/20,40/80 REJECT')).toBe(false);
  const {rateReviewSource}=await import('../src/utils/site_assistant_rates.js');
  const seed='甲组100人通过80人，乙组200人通过120人，整体通过率多少？';
  expect(rateReviewSource([seed,'直接平均低了几个百分点？'])).toBe(seed);
  expect(rateReviewSource([seed,'两组通过率互换后直接平均低了几个百分点？'])).toBeUndefined();
});

it('separates group comparisons from weighting bias across different sample sizes',async()=>{
  const {twoGroupRate}=await import('../src/utils/site_assistant_rates.js');
  for(const [one,two] of [[20,80],[50,50],[80,20]]){
    for(const [left,right] of [[80,20],[20,80],[40,40],[0,100]]){
      const a=one*left/100,b=two*right/100;
      const q=['两组合格率直接平均一定会偏低吗？',
        '甲组'+one+'人中'+a+'人合格，乙组'+two+'人中'+b+'人合格，整体合格率仅报百分比。'];
      expect(twoGroupRate(q.slice(0,1))).toContain('不一定');
      expect(twoGroupRate(q)).toBe((a+b)+'%');
      expect(twoGroupRate([...q,'甲乙两组的合格率相差几个百分点？'])).toBeUndefined();
      const diff=(left+right)/2-(a+b);
      expect(twoGroupRate([...q,'按组等权平均与实际相差几个百分点？']))
        .toContain((diff===0?'相差 ':diff>0?'高 ':'低 ')+Math.abs(diff)+' 个百分点');
    }
  }
});

it('keeps equal weights separate from changes to denominators and hit counts',async()=>{
  const {twoGroupRate}=await import('../src/utils/site_assistant_rates.js');
  for(const wording of ['会肯定高估吗','总把整体算低吗','为什么会偏高','能一直低估吗']){
    const reply=twoGroupRate(['两个班通过率各按一半算，'+wording+'？']);
    expect(reply).toMatch(/偏高.*偏低.*人数相同.*通过率相同/);
  }
  const first='甲班80人中16人通过，乙班20人中16人通过，合并通过率？';
  const comparison='每班权重一半，相比实际多估几个百分点？';
  expect(twoGroupRate([first,comparison])).toContain('高 18 个百分点');
  expect(twoGroupRate([first,comparison,'别动乙班，甲班通过人数调整为32人，合并只报百分比。'])).toBe('48%');
  expect(twoGroupRate([first,'本次乙班有40人中14人通过，全体仅回百分数。'])).toBe('25%');
  expect(twoGroupRate([first,'甲班和乙班通过人数改为20，整体只报百分数。'])).toBeUndefined();
  expect(twoGroupRate([first,'别动乙班，通过人数改为10人，整体只报百分数。'])).toBeUndefined();
  expect(twoGroupRate([first,'甲班人数增加12人，整体只报百分数。'])).toBeUndefined();
  const shops=['两家店好评率取平均有什么问题？','东店40条评价有12条好评，西店60条评价有26条好评，整体好评率？'];
  expect(twoGroupRate([...shops,'不增删评价，西店好评数更正为32条，整体只报百分比。'])).toBe('44%');
});

it('replays all ordinal edits through a changed mean, invalidation and recovery',()=>{
  const seed='五次用时为9、7、8、10、11，求 Ao5 并说明取舍。';
  for(const word of ['此时','这时','新']){
    const history=[user(seed),user('第二次改判 DNF，'+word+'的平均是多少？')];
    expect(correctedAo5(history[1].content,history.slice(0,1),'zh')).toContain('Ao5 = 10.00');
    history.push(user('第三把也改成 DNF，平均还有效吗？'));
    expect(correctedAo5(history[2].content,history.slice(0,2),'zh')).toContain('Ao5 = DNF');
    expect(correctedAo5('恢复第二把，第三把仍是 DNF，重算平均。',history,'zh')).toContain('9, 7, DNF, 10, 11 → Ao5 = 10.00');
  }
});

it('does not mistake a split of weights for a change of observations',async()=>{
  const {twoGroupRate}=await import('../src/utils/site_assistant_rates.js');
  for(const weights of ['权重一半一半','各占50%','各占百分之五十','权重对半','权重五五开']){
    for(const [a,b] of [['首批100件中30件合格','次批300件中210件合格'],['次批300件中210件合格','首批100件中30件合格']]){
      const context=[a+'，'+b+'，求整体合格率。',weights+'，比实际差几个百分点？'];
      expect(twoGroupRate(context)).toContain('低 10 个百分点');
      for(const edit of ['改为','换成','调整为','调成','降到','修正为','变成']){
        expect(twoGroupRate([...context,'次批合格件数'+edit+'150件，整体只报百分数。'])).toBe('45%');
      }
      expect(twoGroupRate([...context,'首批合格数减少一半，算整体。'])).toBeUndefined();
    }
  }
});

it('separates a larger numerator from a larger proportion',async()=>{
  const {twoGroupRate}=await import('../src/utils/site_assistant_rates.js');
  expect(twoGroupRate(['两个班通过率等权平均，通过人数多的肯定拉高平均吗？']))
    .toMatch(/不一定.*通过人数除以该组的总人数.*比例相同/);
});

it('identifies individual shared authors even when the lists differ',async()=>{
  enable();
  const read=vi.fn<typeof fetch>().mockImplementation(async url=>{
    const n=Number(String(url).match(/pep-(\d+)/)![1]);
    const suffix=n===12?'Left, Shared':'Shared, Right';
    return new Response('<html><body><main><h1 class="page-title">PEP '+n+' – Title '+n+'</h1>'+
      '<dl class="rfc2822"><dt>Author:</dt><dd>'+suffix+'</dd></dl>'+'body '.repeat(100)+'</main></body></html>',{headers:{'Content-Type':'text/html'}});
  });
  const ask=(q:string)=>researchAnswer(q,[user(first)],signal,read,vi.fn(),false,1);
  const answer=(await ask('两份作者中谁相同？列出两份署名。'))?.answer;
  expect(answer).toContain('共同署名为 Shared。');
  expect(answer).not.toContain('作者不同');
  expect((await ask('两份的作者完全相同吗？'))?.answer).toContain('作者不同');
});

it('keeps a bare title free of document labels and source chips',async()=>{
  enable();
  const title=await researchAnswer('只发后者的标题，省去编号。',[user(first)],signal,pages(),vi.fn(),false,1);
  expect(title).toEqual({answer:'Title 13',sources:[]});
});

it('preserves plan information when a translation is turned into a question',()=>{
  const history=[user('把“明天我到车站接你”翻成英文。'),{role:'assistant' as const,content:'I will pick you up at the station tomorrow.'}];
  const task=focusedTask('改成英语问句，保留地点和时间。',history);
  expect(focusedIssues(task,'Is that all right?')).toContainEqual(expect.stringContaining('complete revised question'));
  expect(focusedIssues(task,'Could I pick you up at the station tomorrow?')).toEqual([]);
});

it('restricts a CFOP order follow-up to the pair being compared',async()=>{
  const read=async (url:string)=>url==='index'?{pages:['pll','oll'].map(key=>({lang:'zh',href:'/alg/3x3/'+key}))}:
    {sections:[{entries:['OLL','PLL','CFOP'].map((head,id)=>({id:id+1,head,bodyZh:'术语解释'}))}]};
  const result=await studyAnswer('常规 CFOP 先完成哪一个？',[user(wiki)],read,'index',vi.fn(),false);
  expect(result?.answer).toMatch(/先做 OLL.*PLL/);
});

it('runs primary reasoning before an independent rate review and fails closed on conflict',async()=>{
  const {verifyRateAnswer}=await import('../src/utils/site_assistant_rates.js');
  const seed=['甲班30人中6人合格，乙班70人中14人合格，整体合格率？'];
  const review=vi.fn().mockResolvedValueOnce('1/5,1/5').mockResolvedValueOnce('6,30,14,70');
  expect(await verifyRateAnswer(seed,'20%',review)).toBe(true);
  expect(review.mock.calls.map(c=>!!c[2])).toEqual([false,true]);
  for(const bad of ['OK','14/70,6/30','REJECT','6/30,12/70']){
    expect(await verifyRateAnswer(seed,'20%',vi.fn().mockResolvedValue(bad))).toBe(false);
  }
  const prose=['两组的合格率等权平均必然偏低吗？'];
  expect(await verifyRateAnswer(prose,'偏低',vi.fn().mockResolvedValue('REJECT'))).toBe(false);
  expect(await verifyRateAnswer(prose,'偏低',vi.fn().mockResolvedValueOnce(undefined).mockResolvedValue('OK'))).toBe(false);
});

it('preserves the exact English question while adding a sentence',async()=>{
  const {settleFocusedLayout}=await import('../src/utils/site_assistant_task.js');
  const previous='Can I pick you up at school next Friday?';
  const ctx=[user('把“我下周五去学校接你”翻成英语'),{role:'assistant' as const,content:previous}];
  const task=focusedTask('保留完整问句，另用英语说记得带钥匙。',ctx);
  expect(settleFocusedLayout(task,'May I get you next Friday? Please bring the keys.')).toBe(previous+' Please bring the keys.');
});

it('switches a two-look page back to the earlier regular CFOP step',async()=>{
  const read=async (url:string)=>url==='index'?{pages:['pll','oll','2-look-pll'].map(key=>({lang:'zh',href:'/alg/3x3/'+key}))}:
    {sections:[{entries:['OLL','PLL','CFOP'].map((head,id)=>({id:id+1,head,bodyZh:'术语解释'}))}]};
  const history=[user(wiki),user('CFOP 先做哪个？'),user('给后做的那个两步版链接。')];
  const r=await studyAnswer('先做的那套发普通版入口，不用文字介绍。',history,read,'index',vi.fn(),false);
  expect(r?.actions?.map(a=>a.href)).toEqual(['/alg/3x3/oll']);
});

it('tracks a glossary selection across an axis switch, ordinal and alternate item',async()=>{
  const read=async()=>({sections:[{entries:['EO','EP','CO','CP'].map((key,i)=>({
    id:i+1,head:key+' ('+(key[0]==='C'?'Corner':'Edge')+(key[1]==='O'?' Orientation':' Permutation')+') 释义'
  }))}]});
  const history=[user('站内词典里 EP 和 CP 的中文和英文全称是什么？')];
  const check=vi.fn().mockResolvedValue('OK');
  for(const [q,expected] of [
    ['那改为色向，照原次序只给缩写。','EO、CO'],
    ['角块是哪个？只写缩写。','CO'],
    ['只要刚选的英文全称。','Corner Orientation'],
    ['另一个只给英文全称。','Edge Orientation'],
  ]){
    if(expected==='CO')check.mockResolvedValueOnce('CO');
    const result=await studyAnswer(q,history,read,'index',check,true);
    expect(result).toEqual({answer:expected,sources:[]});
    history.push(user(q));
  }
  expect(check).toHaveBeenCalledTimes(4);
  expect(await studyAnswer('只给刚选的英文全称。',history,async()=>({sections:[]}), 'index',check,false)).toBeUndefined();
});

it('keeps CFOP step references independent of the listed order and previous variant',async()=>{
  const read=async (url:string)=>url==='index'?{pages:['oll','pll','2-look-oll','2-look-pll'].map(key=>({lang:'zh',href:'/alg/3x3/'+key}))}:
    {sections:[{entries:['OLL','PLL','CFOP'].map((head,id)=>({id:id+1,head,bodyZh:'术语解释'}))}]};
  const history=[user('查词典讲讲 PLL 和 OLL 的区别，附公式链接。'),user('CFOP 中谁先做？')];
  for(const [q,slug] of [['排在后头的那套请贴两步版网址。','2-look-pll'],['先做那一套给普通版链接，不用附文字说明。','oll']]){
    const result=await studyAnswer(q,history,read,'index',vi.fn(),false);
    expect(result?.answer).toBe('[[page:/alg/3x3/'+slug+']]');
    expect(result?.actions?.map(a=>a.href)).toEqual(['/alg/3x3/'+slug]);
    history.push(user(q));
  }
});

it('distinguishes edits to supplied English from external lookup and preserves question text',async()=>{
  const {focusedConversation}=await import('../src/utils/site_assistant_focused.js');
  const {settleFocusedLayout}=await import('../src/utils/site_assistant_task.js');
  const first=user('用英语表达“周日我去车站接你”。');
  const history=[first,{role:'assistant' as const,content:"I'll pick you up at the station on Sunday."}];
  const edit='问对方能不能这样安排，时间地点都保留。';
  expect(focusedConversation(edit,history)).toBe(true);
  expect(focusedConversation('请查原文链接。',history)).toBe(false);
  expect(focusedIssues(focusedTask(edit,history),'Does that work?')).toContainEqual(expect.stringContaining('complete revised question'));
  const previous='May I pick you up at the station on Sunday?';
  const ctx=[...history,user(edit),{role:'assistant' as const,content:previous}];
  const task=focusedTask('前面那句问话照搬，再添一句英语问他的车次。',ctx);
  expect(settleFocusedLayout(task,'Is that fine? What is your train number?')).toBe(previous+' What is your train number?');
  expect(settleFocusedLayout(focusedTask('问句改成周二，再补一句。',ctx),'Is Tuesday fine? Thanks.')).toBe('Is Tuesday fine? Thanks.');
});

it('keeps the action and week qualifier when changing the sentence type',()=>{
  const pick=[user('请用英语表达“周六我到公园门口接你”。'),{role:'assistant' as const,content:'I will pick you up at the park gate on Saturday.'}];
  const ask=focusedTask('问对方能不能接受，保留地点时间。',pick);
  expect(focusedIssues(ask,'Does Saturday at the park gate work?')).toContainEqual(expect.stringContaining('pickup action'));
  expect(focusedIssues(ask,'Would it work if I pick you up at the park gate on Saturday?')).toEqual([]);
  const day=focusedTask('改成下周三上午还，给我英文句子。',[user('写成英文“周四我会把你借给我的钢笔还给你”。')]);
  expect(focusedIssues(day,'On Wednesday morning, I will return your pen.')).toContainEqual(expect.stringContaining('next Wednesday'));
  expect(focusedIssues(day,'I will return your pen on Wednesday morning next week.')).toEqual([]);
});

it('verifies a step within the method even if the user named the pair in reverse order',async()=>{
  const read=async (url:string)=>url==='index'?{pages:['oll','pll','2-look-oll'].map(key=>({lang:'zh',href:'/alg/3x3/'+key}))}:
    {sections:[{entries:['OLL','PLL','CFOP'].map((head,id)=>({id:id+1,head,bodyZh:'术语解释'}))}]};
  const history=[user('词典对比 PLL 与 OLL，附上入口。'),user('CFOP 先做哪个？'),user('给前面做的那个两步版网址。')];
  const compose=vi.fn().mockResolvedValue('OK');
  const answer=await studyAnswer('只需要后做的常规版链接。',history,read,'index',compose,true);
  expect(compose).toHaveBeenCalledOnce();
  expect(compose.mock.calls[0][1]).toMatchObject({steps:['OLL','PLL'],selection:['3x3/pll']});
  expect(answer?.actions?.map(a=>a.href)).toEqual(['/alg/3x3/pll']);
});

it('checks both equality cases and keeps school denominators on follow-up',async()=>{
  const {twoGroupRate}=await import('../src/utils/site_assistant_rates.js');
  const seed=['两所学校的及格率简单平均一定比合并计算更高吗？'];
  expect(twoGroupRate(seed)).toMatch(/不一定.*人数相同.*及格率相同/);
  seed.push('乙校40人中30人及格，甲校60人中15人及格，算合并及格率。');
  expect(twoGroupRate(seed)).toContain('45%');
  seed.push('等权和合并差几个百分点？');
  expect(twoGroupRate(seed)).toContain('高 5 个百分点');
  expect(twoGroupRate([...seed,'甲校改为45人及格，乙校不动，整体仅给百分数。'])).toBe('75%');
  expect(twoGroupRate(['两个学校的不及格率直接平均会一定更低吗？'])).toBeUndefined();
  expect(twoGroupRate([...seed,'乙校有7人不及格，合并计算。'])).toBeUndefined();
});

it('recovers the same set from the previous step when the last link had no prose',async()=>{
  const read=async (url:string)=>url==='index'?{pages:['pll','oll','2-look-pll'].map(key=>({lang:'zh',href:'/alg/3x3/'+key}))}:
    {sections:[{entries:['OLL','PLL','CFOP'].map((head,id)=>({id:id+1,head,bodyZh:'术语解释'}))}]};
  const history=[user(wiki),user('看 CFOP 先做哪个？'),user('后用的给两步版入口。')];
  const result=await studyAnswer('同一套发标准版网址，省略介绍。',history,read,'index',vi.fn(),false);
  expect(result?.answer).toBe('[[page:/alg/3x3/pll]]');
});

it('distinguishes consent from asking about presence at the pick-up point',()=>{
  const ctx=[user('请翻译成英文“明天我去车站接你”。'),{role:'assistant' as const,content:'I will pick you up at the station tomorrow.'}];
  const task=focusedTask('问句征求对方同意，保留时间和地点。',ctx);
  expect(focusedIssues(task,'Will you be at the station tomorrow so I can pick you up?')).toContainEqual(expect.stringContaining('permission'));
  expect(focusedIssues(task,'Can I pick you up at the station tomorrow?')).toEqual([]);
  const unchanged=focusedTask('问句问他会不会在车站等我去接，时间照旧。',ctx);
  expect(focusedIssues(unchanged,'Will you be at the station tomorrow so I can pick you up?')).toEqual([]);
});

it('checks the active pair with reasoning and renders only the verified short form',async()=>{
  const read=async()=>({sections:[{entries:['EO','CO','EP','CP'].map((key,i)=>({
    id:i+1,head:key+' ('+(key[0]==='C'?'Corner':'Edge')+(key[1]==='O'?' Orientation':' Permutation')+') 释义'
  }))}]});
  const history=[user('词典里 EO 和 CO 分别是什么意思，给出英文全称。'),user('改问排列，按原次序给两个缩写。')];
  const q='现在棱块是哪一个？只回缩写。';
  const model=vi.fn().mockResolvedValue('EP (Edge Permutation)');
  expect((await studyAnswer(q,history,read,'index',model,true))?.answer).toBe('EP');
  expect(model).toHaveBeenCalledOnce();
  expect(model.mock.calls[0][1].terms).toEqual([['EP','Edge Permutation'],['CP','Corner Permutation']]);
  const different=vi.fn().mockResolvedValueOnce('CP').mockResolvedValue(undefined);
  expect(await studyAnswer(q,history,read,'index',different,true)).toBeUndefined();
});

it('resolves indirect piece requests without losing the term selected for expansion',async()=>{
  const read=async()=>({sections:[{entries:['EO','CO','EP','CP'].map((key,i)=>({
    id:i+1,head:key+' ('+(key[0]==='C'?'Corner':'Edge')+(key[1]==='O'?' Orientation':' Permutation')+') 释义'
  }))}]});
  const history=[user('查站内词典 EO 和 CO 的英文全称。'),user('按原次序改成排列，只列缩写。')];
  const q='我指的是棱块，单发缩写。';
  const verify=vi.fn().mockResolvedValueOnce('EP').mockResolvedValueOnce('OK');
  expect((await studyAnswer(q,history,read,'index',verify,true))?.answer).toBe('EP');
  expect((await studyAnswer('刚选那项只给英文全称，不需要缩写。',[...history,user(q)],read,'index',verify,true))?.answer).toBe('Edge Permutation');
});

it('retains the chosen axis when the order, selection and display form change independently',async()=>{
  const read=async()=>({sections:[{entries:['EO','CO','EP','CP'].map((code,i)=>({
    id:i+1,head:code+' ('+(code[0]==='E'?'Edge':'Corner')+(code[1]==='O'?' Orientation':' Permutation')+') 释义'
  }))}]});
  const history=[user('查词典，角和棱的 CO 与 EO 分别什么中文含义和英文原名？')];
  const writer=vi.fn();
  for(const [prompt,answer] of [
    ['两项都切换到位置，先棱后角，简写即可。','EP、CP'],
    ['后面那一项只要简称，别加说明。','CP'],
    ['没被选中的那个英文原名呢？','Edge Permutation'],
    ['换成色向，沿用刚才的排列次序，只给简写。','EO、CO'],
    ['专看角块，用字母回答。','CO'],
    ['上一条的英文全称，不要夹中文或缩写。','Corner Orientation'],
  ]){
    expect(await studyAnswer(prompt,history,read,'index',writer,false)).toEqual({answer,sources:[]});
    history.push(user(prompt));
  }
  expect(writer).not.toHaveBeenCalled();
});

it('keeps the other method step separate from the previous two-look variant',async()=>{
  const read=async(url:string)=>url==='index'?{pages:['oll','pll','2-look-pll','2-look-oll'].map(slug=>({lang:'zh',href:'/alg/3x3/'+slug}))}:
    {sections:[{entries:['PLL','OLL','CFOP'].map((head,id)=>({id:id+1,head,bodyZh:'说明'}))}]};
  const history=[user('对比本站 PLL 和 OLL 的作用，给公式页。'),user('按 CFOP 谁先做？')];
  const first='靠前那步，只发两步版网址。';
  expect((await studyAnswer(first,history,read,'index',vi.fn(),false))?.answer).toBe('[[page:/alg/3x3/2-look-oll]]');
  expect((await studyAnswer('另外那一步给常规版链接。',[...history,user(first)],read,'index',vi.fn(),false))?.answer).toBe('[[page:/alg/3x3/pll]]');
});

it('preserves the actual solve order when changing from trimmed to plain results',()=>{
  const history=[user('算下这五把的 Ao5，13、14、17、10、DNF，写出删掉哪两把。')];
  const tail='末把改为 11 秒，再列去掉的两把和 Ao5。';
  const mean='这组不去头尾，五把算术平均只给两位小数的数字。';
  expect(correctedAo5(mean,history,'zh')).toBeUndefined();
  expect(correctedAo5(tail,history,'zh')).toContain('去掉 10 和 17');
  history.push(user(tail));
  const first='第一把也改，改到 20，按上次格式计算。';
  expect(correctedAo5(first,history,'zh')).toContain('去掉 10 和 20');
  expect(correctedAo5(mean,[...history,user(first)],'zh')).toBe('14.40');
});

it('preserves the addressee of a revised pickup arrangement',async()=>{
  const {settleFocusedLayout}=await import('../src/utils/site_assistant_task.js');
  const task=focusedTask('保留时间地点，改为问对方是否方便的英文问句。',[
    user('请翻译成英文“周五我在机场接你”。'),{role:'assistant',content:"I'll pick you up at the airport on Friday."}]);
  const answer=settleFocusedLayout(task,'Would it be convenient for me to pick you up at the airport on Friday?');
  expect(answer).toBe('Would it be convenient for you if I picked you up at the airport on Friday?');
  expect(focusedIssues(task,answer)).toEqual([]);
});

it('recognizes an ordering instruction on either side of an axis conversion',async()=>{
  const read=async()=>({sections:[{entries:['EO','CO','EP','CP'].map((key,i)=>({
    id:i+1,head:key+' ('+(key[0]==='C'?'Corner':'Edge')+(key[1]==='O'?' Orientation':' Permutation')+') 释义'
  }))}]});
  const start=user('词典里的 CO、EO 给出英文全称。');
  for(const q of ['先棱后角，换成排列，只要两项缩写。','换成排列，先棱后角，只报简写。']){
    const writer=vi.fn();
    expect((await studyAnswer(q,[start],read,'index',writer,false))?.answer).toBe('EP、CP');
    const choice=user('仅给第一项的简称。');
    expect((await studyAnswer('把刚选的那项写成完整英文。',[start,user(q),choice],read,'index',writer,false))?.answer).toBe('Edge Permutation');
    expect(await studyAnswer(q,[start],read,'index',vi.fn().mockResolvedValue('REJECT'),true)).toBeUndefined();
  }
});

it('isolates a quoted translation without losing additional deliverables',async()=>{
  const {translationLine}=await import('../src/utils/site_assistant_focused.js');
  expect(translationLine('英语怎么说“帮我带一瓶水”？请帮我翻译。',[])).toBe('帮我带一瓶水');
  expect(translationLine('英语怎么说“帮我带一瓶水”？还要解释语气。',[])).toBeUndefined();
});

it('explains an orientation contrast in complete sentences when requested',async()=>{
  const read=async()=>({sections:[{entries:[
    {id:1,head:'CO (Corner Orientation) 角色向'},
    {id:2,head:'EO (Edge Orientation) 棱色向'},
  ]}]});
  const result=await studyAnswer('请查词典，比较 CO 与 EO，英文全称和中文解释各写一句。',[],read,'index',vi.fn(),false);
  expect(result?.answer.split('。').filter(Boolean)).toHaveLength(2);
  expect(result?.answer).toMatch(/Corner Orientation.*角块的朝向.*\n.*Edge Orientation.*棱块的朝向/);
});

it('keeps validated glossary labels when an affirmative verdict is followed by supporting text',async()=>{
  const read=async()=>({sections:[{entries:[
    {id:1,head:'EP (Edge Permutation) 棱排列'},
    {id:2,head:'CP (Corner Permutation) 角排列'},
  ]}]});
  const verify=vi.fn().mockResolvedValueOnce('OK\n\nEP 和 CP 分别涉及棱和角的排列。')
    .mockResolvedValueOnce('OK\nHowever EP and CP conflict. REJECT').mockResolvedValue(undefined);
  const q='词典里的 EP 和 CP 分别是什么？中文和英文全称。';
  const result=await studyAnswer(q,[],read,'index',verify,true);
  expect(result?.answer).toBe('EP (Edge Permutation) 棱排列\nCP (Corner Permutation) 角排列');
  expect(verify).toHaveBeenCalledOnce();
  expect(await studyAnswer(q,[],read,'index',verify,true)).toBeUndefined();
});

it('projects verified English only and asks for clarification on conflicting terms',async()=>{
  const read=async()=>({sections:[{entries:[
    {id:1,head:'EO (Edge Orientation) 翻棱（棱块色向）'},
    {id:2,head:'EP (Edge Permutation) 棱序（棱块排列）'},
  ]}]});
  const history=[user('查词典对比 EO 和 EP。'),user('只留第一项简写。')];
  const q='没选那个英文全名呢？别列缩写。';
  const writer=vi.fn().mockResolvedValueOnce('Edge Permutation（棱块排列）').mockResolvedValueOnce('Corner Permutation');
  expect((await studyAnswer(q,history,read,'index',writer,true))?.answer).toBe('Edge Permutation');
  const mismatch=await studyAnswer(q,history,read,'index',writer,true);
  expect(mismatch?.clarificationOptions?.map(c=>c.label)).toEqual(['EO (Edge Orientation)','EP (Edge Permutation)']);
  expect(writer).toHaveBeenCalledTimes(2);
});

it('reads only the requested standard and preserves its original ordinal for verification',async()=>{
  enable();
  const read=pages();
  const verify=vi.fn().mockResolvedValue('SUPPORTED');
  const result=await researchAnswer('重新查后者的标题。',[user(first)],signal,read,verify,true,1);
  expect(read).toHaveBeenCalledTimes(1);
  expect(result?.sources.map(s=>s.title)).toEqual(['PEP 13']);
  expect(result?.answer).toContain('Title 13');
  expect(verify.mock.calls[0][1].materials).toMatchObject([{label:'PEP 13',position:2}]);
  const both=await researchAnswer('前者和后者的标题一样吗？',[user(first)],signal,read,verify,false,1);
  expect(both?.sources).toHaveLength(2);
  expect(both?.answer).toContain('标题不同');
  expect((await researchAnswer('后者的标题？',[user(first)],signal,read,verify,false,2))?.sources).toHaveLength(2);
});

it('requires distinct evidence for a difference even if both pages contain shared boilerplate',async()=>{
  enable();
  const compare=(quotes:string[])=>researchAnswer('请解释两篇标题的差异。',[user(first)],signal,pages(),
    async()=>JSON.stringify({answer:'Title 12 与 Title 13 的尾数不同。',quotes}),false,1);
  expect(await compare(['Title 12'])).toBeUndefined();
  expect(await compare(['real body'])).toBeUndefined();
  expect((await compare(['Title 12','Title 13']))?.sources).toHaveLength(2);
});

it('keeps both ordered labels through a bare answer, transcript loss and a topic switch',async()=>{
  enable();
  const read=pages();
  const config={key:'fixture',baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen3.8-flash'};
  let prior:AssistantContext|undefined;
  async function ask(question:string){
    const answer=await answerSiteQuestion(question,'zh',config,signal,read,[],undefined,undefined,'UTC',[],'fast',{},prior);
    prior=parseAssistantContext(JSON.parse(JSON.stringify(assistantAnswerContext(answer))));
    return answer;
  }
  await ask(first);
  const pair={kind:'standard-pair',labels:['PEP 12','PEP 13'],field:'title'};
  expect(prior?.queryScope).toEqual(pair);
  for(let i=0;i<7;i++){
    const result=await ask(i%2?'只发前者的标题。':'只发后者的标题。');
    expect(result.answer).toBe(i%2?'Title 12':'Title 13');
    expect(result.sources).toEqual([]);
    expect(prior?.queryScope).toEqual({...pair,bare:true,selected:i%2?0:1});
  }
  expect((await ask('那另一篇呢？')).answer).toContain('Title 12');
  expect((await ask('只要它的作者。')).answer).toBe('One, Other');
  expect((await ask('另一份也只给。')).answer).toBe('One, Other');
  expect(prior?.queryScope).toEqual({...pair,bare:true,selected:1,field:'authors'});
  expect(parseAssistantContext({...prior,queryScope:{...pair,selected:2}})).toBeUndefined();
  expect(parseAssistantContext({...prior,queryScope:{...pair,field:'body'}})).toBeUndefined();
  expect(parseAssistantContext({...prior,queryScope:{...pair,labels:['PEP 12','PEP 12']}})).toBeUndefined();
  expect(parseAssistantContext({...prior,queryScope:{...pair,labels:['PEP 12','https://example.org/']}})).toBeUndefined();
  await ask('算 Ao5：9.10、8.30、10.80、11.50、9.80');
  expect(prior?.queryScope?.kind).toBe('ao5');
  expect((await ask('切回文档对比，只发前者的标题。')).answer).toBe('Title 12');
  expect((await ask('改查 PEP 13 和 PEP 12 的标题。')).answer).toMatch(/Title 13.*Title 12/s);
  expect((await ask('只发后者的标题。')).answer).toBe('Title 12');
});

it('does not treat two records from one publisher as independent sources',async()=>{
  const question='查 PEP 12 和 PEP 13 的标题，至少两家独立来源。';
  const input={question,lang:'zh' as const,history:[],timeZone:'UTC',now:new Date()};
  const task=interpretAssistantTask(input);
  expect(task.webRequirement).toEqual({minimum:2,independent:true});
  expect(task.research?.docs).toHaveLength(2);
  const fetcher=pages();
  const delivery=await createTurnCapabilities({...input,task,signal}).general({
    replyLang:'zh',plain:true,deep:false,sentenceLimit:false,fetcher,compose:vi.fn(),read:vi.fn(),timeZone:'UTC',pagesUrl:'index'
  });
  expect(delivery).toBeUndefined();
  expect(fetcher).not.toHaveBeenCalled();
});

it('binds different requested fields to each document, in the requested order',async()=>{
  enable();
  const write=vi.fn().mockResolvedValue('UNKNOWN');
  const ask=(q:string)=>researchAnswer(q,[user(first)],signal,pages(),write,false,1);
  expect((await ask('后者只要英文标题，前者只要作者。'))?.answer).toBe('Title 13\nOne, Other');
  expect((await ask('只给前者的作者和后者的标题。'))?.answer).toBe('One, Other\nTitle 13');
  const answer=await ask('第一篇给出作者；第二篇给出标题。');
  expect(answer?.answer).toMatch(/^PEP 12 作者为 One, Other\nPEP 13 标题为 Title 13 /);
  expect(answer?.sources).toHaveLength(2);
  expect(write).not.toHaveBeenCalled();
  expect(await ask('前者给出作者，后者给出标题并说明研究意义。')).toBeUndefined();
  expect(write).toHaveBeenCalledOnce();
});

it('does not reread a complete reference when another document needs more evidence',async()=>{
  enable();
  const reads:number[]=[];
  const read=vi.fn<typeof fetch>(async url=>{
    const id=Number(String(url).match(/rfc(\d+)\.html/)![1]);
    reads.push(id);
    const html='<html><body><dl id="identifiers"><dd class="rfc">'+id+'</dd></dl>'+
      '<h1 id="rfcnum">RFC '+id+'</h1><h1 id="title">Sample '+id+'</h1><section id="section-abstract">'+
      'details '.repeat(30)+'</section></body></html>';
    return new Response(html,{headers:{'Content-Type':'text/html'}});
  });
  const answer=await researchAnswer('查 RFC 9001 和 RFC 9002 的发布年月。',[],signal,read,async()=>'UNKNOWN',false,1);
  expect(answer).toBeUndefined();
  expect(reads.sort()).toEqual([9001,9002]);
});

it('binds only unambiguous document pointers to a stored field, never a new subject',()=>{
  const pair={kind:'standard-pair' as const,labels:['PEP 12','PEP 13'] as [string,string],selected:0 as const,field:'created' as const};
  expect(researchScope(['另一份呢？'],pair)).toMatchObject({selected:1,field:'created'});
  expect(researchScope(['它的标题？'],pair)).toMatchObject({selected:0,field:'title'});
  expect(researchScope(['另一份呢？'],{...pair,selected:undefined})).toBeUndefined();
  expect(researchScope(['前者呢？'],{...pair,field:undefined})).toBeUndefined();
  for(const q of ['请查 RFC 9000 的标题','另一份的天气呢？','另一份 https://example.com','切回训练入口','只根据资料给我前者'])
    expect(researchScope([q],pair)).toBeUndefined();
});

it('rejects a fabricated value even with two distinct genuine excerpts',async()=>{
  enable();
  const reply=async()=>JSON.stringify({answer:'Title 12 和 Title 13 都修订于 2091 年。',quotes:['Title 12','Title 13']});
  expect(await researchAnswer('请解释两篇标题的差异。',[user(first)],signal,pages(),reply,false,1)).toBeUndefined();
});

it('binds names and links to the same catalogue entries across citation-only replies',async()=>{
  const read=async(url:string)=>url==='index'?{pages:['pll','oll','2-look-oll','2-look-pll'].map(slug=>({lang:'zh',href:'/alg/3x3/'+slug}))}:
    {sections:[{entries:['PLL (Permutation of LL)','OLL (Orientation of LL)'].map((head,i)=>({id:i+1,head,headEn:head,bodyZh:'术语说明'}))}]};
  const history:Parameters<typeof studyAnswer>[1]=[];
  const writer=vi.fn();
  async function links(q:string){
    const result=await studyAnswer(q,history,read,'index',writer,false);
    history.push(user(q),{role:'assistant',content:'[[page:only]]'});
    return result;
  }
  const list=await links('查词典 OLL 和 PLL 的英文全名并附公式入口。');
  expect(list?.answer).toMatch(/Orientation of LL[\s\S]*Permutation of LL/);
  expect(list?.actions?.map(a=>a.href)).toEqual(['/alg/3x3/oll','/alg/3x3/pll']);
  for(const [q,slug] of [['第二个给两步版链接。','2-look-pll'],['另一个也给入口。','2-look-oll'],['这套只贴常规版链接。','oll']])
    expect((await links(q))?.actions?.map(a=>a.href)).toEqual(['/alg/3x3/'+slug]);
  expect(writer).not.toHaveBeenCalled();
});

it('replays the edited denominators and counts under both weighting policies',async()=>{
  const {twoGroupRate}=await import('../src/utils/site_assistant_rates.js');
  const seq=['甲班10人有8人通过，乙班20人有16人通过，合并通过率多少？','乙班通过人数改为11，合并重算。','两个班等权平均，保留两位小数。'];
  expect(twoGroupRate(seq)).toContain('67.50%');
  const compare=twoGroupRate([...seq,'按所有人合并，跟刚才哪个更高？']);
  expect(compare).toContain('63.3333%');
  expect(compare).toContain('等权平均更高');
  expect(twoGroupRate([...seq,'丙班增加3人后整体呢？'])).toBeUndefined();
});

it('separates headings, counted subsections and the selected item across edits',async()=>{
  const {structuredListRequest,renderListDraft}=await import('../src/utils/site_assistant_task.js');
  const seed='给初学者两条读谱建议，另列三个例子。';
  const task=focusedTask(seed,[]);
  const group=structuredListRequest(task);
  expect(group?.counts).toEqual([2,3]);
  const answer=renderListDraft('A1 先认音符\nB2 找中央C\nA2 再看节拍\nB1 读高音谱\nB3 打拍子',group)!;
  expect(focusedIssues(task,answer)).toEqual([]);
  const history=[user(seed),{role:'assistant' as const,content:answer}];
  expect(selectedAdvice('只把建议里的第二条写成便签。',history)).toBe('再看节拍');
  expect(selectedAdvice('把第二个例子改成一句话。',history)).toBe('找中央C');
  expect(selectedAdvice('不要第二条建议。',history)).toBeUndefined();
  expect(focusedIssues(task,answer.replace('   - 打拍子',''))).toContain('check part 2');
  expect(renderListDraft('A1 x\nA2 y\nB1 a\nB2 b\nB3 https://bad.example',group)).toBeUndefined();
});

it('retains a revised venue and applies a shift to the meeting, not its reminder',()=>{
  const turns=['帮我写通知，周四傍晚五点在图书馆集合。','集合处换到南门。'].map(user);
  expect(focusedTask('推后半小时，加一句提醒带书。',turns).facts).toMatchObject({time:'17:30',place:'南门',weekday:'周四'});
  expect(focusedTask('提醒大家提前十分钟到。',turns).facts.time).not.toBe('16:50');
  const note=focusedTask('改为下周四下午三点归还。',[user('用英文写便条，向同学借一本书，周五前归还。')]);
  expect(focusedIssues(note,'I will return it before next Thursday at 3 PM.')).toContain('Return at the exact appointment, not before or by it.');
});

it('alternates trimmed and ordinary means on amended inputs and emits a scalar only on request',async()=>{
  const {resolveAo5}=await import('../src/utils/site_assistant_calculation.js');
  const first=resolveAo5('帮算 Ao5，依次是 10.00、8.00、9.00、11.00、17.00。',[],'zh');
  expect(first?.answer).toContain('10.00 秒');
  const update=resolveAo5('第三把换成 12，其他保持，重新计算。',[],'zh',first?.scope);
  const mean=resolveAo5('这五把不掐头尾，算普通平均，保留两位。',[],'zh',update?.scope);
  expect(mean?.answer).toBe('11.60');
  const {resumeAssistantTopic}=await import('../src/utils/site_assistant_topics.js');
  const now=Date.now();
  const resume=resumeAssistantTopic('切回 Ao5，只给数字。',{
    version:1,createdAt:new Date(now).toISOString(),expiresAt:new Date(now+60000).toISOString(),
    sources:[],observations:[],queryScope:mean?.scope,
  },now);
  expect(resume?.question).toMatch(/Ao5/i);
  const back=resolveAo5(resume!.question,[],'zh',resume?.working.queryScope);
  expect(back?.answer).toBe('11.00');
  const failed=resolveAo5('第二把未完成，重算 Ao5。',[],'zh',back?.scope);
  const invalid=resolveAo5('最后一把也未完成，结果用三个字母表示。',[],'zh',failed?.scope);
  expect(invalid?.answer).toBe('DNF');
  expect(invalid?.review?.inputs).toEqual(['10.00','DNF','12','11.00','DNF']);
});

it('orders complete version components without treating a release as a decimal',async()=>{
  enable();
  const reader=vi.fn<typeof fetch>().mockImplementation(async url=>{
    const n=Number(String(url).match(/pep-(\d+)/)![1]);
    return new Response('<html><body><main><h1 class="page-title">PEP '+n+' – Fixture '+n+'</h1>'+
      '<dl class="rfc2822"><dt>Python-Version:</dt><dd>'+(n===765?'3.9':'3.10')+'</dd></dl>'+
      'body text '.repeat(50)+'</main></body></html>',{headers:{'Content-Type':'text/html'}});
  });
  const seed=user('按我的顺序列出 PEP 765 和 PEP 766 的标题');
  const lookup=(q:string)=>researchAnswer(q,[seed],signal,reader,vi.fn(),false,1);
  expect((await lookup('哪份对应的 Python 版本更早？'))?.answer).toContain('765 对应的 Python 版本更早');
  expect((await lookup('哪份对应的 Python 版本更高？'))?.answer).toContain('766 对应的 Python 版本更高');
});

it('recomputes a supplied distribution and avoids guessing which duplicate to replace',()=>{
  const sample=user('改用 1、2、5、12，算中位数和均值。');
  const after=resolvedFocusedAnswer(focusedTask('把12换成8，重算。',[sample]));
  expect(after).toMatch(/中位数为 3.5.*= 4/);
  expect(resolvedFocusedAnswer(focusedTask('把12换成8，重算。',[user('改用 1、2、12、12，算中位数和均值。')]))).toBeUndefined();
});

it('translates the latest reminder separately from earlier editing instructions',async()=>{
  const {translationLine}=await import('../src/utils/site_assistant_focused.js');
  const history=[user('缩成十五字以内。'),{role:'assistant' as const,content:'明早九点核对库存，登记差异。'}];
  expect(translationLine('将这条提醒译成英文，别加解释。',history)).toBe(history[1].content);
  expect(translationLine('把上一句翻译成英文，再给两个例子。',history)).toBeUndefined();
  expect(translationLine('这句提醒译成英文。',[user('只有提问')])).toBeUndefined();
  const request='请把便签翻译成自然的英文。';
  expect(translationLine(request,history)).toBeUndefined();
  expect(translationLine(request,[user('精简便签。'),history[1]])).toBe(history[1].content);
  const answer='1. 建议\n   - 列一个目标\n   - 会后总结\n2. 例子\n   - 请评价方案X。\n   - 请提出交付日期。';
  const issues=(q:string)=>focusedIssues(focusedTask(q,[]),answer).join(' ');
  expect(issues('给两条开会建议，另列两个例子。')).toContain('placeholders');
  expect(issues('给两条讨论方案X的建议，另列两个例子。')).not.toContain('placeholders');
});

it('checks the whole edited message, including greetings and separate actions',async()=>{
  const {settleFocusedLayout}=await import('../src/utils/site_assistant_task.js');
  const note=[user('请写一条简短的便签。'),{role:'assistant' as const,content:'核对账目，登记差异'}];
  const task=focusedTask('在便签里加上明早九点，仍不超过十五个字。',note);
  expect(focusedIssues(task,'明早九点核对账目').join(' ')).toContain('EACH clause');
  expect(focusedIssues(task,'明早九点核对账目，登记差异')).toEqual([]);
  expect(resolvedFocusedAnswer(task)).toBe('明早九点核对账目，登记差异');
  const paired=focusedTask('在提醒里加上今晚七点。',[note[0],{role:'assistant',content:'核对账目与库存'}]);
  expect(focusedIssues(paired,'今晚七点核对账目').join(' ')).toContain('EACH clause');
  const english=focusedTask('再缩成一句简短的英语。',note);
  expect(focusedIssues(english,'Hello! Please reconcile the accounts and record discrepancies.').join(' ')).toContain('ONE sentence');
  expect(settleFocusedLayout(english,'Hello! Please reconcile the accounts and record discrepancies.')).toBe('Hello, please reconcile the accounts and record discrepancies.');
});

it('budgets a time insertion against the current note alone',async()=>{
  const {reminderEdit}=await import('../src/utils/site_assistant_task.js');
  const source='复查物品清单，确认收货地址。';
  const history=[user('给三条建议。'),user('提炼成便签。'),{role:'assistant' as const,content:source}];
  expect(reminderEdit(focusedTask('在便签上加上今晚八点，仍不超过十五个字。',history))).toEqual({source,time:'今晚八点',available:11});
  expect(reminderEdit(focusedTask('在便签上加上今晚八点，另写两条建议。',history))).toBeUndefined();
});

it('fits a short reminder without losing the first imperative or the last method',()=>{
  const source='准备专用练习本，按章节编号。';
  const task=focusedTask('在提醒里加上今晚七点，仍不超过十四个字。',[
    user('把收拾书包的步骤写成提醒。'),{role:'assistant',content:source}]);
  expect(resolvedFocusedAnswer(task)).toBe('今晚七点备练习本，按章节编号');
});

it('preserves the action boundary when appending a time to a multi-part note',()=>{
  const history=[user('写条提醒。'),{role:'assistant' as const,content:'按优先级分类，标注进度与日期'}];
  const task=focusedTask('在提醒里加上明早七点，仍不超过十六个字。',history);
  expect(resolvedFocusedAnswer(task)).toBe('明早七点按优先级分，标进度与日期');
});

it('anchors a translation to the event time and leaves deadline semantics alone',async()=>{
  const {translationStart}=await import('../src/utils/site_assistant_task.js');
  const q='将这条提醒翻译成英语。';
  expect(translationStart('明早九点半查看进度',q)).toBe('At 9:30 AM tomorrow,');
  expect(translationStart('今晚七点整理书包',q)).toBe('At 7 PM tonight,');
  for(const phrase of ['今晚七点前整理书包','明早八点到九点复习','今晚九点左右到','明晚六点半之前交作业'])
    expect(translationStart(phrase,q)).toBeUndefined();
});

it('keeps every action when the only edit is a shorter length cap',async()=>{
  const {reminderEdit}=await import('../src/utils/site_assistant_task.js');
  const source='下班前核对库存，用红笔记录缺货商品。';
  const task=focusedTask('这条提醒再短一点，不超过十五个字。',[user('写提醒。'),{role:'assistant',content:source}]);
  expect(reminderEdit(task)).toEqual({source,time:'',available:15});
  expect(focusedIssues(task,'下班前核对库存').join(' ')).toContain('EACH clause');
  expect(focusedIssues(task,'下班前核库存，红笔记缺货商品')).toEqual([]);
});
