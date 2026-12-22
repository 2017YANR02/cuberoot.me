import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const monitor = vi.hoisted(() => ({ model: vi.fn(), search: vi.fn(), retrieval: vi.fn() }));
vi.mock('../src/utils/site_assistant_monitor.js', async importOriginal => {
  const original = await importOriginal<typeof import('../src/utils/site_assistant_monitor.js')>();
  return { ...original, recordAssistantModel: () => monitor.model, recordAssistantSearch: () => monitor.search, recordAssistantRetrieval: monitor.retrieval };
});
import { assistantWebRequirement, verifiedWebCoverage, assistantWebReadable, createWebOriginals, readAssistantWebSources, assistantSearchProtectedTerms, assistantWebAvailable, assistantWebConfig, searchAssistantWeb } from '../src/utils/site_assistant_web.js';

const controller = () => new AbortController();
const config = () => {
  vi.stubEnv('SITE_ASSISTANT_API_KEY', 'sk-test-fixture-key-1234567890');
  vi.stubEnv('SITE_ASSISTANT_BASE_URL', 'https://dashscope.aliyuncs.com/compatible-mode/v1');
};
const source = (index = 1, href = 'https://example.org/official-update') => ({ index, title: `Official announcement ${index}`, url: href });
const frames = (sources: unknown[], synthesis = 'An update was published [ref_1].', finish = 'stop', relevant = true) => [
  { output: { search_info: { search_results: sources }, choices: [{ message: { content: [] } }] } },
  { output: { choices: [{ message: { content: [{ text: JSON.stringify({ relevant, summary: synthesis }) }] }, finish_reason: finish }] }, usage: { input_tokens: 200, output_tokens: 40, total_tokens: 240, plugins: { search: { count: 1 } } } },
];
const stream = (values: unknown[]) => new Response(values.map(value => `data:${JSON.stringify(value)}\n\n`).join(''), { headers: { 'Content-Type': 'text/event-stream' } });
const call = { tool: 'web_search' as const, query: 'WCA official news', recency: 'week' as const };

describe('assistant public web search', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    for (const key of ['SITE_ASSISTANT_WEB_ENABLED','SITE_ASSISTANT_WEB_API_KEY','SITE_ASSISTANT_WEB_BASE_URL','SITE_ASSISTANT_WEB_MODEL','SITE_ASSISTANT_VISION_API_KEY','SITE_ASSISTANT_VISION_BASE_URL','SITE_ASSISTANT_API_KEY','SITE_ASSISTANT_BASE_URL']) vi.stubEnv(key, '');
  });
  afterEach(() => vi.unstubAllEnvs());

  it('reads the full official handbook from its streamed container only on its original route',async()=>{
    const href='https://www.worldcubeassociation.org/regulations';
    const html='<script>'+ ' '.repeat(520_000) +'</script><div hidden id="S:4"><div class="container"><h1>WCA Regulations</h1><ul><li id="1a"><a href="#1a">1a</a>) A competition must include a WCA Delegate.</li></ul><p hidden>This is not public evidence.</p></div></div>';
    const read=(url:string)=>readAssistantWebSources([{id:'web:1',title:'WCA',href:url}],{signal:new AbortController().signal,fetcher:async()=>new Response(html,{headers:{'content-type':'text/html'}})});
    const [page]=await read(href);expect(page).toMatchObject({status:'read',admissible:true});
    expect(JSON.stringify(page)).toContain('WCA Delegate');expect(JSON.stringify(page)).not.toContain('not public evidence');
    expect((await read('https://www.worldcubeassociation.org/posts/handbook'))[0].status).not.toBe('read');
  });

  it('keeps keys on an exact trusted provider and never mixes half configured pairs', () => {
    config();
    expect(assistantWebConfig()).toMatchObject({ model: 'qwen3.8-flash', endpoint: 'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation' });
    vi.stubEnv('SITE_ASSISTANT_WEB_API_KEY', 'different-secret');
    expect(assistantWebAvailable()).toBe(false);
    vi.stubEnv('SITE_ASSISTANT_WEB_BASE_URL', 'https://ws-demo.cn-beijing.maas.aliyuncs.com/compatible-mode/v1');
    expect(assistantWebAvailable()).toBe(true);
    for (const base of ['https://dashscope.aliyuncs.com.evil.test/compatible-mode/v1','https://user@dashscope.aliyuncs.com/compatible-mode/v1','http://dashscope.aliyuncs.com/compatible-mode/v1','https://dashscope.aliyuncs.com:8443/compatible-mode/v1','https://api.deepseek.com/v1','https://dashscope.aliyuncs.com/other']) {
      vi.stubEnv('SITE_ASSISTANT_WEB_BASE_URL', base);
      expect(assistantWebAvailable()).toBe(false);
    }
  });

  it('forces native search, uses actual metadata for citations, and records model and search usage', async () => {
    config();
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(stream(frames([source()])));
    const result = await searchAssistantWeb(call, 'zh', { signal: controller().signal, fetcher, today: '2026-10-23' });
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe('https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation');
    expect(init).toMatchObject({ redirect: 'error', method: 'POST', headers: { 'X-DashScope-SSE': 'enable' } });
    const request = JSON.parse(String(init?.body));
    expect(request.parameters).toMatchObject({ enable_search: true, enable_thinking: false, incremental_output: true, max_tokens: 1200, search_options: { forced_search: true, enable_source: true, enable_citation: true, search_strategy: 'turbo' } });
    expect(request.input.messages[1].content).toEqual([{ text: call.query }]);
    expect(JSON.stringify(request)).not.toContain('sk-test');
    expect(result.sources).toHaveLength(1);
    expect(result.sources[0]).toMatchObject({ href: 'https://example.org/official-update', read: false });
    expect(result.evidence).toMatchObject({ status: 'partial', dateFilterEnforced: false, verifiedSourceIds: [], sources: [{ publishedAt: null, snippet: null }] });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect((result.evidence as { synthesis: string }).synthesis).toContain(`[${result.sources[0].id}]`);
    expect(monitor.model).toHaveBeenCalledWith(expect.objectContaining({ inputTokens: 200, outputTokens: 40 }));
    expect(monitor.search).toHaveBeenCalledWith(1);
    expect(monitor.retrieval).toHaveBeenCalledWith(expect.objectContaining({ mode: 'web' }));
  });

  it('does not promote unrelated search metadata when the provider finds no matching evidence', async () => {
    config();
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(stream(frames([source()], 'No matching news, but here are unrelated stories [ref_1].', 'stop', false)));
    const result = await searchAssistantWeb(call, 'en', { signal: controller().signal, fetcher });
    expect(result.sources).toEqual([]);
    expect(result.evidence).toMatchObject({ status: 'unavailable', reason: 'no_relevant_evidence' });
    expect(JSON.stringify(result)).not.toContain('unrelated stories');
  });

  it.each([
    ['missing_search_sources', [], 'Looks certain [ref_1]. https://invented.example/story'],
    ['missing_citations', [source()], 'Looks certain but has no matched citations.'],
    ['missing_citations', [source()], 'An answer [ref_7].'],
  ])('does not disguise model memory as searched evidence (%s)', async (reason, sources, synthesis) => {
    config();
    const result = await searchAssistantWeb(call, 'en', { signal: controller().signal, fetcher: vi.fn().mockResolvedValue(stream(frames(sources as unknown[], synthesis as string))) });
    expect(result.sources).toEqual([]);
    expect(result.evidence).toMatchObject({ status: 'unavailable', reason });
    expect(JSON.stringify(result)).not.toContain('Looks certain');
  });

  it('caps and deduplicates cited sources, excludes unsafe URLs, and never promotes prose URLs', async () => {
    config();
    const sources = Array.from({ length: 8 }, (_, i) => source(i + 1, `https://example.org/${i}`));
    sources.push(source(9, 'https://127.0.0.1/private'), source(10, 'https://user:secret@example.org/private'), source(11, 'https://example.org/0'));
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(stream(frames(sources, sources.map(s => `A fact [ref_${s.index}].`).join('\n') + '\nhttps://invented.example/path')));
    const result = await searchAssistantWeb(call, 'en', { signal: controller().signal, fetcher });
    expect(result.sources).toHaveLength(6);
    expect(result.sources.every(s => s.href.startsWith('https://example.org/'))).toBe(true);
    expect(JSON.stringify(result.evidence)).not.toContain('https://invented.example');
    expect((result.evidence as { synthesis: string }).synthesis).not.toContain('[unavailable source]');
  });

  it('drops unsupported paragraphs and their unused metadata, rather than leaving uncited factual claims', async () => {
    config();
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(stream(frames([source(),source(2, 'https://example.org/second')], 'Uncited claim.\nVerified fact [ref_1].\nUnsupported fact [ref_2][ref_99].')));
    const result = await searchAssistantWeb(call, 'en', { signal: controller().signal, fetcher });
    expect(result.sources).toHaveLength(1);
    expect((result.evidence as { synthesis: string }).synthesis).toBe(`Verified fact [${result.sources[0].id}].`);
  });

  it.each(['api_key=secret-value','Bearer secret-token','sk-1234567890123456','please find me@example.org','call +1 415 555 1234','https://localhost/admin','https://example.org?token=secret','data:image/png;base64,abc','a'.repeat(150),'x'.repeat(301)])('rejects private or oversized query before a paid call: %s', async query => {
    config();
    const fetcher = vi.fn<typeof fetch>();
    const result = await searchAssistantWeb({ ...call, query }, 'en', { signal: controller().signal, fetcher });
    expect(result.evidence).toMatchObject({ status: 'unavailable', reason: 'public_query_required' });
    expect(fetcher).not.toHaveBeenCalled();
    expect(monitor.model).not.toHaveBeenCalled();
  });

  it('keeps known identity and credentials extracted from context out of public search', async () => {
    config();
    const protectedTerms = assistantSearchProtectedTerms(['My API-Key="private-value-123". Password: swordfish', 'Bearer session-secret-123'], '2017YANR02');
    expect(protectedTerms).toEqual(expect.arrayContaining(['2017YANR02','private-value-123','swordfish','session-secret-123']));
    const fetcher = vi.fn<typeof fetch>();
    for (const query of ['2017YANR02 current results', 'search private-value-123', 'swordfish problems', 'session-secret-123']) {
      const result = await searchAssistantWeb({ ...call, query }, 'en', { signal: controller().signal, fetcher, protectedTerms });
      expect(result.evidence).toMatchObject({ status: 'unavailable', reason: 'public_query_required' });
      expect(JSON.stringify(result)).not.toContain('swordfish');
    }
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('offers an explicit unavailable result when configuration is disabled', async () => {
    config(); vi.stubEnv('SITE_ASSISTANT_WEB_ENABLED', '0');
    const fetcher = vi.fn<typeof fetch>();
    const result = await searchAssistantWeb(call, 'en', { signal: controller().signal, fetcher });
    expect(result.evidence).toMatchObject({ status: 'unavailable', reason: 'not_configured' });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('does not return truncated or oversized provider output as factual evidence', async () => {
    config();
    for (const response of [stream(frames([source()], 'Truncated [ref_1]', 'length')), stream([{ padding: 'x'.repeat(512_001) }])]) {
      const result = await searchAssistantWeb(call, 'en', { signal: controller().signal, fetcher: vi.fn().mockResolvedValue(response) });
      expect(result.sources).toEqual([]);
      expect(result.evidence).toMatchObject({ status: 'unavailable' });
    }
  });

  it('does not expose provider errors or retry denied requests', async () => {
    config();
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response('secret upstream body', { status: 403 }));
    const result = await searchAssistantWeb(call, 'en', { signal: controller().signal, fetcher });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(result.evidence).toMatchObject({ status: 'unavailable', reason: 'provider_access' });
    expect(JSON.stringify(result)).not.toContain('secret upstream');
  });

  it('preserves caller cancellation instead of converting it into a search result', async () => {
    config();
    const abort = controller(); abort.abort(new Error('User cancelled'));
    const fetcher = vi.fn<typeof fetch>();
    await expect(searchAssistantWeb(call, 'en', { signal: abort.signal, fetcher })).rejects.toThrow('User cancelled');
    expect(fetcher).not.toHaveBeenCalled();
  });
});

it('starts the next official page as soon as one slot frees and preserves citation order', async () => {
  const urls = [1,2,3,4].map(i => ({href:'https://www.worldcubeassociation.org/posts/update-'+i,id:'web:'+i,title:'News'}));
  const started:string[]=[];
  const slow = Promise.withResolvers<void>();
  const third = Promise.withResolvers<void>();
  const pending = readAssistantWebSources(urls, {
    signal:AbortSignal.timeout(3000),
    fetcher:async url=>{
      started.push(String(url));
      if(url===urls[0].href) await slow.promise;
      if(url===urls[2].href) third.resolve();
      return new Response('<article><p>Updated official training schedule and competition dates.</p></article>',{headers:{'content-type':'text/html'}});
    },
  });
  expect(started).toEqual([urls[0].href,urls[1].href]);
  const free = await Promise.race([third.promise.then(()=>true),new Promise(resolve=>setTimeout(()=>resolve(false),150))]);
  slow.resolve();
  const results=await pending;
  expect(free).toBe(true);
  expect(results.map(r=>r.id)).toEqual(urls.map(s=>s.id));
  expect(results.map(r=>r.status)).toEqual(['read','read','read','not_attempted']);
});

it('reuses successful originals within an answer but independently checks dates, source IDs and failures',async()=>{
  const href='https://www.worldcubeassociation.org/posts/revision';
  const html='<script type="application/ld+json">{"@type":"Article","datePublished":"2026-02-01"}</script><article><p>The schedule has been revised following the request.</p></article>';
  const fetcher=vi.fn<typeof fetch>().mockRejectedValueOnce(new Error('transient'))
    .mockImplementation(async()=>new Response(html,{headers:{'content-type':'text/html'}}));
  const documents=createWebOriginals();
  const read=async(id:string,from:string,scope=documents)=>(await readAssistantWebSources([{href,id,title:'News'}],{
    signal:AbortSignal.timeout(3000),documents:scope,fetcher,from,
  }))[0];
  expect((await read('a','2026-01-01')).status).toBe('temporary_failure');
  expect(await read('b','2026-01-01')).toMatchObject({id:'b',admissible:true});
  expect(await read('c','2026-03-01')).toMatchObject({id:'c',admissible:false});
  expect(fetcher).toHaveBeenCalledTimes(2);
  await read('d','2026-03-01',createWebOriginals());
  expect(fetcher).toHaveBeenCalledTimes(3);
});

it('shares only exact official feed entries and never infers the event day from publication',async()=>{
  const url='https://www.worldcubeassociation.org/posts/';
  const sources=['a','b','c'].map(id=>({id,href:url+id,title:'Duplicate title'}));
  const read=vi.fn(async()=>sources.slice(0,2).map(({title,href,id})=>({
    title,href,publishedAt:'2026-10-19T01:00:00Z',text:'Official description '+id,
  })));
  const fetcher=vi.fn<typeof fetch>(async()=>new Response('<html><body></body></html>',{headers:{'content-type':'text/html'}}));
  const options={documents:createWebOriginals(),signal:AbortSignal.timeout(3000),fetcher,
    news:{read,timeZone:'America/Los_Angeles'},from:'2026-10-18',to:'2026-10-18'};
  const posts=await readAssistantWebSources(sources,options);
  expect(read).toHaveBeenCalledOnce();
  expect(fetcher).toHaveBeenCalledOnce();
  expect(posts[1]).toMatchObject({admissible:true,publishedAt:'2026-10-18',eventAt:null,contentTruncated:true,
    passages:[{text:'Official description b',locator:'rss:description'}]});
  expect(posts[2].status).toBe('temporary_failure');
  const [event]=await readAssistantWebSources([sources[1]],{...options,dateBasis:'event'});
  expect(event.status).toBe('temporary_failure');
  expect(fetcher).toHaveBeenCalledTimes(2);
});

describe('controlled publisher discovery and independent evidence',()=>{
  const pep='https://peps.python.org/pep-0008/';
  const iana='https://www.iana.org/help/example-domains';
  const python='https://www.python.org/downloads/release/python-3130/';
  const nasa='https://science.nasa.gov/mission/hubble/';
  const web=(href:string)=>({id:href,href,title:'Fixture'});
  const response=(body:string)=>new Response('<html><body><main>'+body+'</main></body></html>',{headers:{'Content-Type':'text/html'}});
  afterEach(()=>vi.unstubAllEnvs());

  it.each([
    ['找两家独立来源核实',2,true],['至少三个来源',3,false],['two independent sources',2,true],
    ['请交叉验证',2,true],['不用交叉验证',1,false],['把第二个来源翻译成英文',1,false],
  ])('interprets the requested source scope %s',(question,minimum,independent)=>{
    expect(assistantWebRequirement(String(question))).toEqual({minimum,independent});
  });

  it('rejects private paths, credentials, fragments and cross-publisher redirects without following',async()=>{
    for(const href of ['/internal',iana+'?token=test',pep+'#author',nasa.replace('https://','https://test@'),python+'other'])
      expect(assistantWebReadable(href)).toBe(false);
    for(const href of [iana,'https://www.worldcubeassociation.org/posts/post']) {
      const fetcher=vi.fn<typeof fetch>(async()=>Response.redirect(pep,302));
      const [result]=await readAssistantWebSources([web(href)],{signal:controller().signal,fetcher});
      expect(result.status).toBe('temporary_failure');
      expect(fetcher).toHaveBeenCalledTimes(1);
      expect(fetcher.mock.calls[0][1]).toMatchObject({redirect:'manual',credentials:'omit'});
    }
  });

  it('rejects mismatched document numbers and does not guess dates',async()=>{
    const results=await readAssistantWebSources([web(pep),web(iana)],{signal:controller().signal,
      fetcher:async()=>response('<h1 class="page-title">PEP 9 - Other document</h1><p>Unrelated body</p>'),from:'2025-01-01'});
    expect(results[0].status).toBe('temporary_failure');
    expect(results[1]).toMatchObject({status:'read',admissible:false,inWindow:null});
  });

  it('reselects original passages by query without another download or leaking contact data',async()=>{
    const fetcher=vi.fn<typeof fetch>(async()=>response('<p>unrelated content</p>'.repeat(20)+'<p>shortened notation</p><p>indentation example a@test.org</p><p hidden>confidential</p>'));
    const options={signal:controller().signal,fetcher,documents:createWebOriginals()};
    for(const keywords of ['indentation','notation']) {
      const [result]=await readAssistantWebSources([web(pep)],{...options,keywords});
      expect(result.status).toBe('read');
      if(result.status==='read') {
        expect(result.passages).toHaveLength(12);
        expect(result.passages.at(-1)?.text).toContain(keywords);
        expect(JSON.stringify(result.passages)).not.toMatch(/confidential|@test/);
      }
    }
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('prioritizes independent publishers and counts only cited distinct original evidence across searches',async()=>{
    const options={signal:controller().signal,requirement:assistantWebRequirement('two independent sources'),
      fetcher:async(input:RequestInfo | URL)=>response('<p>'+ (String(input)===nasa ? iana : String(input))+'</p>')};
    const originals=await readAssistantWebSources([pep,python,iana,nasa].map(web),options);
    expect(originals.map(row=>row.href)).toEqual([pep,iana,nasa,python]);
    const other=await readAssistantWebSources([web(python)],options);
    const evidence=[{originals},{originals:other},{originals}];
    const cited=new Set([pep,python,iana,nasa]);
    expect(verifiedWebCoverage(evidence,cited,false)).toBe(3);
    expect(verifiedWebCoverage(evidence,cited,true)).toBe(2);
    expect(verifiedWebCoverage(evidence,new Set([pep,python]),true)).toBe(1);
    expect(verifiedWebCoverage(evidence,new Set([iana,nasa]),true)).toBe(1);
  });

  it('marks two Python pages as partial when explicitly asked for independent sources',async()=>{
    config();
    const fetcher=vi.fn<typeof fetch>(async input=>String(input).startsWith('https://dashscope.')
      ?stream(frames([source(1,pep),source(2,python)],'Python docs [ref_1] and [ref_2].'))
      :response('<p>Python source '+String(input)+'</p>'));
    const answer=await searchAssistantWeb({...call,query:'Python documentation'},'en',{signal:controller().signal,fetcher,requirement:{minimum:2,independent:true}});
    expect(answer.evidence).toMatchObject({status:'partial',verifiedCount:1});
    expect(answer.sources.filter(row=>row.read)).toHaveLength(2);
  });
});

it('begins all three independent downloads together, preserving the requested source order',async()=>{
  const hrefs=['https://peps.python.org/pep-0008/','https://www.iana.org/help/example-domains','https://science.nasa.gov/mission/hubble/'];
  const fetcher=vi.fn<typeof fetch>(async input=>new Response('<main><p>Public evidence from '+input+'</p></main>',{headers:{'Content-Type':'text/html'}}));
  const pending=readAssistantWebSources(hrefs.map(href=>({href,id:href,title:href})),{signal:controller().signal,fetcher});
  expect(fetcher).toHaveBeenCalledTimes(3);
  expect((await pending).map(row=>row.href)).toEqual(hrefs);
});
