import { expect, it, vi } from 'vitest';
import { readSource } from '@app-foundation/news-discovery';
import { cubingNewsRoutes } from '../src/routes/cubing_news.js';

vi.mock('@app-foundation/news-discovery', () => ({ readSource: vi.fn() }));

it('decodes named and numeric references as text, including XML-escaped HTML entities', async () => {
  vi.mocked(readSource).mockResolvedValueOnce(`<feed><entry>
    <title>Tom&amp;apos;s &amp; Jerry &#8211; &#x1f600; &amp;copy; &lt;b&gt;</title>
    <id>https://speedcubing.org/blogs/news/example</id>
    <published>2025-01-01</published>
  </entry></feed>`);
  const response = await cubingNewsRoutes.request('/news/speedcubing');
  expect((await response.json()).items[0].title).toBe("Tom's & Jerry – 😀 © <b>");
});

it('keeps CDATA markup inert and decodes the RSS category', async () => {
  vi.mocked(readSource).mockResolvedValueOnce(`<rss><channel><item>
    <title><![CDATA[<img src=x> &quot;Cube&quot;]]></title>
    <category>Puzzle Building, Modding, &#38; Designing</category>
    <link>https://www.speedsolving.com/threads/example.123/</link>
    <pubDate>2025-01-01</pubDate>
  </item></channel></rss>`);
  const response = await cubingNewsRoutes.request('/news/speedsolving');
  expect((await response.json()).items[0]).toMatchObject({ title: '<img src=x> "Cube"', section: 'gear' });
});
