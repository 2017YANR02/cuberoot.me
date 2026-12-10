'use client';

import { useEffect, useState } from 'react';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import SettingsDialog from './SettingsDialog';

const launchUrl = 'cuberoot-dev://switch-to-local';
const PROBE_TIMEOUT_MS = 1200;
const POLL_INTERVAL_MS = 600;
const SLOW_CHECK_MS = 500;
const OPENING_FALLBACK_MS = 1200;
const NATIVE_OPENING_FALLBACK_MS = 800;

export type LocalSwitchInitialPhase = 'checking' | 'opening';
type SwitchPhase = 'checking' | 'opening' | 'blocked' | 'confirm' | 'waiting' | 'timeout';

export async function probeLocalReady(origin: string, signal?: AbortSignal, timeoutMs = PROBE_TIMEOUT_MS): Promise<boolean> {
  try {
    const timeout = AbortSignal.timeout(timeoutMs);
    const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
    const response = await fetch(`${origin}/api/local-ready`, {
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      signal: combined,
    });
    return response.ok && await response.text() === 'cuberoot-local-ready';
  } catch {
    return false;
  }
}

function defaultNavigate(url: string) {
  window.location.assign(url);
}

export default function LocalEnvironmentSwitch({
  href,
  onClose,
  initialPhase = 'checking',
  navigate = defaultNavigate,
}: {
  href: string;
  onClose: () => void;
  initialPhase?: LocalSwitchInitialPhase;
  navigate?: (url: string) => void;
}) {
  const t = useT();
  const { copied, copy } = useCopy();
  const [phase, setPhase] = useState<SwitchPhase>(initialPhase);
  const [slowCheck, setSlowCheck] = useState(false);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    if (closed) return;
    const controller = new AbortController();
    const { signal } = controller;
    let pollTimer: ReturnType<typeof setTimeout> | undefined;
    let openFallbackTimer: ReturnType<typeof setTimeout> | undefined;
    const initialUrl = window.location.href;

    // A native <a href> click already fired before this dialog opened: wait briefly in case
    // navigation is simply compiling on first hit, then surface the blocked fallback.
    if (initialPhase === 'opening') {
      openFallbackTimer = setTimeout(() => {
        if (!signal.aborted && window.location.href === initialUrl) setPhase('blocked');
      }, NATIVE_OPENING_FALLBACK_MS);
      return () => {
        controller.abort();
        clearTimeout(openFallbackTimer);
      };
    }

    const slowTimer = setTimeout(() => {
      if (!signal.aborted) setSlowCheck(true);
    }, SLOW_CHECK_MS);
    const origin = new URL(href).origin;
    const deadline = Date.now() + 120_000;

    const tryNavigate = (url: string) => {
      try {
        navigate(url);
        return true;
      } catch {
        return false;
      }
    };

    async function check(first: boolean) {
      const ready = await probeLocalReady(origin, signal);
      if (signal.aborted || window.location.href !== initialUrl) return;
      if (ready) {
        clearTimeout(slowTimer);
        setPhase('opening');
        if (!tryNavigate(href)) {
          setPhase('blocked');
          return;
        }
        // Embedded WebViews may silently block redirects from public HTTPS to loopback.
        // Surface direct copy/open actions if navigation has not unloaded this page promptly.
        openFallbackTimer = setTimeout(() => {
          if (!signal.aborted && window.location.href === initialUrl) setPhase('blocked');
        }, OPENING_FALLBACK_MS);
        return;
      }
      if (first) {
        clearTimeout(slowTimer);
        // Browser network permission prompts may consume the original click.
        if (navigator.userActivation && !navigator.userActivation.isActive) {
          setPhase('confirm');
        } else {
          setPhase('waiting');
          tryNavigate(launchUrl);
        }
      }
      if (Date.now() >= deadline) setPhase('timeout');
      else pollTimer = setTimeout(() => void check(false), POLL_INTERVAL_MS);
    }

    void check(true);
    return () => {
      controller.abort();
      clearTimeout(slowTimer);
      clearTimeout(pollTimer);
      clearTimeout(openFallbackTimer);
    };
  }, [href, closed, initialPhase, navigate]);

  const showDirectActions = phase === 'opening' || phase === 'waiting' || phase === 'timeout' || (phase === 'checking' && slowCheck);

  return <SettingsDialog heading label={t('切换到本地', 'Switch to local')} onCloseStart={() => setClosed(true)} onClose={onClose}>
    <p role="status">{phase === 'checking' ? t('正在连接本地网站…', 'Connecting to the local site…')
      : phase === 'opening' ? t('本地网站已就绪，正在跳转…', 'Local site is ready — opening…')
      : phase === 'blocked' ? t('本地网站已就绪，但当前浏览器拦截了从线上页直接跳到 localhost。请复制地址粘贴到地址栏，或尝试新标签页打开。', 'The local site is ready, but this browser blocked jumping from the live site to localhost. Copy the URL into the address bar or try opening in a new tab.')
      : phase === 'confirm' ? t('浏览器需要你确认打开本机启动器。', 'Your browser needs a click to open the local launcher.')
      : phase === 'waiting' ? t('正在等待本地网站就绪。如浏览器询问，请点「打开」。', 'Waiting for the local site. Choose Open if your browser asks.')
      : t('仍无法连接。请确认浏览器允许访问本地网络，并在终端运行 cuberoot 后再试。', 'Still unable to connect. Allow local network access in your browser and run cuberoot in Terminal, then try again.')}</p>
    {phase === 'blocked' && <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
      <button type="button" className="btn-primary" onClick={() => void copy(href)}>
        {copied ? t('已复制', 'Copied') : t('复制本地地址', 'Copy local URL')}
      </button>
      <a href={href} target="_blank" rel="noopener noreferrer">{t('新标签页打开', 'Open in new tab')}</a>
      <a href={href}>{t('当前页重试', 'Retry here')}</a>
    </div>}
    {phase === 'confirm' && <a className="btn-primary" href={launchUrl} onClick={() => setPhase('waiting')}>
      {t('继续切换', 'Continue')}
    </a>}
    {showDirectActions && <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
      <a href={href}>{t('直接打开本地页面', 'Open local page directly')}</a>
      <button type="button" onClick={() => void copy(href)} style={{ border: 0, background: 'transparent', padding: 0, color: 'var(--muted-foreground)', font: 'inherit', cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 3 }}>
        {copied ? t('已复制', 'Copied') : t('复制本地地址', 'Copy local URL')}
      </button>
    </div>}
  </SettingsDialog>;
}
