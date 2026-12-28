'use client';

import { useEffect, useState } from 'react';
import { Video } from '@app-foundation/icons/lucide';
import { tr } from '@/i18n/tr';
import { fetchPendingVideo, forumVideoUrl, type ForumVideo } from '@/lib/forum-api';
import './forum-video.css';

function formatDuration(durationMs: number): string {
  const seconds = Math.max(0, Math.ceil(durationMs / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

// Native video elements cannot attach the bearer header. Fetch pending clips only
// on demand, so opening the review queue never downloads every attachment.
function PendingVideo({ video }: { video: ForumVideo }) {
  const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle');
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (state !== 'loading') return;
    const controller = new AbortController();
    let source = '';
    void fetchPendingVideo(video.token, controller.signal).then(blob => {
      if (controller.signal.aborted) return;
      source = URL.createObjectURL(blob);
      setUrl(source);
    }).catch(() => {
      if (!controller.signal.aborted) setState('failed');
    });
    return () => {
      controller.abort();
      if (source) URL.revokeObjectURL(source);
    };
  }, [state, video.token]);

  if (url) return <ForumVideoPlayer video={video} src={url} />;
  return (
    <button type="button" className="forum-btn-ghost" disabled={state === 'loading'} onClick={() => setState('loading')}>
      <Video size={16} aria-hidden="true" />
      {state === 'loading' ? tr({ zh: '正在加载视频', en: 'Loading video' })
        : state === 'failed' ? tr({ zh: '视频加载失败，点击重试', en: 'Video unavailable. Retry' })
        : tr({ zh: '查看视频', en: 'View video' })}
      {' '}{formatDuration(video.durationMs)}
    </button>
  );
}

export function ForumVideoPlayer({ video, src, pending }: { video: ForumVideo; src?: string; pending?: boolean }) {
  if (pending) return <PendingVideo key={video.token} video={video} />;
  return (
    <figure className="forum-video">
      <video
        src={src ?? forumVideoUrl(video.token)}
        controls
        playsInline
        preload="metadata"
        aria-label={tr({ zh: '论坛视频', en: 'Forum video' })}
      />
      <figcaption>
        <Video size={13} aria-hidden="true" />
        {formatDuration(video.durationMs)}
      </figcaption>
    </figure>
  );
}
