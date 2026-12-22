import { describe, expect, it } from 'vitest';
import { isAssistantSourceHref } from '@cuberoot/shared/site-assistant';
import { parseAssistantNews, readAssistantNews } from '../src/utils/site_assistant_news.js';

const item=(slug:string,date:string,body='<p>Official announcement.</p>')=>`<item><title>News &amp; updates</title><link>https://www.worldcubeassociation.org/posts/${slug}</link><pubDate>${date}</pubDate><description><![CDATA[${body}]]></description></item>`;
const feed=(items:string)=>`<rss><channel><title>WCA</title>${items}</channel></rss>`;
describe('assistant official news',()=>{
  it('uses publication dates in the visitor time zone and does not substitute old articles',async()=>{
    const items=parseAssistantNews(feed(item('older','2026-10-18T23:00:00Z')+item('boundary','2026-10-19T01:00:00Z')+item('current','2026-10-20T12:00:00Z')));
    const result=await readAssistantNews({from:'2026-10-19',to:'2026-10-25',limit:5},'zh',async()=>items,'America/Los_Angeles');
    expect(result.sources.map(s=>s.id)).toEqual(['news:current']);
    expect(result.evidence).toMatchObject({matching:1,oldestAvailableDate:'2026-10-18',articles:[{date:'2026-10-20'}]});
    expect(JSON.stringify(result.evidence)).not.toContain('publishedAt');
    const empty=await readAssistantNews({from:'2026-10-26',to:'2026-11-01',limit:5},'en',async()=>items,'UTC');
    expect(empty.evidence).toMatchObject({matching:0,articles:[]});
    expect(empty.sources[0].href).toBe('https://www.worldcubeassociation.org/posts');
  });
  it('strips markup, deduplicates articles and rejects untrusted links and dates',()=>{
    const valid=item('example','2026-10-20','<p>Facts <strong>here</strong>.</p><script>secret()</script>');
    const items=parseAssistantNews(feed(valid+valid+item('bad','invalid')+valid.replace('/posts/example','/posts/../../evil')+valid.replace('www.worldcubeassociation.org','evil.example')));
    expect(items).toEqual([{title:'News & updates',href:'https://www.worldcubeassociation.org/posts/example',publishedAt:'2026-10-20T00:00:00.000Z',text:'Facts here.'}]);
  });
  it.each(['<html>challenge</html>','<rss><channel>','<!DOCTYPE rss [<!ENTITY x SYSTEM "file:///etc/passwd">]><rss/>'])('does not present invalid feeds as no news: %s',xml=>{
    expect(()=>parseAssistantNews(xml)).toThrow('source_unavailable');
  });
  it('allows internal routes and safe public HTTPS metadata while keeping feed validation separate',()=>{
    for(const href of ['/regulation','https://www.worldcubeassociation.org/posts','https://www.worldcubeassociation.org/posts/example-2026','https://www.typescriptlang.org/docs/']) expect(isAssistantSourceHref(href)).toBe(true);
    for(const href of ['//evil.example','/\\evil.example','javascript:alert(1)','https://www.worldcubeassociation.org.evil.example/posts/x','https://user@www.worldcubeassociation.org/posts/x','https://127.0.0.1/private','https://www.worldcubeassociation.org/posts/x?token=secret']) expect(isAssistantSourceHref(href)).toBe(false);
  });
});

it('uses the dated official feed directly when links are requested, without consuming other news prompts',async()=>{
  const {answerSiteQuestion}=await import('../src/utils/site_assistant.js');
  const {recentHeadlineCount,WCA_NEWS_URL}=await import('../src/utils/site_assistant_news.js');
  for(const q of ['WCA 最新三条新闻还有哪些没提到？','总结 WCA 最新两条公告','WCA 最近3条公告，解释报名变化','WCA 最新11条公告','最新赛事新闻'])
    expect(recentHeadlineCount(q)).toBeUndefined();
  const urls:string[]=[];
  const reply=await answerSiteQuestion('请列出 WCA 最新三条官方公告，附上日期和链接。','zh',
    {key:'fixture',baseUrl:'https://model.example/v1',model:'fixture'},AbortSignal.timeout(5000),async input=>{
      urls.push(String(input));
      return new Response(feed(item('first','2026-11-01')+item('second','2026-11-02')));
    });
  expect(urls).toEqual([WCA_NEWS_URL]);
  expect(reply.answer).toContain('仅列出 2 条');
  expect(reply.answer).toContain('2026-11-02');
  expect(reply.sources.map(s=>s.id)).toEqual(['news:second','news:first']);
});

it('keeps references tied to post IDs as the feed rolls, and checks the actual passage',async()=>{
  const {answerBulletin, recentHeadlineCount}=await import('../src/utils/site_assistant_news.js');
  expect(recentHeadlineCount('帮我列 WCA 最新的七条官方公告，日期和链接都带上。')).toBe(7);
  const prior={kind:'bulletins' as const,list:['news:first','news:second'],active:[],zone:'UTC'};
  const posts=parseAssistantNews(feed(item('new','2026-10-06')+item('first','2026-10-05')+item('second','2026-10-04','<p>Named Lee as leader.</p>')));
  const ask=(n:number,quote:string)=>answerBulletin('Who was named in the second item?',[],'en',async()=>posts,'UTC',prior,
    async()=>JSON.stringify({answer:'Lee',sources:[{n,quote}]}));
  expect((await ask(1,'Named Lee'))?.result.sources.map(s=>s.id)).toEqual(['news:second']);
  expect(await ask(1,'Named someone else')).toBeUndefined();
  expect(await ask(2,'Official announcement.')).toBeUndefined();
  expect(await answerBulletin('第2条说了什么？',[],'zh',async()=>posts.slice(0,2),'UTC',prior,async()=>{throw Error('missing source')})).toBeUndefined();
});

it('accepts two supported details from one source and verifies both',async()=>{
  const {answerBulletin}=await import('../src/utils/site_assistant_news.js');
  const posts=parseAssistantNews(feed(item('event','2026-10-04','<p>Fourth edition held in Lima.</p>')));
  const summarize=(quote:string)=>answerBulletin('WCA 公告里第几届？',[],'zh',async()=>posts,'UTC',undefined,
    async()=>JSON.stringify({answer:'第四届',sources:[{n:1,quote:'Fourth'},{n:1,quote}]}));
  expect((await summarize('Lima'))?.result.sources).toHaveLength(1);
  expect(await summarize('London')).toBeUndefined();
});
