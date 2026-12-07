import {afterEach,describe,expect,it,vi} from 'vitest';
import {answerPublicFact,publicFactRequest} from '../src/utils/site_assistant_public_facts.js';
import {canReadPublicResult} from '../src/utils/site_assistant.js';

afterEach(()=>vi.unstubAllEnvs());
const today=new Date('2026-12-03T17:00:00Z'); // Dec 4, 01:00 in Nanjing
const directory='<a title="南京" href="http://www.weather.com.cn/weather1d/101190101.shtml#search">南京</a>';
const page=(town:string,stamp:string)=>`<div class="crumbs"><a>全国</a><a>江苏</a><a>南京</a><span>${town}</span></div>
  <div class="c7d"><input id="fc_24h_internal_update_time" value="${stamp}"><ul class="t">
  <li><h1>4日（今天）</h1><p class="wea">小雨转晴</p><p class="tem"><span>12</span><i>3℃</i></p></li></ul></div>`;
function weatherFetch(town:string,stamp:string){
  return vi.fn(async(input:RequestInfo|URL)=>{
    const url=String(input);
    if(url.endsWith('/forecast/'))return new Response(directory);
    if(url.endsWith('/station/1011901.html'))return Response.json({'01':'南京','07':'浦口'});
    expect(url).toBe('https://www.weather.com.cn/weather/101190107.shtml');
    return new Response(page(town,stamp));
  });
}
describe('verified public data',()=>{
  it('resolves a district and uses its local forecast day across UTC midnight',async()=>{
    const q='今天南京浦口区天气怎么样';
    expect(canReadPublicResult({question:q,history:[]})).toBe(true);
    const r=await answerPublicFact(publicFactRequest(q)!,'zh',weatherFetch('浦口','2026120400'),new AbortController().signal,today);
    expect(r?.answer).toMatch(/浦口区.*2026-12-04.*小雨转晴.*12℃.*3℃/);
    expect(r?.sources[0]).toMatchObject({href:'https://www.weather.com.cn/weather/101190107.shtml',read:true});
  });
  it.each([['江宁','2026120400'],['浦口','2025120400'],['浦口','2026120500']])('rejects a different district or stale/future forecast (%s, %s)',async(town,stamp)=>{
    const r=await answerPublicFact(publicFactRequest('今天南京浦口区天气怎么样')!,'zh',weatherFetch(town,stamp),new AbortController().signal,today);
    expect(r).toBeUndefined();
  });
  it.each(['比较今天上海和明天南京的天气','把今天南京浦口区天气怎么样翻译成英文','npm 的 vite 和 vue 当前版本分别是多少？','PyPI 上 pip 的最新版有什么漏洞？','2027年5月苏格兰银行假日商店营业吗？'])('leaves composite and different intents to the planner: %s',q=>expect(publicFactRequest(q)).toBeUndefined());
  it('requires all requested package fields and a matching package name',async()=>{
    const req=publicFactRequest('去 PyPI 核对 flask 的最新版本以及要求的 Python 版本范围。')!;
    for(const info of [{name:'flask',version:'3.1'},{name:'other',version:'3.1',requires_python:'>=3.9'}]){
      expect(await answerPublicFact(req,'zh',async()=>Response.json({info}),new AbortController().signal)).toBeUndefined();
    }
  });
  it('distinguishes a month without holidays from a year outside the published calendar',async()=>{
    const read=async()=>Response.json({scotland:{division:'scotland',events:[{title:'New Year',date:'2027-01-01'}]}});
    const lookup=(y:string)=>answerPublicFact(publicFactRequest(y+'年2月苏格兰有哪些银行假日？')!,'zh',read,new AbortController().signal);
    expect((await lookup('2027'))?.answer).toContain('没有银行假日');
    expect(await lookup('2039')).toBeUndefined();
  });
  it('respects disabled web access',()=>{
    vi.stubEnv('SITE_ASSISTANT_WEB_ENABLED','0');
    expect(publicFactRequest('今天南京浦口区天气怎么样')).toBeUndefined();
  });
});
