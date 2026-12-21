'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { parseAsString, useQueryStates } from 'nuqs';
import { PlatformLanding } from '@/components/platform/PlatformLanding';
import { PlatformState } from '@/components/platform/PlatformState';
import { usePracticeEvent } from '@/components/platform/home/PracticeEvent';
import { entrySignals, type Signals } from '@/components/platform/home/entry-signals';
import { useT } from '@/hooks/useT';
import { ensureFreshToken, getOwnerKey, getSessionToken, useOwnerKey } from '@/lib/auth-store';
import { asAssessmentStage } from '@/lib/platform-stage-assessment';
import { platformSkillEvents } from '@/lib/platform-skills';

const homeQuery = { stage: parseAsString, puzzle: parseAsString };

function LearningCenter() {
  const t = useT();
  const owner = useOwnerKey();
  const [{ stage, puzzle }, setQuery] = useQueryStates(homeQuery);
  const previous = useRef<string | null>(null);
  const [readyOwner, setReadyOwner] = useState<string>();
  const [snapshot, setSnapshot] = useState<{ owner: string; signals: Signals }>();
  const [attempt, retry] = useState(0);
  const current = snapshot?.owner === owner ? snapshot.signals : undefined;
  const ready = readyOwner === owner;
  const preview = ready ? asAssessmentStage(stage) : undefined;
  const explicit = ready && puzzle && platformSkillEvents.has(puzzle) ? puzzle : preview ? '333' : undefined;
  const eventId = explicit || current?.eventId;
  const practice = usePracticeEvent(owner || 'guest', true, ready && !eventId);
  // A late assignment can change the default puzzle. Wait before enabling its tools,
  // while keeping explicit links and the puzzle picker usable immediately.
  const loading = !eventId && (!current || practice.loading);

  useEffect(() => {
    if (owner !== getOwnerKey()) return;
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(6000)]);
    const apply = (signals: Signals) => {
      if (!controller.signal.aborted && getOwnerKey() === owner) setSnapshot({ owner, signals });
    };
    async function load() {
      if (!owner && getSessionToken()) await ensureFreshToken();
      if (controller.signal.aborted || getOwnerKey() !== owner) return;
      // Keep an initial deep link through session restoration, never through a switch of accounts.
      if (previous.current !== null && previous.current !== owner) void setQuery(null);
      previous.current = owner;
      setReadyOwner(owner);
      apply(await entrySignals(owner, signal));
    }
    void load().catch(() => apply({ unavailable: true }));
    return () => controller.abort();
  }, [owner, attempt, setQuery]);

  return <>
    {current?.unavailable && !explicit && <div className="platform-task-retry" role="status">
      {t('暂时无法读取上次学习的项目', 'Could not load your last puzzle')}
      <button type="button" className="platform-text-button" onClick={() => { setSnapshot(undefined); retry(n => n + 1); }}>{t('重试', 'Retry')}</button>
    </div>}
    <PlatformLanding key={owner} previewStage={preview} onExitPreview={() => void setQuery({ stage: null })}
      preference={{ ...practice, eventId: eventId || practice.eventId, loading,
        select: id => { if (platformSkillEvents.has(id)) void setQuery({ puzzle: id, stage: null }); } }}
      guestResume={current?.guestResume && current.eventId === eventId ? current.guestResume : undefined} />
  </>;
}

export default function PlatformPage() {
  return <Suspense fallback={<PlatformState kind="loading" />}><LearningCenter /></Suspense>;
}
