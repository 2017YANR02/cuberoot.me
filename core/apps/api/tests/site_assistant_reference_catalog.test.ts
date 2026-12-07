import {describe,expect,it} from 'vitest';
import {publicFactRequest,answerPublicFact} from '../src/utils/site_assistant_public_facts.js';

const ask=(q:string,reader:typeof fetch)=>answerPublicFact(publicFactRequest(q)!,'zh',reader,new AbortController().signal);
describe('official reference lookups',()=>{
  it.each([
    'RFC 9110 和 RFC 9111 的页数之差是多少？', '法国和英国 2019 年的世行人口密度分别是多少？',
    '世界银行的日本 2019 年和 2020 年总人口分别是多少？','不要联网，告诉我 RFC 9110 的作者',
    'RFC 9110 的英文标题是什么，并解释它对缓存的影响。','2020 年诺贝尔物理学奖为何颁给这些得主？',
  ])('defers unsupported conditions rather than answering only the recognized part (%s)',q=>{
    expect(publicFactRequest(q)).toBeUndefined();
  });
  it('keeps the direction of RFC replacements and treats a verified empty list as empty',async()=>{
    const answer=await ask('RFC 7540 被哪份文档取代了？',async()=>Response.json({doc_id:'RFC7540',obsoletes:['RFC0000'],obsoleted_by:[]}));
    expect(answer?.answer).toContain('被哪些文档取代 · 无');
    expect(answer?.answer).not.toContain('RFC0000');
  });
  it('switches to the IETF original for supported fields if the editor is unavailable',async()=>{
    const result=await ask('RFC 8446 的页数和题名是什么？',async url=>String(url).includes('rfc-editor.org')?new Response(null,{status:503}):Response.json({name:'rfc8446',rfc_number:8446,title:'TLS',pages:160}));
    expect(result?.answer).toContain('页数 · 160');
    expect(result?.sources[0]).toMatchObject({read:true,href:'https://datatracker.ietf.org/api/v1/doc/document/rfc8446/?format=json'});
  });
  it('selects the exact WDI series and year, including zero',async()=>{
    const q='日本 2020 年的总人口是多少？请核对世行数据。';
    const row={country:{id:'JP'},indicator:{id:'SP.POP.TOTL',value:'Population, total'},date:'2020',value:0};
    const result=await ask(q,async()=>Response.json([{sourceid:'2'},[{...row,date:'2019',value:42},row]]));
    expect(result?.answer).toContain('0 人');
    for(const wrong of [{...row,country:{id:'FR'}},{...row,value:null}]){
      const missing=await ask(q,async()=>Response.json([{sourceid:'2'},[wrong]]));
      expect(missing?.sources).toEqual([]);
    }
  });
  it('rejects a different DOI and a requested field absent from the record',async()=>{
    const q='DOI 10.1234/example 的题名和页码是什么？';
    for(const message of [{DOI:'10.1234/other',title:['Other'],page:'15'},{DOI:'10.1234/example',title:['Example']}]){
      const answer=await ask(q,async()=>Response.json({status:'ok',message}));
      expect(answer?.sources).toEqual([]);
    }
  });
});
