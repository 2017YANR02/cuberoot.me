'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CHAT_PROVIDERS, type AssistantProvider } from '@cuberoot/shared/site-assistant';
import { assistantStreamApiUrl } from '@/lib/api-base';
import { sessionFetch } from '@/lib/session-fetch';

/** Display discovery is advisory. Admission always checks the sending request's IP. */
export function useAssistantProvider(active: boolean) {
  const [selected, setProvider] = useState<AssistantProvider>('openai');
  const [providers, setProviders] = useState<AssistantProvider[]>([]);
  const lastConfirmed = useRef<AssistantProvider[]>([]);
  const discovery = useRef<Promise<AssistantProvider[]> | undefined>(undefined);
  const request = useRef<AbortController | undefined>(undefined);
  const refreshProviders = useCallback(() => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setProviders(previous => previous.filter(id => id === 'bailian'));
    discovery.current = sessionFetch(`${assistantStreamApiUrl()}/providers`, {
      cache: 'no-store', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]),
    }).then(async response => response.ok ? response.json() : null)
      .then(data => Array.isArray(data?.providers)
        ? CHAT_PROVIDERS.filter(id => data.providers.includes(id))
        : lastConfirmed.current.filter(id => id === 'bailian'))
      .catch(() => lastConfirmed.current.filter(id => id === 'bailian'))
      .then(ids => {
        if (!controller.signal.aborted) {
          lastConfirmed.current = ids;
          setProviders(ids);
        }
        return ids;
      });
  }, []);
  useEffect(() => {
    if (!active) return;
    const connection = (navigator as Navigator & { connection?: EventTarget }).connection;
    refreshProviders();
    window.addEventListener('focus', refreshProviders);
    window.addEventListener('online', refreshProviders);
    connection?.addEventListener('change', refreshProviders);
    return () => {
      request.current?.abort();
      discovery.current = undefined;
      setProviders([]);
      window.removeEventListener('focus', refreshProviders);
      window.removeEventListener('online', refreshProviders);
      connection?.removeEventListener('change', refreshProviders);
    };
  }, [active, refreshProviders]);
  const choose = (ids: readonly AssistantProvider[]) => ids.includes(selected) ? selected : ids[0] ?? 'bailian';
  async function providerForSend(): Promise<AssistantProvider> {
    // Refresh can take seconds after a focus change. Only an explicit, previously
    // confirmed domestic selection is independent of refreshed region eligibility.
    if (selected === 'bailian' && lastConfirmed.current.includes(selected)) return selected;
    let pending;
    let ids;
    do {
      pending = discovery.current;
      ids = await pending;
    } while (pending !== discovery.current);
    return choose(ids ?? []);
  }
  return { providerForSend, provider: choose(providers), setProvider, providers, openaiAvailable: providers.includes('openai'), refreshProviders };
}
