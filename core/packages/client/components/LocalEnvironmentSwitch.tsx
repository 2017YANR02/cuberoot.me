'use client';

import { useEffect, useState } from 'react';
import { useT } from '@/hooks/useT';
import SettingsDialog from './SettingsDialog';

const launchUrl = 'cuberoot-dev://switch-to-local';

async function localReady(origin: string, signal: AbortSignal) {
  try {
    const response = await fetch(origin + '/api/local-ready', {
      cache: 'no-store', credentials: 'omit', redirect: 'error',
      signal: AbortSignal.any([signal, AbortSignal.timeout(2000)]),
    });
    return response.ok && await response.text() === 'cuberoot-local-ready';
  } catch {
    return false;
  }
}

export default function LocalEnvironmentSwitch({ href, onClose }: { href: string; onClose: () => void }) {
  const t = useT();
  const [phase, setPhase] = useState<'checking' | 'confirm' | 'waiting' | 'timeout'>('checking');
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    if (closed) return;
    const controller = new AbortController();
    const { signal } = controller;
    let timer: ReturnType<typeof setTimeout>;
    const origin = new URL(href).origin;
    const deadline = Date.now() + 120_000;
    const initialUrl = window.location.href;
    async function check(first: boolean) {
      const ready = await localReady(origin, signal);
      if (signal.aborted || window.location.href !== initialUrl) return;
      if (ready) {
        window.location.assign(href);
        return;
      }
      if (first) {
        // Browser network permission prompts may consume the original click.
        if (navigator.userActivation && !navigator.userActivation.isActive) {
          setPhase('confirm');
        } else {
          setPhase('waiting');
          window.location.assign(launchUrl);
        }
      }
      if (Date.now() >= deadline) setPhase('timeout');
      else timer = setTimeout(() => void check(false), 1000);
    }
    void check(true);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [href, closed]);

  return <SettingsDialog heading label={t('切换到本地', 'Switch to local')} onCloseStart={() => setClosed(true)} onClose={onClose}>
    <p role="status">{phase === 'checking' ? t('正在连接本地网站…', 'Connecting to the local site…')
      : phase === 'confirm' ? t('浏览器需要你确认打开本机启动器。', 'Your browser needs a click to open the local launcher.')
      : phase === 'waiting' ? t('正在等待本地网站就绪。如浏览器询问，请点「打开」。', 'Waiting for the local site. Choose Open if your browser asks.')
      : t('仍无法连接。请确认浏览器允许访问本地网络，并在终端运行 cuberoot 后再试。', 'Still unable to connect. Allow local network access in your browser and run cuberoot in Terminal, then try again.')}</p>
    {phase === 'confirm' && <a className="btn-primary" href={launchUrl} onClick={() => setPhase('waiting')}>
      {t('继续切换', 'Continue')}
    </a>}
    {(phase === 'waiting' || phase === 'timeout') && <a href={href}>{t('直接打开本地页面', 'Open local page directly')}</a>}
  </SettingsDialog>;
}
