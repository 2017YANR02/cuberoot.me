import { afterEach, expect, it, vi } from 'vitest';
import { importMeeting, meetingExcerpt, meetingInput, meetingSummary } from '../src/workspace/meetings';

const url = 'https://r.qq.com/wetype/voicerecorder?share_token=shr-abcdefghijklmnop';
const fail = (message: string): never => { throw new Error(message); };
afterEach(() => vi.unstubAllGlobals());

it('combines close hits and separates distant literal hits',()=>{
  const text='魔方 教程'+ 'x'.repeat(180)+'F+R';
  const snippet=meetingExcerpt(text,['魔方','教程','f+r']);
  expect(snippet).toContain('魔方 教程');
  expect(snippet).toMatch(/…x+F\+R$/);
  expect(snippet).not.toContain('x'.repeat(80));
  expect(meetingExcerpt(text,['absent'])).toBe('');
});

it('stops at the end of a short introduction even when the next paragraph is long', () => {
  const intro = '简短概述'.repeat(20);
  expect(meetingSummary(`<h1>周会</h1><p class="lede"><b>${intro}</b></p>
    <div class="roles">成员名单</div><h2>PART 1</h2><p>${'正文'.repeat(200)}</p>`)).toBe(intro);
  expect(meetingSummary('<h1>周会</h1><div class="summary"><p>第一段</p><p>第二段</p></div>')).toBe('第一段');
  expect(meetingSummary('<h1>周会</h1><div class="tags">分类</div><p>讨论了进度。</p><p>其他内容</p>')).toBe('讨论了进度。');
  expect(meetingSummary('<h1>周会</h1><svg><text>图表</text></svg><button>播放</button>')).toBe('');
});

it('accepts only the fixed WeType share URL and declines redirects', async () => {
  const request = vi.fn().mockResolvedValue(new Response(null,{status:302}));
  vi.stubGlobal('fetch',request);
  for (const invalid of [url.replace('r.qq.com','r.qq.com.example.org'), url+'&next=private', url.replace('https','http')]) {
    await expect(importMeeting({ url:invalid },fail)).rejects.toThrow();
  }
  expect(request).not.toHaveBeenCalled();
  await expect(importMeeting({url},fail)).rejects.toThrow();
  expect(request).toHaveBeenCalledWith(url.replace('/voicerecorder?', '/api/getVoiceRecorderFrame?'),expect.objectContaining({redirect:'error',credentials:'omit'}));
});

it('retains graphics and interactions separately from searchable text',async () => {
  const html = '<html><body><h1>Review</h1><style>.skip{}</style><p>Decision</p><svg><text>diagram</text></svg><script>demo()</script></body></html>';
  vi.stubGlobal('fetch',async()=>new Response(html,{headers:{'content-type':'text/html'}}));
  const result = await importMeeting({url},fail);
  expect(result.html).toBe(html);
  expect(result.title).toBe('Review');
  expect(result.text).toContain('Decision');
  expect(result.text).not.toContain('Review');
  expect(result.text).not.toMatch(/demo|skip/);
  expect(result.digest).toHaveLength(64);
});

it('rejects expired pages, oversized responses and user supplied archive code',async () => {
  for (const html of ['<html><body>Expired</body></html>', 'x'.repeat(4194305)]) {
    vi.stubGlobal('fetch',async()=>new Response(html,{headers:{'content-type':'text/html'}}));
    await expect(importMeeting({url},fail)).rejects.toThrow();
  }
  expect(meetingInput.safeParse({id:crypto.randomUUID(),version:0,title:'x',attendees:[1],notes:'',html:'<script/>'}).success).toBe(false);
});
