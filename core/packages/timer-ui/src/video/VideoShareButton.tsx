import { useRef, useState } from 'react';
import { browserClipboardTransport, useClipboardFeedback } from '../browser-clipboard';
import { CompactSelect } from '../CompactSelect';
import { CopySuccessIcon } from '../CopySuccessIcon';
import { Spinner } from '../Spinner';
import { Tooltip } from '../Tooltip';
import { Share2 } from 'lucide-react';
import { videoShareId, type VideoReviewSnapshot } from '@cuberoot/shared/timer/video-share';

export interface VideoShareTransport {
  token(): string | undefined | null;
  apiUrl(path: string): string;
  fetcher: typeof fetch;
  copy?(text: string): Promise<void>;
  origin: string;
}

export function VideoShareButton({ transport, snapshot, upload, language, onCreateVideo }: {
  /** Omit for share-only views. Null keeps creation visible while the draft is unavailable. */
  onCreateVideo?: (() => void) | null;
  transport: VideoShareTransport; snapshot(): VideoReviewSnapshot;
  upload(url: string, token: string): Promise<number>; language: 'zh' | 'en';
}) {
  const t = (zh: string, en: string) => language === 'zh' ? zh : en;
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState('');
  const [message, setMessage] = useState('');
  const { copyWith, feedback, reset } = useClipboardFeedback(transport.origin, undefined, { persist: 'all' });
  const pending = useRef(false);
  const reserved = useRef<{ id: string; token: string } | undefined>(undefined);
  async function prepareLink(token: string) {
    if (link) return link;
    const base = '/v1/timer/video-shares';
    if (reserved.current?.token !== token) {
      const { fetcher } = transport;
      const response = await fetcher(transport.apiUrl(base), {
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
    setLink(target.href);
    return target.href;
  }

  async function share() {
    if (pending.current) return;
    reset();
    const token = transport.token();
    if (!token) { setMessage(t('请先登录后分享视频复盘。', 'Sign in to share a video review.')); return; }
    pending.current = true;
    setBusy(true);
    setMessage('');
    try {
      const url = prepareLink(token);
      // Start the browser write in the click handler while user activation is available.
      const copying = copyWith(async () => {
        if (!transport.copy && !link && navigator.clipboard?.write && typeof ClipboardItem === 'function') {
          const data = url.then(text => new Blob([text], { type: 'text/plain' }));
          // A browser can reject the write before it consumes the promised data.
          void data.catch(() => {});
          try {
            await navigator.clipboard.write([new ClipboardItem({ 'text/plain': data })]);
            return;
          } catch { /* Try the plain-text transport when deferred writes are unavailable. */ }
        }
        const text = link || await url;
        if (transport.copy) await transport.copy(text);
        else await browserClipboardTransport(text);
      });
      await Promise.all([url, copying]);
    } catch (error) {
      const status = error instanceof Error ? error.message : '';
      setMessage(status === '413' ? t('视频或复盘数据过大，无法分享。', 'The recording or review is too large to share.')
        : status === '401' ? t('请先登录后分享视频复盘。', 'Sign in to share a video review.')
        : t('分享失败，请重试。', 'Could not share the review. Try again.'));
    } finally { pending.current = false; setBusy(false); }
  }
  const copiedLabel = t('分享链接已复制', 'Share link copied');
  const menu = onCreateVideo !== undefined;
  const label = busy ? t('正在生成链接...', 'Generating link...') : feedback?.copied ? copiedLabel
    : menu ? t('分享', 'Share') : t('分享复盘和原视频', 'Share review and original video');
  const icon = busy ? <Spinner size={14} /> : feedback?.copied ? <CopySuccessIcon size={14} /> : <Share2 size={14} aria-hidden />;
  return <>
    {menu ? <CompactSelect<'link' | 'video'>
      unstyledTrigger triggerClassName="detail-source-copy" showArrow={false} mobileSheet keyboardListNavigation
      label={icon} ariaLabel={label} title={label} disabled={busy}
      items={[
        { value: 'link', label: t('分享链接', 'Share link') },
        { value: 'video', label: t('制作视频', 'Make video'), disabled: !onCreateVideo },
      ]}
      onChange={action => {
        if (action === 'link') void share();
        else onCreateVideo?.();
      }}
    /> : <Tooltip content={label}>{tip => (
      <button {...tip} type="button" className="detail-source-copy" aria-label={label} aria-busy={busy} aria-disabled={busy} onClick={() => void share()}>
        {icon}
      </button>
    )}</Tooltip>}
    {link && feedback?.copied === false && <>
      <span role="status">{t('复制下方链接即可分享', 'Copy the link below to share')}</span>
      <input readOnly aria-label={t('分享链接', 'Share link')} value={link} onFocus={e => e.target.select()} />
    </>}
    {message && <span role="status">{message}</span>}
  </>;
}
