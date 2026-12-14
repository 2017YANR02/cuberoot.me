import Script from 'next/script';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useT } from '@/hooks/useT';

export interface TurnstileChallenge { id: string; sitekey: string; action: string }
interface TurnstileApi {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  remove(widget: string): void;
}

export function Turnstile({ challenge, onToken, onError }: {
  challenge: TurnstileChallenge;
  onToken: (token: string) => void;
  onError: () => void;
}) {
  const t = useT();
  const container = useRef<HTMLDivElement>(null);
  const [script, setScript] = useState<'loading' | 'ready' | 'failed'>('loading');
  const finish = useEffectEvent((token?: string) => token ? onToken(token) : onError());

  useEffect(() => {
    let active = true;
    function settle(token?: string) {
      if (!active) return;
      active = false;
      clearTimeout(timer);
      finish(token);
    }
    // Allow slow connections to finish. The visitor can choose an image at
    // any time, and the watchdog stops once a checkbox is shown.
    const timer = setTimeout(() => settle(), 20_000);
    const api = (window as Window & { turnstile?: TurnstileApi }).turnstile;
    let widget: string | undefined;
    if (script === 'failed') return settle();
    if (script === 'ready' && container.current) {
      const host = container.current;
      try {
        if (!api) return settle();
        widget = api.render(host, {
          sitekey: challenge.sitekey, action: challenge.action, cData: challenge.id,
          appearance: 'always', retry: 'never', 'response-field': false,
          size: host.clientWidth < 300 ? 'compact' : 'normal',
          language: document.documentElement.lang.startsWith('zh') ? 'zh-cn' : 'en',
          callback: settle,
          'before-interactive-callback': () => clearTimeout(timer),
          'error-callback': () => { settle(); return true; },
          'unsupported-callback': () => settle(),
          'timeout-callback': () => settle(),
          'expired-callback': () => settle(),
        });
      } catch { settle(); }
    }
    return () => {
      active = false;
      clearTimeout(timer);
      if (widget !== undefined) api?.remove(widget);
    };
  }, [challenge, script]);

  return <>
    <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
      onReady={() => setScript('ready')} onError={() => setScript('failed')} />
    <h1>{t('人机验证', 'Human verification')}</h1>
    {script === 'loading' && <p role="status">{t('正在加载验证组件…', 'Loading verification…')}</p>}
    <div ref={container} className="competition-verification-widget" />
  </>;
}
