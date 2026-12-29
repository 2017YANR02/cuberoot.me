'use client';

/** Web persistence adapter for the shared five-client session control. */

import type { EventId } from '@cuberoot/shared/timer';
import {
  TimerResultsSessionBar as SharedTimerSessionSwitcher,
  timerSessionSwitcherLabels,
  type TimerSessionSwitcherHost,
} from '@cuberoot/timer-ui';
import { useCallback, useMemo, useState } from 'react';
import { tr } from '@/i18n/tr';

import {
  clearSession,
  createAndActivateSession,
  currentTimerDatabase,
  deleteSession,
  getSessionSnapshot,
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
  /** Called after an active-data mutation; id is present only when active changed. */
  onSessionsChanged: (activeSessionId?: string) => void;
}

export default function SessionSwitcher({
  query = '', onQueryChange, onSelectSolves,
  event, precision,
  isZh,
  onOpenChange,
  onSessionsChanged,
  open,
}: Props) {
  const [state, setState] = useState(getSessionSnapshot);
  const database = useMemo(() => open ? currentTimerDatabase() : undefined, [open, state]);
  const labels = useMemo(
    () => ({ ...timerSessionSwitcherLabels((['en', 'zh'] as const)[Number(isZh)]),
      newSession: tr({ zh: '新建', en: 'New' }) }),
    [isZh],
  );
  const refresh = useCallback(() => setState(getSessionSnapshot()), []);

  const host = useMemo<TimerSessionSwitcherHost>(() => ({
    activate: async (sessionId) => {
      setActiveSession(sessionId);
      refresh();
      onSessionsChanged(sessionId);
    },
    create: async (name, sessionEvent) => {
      const sessionId = createAndActivateSession(name, sessionEvent);
      refresh();
      onSessionsChanged(sessionId);
    },
    rename: async (sessionId, name) => {
      renameSession(sessionId, name);
      refresh();
      onSessionsChanged();
    },
    clear: async (sessionId) => {
      clearSession(sessionId);
      refresh();
      if (sessionId === state.activeSessionId) onSessionsChanged();
    },
    delete: async (sessionId) => {
      const changedActive = sessionId === state.activeSessionId;
      const activeSessionId = deleteSession(sessionId);
      refresh();
      if (changedActive && activeSessionId) onSessionsChanged(activeSessionId);
    },
  }), [onSessionsChanged, refresh, state.activeSessionId]);

  return (
    <SharedTimerSessionSwitcher
      language={isZh ? 'zh' : 'en'} query={query} onQueryChange={onQueryChange ?? (() => {})}
      onSelectSolves={onSelectSolves}
      activeSessionId={state.activeSessionId}
      event={event} precision={precision}
      sessionData={database?.dataBySession}
      host={host}
      labels={labels}
      onOpenChange={(nextOpen) => onOpenChange(nextOpen)}
      open={open}
      sessions={database?.sessions ?? state.sessions}
    />
  );
}
