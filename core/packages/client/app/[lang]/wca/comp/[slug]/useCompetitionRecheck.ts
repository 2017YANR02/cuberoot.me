import { useEffect, useMemo, useRef, useState } from 'react';
import { isValidZone, parseDateTime, wallToUtc } from '@cuberoot/shared/tz';
import { apiUrl } from '@/lib/api-base';
import type { CompInfo } from '@/lib/comp-wcif';
import { competitionRetryMs, competitionWindow, isCompetitionThrottle, readChangedCompetition, type CompetitionTiming, type CompetitionSnapshot } from '@/lib/competition-refresh';

export function useCompetitionWindow(
  timing: CompetitionTiming | null, info?: Pick<CompInfo, 'start_date' | 'end_date'> | null,
  venueZone?: string,
) {
  // A legacy response has no dates. Keep using the independently cached competition metadata.
  const firstRoundAt = timing?.firstRoundAt;
  const startDate = timing?.startDate || info?.start_date;
  const endDate = timing?.endDate || info?.end_date;
  // Live links are useful from venue midnight, even before the first scheduled round.
  // With no WCIF zone use the same worldwide start bound as the result window.
  const liveDay = useMemo(() => {
    const midnight = parseDateTime(startDate?.slice(0, 10) ?? '', '00:00');
    if (!midnight) return firstRoundAt;
    if (venueZone && isValidZone(venueZone)) return wallToUtc(venueZone, midnight).getTime();
    return competitionWindow({ startDate }, 0).wakeAt;
  }, [startDate, firstRoundAt, venueZone]);
  // The keyed Competition mounts after hydration. Use the real clock immediately
  // so cached dates do not flip links and request gates on the first effect.
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sync = () => {
      clearTimeout(timer);
      const value = Date.now();
      setNow(value);
      const { wakeAt } = competitionWindow({ firstRoundAt, startDate, endDate }, value);
      const next = liveDay && liveDay > value && (!wakeAt || liveDay < wakeAt) ? liveDay : wakeAt;
      if (next) timer = setTimeout(sync, Math.min(86400_000, next - value));
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', sync); };
  }, [firstRoundAt, startDate, endDate, liveDay]);
  return {
    ...competitionWindow({ firstRoundAt, startDate, endDate }, now),
    beforeVenueDay: liveDay !== undefined && now < liveDay,
  };
}

/** Recheck a stale snapshot or an opening roster without retrying a denied visitor request. */
export function useCompetitionRecheck<T extends CompetitionSnapshot>(
  data: T | null, hasResults: boolean, active: boolean, accept: (next: T) => void,
  onBlocked: () => void,
  { live = true, requestedSource }: { live?: boolean; requestedSource?: string } = {},
) {
  const { slug, source, fetchedAt, stale } = data ?? {};
  const cooldown = useRef<{ slug: string; until: number } | null>(null);
  const acceptRef = useRef(accept);
  const blockedRef = useRef(onBlocked);
  acceptRef.current = accept;
  blockedRef.current = onBlocked;
  useEffect(() => {
    if (!active || !slug || !fetchedAt || (requestedSource && requestedSource !== source)) return;
    // Match the source selected for the initial SSE request. The same-origin proxy
    // intentionally only accepts auto-selection, so pinned reads use the protected API.
    const path = requestedSource
      ? apiUrl('/v1/cubing-live/' + encodeURIComponent(slug) + '?v=5&source=' + encodeURIComponent(requestedSource))
      : '/api/comp/' + encodeURIComponent(slug) + '?v=5';
    const previous = { slug, source, fetchedAt, stale };
    let frameVisible = true;
    let pending: AbortController | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    let checks = 0;
    let staleChecks = 0;
    let stopped = false;
    let retryAt = cooldown.current?.slug === slug ? cooldown.current.until : 0;
    const check = async () => {
      if (stopped || pending || !frameVisible || document.visibilityState === 'hidden') return;
      if (retryAt > Date.now()) { timer = setTimeout(check, retryAt - Date.now()); return; }
      // For a stale archive, allow the pending refresh time to finish without
      // turning a completed competition into a permanent polling subscription.
      if (!live && checks >= 3) { stopped = true; return; }
      checks++;
      const controller = new AbortController();
      pending = controller;
      let delay = 60_000;
      try {
        // The first expired status starts a background refresh. Checking only
        // every minute can miss it again at the next one-minute expiry.
        let refreshing = false;
        const next = await readChangedCompetition<T>(path, previous, hasResults, controller.signal, requestedSource,
          () => { refreshing = true; });
        if (controller.signal.aborted) return;
        if (!refreshing) staleChecks = 0;
        else if (live && staleChecks < 2) delay = 10_000 * ++staleChecks;
        if (next) acceptRef.current(next);
        failures = 0;
      } catch (error) {
        if (controller.signal.aborted) return;
        const retry = competitionRetryMs(error, failures++);
        if (retry === null) { stopped = true; blockedRef.current(); return; }
        delay = retry;
        retryAt = Date.now() + delay;
        if (isCompetitionThrottle(error)) cooldown.current = { slug, until: retryAt };
      } finally {
        if (pending === controller) {
          pending = undefined;
          if (!stopped) timer = setTimeout(check, delay);
        }
      }
    };
    const pause = () => {
      clearTimeout(timer);
      pending?.abort();
      pending = undefined;
    };
    const onVisibility = () => {
      pause();
      if (document.visibilityState === 'visible') void check();
    };
    if (document.visibilityState === 'visible') timer = setTimeout(check, stale || (live && !hasResults) ? 10_000 : 60_000);
    // Switching installed tabs hides the iframe without changing document.visibilityState.
    const observer = window.parent !== window && typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => {
        if (!entry || frameVisible === entry.isIntersecting) return;
        frameVisible = entry.isIntersecting;
        onVisibility();
      }) : null;
    observer?.observe(document.documentElement);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stopped = true;
      observer?.disconnect();
      pause();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [slug, source, fetchedAt, stale, hasResults, active, live, requestedSource]);
}
