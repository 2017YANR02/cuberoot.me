'use client';

/** Web persistence adapter for the shared five-client session control. */

import type { EventId } from '@cuberoot/shared/timer';
import {
  TimerResultsSessionBar as SharedTimerSessionSwitcher,
  timerSessionSwitcherLabels,
  type TimerSessionSwitcherHost,
} from '@cuberoot/timer-ui';
import { useMemo } from 'react';
import { tr } from '@/i18n/tr';

import {
  clearSession,
  createAndActivateSession,
  currentTimerDatabase,
  deleteSession,
  type getSessionSnapshot,
  renameSession,
  setActiveSession,
} from '../_lib/storage/db';

interface Props {
  query?: string;
  onSelectSolves?: () => void;
  onQueryChange?(query: string): void;
  isZh: boolean;
  event: EventId;
  precision: 0 | 1 | 2 | 3;
  open: boolean;
  onOpenChange(open: boolean): void;
  snapshot: ReturnType<typeof getSessionSnapshot>;
  onSessionsChanged: () => void;
}

export default function SessionSwitcher({
  query = '', onQueryChange, onSelectSolves,
  event, precision,
  isZh,
  onOpenChange,
  onSessionsChanged,
  snapshot,
  open,
}: Props) {
  // Display the same snapshot as the results list, including changes made outside this menu.
  const database = useMemo(() => open ? currentTimerDatabase() : undefined, [open, snapshot]);
  const labels = useMemo(
    () => ({ ...timerSessionSwitcherLabels((['en', 'zh'] as const)[Number(isZh)]),
      newSession: tr({ zh: '新建', en: 'New' }) }),
    [isZh],
  );

  const host = useMemo<TimerSessionSwitcherHost>(() => ({
    activate: async (sessionId) => {
      setActiveSession(sessionId);
      onSessionsChanged();
    },
    create: async (name, sessionEvent) => {
      createAndActivateSession(name, sessionEvent);
      onSessionsChanged();
    },
    rename: async (sessionId, name) => {
      renameSession(sessionId, name);
      onSessionsChanged();
    },
    clear: async (sessionId) => {
      clearSession(sessionId);
      onSessionsChanged();
    },
    delete: async (sessionId) => {
      deleteSession(sessionId);
      onSessionsChanged();
    },
  }), [onSessionsChanged]);

  return (
    <SharedTimerSessionSwitcher
      language={isZh ? 'zh' : 'en'} query={query} onQueryChange={onQueryChange ?? (() => {})}
      onSelectSolves={onSelectSolves}
      activeSessionId={snapshot.activeSessionId}
      event={event} precision={precision}
      sessionData={database?.dataBySession}
      host={host}
      labels={labels}
      onOpenChange={(nextOpen) => onOpenChange(nextOpen)}
      open={open}
      sessions={database?.sessions ?? snapshot.sessions}
    />
  );
}
