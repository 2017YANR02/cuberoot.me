import Script from 'next/script';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { useT } from '@/hooks/useT';

export interface TurnstileChallenge { id: string; sitekey: string; action: string }
interface TurnstileApi {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  remove(widget: string): void;
}

export function Turnstile({ challenge, checking, onToken, onError }: {
  challenge: TurnstileChallenge;
  checking: boolean;
  onToken: (token: string) => void;
  onError: () => void;
}) {
  const t = useT();
  const container = useRef<HTMLDivElement>(null);
  const [script, setScript] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [size, setSize] = useState<'compact' | 'flexible' | null>(null);
  const [interactive, setInteractive] = useState(false);
  const observer = useRef<ResizeObserver | null>(null);
  const finish = useEffectEvent((token?: string) => token ? onToken(token) : onError());

  useEffect(() => {
    // Measure the available row even when the compact widget is narrower.
    const host = container.current?.parentElement;
    if (!host) return;
    // A preloaded App tab has zero width until it becomes visible. Wait for
    // layout before choosing the widget size or starting the watchdog.
    const measure = (width: number) => {
      if (width > 0) setSize(width < 300 ? 'compact' : 'flexible');
    };
    if (typeof ResizeObserver === 'undefined') {
      measure(host.clientWidth || 300);
      return;
    }
    const watcher = new ResizeObserver(([entry]) => measure(entry.contentRect.width));
    observer.current = watcher;
    watcher.observe(host);
    return () => watcher.disconnect();
  }, [challenge]);

  useEffect(() => {
    if (!size && script !== 'failed') return;
    let active = true;
    function settle(token?: string) {
      if (!active) return;
      active = false;
      clearTimeout(timer);
      observer.current?.disconnect();
      setInteractive(false);
      finish(token);
    }
    // Offering the image code doesn't interrupt Turnstile. Stop the
    // watchdog once a checkbox is shown so the visitor has time to respond.
    const timer = setTimeout(() => settle(), 20_000);
    const api = (window as Window & { turnstile?: TurnstileApi }).turnstile;
    let widget: string | undefined;
    if (script === 'failed') return settle();
    if (script === 'ready' && container.current) {
      const host = container.current;
      try {
        if (!api) return settle();
        const scheme = getComputedStyle(document.documentElement).getPropertyValue('--site-color-scheme').trim();
        widget = api.render(host, {
          sitekey: challenge.sitekey, action: challenge.action, cData: challenge.id,
          theme: scheme === 'dark' || scheme === 'light' ? scheme : 'auto',
          appearance: 'interaction-only', retry: 'never', 'response-field': false,
          size,
          language: document.documentElement.lang.startsWith('zh') ? 'zh-cn' : 'en',
          callback: settle,
          'before-interactive-callback': () => {
            if (!active) return;
            clearTimeout(timer);
            setInteractive(true);
          },
          'after-interactive-callback': () => { if (active) setInteractive(false); },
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
      if (widget !== undefined) {
        api?.remove(widget);
        setInteractive(false);
      }
    };
  }, [challenge, script, size]);

  return <>
    <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
      onReady={() => setScript('ready')} onError={() => setScript('failed')} />
    <div className="competition-verification-widget">
      {!interactive && <LoadingIndicator>
        {checking ? t('正在确认结果…', 'Checking result…') : t('根号兽正在检查通行证…', 'Root Beast is checking your pass…')}
      </LoadingIndicator>}
      <div ref={container} data-size={size} />
    </div>
  </>;
}
