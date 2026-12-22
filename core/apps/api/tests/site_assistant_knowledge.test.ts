import { afterEach,describe,it,expect,vi } from 'vitest';
import { embedKnowledge } from '../src/utils/site_assistant_embedding.js';
import { expandKnowledge, chunkKnowledge, knowledgeIndexSchema, knowledgeTokens, lexicalKnowledge, knowledgeGeneration, readKnowledgeIndex } from '../src/utils/site_assistant_knowledge.js';
const index = {updated:'2026-10-10T00:00:00.000Z',pages:[
  {lang:'zh' as const,href:'/timer?training=home',title:'计时器训练',text:'打开计时器训练菜单，选择项目与公式集。\n\n选择要练习的情况，再开始公式训练。'},
  {lang:'zh' as const,href:'/wca',title:'WCA 比赛',text:'世界魔方协会比赛与选手成绩。'},
  {lang:'en' as const,href:'/timer',title:'Timer training',text:'Choose cases before starting algorithm practice.'},
  {lang:'zh' as const,href:'/empty',title:'只有导航',text:''},
]};
afterEach(()=>vi.unstubAllEnvs());
it('reads structured public corpora above 8 MB while rejecting oversized or invalid artifacts',async()=>{
  const corpus={...index,pages:Array.from({length:180},(_,i)=>({...index.pages[0],href:`/public-${i}`,text:'a'.repeat(60000)}))};
  expect((await readKnowledgeIndex(Response.json(corpus))).pages).toHaveLength(180);
  const cancel=vi.fn();
  let sent=0;
  const body=new ReadableStream<Uint8Array>({pull(controller){controller.enqueue(new Uint8Array(1_000_000));sent++;},cancel});
  await expect(readKnowledgeIndex(new Response(body))).rejects.toThrow('exceeds 20 MB');
  expect(cancel).toHaveBeenCalledOnce();expect(sent).toBeLessThanOrEqual(22);
  await expect(readKnowledgeIndex(Response.json({pages:[]}))).rejects.toThrow();
  await expect(readKnowledgeIndex(new Response('',{status:503}))).rejects.toThrow('unavailable');
});
it('keeps implementation documents out of user retrieval while allowing explicit developer searches',async()=>{
  const corpus={...index,pages:[...index.pages,{lang:'zh' as const,href:'/dev/components',title:'计时器训练',text:'计时器训练：TimerLocalBattlePage 组件。'}]};
  expect((await lexicalKnowledge(corpus,'计时器训练','zh',[],false)).some(p=>p.href.startsWith('/dev'))).toBe(false);
  expect((await lexicalKnowledge(corpus,'组件','zh',['/dev/components'],true))[0]?.href).toBe('/dev/components');
  expect(await lexicalKnowledge(corpus,'组件','zh',['/dev/components'],false)).toEqual([]);
});
it('retries an offline timeout but not access denial or caller cancellation',async()=>{
  vi.stubEnv('SITE_ASSISTANT_EMBEDDING_API_KEY','fixture');
  vi.stubEnv('SITE_ASSISTANT_EMBEDDING_BASE_URL','https://dashscope.aliyuncs.com/compatible-mode/v1');
  const vector=Array.from({length:512},(_,i)=>i===0?1:0);
  const fetcher=vi.fn<typeof fetch>().mockRejectedValueOnce(new DOMException('timed out','TimeoutError'))
    .mockResolvedValueOnce(Response.json({data:[{embedding:vector,index:0}],usage:{prompt_tokens:1,total_tokens:1}}));
  expect(await embedKnowledge(['公开资料'],AbortSignal.timeout(2000),fetcher,{maxRetries:2})).toEqual([vector]);
  expect(fetcher).toHaveBeenCalledTimes(2);
  const denied=vi.fn<typeof fetch>().mockResolvedValue(Response.json({error:{message:'denied'}},{status:403}));
  await expect(embedKnowledge(['公开资料'],AbortSignal.timeout(2000),denied,{maxRetries:2})).rejects.toThrow();
  expect(denied).toHaveBeenCalledTimes(1);
  const aborted=vi.fn<typeof fetch>();
  await expect(embedKnowledge(['公开资料'],AbortSignal.abort(),aborted,{maxRetries:2})).rejects.toThrow();
  expect(aborted).not.toHaveBeenCalled();
});
describe('assistant public knowledge retrieval',()=>{
  it('keeps repeated legacy paragraph labels distinct without accepting duplicate explicit section IDs',async()=>{
    const corpus={...index,pages:[{...index.pages[0],text:'1. OLL solves orientation.\n\n2. PLL solves permutation.\n\n1. Another numbered example.'}]};
    const chunks=await chunkKnowledge(corpus);
    expect(chunks.map(c=>c.clause)).toEqual(['1','2','1']);
    expect(new Set(chunks.map(c=>c.sectionId)).size).toBe(3);
    expect(chunks.map(c=>c.content).join('\n')).toContain('Another numbered example.');
    const section={id:'1',title:'One',path:['One'],text:'Some content.'};
    await expect(chunkKnowledge({...index,pages:[{...corpus.pages[0],sections:[section,section]}]})).rejects.toThrow('Duplicate knowledge section');
  });
  it('segments Chinese words, restricts language, and keeps source citations',async()=>{
    expect(knowledgeTokens('计时器训练','zh')).toContain('训练');
    const hits=await lexicalKnowledge(index,'怎么练公式','zh');
    expect(hits[0]).toMatchObject({href:'/timer?training=home',lang:'zh'});
    expect(hits[0].id).toMatch(/^passage:/);
    expect(hits.every(hit=>hit.lang==='zh')).toBe(true);
    expect((await chunkKnowledge(index)).some(chunk=>chunk.href==='/empty')).toBe(false);
  });
  it('honors explicit source selection and invalidates deleted and edited passages',async()=>{
    expect((await lexicalKnowledge(index,'计时器','zh',['/wca']))[0].href).toBe('/wca');
    const changed={...index,pages:index.pages.filter(page=>page.href!=='/timer?training=home')};
    expect(await lexicalKnowledge(changed,'公式训练','zh')).toEqual([]);
    expect(knowledgeGeneration({...index,updated:'2026-10-11T00:00:00.000Z'})).toBe(knowledgeGeneration(index));
    expect(knowledgeGeneration(changed)).not.toBe(knowledgeGeneration(index));
  });
  it('keeps long documents bounded and rejects private destinations',async()=>{
    const chunks=await chunkKnowledge({...index,pages:[{...index.pages[0],text:('这是分段后的公式训练说明。\n\n').repeat(250)}]});
    expect(chunks.length).toBeGreaterThan(1);expect(Math.max(...chunks.map(chunk=>chunk.content.length))).toBeLessThanOrEqual(1400);
    for(const href of ['/account','/admin/x','/platform/org','//evil.test','/\\evil.test']) expect(knowledgeIndexSchema.safeParse({...index,pages:[{...index.pages[0],href}]}).success).toBe(false);
  });
});

it('shares a cold lexical build, retries failures and isolates release changes',async()=>{
  const { RecursiveCharacterTextSplitter } = await import('@langchain/textsplitters');
  const split = vi.spyOn(RecursiveCharacterTextSplitter.prototype,'splitText');
  const corpus = {...index,pages:[{...index.pages[1],text:'三阶魔方赛程'}]};
  const read = () => lexicalKnowledge(corpus,'魔方','zh');
  try {
    split.mockRejectedValueOnce(new Error('failed split'));
    await expect(read()).rejects.toThrow('failed split');
    const [a,b] = await Promise.all([read(),read()]);
    expect(a[0].content).toBe('三阶魔方赛程');
    expect(b).toEqual(a);
    expect(split).toHaveBeenCalledTimes(2);
    corpus.pages[0].text='二阶魔方赛程';
    expect((await read())[0].content).toBe('二阶魔方赛程');
    expect(split).toHaveBeenCalledTimes(3);
  } finally { split.mockRestore(); }
});

it('splits only changed pages and atomically removes edits, deletions and navigation-only text',async()=>{
  const {RecursiveCharacterTextSplitter}=await import('@langchain/textsplitters');
  const split=vi.spyOn(RecursiveCharacterTextSplitter.prototype,'splitText');
  const pages=['keep','change','remove','empty'].map(key=>({lang:'en' as const,href:'/index-'+key,title:key,text:key+' stale'}));
  const before={...index,pages};
  const after={...index,pages:[pages[0],{...pages[1],text:'newbody'}, {...pages[3],text:''}]};
  try {
    await lexicalKnowledge(before,'stale','en');
    split.mockClear();
    const [a,b]=await Promise.all([lexicalKnowledge(after,'stale','en'),lexicalKnowledge(after,'newbody','en')]);
    expect(split).toHaveBeenCalledTimes(1);
    expect(a.map(c=>c.href)).toEqual(['/index-keep']);
    expect(b.map(c=>c.content)).toEqual(['newbody']);
    const [old,current,again]=await Promise.all([before,after,before].map(c=>lexicalKnowledge(c,'stale','en')));
    expect(old).toHaveLength(4);
    expect(again).toEqual(old);
    expect(current).toHaveLength(1);
    await expect(lexicalKnowledge({...before,pages:[pages[1],pages[1]]},'change','en')).rejects.toThrow('Duplicate');
    expect(await lexicalKnowledge(before,'stale','en')).toEqual(old);
  } finally {split.mockRestore();}
});

it('retains legacy generation hashes and updates section metadata without returning an old revision',async()=>{
  const {knowledgeHash}=await import('../src/utils/site_assistant_knowledge.js');
  const legacy=index.pages.map(p=>[p.lang,p.href,p.title,p.text,null,null,null,null])
    .sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
  expect(knowledgeGeneration(index)).toBe(knowledgeHash(JSON.stringify(legacy)));
  for(const version of ['v1','v2']){
    const item={...index.pages[0],sourceVersion:version,sections:[{id:'a',title:version,path:[version],text:'新版练习说明'}]};
    const result=await lexicalKnowledge({...index,pages:[item]},'练习','zh');
    expect(result[0]).toMatchObject({sectionTitle:version,sourceVersion:version});
  }
});

import {effectiveDates,asksAboutOfficialChange} from '../src/utils/site_assistant_publication_time.js';
it('distinguishes a published notice from its effective date on both sides of midnight',()=>{
  const body='公告于2026年6月24日发布。自 2027 年 1 月 2 日起，比赛可设该项目。';
  expect(effectiveDates(body,'2027-01-01')).toEqual([{date:'2027-01-02',context:'自 2027 年 1 月 2 日起，比赛可设该项目',relativeToToday:'future'}]);
  expect(effectiveDates(body,'2027-01-02')[0].relativeToToday).toBe('today');
  expect(effectiveDates('From January 2nd, 2027. Published June 24, 2026.','2027-01-03')).toEqual([{date:'2027-01-02',context:'From January 2nd, 2027',relativeToToday:'past'}]);
  expect(effectiveDates('2027年2月29日起','2027-01-03')).toEqual([]);
  expect(asksAboutOfficialChange('FTO 什么时候加入 WCA 官方项目？')).toBe(true);
  expect(asksAboutOfficialChange('今年 WCA 所有项目的综合排名')).toBe(false);
});

it('ranks the requested subject ahead of another announcement about the same field',async()=>{
  const {rankNotices}=await import('../src/utils/site_assistant_publication_time.js');
  const earlier={href:'/regulation/post/old',content:'WCA official event Skewb',sourceUpdated:'2013-12-06'};
  const target={href:'/regulation/post/change',content:'WCA members voted to add FTO',sourceUpdated:'2026-06-24'};
  expect(rankNotices([earlier,target],'When will FTO become an official WCA event?')[0]).toBe(target);
});

it('preserves the subject of a date and finds a less common topic before limiting excerpts',async()=>{
  const query='when will fto become an official WCA event?';
  const pages=Array.from({length:10},(_,i)=>({lang:'en' as const,href:'/regulation/post/'+i,
    title:'WCA official event',text:'When will Skewb become an official WCA event?'}));
  pages.push({lang:'en',href:'/regulation/post/new',title:'Board vote',text:'FTO starts from January 2, 2027. Clock leaves after the championship.'});
  const matches=await lexicalKnowledge({...index,pages},query,'en');
  expect(matches[0].href).toBe('/regulation/post/new');
  expect(effectiveDates(matches[0].content,'2026-12-17')[0].context).toBe('FTO starts from January 2, 2027');
});

it('supplies a verified notice with its own date to the first model call on a development index',async()=>{
  const {answerSiteQuestion}=await import('../src/utils/site_assistant.js');
  const {modelResponse}=await import('./fixtures/site_assistant_model.js');
  const href='/regulation/post/events';
  const corpus={...index,onDemand:true,pages:[{lang:'zh',href,title:'官方项目变更',sourceUpdated:'2026-06-24',
    text:'自2027年1月2日起，比赛可以举办 FTO 项目。'}]};
  const calls:string[]=[];
  const fetcher:typeof fetch=async(input,init)=>{
    if(String(input).endsWith('/assistant/pages.json'))return Response.json(corpus);
    if(String(input).includes('/chat/completions')){
      const body=String(init?.body);
      calls.push(body);
      const id=JSON.parse(JSON.parse(body).messages[1].content).sources?.find((s:{read:boolean})=>s.read)?.id;
      return modelResponse({answerKind:'site_content',answer:'比赛可从2027年1月2日起举办 FTO 项目。',sourceIds:id?[id]:[]});
    }
    return Response.json({categories:[]});
  };
  const reply=await answerSiteQuestion('FTO 什么时候加入 WCA 官方项目？','zh',
    {key:'test',model:'qwen3.8-flash',baseUrl:'https://model.example/v1'},AbortSignal.timeout(5000),fetcher);
  expect(calls[0]).toContain('commencementDates');
  expect(calls[0]).toContain('2027-01-02');
  expect(reply.sources.some(source=>source.read && source.href===href)).toBe(true);
});

it('expands only selected documents and isolates nested source metadata across requests',()=>{
  const hits=Array.from({length:30},(_,n)=>({id:String(n),documentId:'doc'+n,lang:'zh' as const,
    href:'/guide/'+n,title:'指南',content:'练习',fingerprint:String(n),sectionId:'a',sectionPath:['指南'],relatedIds:['b']}));
  const get=vi.fn(()=>[]);
  const result=expandKnowledge(hits,get,2);
  expect(get.mock.calls).toEqual([['doc0'],['doc1']]);
  result[0].sectionPath!.push('改写');
  result[0].relatedIds!.pop();
  expect(hits[0]).toMatchObject({sectionPath:['指南'],relatedIds:['b']});
});
