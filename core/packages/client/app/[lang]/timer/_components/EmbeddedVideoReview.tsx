'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { applyAppearancePreferences } from '@cuberoot/app-ui/appearance';
import { decodeAppearancePreferences } from '@cuberoot/shared/appearance';
import type { ReviewResult } from '@cuberoot/timer-ui/video/review';
import type { VideoSolveAnalysisProps } from '../../video-recon/VideoSolveAnalysis';
import { TimerVideoReview } from './TimerVideoReview';
import './embedded-video-review.css';

type ShareResponse = {
  requestId: string;
  status?: number;
  id?: string;
  ok?: boolean;
};

function notifyComparisonWindow(windowRange?: {start: number; end: number}) {
  if (window.parent !== window) window.parent.postMessage({ type: 'cuberoot:video-review:comparison-window', windowRange }, '*');
}

function notify(busy: boolean) {
  if (window.parent !== window) window.parent.postMessage({ type: 'cuberoot:video-review:ready', busy }, '*');
}

function notifyWorkspaceOpen() {
  if (window.parent !== window) window.parent.postMessage({ type: 'cuberoot:video-review:workspace' }, '*');
}

function notifyViewfinder(active: boolean) {
  if (window.parent !== window) window.parent.postMessage({ type: 'cuberoot:video-review:viewfinder', active }, '*');
}

export default function EmbeddedVideoReview() {
  const [scramble] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('scramble') ?? '');
  const [compare] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('cubeComparison') === '1');
  const [hasShareHost] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('shareHost') === '1');
  const main = useRef<HTMLElement>(null);
  const parentOrigin = useRef('*');
  const pendingShare = useRef(new Map<string, { resolve: (value: ShareResponse) => void; reject: (error: Error) => void }>());

  const requestShareBridge = useCallback((message: Record<string, unknown>) => {
    return new Promise<ShareResponse>((resolve, reject) => {
      if (window.parent === window) {
        reject(new Error('Parent bridge unavailable'));
        return;
      }
      const requestId = crypto.randomUUID();
      const timeout = window.setTimeout(() => {
        pendingShare.current.delete(requestId);
        reject(new Error('Share request timed out'));
      }, 120_000);
      pendingShare.current.set(requestId, {
        resolve: response => { window.clearTimeout(timeout); resolve(response); },
        reject: error => { window.clearTimeout(timeout); reject(error); },
      });
      window.parent.postMessage({ ...message, requestId }, parentOrigin.current);
    });
  }, []);

  const notifyReviewComplete = useCallback((review: ReviewResult, id: string, start: number) => {
    if (window.parent === window) return;
    window.parent.postMessage({ type: 'cuberoot:video-review:save', id, start, review }, parentOrigin.current);
  }, []);

  const shareHost = useMemo<VideoSolveAnalysisProps['shareHost']>(() => {
    if (!hasShareHost || typeof window === 'undefined' || window.parent === window) return undefined;
    return {
      transport: {
        origin: window.location.origin,
        // Sentinel only; the installed host owns and attaches the real auth token.
        token: () => 'host-bridge',
        apiUrl: path => path,
        fetcher: async (_input, init) => {
          const snapshot = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
          const response = await requestShareBridge({ type: 'cuberoot:video-review:share-reserve', snapshot });
          const status = typeof response.status === 'number' && response.status >= 200 && response.status <= 599 ? response.status : 500;
          return new Response(response.id ? JSON.stringify({ id: response.id }) : null, {
            status,
            headers: response.id ? { 'Content-Type': 'application/json' } : undefined,
          });
        },
        copy: async text => {
          const response = await requestShareBridge({ type: 'cuberoot:video-review:share-copy', text });
          if (!response.ok) throw new Error('Clipboard write failed');
        },
      },
      upload: async (url, _token, file) => {
        const match = /\/v1\/timer\/video-shares\/([^/]+)\/movie$/.exec(url);
        if (!match) return 400;
        const response = await requestShareBridge({ type: 'cuberoot:video-review:share-upload', id: match[1], file });
        return typeof response.status === 'number' ? response.status : 0;
      },
    };
  }, [hasShareHost, requestShareBridge]);

  useEffect(() => {
    window.dispatchEvent(new Event('app-boot-stop'));
    const encoded = new URLSearchParams(window.location.hash.slice(1)).get('appearance');
    if (encoded) {
      try {
        const preferences = decodeAppearancePreferences(JSON.parse(encoded));
        if (preferences) applyAppearancePreferences(preferences);
      } catch { /* An invalid external fragment leaves the website theme in effect. */ }
    }
    notify(false);
    const element = main.current;
    if (!element || window.parent === window) return;
    document.documentElement.dataset.timerVideoEmbedded = '';
    const pending = pendingShare.current;
    // The iframe tracks its content height. Use the host viewport for video sizing
    // so a small chooser cannot shrink the subsequent camera preview.
    const receiveHostMessage = (event: MessageEvent) => {
      if (event.source !== window.parent) return;
      if (event.origin && event.origin !== 'null') parentOrigin.current = event.origin;
      const data = event.data ?? {};
      if (data.type === 'cuberoot:video-review:viewport' && Number.isFinite(data.height) && data.height > 0) {
        element.style.setProperty('--review-host-height', `${data.height}px`);
        if (Number.isFinite(data.available) && data.available > 0) element.style.setProperty('--review-available-height', `${data.available}px`);
        return;
      }
      if (data.type === 'cuberoot:video-review:share-response' && typeof data.requestId === 'string') {
        const entry = pending.get(data.requestId);
        if (entry) {
          pending.delete(data.requestId);
          entry.resolve(data as ShareResponse);
        }
      }
    };
    window.addEventListener('message', receiveHostMessage);
    const observer = new ResizeObserver(() => {
      const height = element.getBoundingClientRect().height;
      const player = element.querySelector('.timer-video-review[data-source="record"] .video-recon-player-frame');
      const toolbarSpace = player ? Math.ceil(height - player.getBoundingClientRect().height) : 0;
      const value = `${toolbarSpace}px`;
      if (element.style.getPropertyValue('--review-control-height') !== value) element.style.setProperty('--review-control-height', value);
      window.parent.postMessage({ type: 'cuberoot:video-review:resize', height: Math.ceil(height) }, parentOrigin.current);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      delete document.documentElement.dataset.timerVideoEmbedded;
      window.removeEventListener('message', receiveHostMessage);
      pending.forEach(entry => entry.reject(new Error('Embedded review closed')));
      pending.clear();
    };
  }, []);
  return <main ref={main} className="timer-video-embedded"><TimerVideoReview scramble={scramble} onBusyChange={notify}
    onReviewComplete={notifyReviewComplete} shareHost={shareHost}
    onComparisonWindow={compare ? notifyComparisonWindow : undefined} onSourceOpen={notifyWorkspaceOpen} onViewfinderChange={notifyViewfinder} /></main>;
}
