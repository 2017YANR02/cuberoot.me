import { expect, it, vi } from 'vitest';
import { candidate, collect, summarize } from '../src/utils/cubing_news_search.js';
import { openNewsWriter, reserve } from '../src/utils/cubing_news_store.js';

const now = Date.parse('2026-12-17T00:01:00+08:00');
const article = {
  link: 'https://www.sport.gov.cn/article/1?utm_source=test',
  title: '魔方公开赛新闻',
  snippet: '魔方公开赛举办方将在本周末举办比赛，并于赛后公布正式成绩。',
  publishedTime: '2026-12-16T12:00:00+08:00',
};
const keys = { iqs: 'test', qwen: 'test', base: 'https://dashscope.aliyuncs.com/compatible-mode/v1' };

it('rejects non-public links, missing dates and stale articles', () => {
  expect(candidate(article, now)?.href).toBe('https://www.sport.gov.cn/article/1');
  for (const link of ['javascript:alert(1)', 'https://sport.gov.cn.invalid/', 'https://fake@sport.gov.cn/']) {
    expect(candidate({ ...article, link }, now)).toBeUndefined();
  }
  expect(candidate({ ...article, publishedTime: null }, now)).toBeUndefined();
  expect(candidate(article, now + 31 * 86400000)).toBeUndefined();
});

it('deduplicates before Qwen, caps daily requests and never uses Gemini automatically', async () => {
  const db = openNewsWriter(':memory:');
  const draft = JSON.stringify({ title: '魔方新闻', summary: '比赛将在周末举行。', section: 'news' });
  let count = 0;
  const http = vi.fn(async (url: string, init: RequestInit) => {
    const payload = JSON.parse(String(init.body));
    if (url.includes('cloud-iqs')) {
      const n = Math.floor(count++ / 2);
      return Response.json({ pageItems: Array.from({ length: 6 }, (_, i) =>
        ({ ...article, title: article.title + n + i, link: 'https://sport.gov.cn/' + n + '/' + i })) });
    }
    if (url.includes('googleapis')) return Response.json({ candidates: [{ content: { parts: [{ text: draft }] } }] });
    expect(payload.max_tokens).toBe(500);
    return Response.json({ choices: [{ message: { content: draft } }] });
  });
  vi.stubGlobal('fetch', http);
  try {
    for (let i = 0; i < 6; i++) {
      const date = now + i * 14400000;
      expect((await collect(db, keys, date)).saved).toBe(i % 3 ? 3 : 4);
      expect((await collect(db, keys, date)).searches).toBe(0);
    }
    expect(http).toHaveBeenCalledTimes(32);
    const [cn, global] = http.mock.calls.slice(0, 2).map(([, init]) => JSON.parse(String(init.body)));
    expect(cn).toMatchObject({ engineType: 'CNLiteBasic', timeRange: 'OneMonth', advancedParams: { numResults: '30' } });
    expect(global).toEqual({ engineType: 'GlobalAdvanced', query: expect.stringContaining('December 2026') });
    expect(http.mock.calls.some(([url]) => url.includes('googleapis'))).toBe(false);
    expect(db.prepare('SELECT sum(micros) AS total FROM reservations').get()?.total).toBe(459000);
    expect(reserve(db, '2026-12-22', 'test', 30000000)).toBe(false);
    expect(reserve(db, '2027-01-01', 'test', 30000000)).toBe(true);
    expect((await collect(db, keys, Date.parse('2027-01-02'))).searches).toBe(0);
    expect((await summarize(article.title, article.snippet, 'mock'))?.section).toBe('news');
    expect(db.prepare('SELECT count(*) AS n FROM stories').get()?.n).toBe(20);
  } finally {
    vi.unstubAllGlobals();
    db.close();
  }
});
