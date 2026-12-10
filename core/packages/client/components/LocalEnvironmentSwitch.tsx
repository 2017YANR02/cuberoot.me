'use client';

import { useEffect, useState } from 'react';
import { useT } from '@/hooks/useT';
import SettingsDialog from './SettingsDialog';

const launchUrl = 'cuberoot-dev://switch-to-local';
const PROBE_TIMEOUT_MS = 1200;
const POLL_INTERVAL_MS = 600;
const SLOW_CHECK_MS = 500;
const OPENING_FALLBACK_MS = 1200;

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
  navigate = defaultNavigate,
}: {
  href: string;
  onClose: () => void;
  navigate?: (url: string) => void;
}) {
  const t = useT();
  const [phase, setPhase] = useState<SwitchPhase>('checking');
  const [slowCheck, setSlowCheck] = useState(false);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    if (closed) return;
    const controller = new AbortController();
    const { signal } = controller;
    let pollTimer: ReturnType<typeof setTimeout> | undefined;
    let openFallbackTimer: ReturnType<typeof setTimeout> | undefined;
    const slowTimer = setTimeout(() => {
      if (!signal.aborted) setSlowCheck(true);
    }, SLOW_CHECK_MS);
    const origin = new URL(href).origin;
    const deadline = Date.now() + 120_000;
    const initialUrl = window.location.href;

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
        // Embedded WebViews may silently block programmatic redirects from public HTTPS to loopback.
        // Surface a direct user-clickable link if navigation has not unloaded this page promptly.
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
  }, [href, closed, navigate]);

  const showDirectLink = phase === 'opening' || phase === 'waiting' || phase === 'timeout' || (phase === 'checking' && slowCheck);

  return <SettingsDialog heading label={t('切换到本地', 'Switch to local')} onCloseStart={() => setClosed(true)} onClose={onClose}>
    <p role="status">{phase === 'checking' ? t('正在连接本地网站…', 'Connecting to the local site…')
      : phase === 'opening' ? t('本地网站已就绪，正在跳转…', 'Local site is ready — opening…')
      : phase === 'blocked' ? t('本地网站已就绪，但当前浏览器拦截了自动跳转，请点下方按钮直接打开。', 'The local site is ready, but this browser blocked automatic redirection. Click below to open it directly.')
      : phase === 'confirm' ? t('浏览器需要你确认打开本机启动器。', 'Your browser needs a click to open the local launcher.')
      : phase === 'waiting' ? t('正在等待本地网站就绪。如浏览器询问，请点「打开」。', 'Waiting for the local site. Choose Open if your browser asks.')
      : t('仍无法连接。请确认浏览器允许访问本地网络，并在终端运行 cuberoot 后再试。', 'Still unable to connect. Allow local network access in your browser and run cuberoot in Terminal, then try again.')}</p>
    {phase === 'blocked' && <a className="btn-primary" href={href}>
      {t('打开本地页面', 'Open local page')}
    </a>}
    {phase === 'confirm' && <a className="btn-primary" href={launchUrl} onClick={() => setPhase('waiting')}>
      {t('继续切换', 'Continue')}
    </a>}
    {showDirectLink && <a href={href}>{t('直接打开本地页面', 'Open local page directly')}</a>}
  </SettingsDialog>;
}
