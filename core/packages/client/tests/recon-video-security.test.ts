import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { validateReconVideoUrls } from '@cuberoot/shared/recon-completion';
import { reconVideoGroups } from '@/lib/recon-video-url';
import Page from '@/app/[lang]/recon/[id]/page';

vi.mock('@/app/[lang]/recon/[id]/ReconDetailClient', () => ({ default: () => null }));
vi.mock('@/lib/recon-seo', async original => ({
  ...await original<typeof import('@/lib/recon-seo')>(),
  fetchReconForSeo: async () => ({
    id: 42, person: 'Name </script><b>Example</b>', comp: 'Open <2026>', official: 'wca',
    event: '3x3', videoUrl: 'https://youtu.be/pKGnGfDK5mM',
  }),
  fetchSameScrambleForSeo: async () => [],
  fetchCompNamesForSeo: async () => undefined,
}));

it('renders the actual video metadata as a single JSON script, preserving the name as text', async () => {
  const html = renderToStaticMarkup(await Page({ params: Promise.resolve({ lang: 'en', id: '42' }) }));
  expect(html.match(/<\/script>/g)).toHaveLength(1);
  const json = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1];
  expect(json).not.toContain('<');
  expect(JSON.parse(json!).name).toContain('Name </script><b>Example</b>');
});

it.each(['javascript:void(0)', 'data:text/plain,test', 'file:///video', '//example.org', 'https://'])(
  'blocks invalid submissions and skips only unsafe sources in old data (%s)', bad => {
    const good = 'https://api.cuberoot.me/v1/recon/video/42';
    const mixed = good + '\n' + bad + '\n\n' + bad;
    expect(validateReconVideoUrls(good + '\r\n\r\nhttp://example.org/a')).toBeNull();
    expect(validateReconVideoUrls(mixed)).not.toBeNull();
    expect(reconVideoGroups(mixed)).toEqual([[good]]);
    expect(reconVideoGroups(bad)).toEqual([]);
  },
);
