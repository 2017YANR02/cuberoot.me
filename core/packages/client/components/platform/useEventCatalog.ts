'use client';

import { useEffect, useMemo, useState } from 'react';
import type { CompetitionVenue, OnlineCompetitionSummary } from '@/lib/online-competition-api';
import { isPastCompetition, publicCompetitionStatus } from '@/lib/competition-status';
import { commerceRecord } from '@/lib/platform-commerce-format';
import type { PlatformEntity } from '@/lib/platform-types';

type EventState = 'active' | 'upcoming' | 'ended';
type CatalogCompetition = OnlineCompetitionSummary & { offlineVenue?: Pick<CompetitionVenue, 'city' | 'address'> | null };

export function useEventCatalog(items: PlatformEntity[], enabled: boolean) {
  const [competitions, setCompetitions] = useState<ReadonlyMap<string, CatalogCompetition> | null>(null);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const updateClock = () => setNow(Date.now());
    updateClock();
    const timer = window.setInterval(updateClock, 60_000);
    void import('@/lib/online-competition-api').then(async api => {
      if (!active) return;
      const { competitions } = await api.listOnlineCompetitions();
      if (!active) return;
      const entries = new Map<string, CatalogCompetition>(competitions.map(competition => [competition.id, competition]));
      setCompetitions(entries);
    }).catch(() => { if (active) setCompetitions(new Map()); });
    return () => { active = false; window.clearInterval(timer); };
  }, [enabled]);

  // Older servers omitted venues. Only fetch missing details for events in this catalog.
  const [venues, setVenues] = useState<ReadonlyMap<string, CatalogCompetition> | null>(null);
  useEffect(() => {
    if (!enabled || !competitions || !items.length) return;
    const offline = items.flatMap(item => {
      const competition = competitions.get(item.id);
      return competition?.supervisionMode === 'offline' && !('offlineVenue' in competition) ? [competition] : [];
    });
    if (!offline.length) return;
    let active = true;
    void import('@/lib/online-competition-api').then(async api => {
      if (!active) return;
      const details = await Promise.allSettled(offline.map(async summary => {
        const { competition } = await api.getOnlineCompetition(summary.id);
        return { ...summary, offlineVenue: competition.offlineVenue };
      }));
      if (!active) return;
      const enriched = new Map<string, CatalogCompetition>();
      for (const detail of details) {
        if (detail.status === 'fulfilled') enriched.set(detail.value.id, detail.value);
      }
      if (enriched.size) setVenues(enriched);
    }).catch(() => { /* Keep showing the event’s own venue. */ });
    return () => { active = false; };
  }, [enabled, items, competitions]);

  return useMemo(() => enabled ? items.map(item => {
    const data = item.data ?? {};
    const venue = commerceRecord(data.venue);
    const competition = venues?.get(item.id) ?? competitions?.get(item.id);
    const online = competition?.supervisionMode !== 'offline' && (venue.online === true || Boolean(competition));
    const offlineVenue = competition?.offlineVenue;
    const location = [...new Set([offlineVenue?.city || venue.city, venue.name, offlineVenue?.address || venue.address]
      .filter((value): value is string => typeof value === 'string' && Boolean(value.trim()))
      .map(value => value.trim()))].join(' ');
    const start = typeof data.startsAt === 'string' ? data.startsAt : '';
    const starts = Date.parse(start);
    const ends = typeof data.endsAt === 'string' ? Date.parse(data.endsAt) : NaN;
    const phase = competition && now ? publicCompetitionStatus(competition, now) : undefined;
    const state: EventState = phase ? isPastCompetition(phase) ? 'ended' : phase === 'in_progress' ? 'active' : 'upcoming'
      : now && now >= ends ? 'ended' : now && now >= starts ? 'active' : 'upcoming';
    return { item, competition, online, location, state, phase, start, starts, linkPending: online && competitions === null };
  }) : [], [items, enabled, now, competitions, venues]);
}

export type CatalogEvent = ReturnType<typeof useEventCatalog>[number];
