'use client';

import type { Ref } from 'react';
import { ChevronDown } from '@app-foundation/icons/lucide';
import type { WCA_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import { EventIcon } from '@/components/EventIcon';
import WcaEventSelector from '@/components/WcaEventSelector';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { ALL_EVENT_IDS } from '@/lib/event-constants';
import { eventDisplayName } from '@/lib/wca-events';
import type { VideoWorkspace } from '@/lib/video-recon/workspace';
import { VIDEO_EVENTS, type VideoEvent } from '@/lib/video-recon/multi/types';

type ReviewEvent = VideoEvent | typeof WCA_EVENT_ORDER[number];
const events = new Set<string>(VIDEO_EVENTS);
const extraEvents = ALL_EVENT_IDS.includes('fto') ? undefined : [{ id: 'fto', iconClass: 'unofficial-fto' }];
// The empty video stage clips descendants. Let the shared picker use its
// viewport-aware top layer so the last row stays reachable at every height.
const avoidControls = { scope: '.video-recon-source-panel', selector: '.video-recon-actions > button' };

function eventHint(event: ReviewEvent, t: ReturnType<typeof useT>) {
  switch (event) {
    case '333fm':
      return t('只复盘实际转动，不推断纸上的解题思路。', 'Only visible turns are reconstructed. Written solutions are not inferred.');
    case '333mbf':
      return t('每次选一颗魔方的还原区间，可在同一视频里分段复盘。', 'Select one cube at a time. You can review several segments of the same video.');
    case '333bf':
      return t('可以保留记忆阶段。复盘时会尝试定位执行起点，也可手动选区。', 'You can include memorization. The detector will try to find the start of execution. You can also trim manually.');
    case '444bf': case '555bf':
      return t('请选择执行阶段，保留第一步前的画面。', 'Select the execution and include footage just before the first move.');
    case 'fto':
      return t('从本站复盘库粘贴打乱时，请选择 LowCubes 面名。', 'Choose LowCubes for scrambles from the reconstruction library.');
  }
}

export function VideoEventPicker({ event, onSelect, locked, hint, ftoNotation = 'simulator', onFtoNotation, actionsRef }: {
  actionsRef?: Ref<HTMLDivElement>;
  event: ReviewEvent; onSelect?: (event: VideoEvent) => void; locked?: boolean; hint: boolean;
  ftoNotation?: ReturnType<VideoWorkspace['getSnapshot']>['ftoNotation']; onFtoNotation?: VideoWorkspace['setFtoNotation'];
}) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const advice = hint && eventHint(event, t);
  return <div className="video-puzzle-picker">
    <div className="video-recon-actions" ref={actionsRef}>
      {locked || !onSelect ? <span role="img" aria-label={eventDisplayName(event, isZh)} className="video-puzzle-locked">
        <EventIcon event={event} />
      </span> : <WcaEventSelector isZh={isZh} availableEvents={events} onlyAvailable avoid={avoidControls}
        appendEvents={extraEvents} selectedEvent={event} onSelect={id => {
          const next = VIDEO_EVENTS.find(candidate => candidate === id);
          if (next) onSelect(next);
        }} />}
      {event === 'fto' && <label className="video-fto-notation">
        <span className="video-recon-muted">{t('面名', 'Face names')}</span>
        {!locked && onFtoNotation
          ? <span className="video-puzzle-choice">
            <select className="video-fto-select" value={ftoNotation} onChange={e => onFtoNotation(e.target.value === 'lowcubes' ? 'lowcubes' : 'simulator')}>
              <option value="simulator">{t('本站模拟器', 'CubeRoot simulator')}</option>
              <option value="lowcubes">LowCubes</option>
            </select>
            <ChevronDown size={15} aria-hidden />
          </span>
          : <strong>{ftoNotation === 'lowcubes' ? 'LowCubes' : t('本站模拟器', 'CubeRoot simulator')}</strong>}
      </label>}
    </div>
    {advice && <p className="video-recon-muted">{advice}</p>}
  </div>;
}
