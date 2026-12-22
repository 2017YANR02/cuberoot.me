import { useCallback, useEffect, useRef, useState } from 'react';
import { userErrorMessage } from '@/lib/user-error';

export function useCompetitionSnapshot<T extends { serverNow: string }>(id: string | null, load: (id: string) => Promise<T>, interval = 1200) {
  const [snapshot, setSnapshot] = useState<{ id: string; value: T; offset: number } | null>(null);
  const [error, setError] = useState('');
  const read = useRef<() => void>(() => {});
  const refresh = useCallback(() => read.current(), []);
  useEffect(() => {
    if (!id) return;
    let active = true;
    let pending = false;
    let queued = false;
    const get = async (urgent = false) => {
      if (!active) return;
      if (pending) { queued ||= urgent; return; }
      pending = true;
      queued = false;
      const sent = performance.now();
      try {
        const value = await load(id);
        const received = performance.now();
        if (active) {
          const measured = Date.parse(value.serverNow) - (sent + received) / 2;
          setSnapshot(previous => ({ id, value, offset: previous?.id === id && Math.abs(previous.offset - measured) < 100 ? previous.offset : measured }));
          setError('');
        }
      } catch (cause) {
        if (active) setError(userErrorMessage(cause, { zh: '赛况同步失败，正在重试。', en: 'Could not refresh competition status.' }));
      } finally {
        pending = false;
        if (queued) void get();
      }
    };
    read.current = () => void get(true);
    void get();
    const updateVisible = () => { if (document.visibilityState === 'visible') void get(); };
    const timer = interval > 0 ? setInterval(updateVisible, interval) : null;
    if (timer !== null) document.addEventListener('visibilitychange', refresh);
    return () => {
      active = false;
      if (timer !== null) clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [id, load, interval, refresh]);
  return { snapshot: snapshot?.id === id ? snapshot : null, error, refresh };
}
