import { useMemo } from 'react';
import { LOCAL_BATTLE_SCRAMBLE_COPY, timerPracticeContents, type EventId, type TimerPracticeContent } from '@cuberoot/shared/timer';
import { CompactSelect } from './CompactSelect';
import { TimerPracticeContentPicker } from './TimerPracticeContentPicker';

type PracticeMenu = { open: boolean; onOpenChange(open: boolean): void };

export interface TimerBattlePracticeControlsProps {
  contentMenu?: PracticeMenu;
  sourceMenu?: PracticeMenu;
  event: EventId;
  language: 'en' | 'zh';
  disabled?: boolean;
  source: 'wca' | 'random';
  onSourceChange(source: 'wca' | 'random'): void;
  onPracticeSelect?(content: TimerPracticeContent, event: EventId): void;
}

/** Training activities are opened through the host's navigation adapter. */
export function TimerBattlePracticeControls({ event, language, disabled, source, onSourceChange, onPracticeSelect, contentMenu, sourceMenu }: TimerBattlePracticeControlsProps) {
  const contents = useMemo(() => timerPracticeContents(event), [event]);
  const full = contents[0];
  const sources = [
    { value: 'wca' as const, label: LOCAL_BATTLE_SCRAMBLE_COPY.wca[language] },
    { value: 'random' as const, label: LOCAL_BATTLE_SCRAMBLE_COPY.random[language] },
  ];
  return <>
    {onPracticeSelect && full && <TimerPracticeContentPicker {...contentMenu} entries={contents} selectedId={full.id}
      label={full.title[language]} language={language} disabled={disabled}
      onSelect={id => {
        const content = contents.find(item => item.id === id);
        if (content && content.id !== full.id) onPracticeSelect(content, event);
      }} />}
    <CompactSelect {...sourceMenu} align="center" variant="plain" showArrow={false} dataNoTimer disabled={disabled}
      ariaLabel={LOCAL_BATTLE_SCRAMBLE_COPY.source[language]} value={source}
      label={source === 'wca' ? sources[0].label : sources[1].label}
      items={sources} onChange={onSourceChange} />
  </>;
}
