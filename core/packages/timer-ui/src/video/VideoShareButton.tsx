import { useRef, useState } from 'react';
import { Share2 } from 'lucide-react';
import { videoShareId, type VideoReviewSnapshot } from '@cuberoot/shared/timer/video-share';

export interface VideoShareTransport {
  token(): string | undefined | null;
  apiUrl(path: string): string;
  fetcher: typeof fetch;
  copy?(text: string): Promise<void>;
  origin: string;
}

export function VideoShareButton({ transport, snapshot, upload, language }: {
  transport: VideoShareTransport; snapshot(): VideoReviewSnapshot;
  upload(url: string, token: string): Promise<number>; language: 'zh' | 'en';
}) {
  const t = (zh: string, en: string) => language === 'zh' ? zh : en;
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState('');
  const [message, setMessage] = useState('');
  const pending = useRef(false);
  const reserved = useRef<{ id: string; token: string } | undefined>(undefined);
  async function share() {
    if (pending.current) return;
    const token = transport.token();
    if (!token) { setMessage(t('请先登录后分享视频复盘。', 'Sign in to share a video review.')); return; }
    pending.current = true;
    setBusy(true);
    setMessage('');
    try {
      let url = link;
      if (!url) {
        const base = '/v1/timer/video-shares';
        if (reserved.current?.token !== token) {
          const response = await transport.fetcher(transport.apiUrl(base), {
            method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
            body: JSON.stringify(snapshot()),
          });
          if (!response.ok) throw new Error(String(response.status));
          const { id } = await response.json();
          if (typeof id !== 'string' || !videoShareId(id)) throw new Error();
          reserved.current = { id, token };
        }
        const id = reserved.current.id;
        const status = await upload(transport.apiUrl(base + '/' + id + '/movie'), token);
        if (status < 200 || status >= 300) throw new Error(String(status));
        const target = new URL((language === 'zh' ? '/zh' : '') + '/timer', transport.origin);
        target.searchParams.set('video', id);
        url = target.href;
        setLink(url);
      }
      try {
        if (transport.copy) await transport.copy(url);
        else await navigator.clipboard.writeText(url);
        setMessage(t('分享链接已复制', 'Share link copied'));
      } catch { setMessage(t('复制下方链接即可分享', 'Copy the link below to share')); }
    } catch (error) {
      const status = error instanceof Error ? error.message : '';
      setMessage(status === '413' ? t('视频或复盘数据过大，无法分享。', 'The recording or review is too large to share.')
        : status === '401' ? t('请先登录后分享视频复盘。', 'Sign in to share a video review.')
        : t('分享失败，请重试。', 'Could not share the review. Try again.'));
    } finally { pending.current = false; setBusy(false); }
  }
  return <><button type="button" className="btn-secondary" disabled={busy} onClick={() => void share()}>
    <Share2 size={16} aria-hidden />{busy ? t('正在分享…', 'Sharing…') : t('分享复盘和原视频', 'Share review and original video')}
  </button>{link && <input readOnly aria-label={t('分享链接', 'Share link')} value={link} onFocus={e => e.target.select()} />}
  {message && <span role="status">{message}</span>}</>;
}
