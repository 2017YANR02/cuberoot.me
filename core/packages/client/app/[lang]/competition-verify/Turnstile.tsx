import Script from 'next/script';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useT } from '@/hooks/useT';
import { LoadingIndicator } from '@/components/LoadingIndicator';

export interface TurnstileChallenge { id: string; sitekey: string; action: string }
interface TurnstileApi {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  remove(widget: string): void;
}

export function Turnstile({ challenge, onToken, onFallback }: {
  challenge: TurnstileChallenge;
  onToken: (token: string) => void;
  onFallback: () => void;
}) {
  const t = useT();
  const container = useRef<HTMLDivElement>(null);
  const [script, setScript] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [interactive, setInteractive] = useState(false);
  const finish = useEffectEvent((token?: string) => token ? onToken(token) : onFallback());

  useEffect(() => {
    let active = true;
    function settle(token?: string) {
      if (!active) return;
      active = false;
      clearTimeout(timer);
      finish(token);
    }
    // Do not time out a visitor while the checkbox is on screen.
    const timer = setTimeout(() => settle(), 8000);
    const api = (window as Window & { turnstile?: TurnstileApi }).turnstile;
    let widget: string | undefined;
    if (script === 'failed') return settle();
    if (script === 'ready' && container.current) {
      const host = container.current;
      try {
        if (!api) return settle();
        widget = api.render(host, {
          sitekey: challenge.sitekey, action: challenge.action, cData: challenge.id,
          appearance: 'interaction-only', retry: 'never', 'response-field': false,
          size: host.clientWidth < 300 ? 'compact' : 'normal',
          language: document.documentElement.lang.startsWith('zh') ? 'zh-cn' : 'en',
          callback: settle,
          'before-interactive-callback': () => {
            if (!active) return;
            clearTimeout(timer);
            setInteractive(true);
          },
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
    <h1>{interactive ? t('请完成人机验证', 'Verify you’re human') : t('正在自动验证…', 'Verifying…')}</h1>
    {!interactive && <LoadingIndicator>{t('验证通过后将自动返回', 'You’ll return automatically after verification')}</LoadingIndicator>}
    <div ref={container} className="competition-verification-widget" />
    <button className="competition-verification-action" type="button" onClick={onFallback}>
      {t('改用图片验证码', 'Use an image code instead')}
    </button>
  </>;
}
