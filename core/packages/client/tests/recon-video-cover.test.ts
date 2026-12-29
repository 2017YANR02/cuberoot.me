import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getBiliCover, getDouyinCover } from '@/lib/recon-api';
import { loadBiliCover, loadDouyinCover, reconCoverCandidates } from '@/lib/recon-video-cover';

vi.mock('@/lib/recon-api', () => ({ getBiliCover: vi.fn(), getDouyinCover: vi.fn() }));

describe('video cover recovery', () => {
  beforeEach(() => vi.resetAllMocks());

  it('shares the canonical short URL across Douyin captions and caches invalid links', async () => {
    const url = 'https://v.douyin.com/BV_9-ab/';
    const caption = '复制打开抖音「' + url + '」查看视频';
    expect(reconCoverCandidates(caption + '\n' + url, true)).toEqual([{ kind: 'douyin', id: url }]);
    vi.mocked(getDouyinCover).mockRejectedValueOnce(Object.assign(new Error('Invalid douyin url'), { status: 400 }));
    expect(await loadDouyinCover(caption)).toBeNull();
    expect(await loadDouyinCover(url)).toBeNull();
    expect(getDouyinCover).toHaveBeenCalledExactlyOnceWith(url);
  });

  it('recognizes video links but never sends garbage or lookalike hosts to the proxy', async () => {
    for (const url of ['https://www.douyin.com/video/123456', 'https://www.iesdouyin.com/share/video/123456/', 'https://www.douyin.com/?modal_id=123456']) {
      expect(reconCoverCandidates(url, false)).toEqual([{ kind: 'douyin', id: url }]);
    }
    for (const text of ['垃圾文本', 'douyin.com', 'https://notdouyin.com/video/123456', 'https://v.douyin.com/', 'https://www.douyin.com/no-video']) {
      expect(reconCoverCandidates(text, true)).toEqual([]);
      expect(await loadDouyinCover(text)).toBeNull();
    }
    expect(getDouyinCover).not.toHaveBeenCalled();
  });

  it('keeps alternate videos in language order without retrying duplicate links', () => {
    const urls = 'https://youtu.be/pKGnGfDK5mM\nhttps://www.bilibili.com/video/BV1qppd65EY1\nhttps://www.bilibili.com/video/BV1wqpw6KEmv\nhttps://www.bilibili.com/video/BV1qppd65EY1';
    expect(reconCoverCandidates(urls, true)).toEqual([
      { kind: 'bili', id: 'BV1qppd65EY1' },
      { kind: 'bili', id: 'BV1wqpw6KEmv' },
      { kind: 'yt', id: 'pKGnGfDK5mM' },
    ]);
    expect(reconCoverCandidates(urls, false)[0]).toEqual({ kind: 'yt', id: 'pKGnGfDK5mM' });
  });

  it.each([
    { load: loadBiliCover, api: getBiliCover, id: 'BV-recovery' },
    { load: loadDouyinCover, api: getDouyinCover, id: 'https://v.douyin.com/recovery' },
  ])('deduplicates pending calls and retries a failed $id request on later use', async ({ load, api, id }) => {
    vi.mocked(api).mockRejectedValueOnce(new Error('502')).mockResolvedValueOnce({ pic: 'https://example.org/cover.jpg' });
    const pending = load(id);
    const duplicate = load(id);
    expect(api).toHaveBeenCalledTimes(1);
    expect(await pending).toBeNull();
    expect(await duplicate).toBeNull();
    expect(await load(id)).toBe('https://example.org/cover.jpg');
    expect(await load(id)).toBe('https://example.org/cover.jpg');
    expect(api).toHaveBeenCalledTimes(2);
  });
});
