import { modelResponse, wireEvidence } from './fixtures/site_assistant_model';
import { describe, expect, it, vi } from 'vitest';
import { assistantPublicReadUrl, publishedPageReader } from '../src/utils/site_assistant_published';
import { answerSiteQuestion, pageText } from '../src/utils/site_assistant';
import { assistantAnswerContext, rememberAssistantContext } from '../src/utils/site_assistant_context';
import { runDataTool, type AssistantToolCall } from '../src/utils/site_assistant_tools';

describe('published inputs', () => {
  it('revalidates identical bytes, replaces revisions, and never serves deleted or invalid data', async () => {
    const read = publishedPageReader<string[]>();
    let version = 1;
    let values: string[] = ['original','retired'];
    const request = async (etag?: string) => etag === String(version)
      ? new Response(null,{status:304}) : Response.json(values,{headers:{etag:String(version)}});
    const decode = (response:Response) => response.json() as Promise<string[]>;
    const first = await read(request,decode);
    expect(await read(request,decode)).toBe(first);
    version++;
    values = ['replacement'];
    expect(await read(request,decode)).toEqual(values);
    await expect(read(async()=>new Response(null,{status:404}),decode)).rejects.toThrow();
    const invalid = vi.fn(async (_etag?:string)=>new Response('{'));
    await expect(read(invalid,decode)).rejects.toThrow();
    expect(invalid).toHaveBeenCalledWith(undefined);
  });

  it('uses registered local reads and leaves external and nonpublic paths alone', () => {
    const origin = 'https://api.cuberoot.me';
    expect(assistantPublicReadUrl(origin+'/v1/wiki/terms',true,'3001')).toBe('http://127.0.0.1:3001/v1/wiki/terms');
    for (const path of ['/v1/admin','/v1/wiki/terms/42']) expect(assistantPublicReadUrl(origin+path,true,'3001')).toBe(origin+path);
    expect(assistantPublicReadUrl('https://next.cuberoot.me/assistant/pages.json',true,'3001')).toContain('/api/assistant-development-index');
    expect(assistantPublicReadUrl('https://next.cuberoot.me/data/example.json',true,'3001')).toBe('http://127.0.0.1:3000/data/example.json');
    expect(assistantPublicReadUrl('https://next.cuberoot.me/assistant/pages.json',false,'3001')).toBe('https://next.cuberoot.me/assistant/pages.json');
    expect(pageText('<html><head><meta name="robots" content="noindex"></head><body>withdrawn</body></html>')).toBe('');
  });

  it('recognizes a newly published synonym and drops it when removed',async () => {
    const entry = {id:10,headEn:'New term',bodyEn:'Aliases: Alpha, Beta'};
    const call = {tool:'glossary' as const,query:'Beta'};
    const read = async () => ({sections:[{entries:[entry,{id:11,headEn:'Other',bodyEn:'Mentions Beta in passing.'}]}]});
    const result = await runDataTool(call,'en',read);
    expect(result.sources.map(source=>source.id)).toEqual(['wiki:10']);
    entry.bodyEn='Aliases: Alpha';
    expect((await runDataTool(call,'en',read)).sources.map(source=>source.id)).toEqual(['wiki:11']);
  });

  it('reads newly published page text for a follow-up while the vector index is unavailable',async()=>{
    vi.stubEnv('SITE_ASSISTANT_KNOWLEDGE_ENABLED','0');
    try {
      let text='按蓝色按钮开始计时器训练。';
      let reads=0;
      const request:typeof fetch=async(input, init)=>{
        if (String(input).endsWith('/assistant/pages.json')) {
          reads++;
          return Response.json({version:3,releaseId:String(reads),updated:'2026-10-10T00:00:00Z',
            pages:[{lang:'zh',href:'/timer',title:'计时器训练',text}]});
        }
        const payload=JSON.parse(String(init?.body));
        const evidence=JSON.stringify(wireEvidence(payload));
        expect(evidence).toContain(text);
        if (reads===2) expect(evidence).not.toContain('按蓝色按钮');
        return modelResponse({answerKind:'general',answer:text,sourceIds:[wireEvidence(payload)[0].id]});
      };
      const config={key:'fixture',model:'fixture',baseUrl:'https://model.invalid'};
      const question='请根据资料说明计时器训练的步骤。';
      const first=await answerSiteQuestion(question,'zh',config,AbortSignal.timeout(4000),request);
      expect(first.answer).toContain(text);
      const context=assistantAnswerContext(first);
      expect(context?.observations.at(-1)?.call.tool).toBe('pages');
      text='按黄色按钮开始计时器训练。';
      const second=await answerSiteQuestion('刷新刚才的资料','zh',config,AbortSignal.timeout(4000),request,
        [{role:'user',content:question},{role:'assistant',content:first.answer}],undefined,undefined,'UTC',[],'fast',{},context);
      expect(second.answer).toContain(text);
      expect(reads).toBe(2);
    } finally { vi.unstubAllEnvs(); }
  });

  it('refreshes the original period and scope in chat while old row questions keep their displayed value', async () => {
    const call = {tool:'rankings',event:'222',type:'average',year:2024,country:'CN',limit:3} satisfies AssistantToolCall;
    const row = (value:number) => ({lastImportedAt:'2026-12-01T00:00:00Z',total:1,rows:[{rank:1,name:'Example',value,wcaId:'2020TEST01',iso2:'CN',compId:'Test2024',compName:'Test',compDate:'2024-04-01'}]});
    const before = await runDataTool(call,'zh',async()=>row(400));
    const original = {answer:'排名见表。',sources:before.sources,artifacts:before.artifacts};
    rememberAssistantContext(original,[{call,result:before}]);
    const context = assistantAnswerContext(original);
    const requests:string[]=[];
    const transport:typeof fetch=async (input) => {
      const url=new URL(String(input));
      if (url.pathname === '/stats/comp_names_zh.json') return Response.json({});
      requests.push(url.pathname);
      expect(Object.fromEntries(url.searchParams)).toMatchObject({event:'222',type:'average',year:'2024',country:'CN',size:'3',includeVersion:'1'});
      return Response.json(row(380));
    };
    const ask=(question:string)=>answerSiteQuestion(question,'zh',null,AbortSignal.timeout(3000),transport,
      [{role:'user',content:'看2024年中国二阶平均排名。'},{role:'assistant',content:original.answer}],undefined,undefined,'UTC',[],'fast',{},context);
    expect((await ask('刚才那张表第一行的成绩是多少？')).answer).toContain('4.00');
    expect(requests).toHaveLength(0);
    const current=await ask('现在呢？');
    expect(current.answer).toContain('2024');
    expect(JSON.stringify(current.artifacts)).toContain('3.80');
    expect(requests).toEqual(['/v1/wca/historical-ranks']);
  });
});
